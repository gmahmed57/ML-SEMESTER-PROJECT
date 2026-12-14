"""LangGraph node implementations for the VeriText multi-agent coordinator."""

from __future__ import annotations

import time
from dataclasses import asdict
from typing import Any

from coordinator.decision_engine import CoordinatorConfig, decide
from coordinator.sentence_scorer import score_sentences
from coordinator.state import DetectionState
from text_core.agent_base import BaseAgent
from text_core.lexicon import FUNCTION_WORDS
from text_core.normalize import count_words, normalize_text, tokenize_words
from text_core.segment import segment_sentences


def ingest_normalize(state: DetectionState) -> dict[str, Any]:
    t0 = time.perf_counter()
    norm = normalize_text(state.get("raw_text", ""))
    words = tokenize_words(norm)
    spans = [asdict(sp) for sp in segment_sentences(norm)]
    ms = round((time.perf_counter() - t0) * 1000.0, 3)
    return {
        "text": norm,
        "n_chars": len(norm),
        "n_words": len(words),
        "spans": spans,
        "trace": [{"node": "ingest_normalize", "ms": ms}],
    }


def make_guards(cfg: CoordinatorConfig):
    def guards(state: DetectionState) -> dict[str, Any]:
        t0 = time.perf_counter()
        text = state.get("text", "")
        n_words = int(state.get("n_words", 0))
        flags: list[str] = []
        warnings: list[str] = []

        if n_words < cfg.min_words:
            ms = round((time.perf_counter() - t0) * 1000.0, 3)
            return {
                "guard": {"ok": False, "reason": "too_short", "flags": ["too_short"]},
                "warnings": ["Input has fewer than 40 words; result withheld."],
                "trace": [{"node": "guards", "ms": ms}],
            }

        if cfg.lang_guard_enabled:
            tokens = [w.lower() for w in tokenize_words(text)]
            fw_ratio = sum(1 for w in tokens if w in FUNCTION_WORDS) / max(len(tokens), 1)
            if fw_ratio < cfg.min_function_word_ratio:
                ms = round((time.perf_counter() - t0) * 1000.0, 3)
                return {
                    "guard": {
                        "ok": False,
                        "reason": "unsupported_language",
                        "flags": ["unsupported_language"],
                    },
                    "warnings": ["Text does not match English prose baseline."],
                    "trace": [{"node": "guards", "ms": ms}],
                }

        if n_words > 1500:
            flags.append("long_document")
            warnings.append("Document exceeds typical training essay length.")

        ms = round((time.perf_counter() - t0) * 1000.0, 3)
        return {
            "guard": {"ok": True, "reason": None, "flags": flags},
            "warnings": warnings,
            "trace": [{"node": "guards", "ms": ms}],
        }

    return guards


def make_agent_node(key: str, agent: BaseAgent | None):
    def run_agent(state: DetectionState) -> dict[str, Any]:
        t0 = time.perf_counter()
        if agent is None:
            ms = round((time.perf_counter() - t0) * 1000.0, 3)
            return {
                key: {
                    "status": "error",
                    "algorithm": "unavailable",
                    "p_ai_raw": None,
                    "p_ai": None,
                    "reasons": [],
                    "latency_ms": ms,
                    "error": "Agent not loaded",
                },
                "trace": [{"node": key, "ms": ms}],
            }
        out = agent.predict(state.get("text", ""))
        ms = round((time.perf_counter() - t0) * 1000.0, 3)
        return {
            key: asdict(out),
            "trace": [{"node": key, "ms": ms}],
        }

    return run_agent


def make_fuse(cfg: CoordinatorConfig):
    def fuse(state: DetectionState) -> dict[str, Any]:
        t0 = time.perf_counter()
        fusion, agreement, decision = decide(
            guard=state.get("guard", {"ok": True}),
            agent1=state.get("agent1"),
            agent2=state.get("agent2"),
            cfg=cfg,
        )
        ms = round((time.perf_counter() - t0) * 1000.0, 3)
        return {
            "fusion": fusion,
            "agreement": agreement,
            "decision": decision,
            "trace": [{"node": "fuse", "ms": ms}],
        }

    return fuse


def make_decision_engine(cfg: CoordinatorConfig):
    def decision_engine(state: DetectionState) -> dict[str, Any]:
        t0 = time.perf_counter()
        # If skipped agents (e.g. too_short), decision hasn't been computed yet.
        if not state.get("decision"):
            fusion, agreement, decision = decide(
                guard=state.get("guard", {"ok": False}),
                agent1=state.get("agent1"),
                agent2=state.get("agent2"),
                cfg=cfg,
            )
            ms = round((time.perf_counter() - t0) * 1000.0, 3)
            return {
                "fusion": fusion,
                "agreement": agreement,
                "decision": decision,
                "trace": [{"node": "decision_engine", "ms": ms}],
            }
        ms = round((time.perf_counter() - t0) * 1000.0, 3)
        return {"trace": [{"node": "decision_engine", "ms": ms}]}

    return decision_engine


def make_sentence_scoring(
    agent1: BaseAgent | None,
    agent2: BaseAgent | None,
    cfg: CoordinatorConfig,
):
    def sentence_scoring(state: DetectionState) -> dict[str, Any]:
        t0 = time.perf_counter()
        doc_p = state.get("decision", {}).get("p_ai")
        if doc_p is None:
            doc_p = state.get("fusion", {}).get("p_ai", 0.5)
        if agent1 is None or agent2 is None:
            ms = round((time.perf_counter() - t0) * 1000.0, 3)
            return {"sentences": [], "trace": [{"node": "sentence_scoring", "ms": ms}]}
        sents = score_sentences(
            spans=state.get("spans", []),
            doc_p_ai=float(doc_p),
            agent1=agent1,
            agent2=agent2,
            cfg=cfg,
        )
        ms = round((time.perf_counter() - t0) * 1000.0, 3)
        return {"sentences": sents, "trace": [{"node": "sentence_scoring", "ms": ms}]}

    return sentence_scoring


def assemble_response(state: DetectionState) -> dict[str, Any]:
    return {
        "n_words": state.get("n_words", count_words(state.get("text", ""))),
        "trace": [{"node": "assemble_response", "ms": 0.0}],
    }
