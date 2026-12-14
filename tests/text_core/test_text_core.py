"""Unit and property tests for text_core shared package (Phase 1)."""

from __future__ import annotations

import pandas as pd
import pytest
from hypothesis import given
from hypothesis import strategies as st

from text_core.calibration import ProbabilityCalibrator, expected_calibration_error
from text_core.dedup import deduplicate_and_cluster
from text_core.features.schema import FEATURE_NAMES
from text_core.features.stylometry import extract_feature_vector, extract_features_batch
from text_core.fitguard import FitGuard, PartitionLeakageError
from text_core.normalize import count_words, normalize_text
from text_core.segment import segment_sentences
from text_core.splits import assign_five_way_group_splits, verify_no_group_leakage


def test_normalize_and_word_count() -> None:
    raw = "  Hello\u2019s   \u201cworld\u201d \u2014  test.\r\n\r\n\r\nNext!  "
    norm = normalize_text(raw)
    assert "\u2019" not in norm
    assert "\u201c" not in norm
    assert "\u2014" not in norm
    assert count_words(norm) == 4


@given(st.text(min_size=0, max_size=400))
def test_segment_offsets_always_slice_exact_text(raw: str) -> None:
    norm = normalize_text(raw)
    spans = segment_sentences(norm)
    for sp in spans:
        assert norm[sp.start_char : sp.end_char] == sp.text
        if sp.index > 0:
            assert sp.start_char >= spans[sp.index - 1].end_char


def test_stylometry_deterministic_and_batch_parity() -> None:
    texts = [
        "This is a sample sentence. Here is another longer sentence with variety!",
        "",
        "Short.",
    ]
    batch = extract_features_batch(texts)
    assert batch.shape == (3, len(FEATURE_NAMES))
    for i, t in enumerate(texts):
        single = extract_feature_vector(t)
        assert (batch[i] == single).all()


def test_dedup_and_five_way_splits_no_leakage() -> None:
    rows = []
    for g in range(30):
        for j in range(3):
            rows.append(
                {
                    "text": f"Essay number {j} on topic {g}. Writing unique content {g * 10 + j}.",
                    "group_id": f"grp_{g}",
                    "label": g % 2,
                }
            )
    df = pd.DataFrame(rows)
    kept, hashes, clusters = deduplicate_and_cluster(df["text"].tolist())
    assert len(kept) == len(df)
    df["doc_sha256"] = hashes
    df["near_dup_cluster"] = clusters

    split_df = assign_five_way_group_splits(df, group_col="group_id", min_docs_per_class=1)
    verify_no_group_leakage(split_df)
    assert set(split_df["partition"].unique()) == {"train", "val", "cal", "fuse", "test"}


def test_fitguard_blocks_forbidden_partition() -> None:
    fg = FitGuard("train", ["doc1", "doc2", "doc3"])
    h = fg.check_and_record("scaler", ["doc1", "doc2"])
    assert len(h) == 64
    with pytest.raises(PartitionLeakageError):
        fg.check_and_record("scaler", ["doc1", "doc_from_test"])


def test_calibrator_and_ece() -> None:
    import numpy as np

    y = np.array([0, 0, 0, 0, 1, 1, 1, 1])
    raw = np.array([0.1, 0.2, 0.3, 0.4, 0.6, 0.7, 0.8, 0.9])
    cal = ProbabilityCalibrator("sigmoid").fit(raw, y)
    out = cal.transform(raw)
    assert ((out > 0.0) & (out < 1.0)).all()
    assert 0.0 <= expected_calibration_error(y, out) <= 1.0
