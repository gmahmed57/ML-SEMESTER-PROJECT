"""Deterministic text normalization, tokenization, and hashing."""

from __future__ import annotations

import hashlib
import re
import unicodedata

_WORD_RE = re.compile(r"[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*")
_MULTI_SPACE_RE = re.compile(r"[ \t]+")
_MULTI_NEWLINE_RE = re.compile(r"\n{3,}")


def normalize_text(raw_text: str) -> str:
    """Normalize unicode, smart quotes, dashes, and excessive whitespace."""
    if not isinstance(raw_text, str):
        return ""
    text = unicodedata.normalize("NFKC", raw_text)
    text = (
        text.replace("\u2018", "'")
        .replace("\u2019", "'")
        .replace("\u201c", '"')
        .replace("\u201d", '"')
        .replace("\u2014", "-")
        .replace("\u2013", "-")
        .replace("\r\n", "\n")
        .replace("\r", "\n")
    )
    text = _MULTI_SPACE_RE.sub(" ", text)
    text = _MULTI_NEWLINE_RE.sub("\n\n", text)
    return text.strip()


def tokenize_words(text: str) -> list[str]:
    """Return word tokens for stylometric and length calculations."""
    return _WORD_RE.findall(text)


def count_words(text: str) -> int:
    return len(tokenize_words(text))


def text_sha256(normalized_text: str) -> str:
    return hashlib.sha256(normalized_text.lower().encode("utf-8")).hexdigest()
