"""Detector service loading verified Agent 1, Agent 2, and compiled LangGraph."""

from __future__ import annotations

import json
import time
from pathlib import Path
from typing import Any

from agents.agent1_stylometric.agent import StylometricAgent
from agents.agent2_ngram.agent import NGramAgent
from backend.app.schemas import (
    AgentBreakdown,
    AnalyzeResponse,
    SentenceHighlight,
)
from backend.app.services.history import HistoryStore
from coordinator.decision_engine import CoordinatorConfig
from coordinator.graph import analyze_text, build_graph
from text_core.normalize import text_sha256

DISCLAIMER = (
    "Calibrated probability assigned by the trained classifiers on these datasets — "
    "not proof of authorship and not the fraction of the document written by AI."
)


class DetectorService:
    def __init__(
        self,
        config_path: Path | str = Path("configs/decision_engine.yaml"),
        agent1_dir: Path | str = Path("agents/agent1_stylometric"),
        agent2_dir: Path | str = Path("agents/agent2_ngram"),
        history_db: Path | str = Path("data/interim/veritext_history.sqlite3"),
    ) -> None:
        self.cfg = CoordinatorConfig.from_yaml(Path(config_path), require_frozen=True)
        self.agent1_err: str | None = None
        self.agent2_err: str | None = None
        self.agent1: StylometricAgent | None = None
        self.agent2: NGramAgent | None = None

        try:
            self.agent1 = StylometricAgent(agent1_dir)
        except Exception as exc:
            self.agent1_err = str(exc)

        try:
            self.agent2 = NGramAgent(agent2_dir)
        except Exception as exc:
            self.agent2_err = str(exc)

        self.graph = build_graph(self.agent1, self.agent2, self.cfg)
        self.history = HistoryStore(history_db)

    @property
    def ready(self) -> bool:
        return self.agent1 is not None and self.agent2 is not None

    def models_status(self) -> dict[str, Any]:
        eval_path = Path("reports/coordinator/cross_dataset_report.json")
        eval_report = (
            json.loads(eval_path.read_text(encoding="utf-8")) if eval_path.exists() else {}
        )
        return {
            "ready": self.ready,
            "agent1": {
                "loaded": self.agent1 is not None,
                "error": self.agent1_err,
                "metadata": self.agent1.metadata if self.agent1 else None,
            },
            "agent2": {
                "loaded": self.agent2 is not None,
                "error": self.agent2_err,
                "metadata": self.agent2.metadata if self.agent2 else None,
            },
            "cross_dataset_report": eval_report,
        }

    def analyze(
        self,
        *,
        raw_text: str,
        include_sentences: bool = True,
        save_to_history: bool = False,
    ) -> AnalyzeResponse:
        t0 = time.perf_counter()
        state = analyze_text(self.graph, raw_text, include_sentences=include_sentences)
        total_ms = round((time.perf_counter() - t0) * 1000.0, 3)

        dec = state.get("decision", {})
        ag = state.get("agreement", {})
        a1 = state.get("agent1") or {"status": "skipped", "algorithm": "stylometric"}
        a2 = state.get("agent2") or {"status": "skipped", "algorithm": "ngram"}

        resp = AnalyzeResponse(
            request_id=str(state["request_id"]),
            verdict=str(dec.get("verdict", "uncertain")),
            uncertain_reason=dec.get("uncertain_reason"),
            p_ai=dec.get("p_ai"),
            p_human=dec.get("p_human"),
            percent_ai=dec.get("percent_ai"),
            percent_human=dec.get("percent_human"),
            agreement_status=str(ag.get("status", "n/a")),
            agreement_delta=ag.get("delta"),
            n_words=int(state.get("n_words", 0)),
            n_chars=int(state.get("n_chars", 0)),
            agents={
                "stylometric": AgentBreakdown(**a1),
                "ngram": AgentBreakdown(**a2),
            },
            sentences=[SentenceHighlight(**s) for s in state.get("sentences", [])],
            warnings=list(state.get("warnings", [])),
            total_latency_ms=total_ms,
            disclaimer=DISCLAIMER,
        )

        if save_to_history:
            norm = state.get("text", "")
            self.history.add(
                request_id=resp.request_id,
                doc_sha256=text_sha256(norm),
                normalized_text=norm,
                n_words=resp.n_words,
                verdict=resp.verdict,
                percent_ai=resp.percent_ai,
            )

        return resp
