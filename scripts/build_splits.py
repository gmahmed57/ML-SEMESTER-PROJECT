"""Build deduplicated, overlap-free, 5-way group-disjoint splits for Dataset 1 and Dataset 2."""

from __future__ import annotations

import json
from datetime import UTC, datetime
from pathlib import Path

import pandas as pd

from scripts.audit_labels import load_dataset1_raw, load_dataset2_raw
from text_core.dedup import deduplicate_and_cluster
from text_core.normalize import count_words, normalize_text
from text_core.splits import assign_five_way_group_splits, verify_no_group_leakage

SEED = 42
MIN_WORDS = 40
MAX_WORDS = 5000


def _prepare_one(name: str, df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    df["text_norm"] = df["text"].map(normalize_text)
    df["word_count"] = df["text_norm"].map(count_words)
    before = len(df)
    df = df[(df["word_count"] >= MIN_WORDS) & (df["word_count"] <= MAX_WORDS)].reset_index(
        drop=True
    )
    print(f"[{name}] Length filter ({MIN_WORDS}..{MAX_WORDS} words): {before} -> {len(df)}")

    kept_idx, hashes, clusters = deduplicate_and_cluster(
        df["text_norm"].tolist(), jaccard_threshold=0.85, num_perm=32
    )
    out = df.iloc[kept_idx].copy().reset_index(drop=True)
    out["doc_sha256"] = hashes
    out["near_dup_cluster"] = clusters
    out["doc_id"] = [f"{name}_{h[:16]}" for h in hashes]
    # Combine original group_key with near_dup_cluster so neither same prompt nor near-dups split
    out["group_id"] = out["group_key"].astype(str) + "__" + out["near_dup_cluster"].astype(str)
    print(f"[{name}] Dedup + LSH: {len(df)} -> {len(out)} unique docs")
    return out


def main() -> None:
    d1 = _prepare_one("d1", load_dataset1_raw())
    d2 = _prepare_one("d2", load_dataset2_raw())

    # Remove any cross-dataset exact hash collisions from Dataset 2
    d1_hashes = set(d1["doc_sha256"])
    overlap_mask = d2["doc_sha256"].isin(d1_hashes)
    overlap_count = int(overlap_mask.sum())
    d2 = d2[~overlap_mask].reset_index(drop=True)

    d1_split = assign_five_way_group_splits(d1, group_col="group_id", seed=SEED)
    d2_split = assign_five_way_group_splits(d2, group_col="group_id", seed=SEED)

    verify_no_group_leakage(d1_split)
    verify_no_group_leakage(d2_split)

    out_dir = Path("data/processed")
    out_dir.mkdir(parents=True, exist_ok=True)
    cols = [
        "doc_id",
        "doc_sha256",
        "text_norm",
        "word_count",
        "label",
        "source",
        "group_id",
        "partition",
    ]
    d1_split[cols].to_parquet(out_dir / "dataset1_splits.parquet", index=False)
    d2_split[cols].to_parquet(out_dir / "dataset2_splits.parquet", index=False)

    def _summary(df: pd.DataFrame) -> dict:
        return {
            p: {
                "rows": int((df["partition"] == p).sum()),
                "human_0": int(((df["partition"] == p) & (df["label"] == 0)).sum()),
                "ai_1": int(((df["partition"] == p) & (df["label"] == 1)).sum()),
            }
            for p in ["train", "val", "cal", "fuse", "test"]
        }

    manifest = {
        "built_at_utc": datetime.now(UTC).isoformat(),
        "seed": SEED,
        "cross_dataset_hash_overlap_removed": overlap_count,
        "dataset1_daigt_v2": _summary(d1_split),
        "dataset2_hc3_all": _summary(d2_split),
    }
    Path("data/manifests/splits_manifest.json").write_text(
        json.dumps(manifest, indent=2), encoding="utf-8"
    )
    print("[SPLITS] Dataset 1:", manifest["dataset1_daigt_v2"])
    print("[SPLITS] Dataset 2:", manifest["dataset2_hc3_all"])


if __name__ == "__main__":
    main()
