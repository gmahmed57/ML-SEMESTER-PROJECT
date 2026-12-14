"""Deterministic human-readable reason codes for stylometric & n-gram attribution."""

from __future__ import annotations

from text_core.features.stylometry import extract_features

REASON_CATALOG: dict[str, str] = {
    "LOW_BURSTINESS": "Sentence lengths are unusually uniform across the passage.",
    "NATURAL_CADENCE": "Sentence lengths vary naturally (burstiness matches human baseline).",
    "LOW_LEXICAL_DIVERSITY": "Lower unique-word density relative to passage length.",
    "HIGH_LEXICAL_DIVERSITY": "Strong lexical variety and unique-word usage.",
    "UNIFORM_READABILITY": "Syntactic complexity matches formulaic essay baselines.",
    "FORMULAIC_NGRAMS": "Contains high-weight phrases associated with machine-generated text.",
    "HUMAN_NGRAM_CUES": "Phrasing patterns align more closely with human-authored text.",
}


def explain_stylometric_signals(
    text: str,
    human_baseline: dict[str, dict[str, float]] | None = None,
) -> list[dict[str, str | float]]:
    """Return top stylometric reason codes based on z-score deviations from human baseline."""
    feats = extract_features(text)
    signals: list[dict[str, str | float]] = []

    if human_baseline:
        burst_mean = human_baseline.get("burstiness", {}).get("mean", -0.5)
        burst_std = max(human_baseline.get("burstiness", {}).get("std", 0.2), 1e-3)
        z_burst = (feats["burstiness"] - burst_mean) / burst_std
        if z_burst < -0.5:
            signals.append({"code": "LOW_BURSTINESS", "message": REASON_CATALOG["LOW_BURSTINESS"]})
        elif z_burst > 0.5:
            signals.append(
                {"code": "NATURAL_CADENCE", "message": REASON_CATALOG["NATURAL_CADENCE"]}
            )

        ttr_mean = human_baseline.get("root_ttr", {}).get("mean", 7.0)
        ttr_std = max(human_baseline.get("root_ttr", {}).get("std", 1.5), 1e-3)
        z_ttr = (feats["root_ttr"] - ttr_mean) / ttr_std
        if z_ttr < -0.5:
            signals.append(
                {
                    "code": "LOW_LEXICAL_DIVERSITY",
                    "message": REASON_CATALOG["LOW_LEXICAL_DIVERSITY"],
                }
            )
        elif z_ttr > 0.5:
            signals.append(
                {
                    "code": "HIGH_LEXICAL_DIVERSITY",
                    "message": REASON_CATALOG["HIGH_LEXICAL_DIVERSITY"],
                }
            )
    else:
        if feats["burstiness"] < -0.55:
            signals.append({"code": "LOW_BURSTINESS", "message": REASON_CATALOG["LOW_BURSTINESS"]})
        if feats["root_ttr"] > 7.5:
            signals.append(
                {
                    "code": "HIGH_LEXICAL_DIVERSITY",
                    "message": REASON_CATALOG["HIGH_LEXICAL_DIVERSITY"],
                }
            )

    return signals[:3]
