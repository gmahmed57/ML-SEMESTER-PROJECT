"""Standalone Agent 2 production wrapper (Lexical N-Gram & TF-IDF ML)."""

from __future__ import annotations

import time
from pathlib import Path

import joblib
import numpy as np

from text_core.agent_base import AgentOutput, BaseAgent
from text_core.explain import REASON_CATALOG
from text_core.io import verify_agent_metadata
from text_core.normalize import normalize_text


class NGramAgent(BaseAgent):
    """Loads verified Agent 2 TF-IDF + classifier artifact and scores text."""

    def __init__(self, artifact_dir: Path | str = Path("agents/agent2_ngram")) -> None:
        self.artifact_dir = Path(artifact_dir)
        meta_path = self.artifact_dir / "metadata.json"
        model_path = self.artifact_dir / "model.joblib"
        self.metadata = verify_agent_metadata(meta_path, model_path, "agent2_ngram")
        bundle = joblib.load(model_path)
        self.vectorizer = bundle["vectorizer"]
        self.classifier = bundle["classifier"]
        self.calibrator = bundle["calibrator"]
        self.algorithm = str(self.metadata["selected_algorithm"])
        self._feature_names = None

    def _top_ngram_signals(self, x_vec, p_cal: float) -> list[dict]:
        signals: list[dict] = []
        if p_cal >= 0.65:
            signals.append(
                {"code": "FORMULAIC_NGRAMS", "message": REASON_CATALOG["FORMULAIC_NGRAMS"]}
            )
        elif p_cal <= 0.35:
            signals.append(
                {"code": "HUMAN_NGRAM_CUES", "message": REASON_CATALOG["HUMAN_NGRAM_CUES"]}
            )

        # Extract top contributing n-grams if linear model exposes coef_
        clf = self.classifier
        if hasattr(clf, "calibrated_classifiers_"):
            base = clf.calibrated_classifiers_[0].estimator
        else:
            base = clf
        if hasattr(base, "coef_"):
            if self._feature_names is None:
                self._feature_names = self.vectorizer.get_feature_names_out()
            coef = np.asarray(base.coef_[0], dtype=float)
            row = x_vec.toarray()[0] if x_vec.shape[0] == 1 else x_vec[0].toarray()[0]
            contrib = row * coef
            top_idx = np.argsort(np.abs(contrib))[::-1][:3]
            terms = [str(self._feature_names[i]).split("__", 1)[-1] for i in top_idx if row[i] > 0]
            if terms:
                signals.append(
                    {"code": "TOP_NGRAM_TERMS", "message": f"Key n-grams: {', '.join(terms)}"}
                )
        return signals

    def predict(self, text: str) -> AgentOutput:
        t0 = time.perf_counter()
        norm = normalize_text(text)
        if not norm:
            return AgentOutput(
                status="error",
                algorithm=self.algorithm,
                p_ai_raw=None,
                p_ai=None,
                reasons=[],
                latency_ms=0.0,
                error="Empty text",
            )
        try:
            x_vec = self.vectorizer.transform([norm])
            p_raw = float(self.classifier.predict_proba(x_vec)[0, 1])
            p_cal = float(self.calibrator.transform([p_raw])[0])
            reasons = self._top_ngram_signals(x_vec, p_cal)
            elapsed = round((time.perf_counter() - t0) * 1000.0, 3)
            return AgentOutput(
                status="ok",
                algorithm=self.algorithm,
                p_ai_raw=round(p_raw, 6),
                p_ai=round(p_cal, 6),
                reasons=reasons,
                latency_ms=elapsed,
                error=None,
            )
        except Exception as exc:
            elapsed = round((time.perf_counter() - t0) * 1000.0, 3)
            return AgentOutput(
                status="error",
                algorithm=self.algorithm,
                p_ai_raw=None,
                p_ai=None,
                reasons=[],
                latency_ms=elapsed,
                error=str(exc),
            )
