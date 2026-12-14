"""Fit coordinator fusion/thresholds on `fuse`, freeze config, and run cross-dataset eval."""

from __future__ import annotations

import json
import time
from datetime import UTC, datetime
from pathlib import Path

import numpy as np
import pandas as pd
import yaml
from sklearn.linear_model import LogisticRegression

from agents.agent1_stylometric.agent import StylometricAgent
from agents.agent2_ngram.agent import NGramAgent
from coordinator.decision_engine import CoordinatorConfig, decide
from text_core.features.stylometry import extract_features_batch
from text_core.fitguard import FitGuard
from text_core.lexicon import FUNCTION_WORDS
from text_core.metrics import compute_classification_metrics
from text_core.normalize import tokenize_words

SEED = 42


def _batch_agent1(agent1: StylometricAgent, texts: list[str]) -> np.ndarray:
    x = extract_features_batch(texts)
    raw = agent1.pipeline.predict_proba(x)[:, 1]
    return agent1.calibrator.transform(raw)


def _batch_agent2(agent2: NGramAgent, texts: list[str]) -> np.ndarray:
    x = agent2.vectorizer.transform(texts)
    raw = agent2.classifier.predict_proba(x)[:, 1]
    return agent2.calibrator.transform(raw)


def _logit(p: np.ndarray, clip: float = 1e-4) -> np.ndarray:
    pc = np.clip(p, clip, 1.0 - clip)
    return np.log(pc / (1.0 - pc))


