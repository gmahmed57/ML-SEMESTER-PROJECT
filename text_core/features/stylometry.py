"""Deterministic stylometric & structural feature extractor for Agent 1."""

from __future__ import annotations

import math
from collections import Counter
from collections.abc import Sequence

import numpy as np

from text_core.features.readability import flesch_scores
from text_core.features.schema import FEATURE_NAMES
from text_core.lexicon import FUNCTION_WORDS
from text_core.normalize import normalize_text, tokenize_words
from text_core.segment import segment_sentences


def extract_features(raw_text: str) -> dict[str, float]:
    """Extract the 20 ordered stylometric features from raw or normalized text."""
    text = normalize_text(raw_text)
    if not text:
        return {name: 0.0 for name in FEATURE_NAMES}

    words = tokenize_words(text)
    n_words = len(words)
    if n_words == 0:
        return {name: 0.0 for name in FEATURE_NAMES}

    spans = segment_sentences(text)
    sent_lens = [s.n_words for s in spans if s.n_words > 0] or [n_words]
    n_sents = len(sent_lens)

    sent_mean = sum(sent_lens) / n_sents
    sent_var = sum((x - sent_mean) ** 2 for x in sent_lens) / n_sents
    sent_std = math.sqrt(sent_var)
    burstiness = (sent_std - sent_mean) / (sent_std + sent_mean + 1e-9)

    lower_words = [w.lower() for w in words]
    counts = Counter(lower_words)
    vocab_size = len(counts)
    ttr = vocab_size / n_words
    root_ttr = vocab_size / math.sqrt(n_words)
    hapax = sum(1 for c in counts.values() if c == 1) / n_words

    avg_word_len = sum(len(w) for w in words) / n_words
    func_ratio = sum(1 for w in lower_words if w in FUNCTION_WORDS) / n_words

    per_100 = 100.0 / n_words
    n_chars = len(text)
    upper_ratio = sum(1 for ch in text if ch.isupper()) / n_chars if n_chars > 0 else 0.0
    digit_ratio = sum(1 for ch in text if ch.isdigit()) / n_chars if n_chars > 0 else 0.0

    fre, fkg = flesch_scores(words, n_sents)

    return {
        "sent_len_mean": round(sent_mean, 6),
        "sent_len_std": round(sent_std, 6),
        "burstiness": round(burstiness, 6),
        "type_token_ratio": round(ttr, 6),
        "root_ttr": round(root_ttr, 6),
        "hapax_legomena_ratio": round(hapax, 6),
        "avg_word_len": round(avg_word_len, 6),
        "comma_ratio": round(text.count(",") * per_100, 6),
        "semicolon_ratio": round(text.count(";") * per_100, 6),
        "colon_ratio": round(text.count(":") * per_100, 6),
        "exclamation_ratio": round(text.count("!") * per_100, 6),
        "question_ratio": round(text.count("?") * per_100, 6),
        "dash_ratio": round(text.count("-") * per_100, 6),
        "quote_ratio": round((text.count('"') + text.count("'")) * per_100, 6),
        "function_word_ratio": round(func_ratio, 6),
        "uppercase_ratio": round(upper_ratio, 6),
        "digit_ratio": round(digit_ratio, 6),
        "flesch_reading_ease": fre,
        "flesch_kincaid_grade": fkg,
        "word_count": float(n_words),
    }


def extract_feature_vector(raw_text: str) -> np.ndarray:
    feats = extract_features(raw_text)
    return np.array([feats[name] for name in FEATURE_NAMES], dtype=np.float32)


def extract_features_batch(texts: Sequence[str]) -> np.ndarray:
    mat = np.zeros((len(texts), len(FEATURE_NAMES)), dtype=np.float32)
    for i, t in enumerate(texts):
        mat[i] = extract_feature_vector(t)
    return mat
