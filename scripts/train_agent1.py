"""Train, cluster, compare, calibrate, evaluate, and export Agent 1 (Stylometric ML)."""

from __future__ import annotations

import hashlib
import json
import time
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.cluster import DBSCAN, AgglomerativeClustering, KMeans
from sklearn.ensemble import AdaBoostClassifier, RandomForestClassifier
from sklearn.metrics import adjusted_rand_score, silhouette_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC
from sklearn.tree import DecisionTreeClassifier

from text_core.calibration import ProbabilityCalibrator
from text_core.features.schema import FEATURE_NAMES, FEATURE_SCHEMA_SHA256, FEATURE_SET_VERSION
from text_core.features.stylometry import extract_features_batch
from text_core.fitguard import FitGuard
from text_core.io import capture_environment, file_sha256
from text_core.metrics import compute_classification_metrics
from text_core.ngram import PREPROCESSING_VERSION

SEED = 42


def run_clustering_exploration(x_train: np.ndarray, y_train: np.ndarray, out_path: Path) -> dict:
    """Exploratory unsupervised clustering on a 4,000-row stratified sample of train."""
    rng = np.random.default_rng(SEED)
    idx = rng.choice(len(x_train), size=min(4000, len(x_train)), replace=False)
    xs = StandardScaler().fit_transform(x_train[idx])
    ys = y_train[idx]

    km = KMeans(n_clusters=2, n_init=10, random_state=SEED).fit_predict(xs)
    agg = AgglomerativeClustering(n_clusters=2).fit_predict(xs)
    db = DBSCAN(eps=2.5, min_samples=10).fit_predict(xs)

    def _stats(lbls: np.ndarray) -> dict:
        n_clusters = len(set(lbls) - {-1})
        sil = float(round(silhouette_score(xs, lbls), 6)) if n_clusters >= 2 else None
        ari = float(round(adjusted_rand_score(ys, lbls), 6))
        return {"n_clusters": int(n_clusters), "silhouette": sil, "ari_vs_label": ari}

    report = {
        "n_samples": int(len(xs)),
        "kmeans_k2": _stats(km),
        "agglomerative_k2": _stats(agg),
        "dbscan": _stats(db),
    }
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print("[Agent1][Clustering]", report)
    return report