def main() -> None:
    d1 = pd.read_parquet("data/processed/dataset1_splits.parquet")
    d2 = pd.read_parquet("data/processed/dataset2_splits.parquet")

    f1 = d1[d1["partition"] == "fuse"].reset_index(drop=True)
    f2 = d2[d2["partition"] == "fuse"].reset_index(drop=True)
    fuse_df = pd.concat([f1, f2], ignore_index=True)

    fg_fuse = FitGuard("fuse", fuse_df["doc_id"].tolist())
    fg_fuse.check_and_record("fit_stacker_and_thresholds", fuse_df["doc_id"].tolist())

    agent1 = StylometricAgent()
    agent2 = NGramAgent()

    print(f"[Coordinator] Scoring pooled fuse set (n={len(fuse_df)})...")
    texts_f = fuse_df["text_norm"].tolist()
    y_f = fuse_df["label"].to_numpy(dtype=int)
    p1_f = _batch_agent1(agent1, texts_f)
    p2_f = _batch_agent2(agent2, texts_f)

    # Fit 1st percentile of English function-word ratio on human fuse docs
    human_texts = fuse_df.loc[fuse_df["label"] == 0, "text_norm"].tolist()
    fw_ratios = []
    for t in human_texts:
        toks = [w.lower() for w in tokenize_words(t)]
        fw_ratios.append(sum(1 for w in toks if w in FUNCTION_WORDS) / max(len(toks), 1))
    min_fw_ratio = round(float(np.percentile(fw_ratios, 0.5)) * 0.5, 4)

    # Fit 3-parameter logistic stacker on logit(p1), logit(p2)
    x_stack = np.column_stack([_logit(p1_f), _logit(p2_f)])
    stacker = LogisticRegression(C=1.0, max_iter=500, random_state=SEED)
    stacker.fit(x_stack, y_f)
    b = round(float(stacker.intercept_[0]), 6)
    w1 = round(float(stacker.coef_[0, 0]), 6)
    w2 = round(float(stacker.coef_[0, 1]), 6)

    p_fused = stacker.predict_proba(x_stack)[:, 1]
    # Select AI threshold targeting Human FPR <= 1% on fuse, human threshold <= 0.35
    human_scores = p_fused[y_f == 0]
    thr_ai = round(float(max(0.65, min(0.90, np.quantile(human_scores, 0.99)))), 4)
    thr_human = round(float(min(0.35, 1.0 - thr_ai)), 4)

    deltas = np.abs(p1_f - p2_f)
    partial_delta = round(float(np.quantile(deltas, 0.80)), 4)
    strong_delta = round(float(max(0.55, np.quantile(deltas, 0.95))), 4)

    cfg_path = Path("configs/decision_engine.yaml")
    raw_cfg = yaml.safe_load(cfg_path.read_text(encoding="utf-8"))
    raw_cfg["frozen"] = True
    raw_cfg["language_guard"]["min_function_word_ratio"] = min_fw_ratio
    raw_cfg["fusion"]["intercept"] = b
    raw_cfg["fusion"]["weight_agent1"] = w1
    raw_cfg["fusion"]["weight_agent2"] = w2
    raw_cfg["thresholds"]["ai"] = thr_ai
    raw_cfg["thresholds"]["human"] = thr_human
    raw_cfg["disagreement"]["partial_delta"] = partial_delta
    raw_cfg["disagreement"]["strong_delta"] = strong_delta
    raw_cfg["sentence"]["ai_leaning"] = thr_ai
    raw_cfg["sentence"]["human_leaning"] = thr_human
    cfg_path.write_text(yaml.safe_dump(raw_cfg, sort_keys=False), encoding="utf-8")

    cfg = CoordinatorConfig.from_yaml(cfg_path, require_frozen=True)
    print(
        f"[Coordinator] Frozen config: b={b}, w1={w1}, w2={w2}, thr_ai={thr_ai}, thr_hu={thr_human}"
    )

    # Cross-dataset evaluation on locked test partitions
    t1 = d1[d1["partition"] == "test"].reset_index(drop=True)
    t2 = d2[d2["partition"] == "test"].reset_index(drop=True)
    t_comb = pd.concat([t1, t2], ignore_index=True)

    matrix: dict[str, dict] = {}
    for split_name, sub_df in [
        ("dataset1_daigt_test", t1),
        ("dataset2_hc3_test", t2),
        ("combined_test", t_comb),
    ]:
        texts = sub_df["text_norm"].tolist()
        y_true = sub_df["label"].to_numpy(dtype=int)

        t0 = time.perf_counter()
        p1 = _batch_agent1(agent1, texts)
        p2 = _batch_agent2(agent2, texts)
        p_coord = stacker.predict_proba(np.column_stack([_logit(p1), _logit(p2)]))[:, 1]

        verdicts = []
        for s1, s2 in zip(p1, p2, strict=True):
            _, _, dec = decide(
                guard={"ok": True, "reason": None},
                agent1={"status": "ok", "p_ai": float(s1)},
                agent2={"status": "ok", "p_ai": float(s2)},
                cfg=cfg,
            )
            verdicts.append(dec["verdict"])
        elapsed_ms = (time.perf_counter() - t0) * 1000.0

        verdict_arr = np.array(verdicts)
        uncertain_rate = float(round(float(np.mean(verdict_arr == "uncertain")), 6))

        matrix[split_name] = {
            "n_samples": int(len(sub_df)),
            "agent1_stylometric": compute_classification_metrics(y_true, p1, threshold=0.5),
            "agent2_ngram": compute_classification_metrics(y_true, p2, threshold=0.5),
            "langgraph_coordinator": {
                **compute_classification_metrics(y_true, p_coord, threshold=thr_ai),
                "uncertain_rate": uncertain_rate,
                "batch_ms": round(elapsed_ms, 2),
                "per_doc_ms": round(elapsed_ms / len(sub_df), 4),
            },
        }
        print(
            f"[CrossEval][{split_name}] "
            f"A1 ROC={matrix[split_name]['agent1_stylometric']['roc_auc']:.4f} | "
            f"A2 ROC={matrix[split_name]['agent2_ngram']['roc_auc']:.4f} | "
            f"Coord ROC={matrix[split_name]['langgraph_coordinator']['roc_auc']:.4f} "
            f"FPR={matrix[split_name]['langgraph_coordinator']['human_fpr']:.4f} "
            f"Uncertain={uncertain_rate:.4f}"
        )

    report = {
        "generated_at_utc": datetime.now(UTC).isoformat(),
        "coordinator_params": {
            "intercept": b,
            "weight_agent1": w1,
            "weight_agent2": w2,
            "threshold_ai": thr_ai,
            "threshold_human": thr_human,
            "partial_delta": partial_delta,
            "strong_delta": strong_delta,
        },
        "evaluation_matrix": matrix,
    }
    Path("reports/coordinator").mkdir(parents=True, exist_ok=True)
    Path("reports/coordinator/cross_dataset_report.json").write_text(
        json.dumps(report, indent=2), encoding="utf-8"
    )
    Path("frontend/public/metrics.json").write_text(json.dumps(report, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
