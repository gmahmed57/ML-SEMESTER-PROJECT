"""Sentence segmentation with verified exact character offsets."""

from __future__ import annotations

import re
from dataclasses import dataclass

import pysbd

from text_core.normalize import count_words

_SEGMENTER = pysbd.Segmenter(language="en", clean=False)
_FALLBACK_SPLIT_RE = re.compile(r"(?<=[.!?])\s+|\n+")


@dataclass(frozen=True)
class SentenceSpan:
    """A single sentence with exact character offsets into the normalized document."""

    index: int
    text: str
    start_char: int
    end_char: int
    n_words: int


def segment_sentences(normalized_text: str) -> list[SentenceSpan]:
    """Segment text into sentences, guaranteeing normalized_text[start:end] == span.text."""
    if not normalized_text:
        return []

    raw_sents = _SEGMENTER.segment(normalized_text)
    spans: list[SentenceSpan] = []
    cursor = 0

    for raw in raw_sents:
        piece = raw.strip()
        if not piece:
            continue
        idx = normalized_text.find(piece, cursor)
        if idx == -1:
            # Fallback: find in remaining text or fall back to regex splitting
            return _fallback_segment(normalized_text)
        start = idx
        end = idx + len(piece)
        spans.append(
            SentenceSpan(
                index=len(spans),
                text=piece,
                start_char=start,
                end_char=end,
                n_words=count_words(piece),
            )
        )
        cursor = end

    return spans


def _fallback_segment(normalized_text: str) -> list[SentenceSpan]:
    spans: list[SentenceSpan] = []
    start = 0
    for match in _FALLBACK_SPLIT_RE.finditer(normalized_text):
        seg = normalized_text[start : match.start()].strip()
        if seg:
            s_idx = normalized_text.index(seg, start)
            spans.append(
                SentenceSpan(
                    index=len(spans),
                    text=seg,
                    start_char=s_idx,
                    end_char=s_idx + len(seg),
                    n_words=count_words(seg),
                )
            )
        start = match.end()
    tail = normalized_text[start:].strip()
    if tail:
        s_idx = normalized_text.index(tail, start)
        spans.append(
            SentenceSpan(
                index=len(spans),
                text=tail,
                start_char=s_idx,
                end_char=s_idx + len(tail),
                n_words=count_words(tail),
            )
        )
    return spans
