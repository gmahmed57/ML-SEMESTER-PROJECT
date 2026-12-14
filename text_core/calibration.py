"""Probability calibration (Platt sigmoid / isotonic) and Expected Calibration Error (ECE)."""

from __future__ import annotations

import numpy as np
from sklearn.isotonic import IsotonicRegression
from sklearn.linear_model import LogisticRegression


def expected_calibration_error(
    y_true: np.ndarray, probs: np.ndarray, n_bins: int = 10
) -> float:
    bins = np.linspace(0.0, 1.0, n_bins + 1)
    ece = 0.0
    n = len(y_true)
    if n == 0:
        return 0.0
    for i in range(n_bins):
        lo, hi = bins[i], bins[i + 1]
        if i == n_bins - 1:
            mask = (probs >= lo) & (probs <= hi)
        else:
            mask = (probs >= lo) & (probs < hi)
        if not np.any(mask):
            continue
        acc = float(np.mean(y_true[mask]))
        conf = float(np.mean(probs[mask]))
        ece += (np.sum(mask) / n) * abs(acc - conf)
    return float(round(ece, 6))


class ProbabilityCalibrator:
    """Fits a 1D probability calibrator strictly on the `cal` partition."""

    def __init__(self, method: str = "isotonic") -> None:
        if method not in {"isotonic", "sigmoid"}:
            raise ValueError(f"Unsupported calibration method: {method}")
        self.method = method
        self._iso: IsotonicRegression | None = None
        self._platt: LogisticRegression | None = None

    def fit(self, probs_raw: np.ndarray, y_true: np.ndarray) -> ProbabilityCalibrator:
        p = np.clip(np.asarray(probs_raw, dtype=np.float64), 1e-6, 1.0 - 1e-6)
        if self.method == "isotonic":
            self._iso = IsotonicRegression(out_of_bounds="clip")
            self._iso.fit(p, y_true)
        else:
            logits = np.log(p / (1.0 - p)).reshape(-1, 1)
            self._platt = LogisticRegression(max_iter=500)
            self._platt.fit(logits, y_true)
        return self

    def transform(self, probs_raw: np.ndarray) -> np.ndarray:
        p = np.clip(np.asarray(probs_raw, dtype=np.float64), 1e-6, 1.0 - 1e-6)
        if self.method == "isotonic":
            if self._iso is None:
                raise RuntimeError("Calibrator not fitted.")
            return np.clip(self._iso.transform(p), 1e-6, 1.0 - 1e-6)
        if self._platt is None:
            raise RuntimeError("Calibrator not fitted.")
        logits = np.log(p / (1.0 - p)).reshape(-1, 1)
        return np.clip(self._platt.predict_proba(logits)[:, 1], 1e-6, 1.0 - 1e-6)
