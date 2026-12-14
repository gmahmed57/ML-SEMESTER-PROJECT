"""Standalone Agent 1 production wrapper (Stylometric & Structural ML)."""

from __future__ import annotations

import time
from pathlib import Path

import joblib

from text_core.agent_base import AgentOutput, BaseAgent
from text_core.explain import explain_stylometric_signals
from text_core.features.stylometry import extract_feature_vector
from text_core.io import verify_agent_metadata
from text_core.normalize import normalize_text


class StylometricAgent(BaseAgent):
    """Loads verified Agent 1 artifact and scores text via stylometric features."""

    def __init__(self, artifact_dir: Path | str = Path("agents/agent1_stylometric")) -> None:
        self.artifact_dir = Path(artifact_dir)
        meta_path = self.artifact_dir / "metadata.json"
        model_path = self.artifact_dir / "model.joblib"
        self.metadata = verify_agent_metadata(meta_path, model_path, "agent1_stylometric")
        bundle = joblib.load(model_path)
        self.pipeline = bundle["pipeline"]
        self.calibrator = bundle["calibrator"]
        self.algorithm = str(self.metadata["selected_algorithm"])
        self.human_baseline = self.metadata.get("human_baseline")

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
            vec = extract_feature_vector(norm).reshape(1, -1)
            p_raw = float(self.pipeline.predict_proba(vec)[0, 1])
            p_cal = float(self.calibrator.transform([p_raw])[0])
            reasons = explain_stylometric_signals(norm, self.human_baseline)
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
