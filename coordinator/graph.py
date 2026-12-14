"""Compiled LangGraph StateGraph and plain-Python parity runner."""

from __future__ import annotations

import uuid
from typing import Any

from langgraph.graph import END, START, StateGraph

from coordinator.decision_engine import CoordinatorConfig
from coordinator.nodes import (
    assemble_response,
    ingest_normalize,
    make_agent_node,
    make_decision_engine,
    make_fuse,
    make_guards,
    make_sentence_scoring,
)
from coordinator.state import DetectionState
from text_core.agent_base import BaseAgent


def route_after_guards(state: DetectionState) -> list[str] | str:
    if state.get("guard", {}).get("ok", False):
        return ["agent1_stylometric", "agent2_ngram"]
    return "decision_engine"


def route_after_decision(state: DetectionState) -> str:
    include = bool(state.get("include_sentences", True))
    has_score = state.get("decision", {}).get("p_ai") is not None
    if include and has_score:
        return "sentence_scoring"
    return "assemble_response"


def build_graph(
    agent1: BaseAgent | None,
    agent2: BaseAgent | None,
    cfg: CoordinatorConfig,
) -> Any:
    """Compile the VeriText LangGraph StateGraph once at startup."""
    g = StateGraph(DetectionState)
    g.add_node("ingest_normalize", ingest_normalize)
    g.add_node("guards", make_guards(cfg))
    g.add_node("agent1_stylometric", make_agent_node("agent1", agent1))
    g.add_node("agent2_ngram", make_agent_node("agent2", agent2))
    g.add_node("fuse", make_fuse(cfg))
    g.add_node("decision_engine", make_decision_engine(cfg))
    g.add_node("sentence_scoring", make_sentence_scoring(agent1, agent2, cfg))
    g.add_node("assemble_response", assemble_response)

    g.add_edge(START, "ingest_normalize")
    g.add_edge("ingest_normalize", "guards")
    g.add_conditional_edges("guards", route_after_guards)
    g.add_edge(["agent1_stylometric", "agent2_ngram"], "fuse")
    g.add_edge("fuse", "decision_engine")
    g.add_conditional_edges("decision_engine", route_after_decision)
    g.add_edge("sentence_scoring", "assemble_response")
    g.add_edge("assemble_response", END)
    return g.compile()


def analyze_text(
    compiled_graph: Any,
    raw_text: str,
    include_sentences: bool = True,
    request_id: str | None = None,
) -> DetectionState:
    initial: DetectionState = {
        "request_id": request_id or str(uuid.uuid4()),
        "raw_text": raw_text,
        "include_sentences": include_sentences,
        "warnings": [],
        "trace": [],
    }
    return compiled_graph.invoke(initial)
