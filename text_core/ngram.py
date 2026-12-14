"""Reproducible word + character n-gram TF-IDF FeatureUnion factory for Agent 2."""

from __future__ import annotations

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.pipeline import FeatureUnion

PREPROCESSING_VERSION = "v1"


def build_ngram_vectorizer(
    word_ngram_range: tuple[int, int] = (1, 3),
    word_min_df: int = 3,
    word_max_features: int = 30_000,
    char_ngram_range: tuple[int, int] = (3, 5),
    char_min_df: int = 5,
    char_max_features: int = 30_000,
) -> FeatureUnion:
    """Return a FeatureUnion combining word and character-wb TF-IDF vectorizers."""
    word_vec = TfidfVectorizer(
        analyzer="word",
        ngram_range=word_ngram_range,
        min_df=word_min_df,
        max_features=word_max_features,
        sublinear_tf=True,
        lowercase=True,
        dtype=np.float32,
    )
    char_vec = TfidfVectorizer(
        analyzer="char_wb",
        ngram_range=char_ngram_range,
        min_df=char_min_df,
        max_features=char_max_features,
        sublinear_tf=True,
        lowercase=True,
        dtype=np.float32,
    )
    return FeatureUnion([("word_tfidf", word_vec), ("char_tfidf", char_vec)])
