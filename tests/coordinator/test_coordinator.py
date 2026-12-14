"""Unit and integration tests for LangGraph coordinator, decision engine, and sentence scorer."""

from __future__ import annotations

from coordinator.decision_engine import CoordinatorConfig, decide
from coordinator.graph import analyze_text, build_graph
from text_core.agent_base import AgentOutput, BaseAgent


class _StubAgent(BaseAgent):
    def __init__(self, algo: str, p: float, fail: bool = False) -> None:
        self.algo = algo
        self.p = p
        self.fail = fail

    def predict(self, text: str) -> AgentOutput:
        if self.fail:
            return AgentOutput(
                status="error",
                algorithm=self.algo,
                p_ai_raw=None,
                p_ai=None,
                error="Simulated error",
            )
        return AgentOutput(
            status="ok",
            algorithm=self.algo,
            p_ai_raw=self.p,
            p_ai=self.p,
            reasons=[{"code": "LOW_BURSTINESS", "message": "Test signal"}],
            latency_ms=1.0,
        )


def _test_cfg() -> CoordinatorConfig:
    return CoordinatorConfig(
        frozen=True,
        min_words=40,
        max_chars=30000,
        lang_guard_enabled=True,
        min_function_word_ratio=0.10,
        intercept=0.0,
        weight_agent1=0.5,
        weight_agent2=0.5,
        prob_clip=1e-4,
        threshold_ai=0.65,
        threshold_human=0.35,
        partial_delta=0.20,
        strong_delta=0.45,
        allow_single_agent=False,
        sentence_ai_leaning=0.65,
        sentence_human_leaning=0.35,
        max_explained_sentences=40,
    )


def test_short_text_withholds_percentage() -> None:
    cfg = _test_cfg()
    graph = build_graph(_StubAgent("a1", 0.9), _StubAgent("a2", 0.9), cfg)
    out = analyze_text(graph, "This text is way too short.")
    assert out["decision"]["verdict"] == "uncertain"
    assert out["decision"]["uncertain_reason"] == "too_short"
    assert out["decision"]["percent_ai"] is None
    assert out["decision"]["percent_human"] is None


def test_disagreement_withholds_percentage() -> None:
    cfg = _test_cfg()
    _, ag, dec = decide(
        guard={"ok": True, "reason": None},
        agent1={"status": "ok", "p_ai": 0.90},
        agent2={"status": "ok", "p_ai": 0.10},
        cfg=cfg,
    )
    assert ag["status"] == "disagree"
    assert dec["verdict"] == "uncertain"
    assert dec["uncertain_reason"] == "agents_disagree"
    assert dec["percent_ai"] is None


def test_agent_failure_returns_uncertain() -> None:
    cfg = _test_cfg()
    graph = build_graph(_StubAgent("a1", 0.1), _StubAgent("a2", 0.1, fail=True), cfg)
    long_text = (
        "This is a genuinely long English paragraph with plenty of function words and varied "
        "sentence structure to pass the forty word minimum requirement for full analysis. "
        "It contains multiple sentences so the segmenter, language guard, and word counter all "
        "succeed cleanly without triggering the short-text guardrail."
    )
    out = analyze_text(graph, long_text)
    assert out["decision"]["verdict"] == "uncertain"
    assert out["decision"]["uncertain_reason"] == "agent_unavailable"
    assert out["decision"]["percent_ai"] is None


def test_valid_consensus_scores_sentences() -> None:
    cfg = _test_cfg()
    graph = build_graph(_StubAgent("a1", 0.9), _StubAgent("a2", 0.85), cfg)
    long_text = (
        "In contemporary society, artificial intelligence plays an increasingly important role. "
        "Furthermore, it is essential to evaluate both the benefits and the risks of automation. "
        "Consequently, organizations are adopting structured frameworks to ensure responsible use "
        "and long term sustainability across every sector of the modern global economy."
    )
    out = analyze_text(graph, long_text, include_sentences=True)
    assert out["decision"]["verdict"] == "ai_generated"
    assert out["decision"]["percent_ai"] > 65.0
    assert len(out["sentences"]) == 3
    assert all(s["label"] == "ai_leaning" for s in out["sentences"])
