"""Typed state schema for the VeriText LangGraph workflow."""

from __future__ import annotations

import operator
from typing import Annotated, Any, Literal, TypedDict


class AgentResult(TypedDict, total=False):
    status: Literal["ok", "error", "skipped"]
    algorithm: str
    p_ai_raw: float | None
    p_ai: float | None
    reasons: list[dict[str, Any]]
    latency_ms: float
    error: str | None


class DetectionState(TypedDict, total=False):
    request_id: str
    raw_text: str
    include_sentences: bool
    text: str
    n_chars: int
    n_words: int
    spans: list[dict[str, Any]]
    guard: dict[str, Any]
    agent1: AgentResult
    agent2: AgentResult
    fusion: dict[str, Any]
    agreement: dict[str, Any]
    decision: dict[str, Any]
    sentences: list[dict[str, Any]]
    warnings: Annotated[list[str], operator.add]
    trace: Annotated[list[dict[str, Any]], operator.add]