def main() -> None:
    test_lock = Path("reports/agent1/test_metrics.json")
    if test_lock.exists():
        raise RuntimeError(f"IR-5 Test lock active: {test_lock} already exists.")

    cfg_bytes = Path("configs/agent1.yaml").read_bytes()
    selection_rule_sha = hashlib.sha256(cfg_bytes).hexdigest()

    df = pd.read_parquet("data/processed/dataset1_splits.parquet")
    tr = df[df["partition"] == "train"].reset_index(drop=True)
    va = df[df["partition"] == "val"].reset_index(drop=True)
    ca = df[df["partition"] == "cal"].reset_index(drop=True)
    te = df[df["partition"] == "test"].reset_index(drop=True)

    fg_train = FitGuard("train", tr["doc_id"].tolist())
    fg_cal = FitGuard("cal", ca["doc_id"].tolist())

    print(f"[Agent1] Extracting {len(FEATURE_NAMES)} stylometric features...")
    x_tr = extract_features_batch(tr["text_norm"].tolist())
    y_tr = tr["label"].to_numpy(dtype=int)
    x_va = extract_features_batch(va["text_norm"].tolist())
    y_va = va["label"].to_numpy(dtype=int)
    x_ca = extract_features_batch(ca["text_norm"].tolist())
    y_ca = ca["label"].to_numpy(dtype=int)
    x_te = extract_features_batch(te["text_norm"].tolist())
    y_te = te["label"].to_numpy(dtype=int)

    # Compute human baseline stats strictly on train (for reason-code attribution)
    human_tr = x_tr[y_tr == 0]
    human_baseline = {
        name: {
            "mean": float(round(float(np.mean(human_tr[:, i])), 6)),
            "std": float(round(float(np.std(human_tr[:, i])), 6)),
        }
        for i, name in enumerate(FEATURE_NAMES)
    }

    run_clustering_exploration(x_tr, y_tr, Path("reports/agent1/clustering_report.json"))

    candidates = {
        "decision_tree": Pipeline(
            [
                ("scaler", StandardScaler()),
                (
                    "clf",
                    DecisionTreeClassifier(max_depth=12, min_samples_leaf=10, random_state=SEED),
                ),
            ]
        ),
        "random_forest": Pipeline(
            [
                ("scaler", StandardScaler()),
                (
                    "clf",
                    RandomForestClassifier(
                        n_estimators=250,
                        max_depth=18,
                        min_samples_leaf=3,
                        n_jobs=-1,
                        random_state=SEED,
                    ),
                ),
            ]
        ),
        "adaboost": Pipeline(
            [
                ("scaler", StandardScaler()),
                ("clf", AdaBoostClassifier(n_estimators=200, learning_rate=0.5, random_state=SEED)),
            ]
        ),
        "svm_rbf": Pipeline(
            [
                ("scaler", StandardScaler()),
                ("clf", SVC(C=2.0, kernel="rbf", probability=True, random_state=SEED)),
            ]
        ),
    }

    comparison: list[dict] = []
    fitted: dict[str, Pipeline] = {}
    for name, pipe in candidates.items():
        t0 = time.perf_counter()
        fg_train.check_and_record(f"fit_{name}", tr["doc_id"].tolist())
        pipe.fit(x_tr, y_tr)
        fit_sec = round(time.perf_counter() - t0, 3)

        va_probs = pipe.predict_proba(x_va)[:, 1]
        m_val = compute_classification_metrics(y_va, va_probs, threshold=0.5)
        comparison.append({"algorithm": name, "fit_seconds": fit_sec, "val_metrics": m_val})
        fitted[name] = pipe
        print(
            f"[Agent1][VAL] {name}: PR-AUC={m_val['pr_auc']:.5f}, "
            f"ROC-AUC={m_val['roc_auc']:.5f}, Brier={m_val['brier_score']:.5f}, "
            f"F1={m_val['f1']:.5f}, fit={fit_sec}s"
        )

    Path("reports/agent1").mkdir(parents=True, exist_ok=True)
    Path("reports/agent1/val_comparison.json").write_text(
        json.dumps(
            {"selection_rule_sha256": selection_rule_sha, "candidates": comparison}, indent=2
        ),
        encoding="utf-8",
    )

    # Select winner by val PR-AUC, tie-break lowest Brier score
    best = max(
        comparison,
        key=lambda c: (c["val_metrics"]["pr_auc"], -c["val_metrics"]["brier_score"]),
    )
    best_name = best["algorithm"]
    best_pipe = fitted[best_name]

    # Fit calibrator strictly on `cal`
    ca_raw = best_pipe.predict_proba(x_ca)[:, 1]
    fg_cal.check_and_record("fit_calibrator", ca["doc_id"].tolist())
    calibrator = ProbabilityCalibrator(method="sigmoid").fit(ca_raw, y_ca)
    ca_cal = calibrator.transform(ca_raw)
    cal_metrics = compute_classification_metrics(y_ca, ca_cal, threshold=0.5)

    # Evaluate ONCE on locked `test`
    te_raw = best_pipe.predict_proba(x_te)[:, 1]
    te_cal = calibrator.transform(te_raw)
    test_metrics = compute_classification_metrics(y_te, te_cal, threshold=0.5)
    test_lock.write_text(json.dumps(test_metrics, indent=2), encoding="utf-8")
    print(f"[Agent1][TEST] Selected={best_name}: {test_metrics}")

    art_dir = Path("agents/agent1_stylometric")
    art_dir.mkdir(parents=True, exist_ok=True)
    model_path = art_dir / "model.joblib"
    joblib.dump({"pipeline": best_pipe, "calibrator": calibrator}, model_path, compress=3)

    metadata = {
        "agent_name": "agent1_stylometric",
        "selected_algorithm": best_name,
        "feature_set_version": FEATURE_SET_VERSION,
        "preprocessing_version": PREPROCESSING_VERSION,
        "feature_schema_sha256": FEATURE_SCHEMA_SHA256,
        "selection_rule_sha256": selection_rule_sha,
        "model_sha256": file_sha256(model_path),
        "fit_guard": {
            "train_sha256": fg_train.allowed_sha256,
            "cal_sha256": fg_cal.allowed_sha256,
        },
        "human_baseline": human_baseline,
        "cal_metrics": cal_metrics,
        "test_metrics": test_metrics,
        "environment": capture_environment(),
    }
    (art_dir / "metadata.json").write_text(json.dumps(metadata, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
