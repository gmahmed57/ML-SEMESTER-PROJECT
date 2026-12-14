"""Sliding-window sentence-level attribution and highlighting scorer."""

from __future__ import annotations

from typing import Any

from coordinator.decision_engine import CoordinatorConfig, fuse_probabilities
from text_core.agent_base import BaseAgent
from text_core.explain import explain_stylometric_signals


def score_sentences(
    *,
    spans: list[dict[str, Any]],
    doc_p_ai: float,
    agent1: BaseAgent,
    agent2: BaseAgent,
    cfg: CoordinatorConfig,
    alpha: float = 0.75,
) -> list[dict[str, Any]]:
    """Score sentences using a 3-sentence contextual window blended with doc prior."""
    if not spans:
        return []

    max_sents = min(len(spans), cfg.max_explained_sentences)
    results: list[dict[str, Any]] = []
    human_base = getattr(agent1, "human_baseline", None)

    for i in range(max_sents):
        lo = max(0, i - 1)
        hi = min(len(spans), i + 2)
        window_text = " ".join(str(spans[j]["text"]) for j in range(lo, hi))

        out1 = agent1.predict(window_text)
        out2 = agent2.predict(window_text)
        if (
            out1.status == "ok"
            and out2.status == "ok"
            and out1.p_ai is not None
            and out2.p_ai is not None
        ):
            fused = fuse_probabilities(out1.p_ai, out2.p_ai, cfg)["p_ai"]
            p_sent = round((alpha * fused) + ((1.0 - alpha) * doc_p_ai), 6)
        else:
            p_sent = round(doc_p_ai, 6)

        if p_sent >= cfg.sentence_ai_leaning:
            label = "ai_strong"
        elif p_sent >= 0.50:
            label = "ai_moderate"
        elif p_sent <= cfg.sentence_human_leaning:
            label = "human_leaning"
        else:
            label = "neutral"

        reasons = explain_stylometric_signals(window_text, human_base) if label != "neutral" else []
        if out2.status == "ok" and out2.reasons and label in {"ai_strong", "ai_moderate"}:
            for r in out2.reasons:
                if r.get("code") == "FORMULAIC_NGRAMS":
                    reasons.append(r)
                    break

        results.append(
            {
                "index": spans[i]["index"],
                "text": spans[i]["text"],
                "start_char": spans[i]["start_char"],
                "end_char": spans[i]["end_char"],
                "ai_probability": p_sent,
                "label": label,
                "reason_codes": [r["code"] for r in reasons[:2]],
                "reasons": reasons[:2],
            }
        )

    return results
