"""Deterministic, config-driven decision engine (IR-7 compliant)."""

from __future__ import annotations

import math
from collections.abc import Mapping
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import yaml


class ConfigNotFrozenError(RuntimeError):
    """Raised if decision_engine.yaml is unfrozen or contains null parameters."""


@dataclass(frozen=True)
class CoordinatorConfig:
    frozen: bool
    min_words: int
    max_chars: int
    lang_guard_enabled: bool
    min_function_word_ratio: float
    intercept: float
    weight_agent1: float
    weight_agent2: float
    prob_clip: float
    threshold_ai: float
    threshold_human: float
    partial_delta: float
    strong_delta: float
    allow_single_agent: bool
    sentence_ai_leaning: float
    sentence_human_leaning: float
    max_explained_sentences: int

    @classmethod
    def from_yaml(
        cls,
        path: Path = Path("configs/decision_engine.yaml"),
        require_frozen: bool = True,
    ) -> CoordinatorConfig:
        raw = yaml.safe_load(path.read_text(encoding="utf-8"))
        frozen = bool(raw.get("frozen", False))
        if require_frozen and not frozen:
            raise ConfigNotFrozenError(
                f"Config {path} is not frozen (frozen=false). Run fit_coordinator first."
            )

        lg = raw["language_guard"]
        fu = raw["fusion"]
        th = raw["thresholds"]
        dis = raw["disagreement"]
        sent = raw["sentence"]

        required_fields = [
            lg["min_function_word_ratio"],
            fu["intercept"],
            fu["weight_agent1"],
            fu["weight_agent2"],
            th["ai"],
            th["human"],
            dis["partial_delta"],
            dis["strong_delta"],
            sent["ai_leaning"],
            sent["human_leaning"],
        ]
        if require_frozen and any(v is None for v in required_fields):
            raise ConfigNotFrozenError(f"Config {path} contains unfitted null parameters.")

        return cls(
            frozen=frozen,
            min_words=int(raw["min_words"]),
            max_chars=int(raw["max_chars"]),
            lang_guard_enabled=bool(lg["enabled"]),
            min_function_word_ratio=float(lg["min_function_word_ratio"] or 0.0),
            intercept=float(fu["intercept"] or 0.0),
            weight_agent1=float(fu["weight_agent1"] or 0.5),
            weight_agent2=float(fu["weight_agent2"] or 0.5),
            prob_clip=float(fu["prob_clip"]),
            threshold_ai=float(th["ai"] or 0.65),
            threshold_human=float(th["human"] or 0.35),
            partial_delta=float(dis["partial_delta"] or 0.2),
            strong_delta=float(dis["strong_delta"] or 0.45),
            allow_single_agent=bool(raw["allow_single_agent"]),
            sentence_ai_leaning=float(sent["ai_leaning"] or 0.65),
            sentence_human_leaning=float(sent["human_leaning"] or 0.35),
            max_explained_sentences=int(sent["max_explained_sentences"]),
        )


def _logit(p: float, clip: float) -> float:
    pc = min(max(p, clip), 1.0 - clip)
    return math.log(pc / (1.0 - pc))


def _sigmoid(z: float) -> float:
    if z >= 0:
        return 1.0 / (1.0 + math.exp(-z))
    ez = math.exp(z)
    return ez / (1.0 + ez)


def fuse_probabilities(
    p1: float,
    p2: float,
    cfg: CoordinatorConfig,
) -> dict[str, float]:
    l1 = _logit(p1, cfg.prob_clip)
    l2 = _logit(p2, cfg.prob_clip)
    z = cfg.intercept + (cfg.weight_agent1 * l1) + (cfg.weight_agent2 * l2)
    p_ai = round(_sigmoid(z), 6)
    return {
        "p_ai": p_ai,
        "logit": round(z, 6),
        "w1": cfg.weight_agent1,
        "w2": cfg.weight_agent2,
        "b": cfg.intercept,
    }


def decide(
    *,
    guard: Mapping[str, Any],
    agent1: Mapping[str, Any] | None,
    agent2: Mapping[str, Any] | None,
    cfg: CoordinatorConfig,
) -> tuple[dict[str, Any], dict[str, Any], dict[str, Any]]:
    """Pure deterministic decision engine returning (fusion, agreement, decision)."""
    reason = guard.get("reason")
    if reason == "too_short":
        return (
            {},
            {"status": "n/a", "delta": None},
            {
                "verdict": "uncertain",
                "uncertain_reason": "too_short",
                "p_ai": None,
                "p_human": None,
                "percent_ai": None,
                "percent_human": None,
            },
        )
    if reason == "unsupported_language":
        return (
            {},
            {"status": "n/a", "delta": None},
            {
                "verdict": "uncertain",
                "uncertain_reason": "unsupported_language",
                "p_ai": None,
                "p_human": None,
                "percent_ai": None,
                "percent_human": None,
            },
        )

    a1_ok = bool(agent1 and agent1.get("status") == "ok" and agent1.get("p_ai") is not None)
    a2_ok = bool(agent2 and agent2.get("status") == "ok" and agent2.get("p_ai") is not None)
    if not a1_ok or not a2_ok:
        return (
            {},
            {"status": "n/a", "delta": None},
            {
                "verdict": "uncertain",
                "uncertain_reason": "agent_unavailable",
                "p_ai": None,
                "p_human": None,
                "percent_ai": None,
                "percent_human": None,
            },
        )

    assert agent1 is not None and agent2 is not None
    p1 = float(agent1["p_ai"])
    p2 = float(agent2["p_ai"])
    delta = round(abs(p1 - p2), 6)

    if delta < cfg.partial_delta:
        ag_status = "agree"
    elif delta < cfg.strong_delta:
        ag_status = "partial"
    else:
        ag_status = "disagree"

    agreement = {"status": ag_status, "delta": delta}
    fusion = fuse_probabilities(p1, p2, cfg)
    p_ai = float(fusion["p_ai"])

    if ag_status == "disagree":
        return (
            fusion,
            agreement,
            {
                "verdict": "uncertain",
                "uncertain_reason": "agents_disagree",
                "p_ai": None,
                "p_human": None,
                "percent_ai": None,
                "percent_human": None,
            },
        )

    pct_ai = round(100.0 * p_ai, 1)
    pct_hu = round(100.0 - pct_ai, 1)
    p_hu = round(1.0 - p_ai, 6)

    if p_ai >= cfg.threshold_ai:
        verdict = "ai_generated"
        u_reason = None
    elif p_ai <= cfg.threshold_human:
        verdict = "human_written"
        u_reason = None
    else:
        verdict = "uncertain"
        u_reason = "borderline"

    return (
        fusion,
        agreement,
        {
            "verdict": verdict,
            "uncertain_reason": u_reason,
            "p_ai": p_ai,
            "p_human": p_hu,
            "percent_ai": pct_ai,
            "percent_human": pct_hu,
        },
    )
