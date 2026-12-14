"""Unit tests for standalone Agent 1 and Agent 2 wrappers (Phase 3-4)."""

from __future__ import annotations

from pathlib import Path

import pytest

from agents.agent1_stylometric.agent import StylometricAgent
from agents.agent2_ngram.agent import NGramAgent


def test_agent1_stylometric_loads_and_scores() -> None:
    if not (Path("agents/agent1_stylometric/model.joblib")).exists():
        pytest.skip("Agent 1 model.joblib not present.")
    agent = StylometricAgent()
    out = agent.predict(
        "In contemporary society, technology plays an increasingly pivotal role in shaping "
        "communication, education, and economic productivity across diverse global communities."
    )
    assert out.status == "ok"
    assert out.p_ai is not None
    assert 0.0 < out.p_ai < 1.0
    assert out.latency_ms >= 0.0

    err = agent.predict("   ")
    assert err.status == "error"
    assert err.p_ai is None


def test_agent2_ngram_loads_and_scores() -> None:
    if not (Path("agents/agent2_ngram/model.joblib")).exists():
        pytest.skip("Agent 2 model.joblib not present.")
    agent = NGramAgent()
    out = agent.predict(
        "It is important to note that artificial intelligence has transformed numerous industries. "
        "Furthermore, these advancements offer both opportunities and challenges for society."
    )
    assert out.status == "ok"
    assert out.p_ai is not None
    assert 0.0 < out.p_ai < 1.0
    assert out.latency_ms >= 0.0
