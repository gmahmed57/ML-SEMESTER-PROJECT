"""Ordered stylometric feature schema and deterministic schema hash."""

from __future__ import annotations

import hashlib

FEATURE_SET_VERSION = "v1"

FEATURE_NAMES: tuple[str, ...] = (
    "sent_len_mean",
    "sent_len_std",
    "burstiness",
    "type_token_ratio",
    "root_ttr",
    "hapax_legomena_ratio",
    "avg_word_len",
    "comma_ratio",
    "semicolon_ratio",
    "colon_ratio",
    "exclamation_ratio",
    "question_ratio",
    "dash_ratio",
    "quote_ratio",
    "function_word_ratio",
    "uppercase_ratio",
    "digit_ratio",
    "flesch_reading_ease",
    "flesch_kincaid_grade",
    "word_count",
)

FEATURE_SCHEMA_SHA256: str = hashlib.sha256(
    "|".join(FEATURE_NAMES).encode("utf-8")
).hexdigest()
