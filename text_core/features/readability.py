"""Deterministic syllable counter and Flesch readability indices."""

from __future__ import annotations

import re

_VOWEL_GROUP_RE = re.compile(r"[aeiouy]+")


def count_syllables(word: str) -> int:
    w = word.lower().strip("'")
    if not w:
        return 0
    if len(w) <= 3:
        return 1
    w = re.sub(r"(?:[^laeiouy]es|ed|[^laeiouy]e)$", "", w)
    w = re.sub(r"^y", "", w)
    groups = _VOWEL_GROUP_RE.findall(w)
    return max(1, len(groups))


def flesch_scores(words: list[str], n_sentences: int) -> tuple[float, float]:
    """Return (flesch_reading_ease, flesch_kincaid_grade)."""
    n_words = len(words)
    if n_words == 0 or n_sentences <= 0:
        return 0.0, 0.0
    total_syllables = sum(count_syllables(w) for w in words)
    wps = n_words / n_sentences
    spw = total_syllables / n_words
    fre = 206.835 - (1.015 * wps) - (84.6 * spw)
    fkg = (0.39 * wps) + (11.8 * spw) - 15.59
    return round(fre, 4), round(fkg, 4)
