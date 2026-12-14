"""Standardized classification, calibration, and operating-point metrics."""

from __future__ import annotations

import numpy as np
from sklearn.metrics import (
    average_precision_score,
    brier_score_loss,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)

from text_core.calibration import expected_calibration_error


def compute_classification_metrics(
    y_true: np.ndarray,
    probs: np.ndarray,
    threshold: float = 0.5,
) -> dict[str, float | int]:
    y = np.asarray(y_true, dtype=int)
    p = np.asarray(probs, dtype=float)
    preds = (p >= threshold).astype(int)
    tn, fp, fn, tp = confusion_matrix(y, preds, labels=[0, 1]).ravel()
    human_fpr = float(fp / (fp + tn)) if (fp + tn) > 0 else 0.0
    return {
        "n_samples": int(len(y)),
        "pr_auc": float(round(average_precision_score(y, p), 6)),
        "roc_auc": float(round(roc_auc_score(y, p), 6)),
        "brier_score": float(round(brier_score_loss(y, p), 6)),
        "ece": expected_calibration_error(y, p),
        "f1": float(round(f1_score(y, preds, zero_division=0), 6)),
        "precision": float(round(precision_score(y, preds, zero_division=0), 6)),
        "recall": float(round(recall_score(y, preds, zero_division=0), 6)),
        "human_fpr": float(round(human_fpr, 6)),
        "tn": int(tn),
        "fp": int(fp),
        "fn": int(fn),
        "tp": int(tp),
        "threshold": float(threshold),
    }
