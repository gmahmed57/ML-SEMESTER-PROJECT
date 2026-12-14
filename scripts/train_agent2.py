"""Train, compare, calibrate, evaluate, and export Agent 2 (Lexical N-Gram TF-IDF ML)."""

from __future__ import annotations

import hashlib
import json
import time
from pathlib import Path

import joblib
import pandas as pd
from sklearn.calibration import CalibratedClassifierCV
from sklearn.ensemble import AdaBoostClassifier, RandomForestClassifier
from sklearn.naive_bayes import ComplementNB
from sklearn.svm import LinearSVC

from text_core.calibration import ProbabilityCalibrator
from text_core.features.schema import FEATURE_SET_VERSION
from text_core.fitguard import FitGuard
from text_core.io import capture_environment, file_sha256
from text_core.metrics import compute_classification_metrics
from text_core.ngram import PREPROCESSING_VERSION, build_ngram_vectorizer

SEED = 42


def main() -> None:
    test_lock = Path("reports/agent2/test_metrics.json")
    if test_lock.exists():
        raise RuntimeError(f"IR-5 Test lock active: {test_lock} already exists.")

    cfg_bytes = Path("configs/agent2.yaml").read_bytes()
    selection_rule_sha = hashlib.sha256(cfg_bytes).hexdigest()

    df = pd.read_parquet("data/processed/dataset2_splits.parquet")
    tr = df[df["partition"] == "train"].reset_index(drop=True)
    va = df[df["partition"] == "val"].reset_index(drop=True)
    ca = df[df["partition"] == "cal"].reset_index(drop=True)
    te = df[df["partition"] == "test"].reset_index(drop=True)

    fg_train = FitGuard("train", tr["doc_id"].tolist())
    fg_cal = FitGuard("cal", ca["doc_id"].tolist())

    print(f"[Agent2] Fitting word+char TF-IDF on train={len(tr)}...")
    fg_train.check_and_record("fit_vectorizer", tr["doc_id"].tolist())
    vectorizer = build_ngram_vectorizer()
    x_tr = vectorizer.fit_transform(tr["text_norm"].tolist())
    y_tr = tr["label"].to_numpy(dtype=int)
    x_va = vectorizer.transform(va["text_norm"].tolist())
    y_va = va["label"].to_numpy(dtype=int)
    x_ca = vectorizer.transform(ca["text_norm"].tolist())
    y_ca = ca["label"].to_numpy(dtype=int)
    x_te = vectorizer.transform(te["text_norm"].tolist())
    y_te = te["label"].to_numpy(dtype=int)

    candidates = {
        "complement_nb": ComplementNB(alpha=0.5),
        "linear_svc_calibrated": CalibratedClassifierCV(
            LinearSVC(C=1.0, random_state=SEED), cv=3, method="sigmoid"
        ),
        "random_forest": RandomForestClassifier(
            n_estimators=150, max_depth=30, min_samples_leaf=3, n_jobs=-1, random_state=SEED
        ),
        "adaboost": AdaBoostClassifier(n_estimators=100, learning_rate=0.5, random_state=SEED),
    }

    comparison: list[dict] = []
    fitted: dict[str, object] = {}
    for name, clf in candidates.items():
        t0 = time.perf_counter()
        fg_train.check_and_record(f"fit_{name}", tr["doc_id"].tolist())
        clf.fit(x_tr, y_tr)
        fit_sec = round(time.perf_counter() - t0, 3)

        va_probs = clf.predict_proba(x_va)[:, 1]
        m_val = compute_classification_metrics(y_va, va_probs, threshold=0.5)
        comparison.append({"algorithm": name, "fit_seconds": fit_sec, "val_metrics": m_val})
        fitted[name] = clf
        print(
            f"[Agent2][VAL] {name}: PR-AUC={m_val['pr_auc']:.5f}, "
            f"ROC-AUC={m_val['roc_auc']:.5f}, Brier={m_val['brier_score']:.5f}, "
            f"F1={m_val['f1']:.5f}, fit={fit_sec}s"
        )

    Path("reports/agent2").mkdir(parents=True, exist_ok=True)
    Path("reports/agent2/val_comparison.json").write_text(
        json.dumps(
            {"selection_rule_sha256": selection_rule_sha, "candidates": comparison}, indent=2
        ),
        encoding="utf-8",
    )

    best = max(
        comparison,
        key=lambda c: (c["val_metrics"]["pr_auc"], -c["val_metrics"]["brier_score"]),
    )
    best_name = best["algorithm"]
    best_clf = fitted[best_name]

    # Fit calibrator strictly on `cal`
    ca_raw = best_clf.predict_proba(x_ca)[:, 1]
    fg_cal.check_and_record("fit_calibrator", ca["doc_id"].tolist())
    calibrator = ProbabilityCalibrator(method="sigmoid").fit(ca_raw, y_ca)
    ca_cal = calibrator.transform(ca_raw)
    cal_metrics = compute_classification_metrics(y_ca, ca_cal, threshold=0.5)

    # Evaluate ONCE on locked `test`
    te_raw = best_clf.predict_proba(x_te)[:, 1]
    te_cal = calibrator.transform(te_raw)
    test_metrics = compute_classification_metrics(y_te, te_cal, threshold=0.5)
    test_lock.write_text(json.dumps(test_metrics, indent=2), encoding="utf-8")
    print(f"[Agent2][TEST] Selected={best_name}: {test_metrics}")

    art_dir = Path("agents/agent2_ngram")
    art_dir.mkdir(parents=True, exist_ok=True)
    model_path = art_dir / "model.joblib"
    joblib.dump(
        {"vectorizer": vectorizer, "classifier": best_clf, "calibrator": calibrator},
        model_path,
        compress=3,
    )

    metadata = {
        "agent_name": "agent2_ngram",
        "selected_algorithm": best_name,
        "feature_set_version": FEATURE_SET_VERSION,
        "preprocessing_version": PREPROCESSING_VERSION,
        "vocab_size": int(x_tr.shape[1]),
        "selection_rule_sha256": selection_rule_sha,
        "model_sha256": file_sha256(model_path),
        "fit_guard": {
            "train_sha256": fg_train.allowed_sha256,
            "cal_sha256": fg_cal.allowed_sha256,
        },
        "cal_metrics": cal_metrics,
        "test_metrics": test_metrics,
        "environment": capture_environment(),
    }
    (art_dir / "metadata.json").write_text(json.dumps(metadata, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
