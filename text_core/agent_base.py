"""Base agent interface and standardized output dataclass."""

from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Any


@dataclass(frozen=True)
class AgentOutput:
    status: str  # "ok" | "error" | "skipped"
    algorithm: str
    p_ai_raw: float | None
    p_ai: float | None
    reasons: list[dict[str, Any]] = field(default_factory=list)
    latency_ms: float = 0.0
    error: str | None = None


class BaseAgent(ABC):
    @abstractmethod
    def predict(self, text: str) -> AgentOutput:
        """Score a normalized text and return an AgentOutput."""
