"""Pydantic v2 request and response schemas for VeriText FastAPI backend."""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field


class AnalyzeTextRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=150000)
    include_sentences: bool = True
    save_to_history: bool = False


class SentenceHighlight(BaseModel):
    index: int
    text: str
    start_char: int
    end_char: int
    ai_probability: float
    label: str
    reason_codes: list[str]
    reasons: list[dict[str, Any]]


class AgentBreakdown(BaseModel):
    status: str
    algorithm: str
    p_ai_raw: float | None = None
    p_ai: float | None = None
    reasons: list[dict[str, Any]] = Field(default_factory=list)
    latency_ms: float = 0.0
    error: str | None = None


class AnalyzeResponse(BaseModel):
    request_id: str
    verdict: str
    uncertain_reason: str | None = None
    p_ai: float | None = None
    p_human: float | None = None
    percent_ai: float | None = None
    percent_human: float | None = None
    agreement_status: str
    agreement_delta: float | None = None
    n_words: int
    n_chars: int
    agents: dict[str, AgentBreakdown]
    sentences: list[SentenceHighlight] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)
    total_latency_ms: float
    disclaimer: str


class HealthResponse(BaseModel):
    status: str
    version: str
    ready: bool


class HistoryItem(BaseModel):
    request_id: str
    doc_sha256: str
    preview: str
    n_words: int
    verdict: str
    percent_ai: float | None
    created_at_utc: str
