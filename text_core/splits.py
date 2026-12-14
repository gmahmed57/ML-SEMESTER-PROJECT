"""Group-disjoint 5-partition split builder (train/val/cal/fuse/test) with leakage checks."""

from __future__ import annotations

import numpy as np
import pandas as pd
from sklearn.model_selection import StratifiedGroupKFold

PARTITIONS = ("train", "val", "cal", "fuse", "test")


def assign_five_way_group_splits(
    df: pd.DataFrame,
    group_col: str = "group_id",
    label_col: str = "label",
    seed: int = 42,
    min_docs_per_class: int = 200,
) -> pd.DataFrame:
    """
    Assign group-disjoint splits targeting 60% train, 10% val, 10% cal, 10% fuse, 10% test
    via 10-fold StratifiedGroupKFold (6 folds train, 1 val, 1 cal, 1 fuse, 1 test).
    """
    out = df.copy()
    sgkf = StratifiedGroupKFold(n_splits=10, shuffle=True, random_state=seed)
    folds = np.full(len(out), -1, dtype=int)
    for f_idx, (_, v_idx) in enumerate(
        sgkf.split(out, out[label_col].to_numpy(), groups=out[group_col].to_numpy())
    ):
        folds[v_idx] = f_idx

    if (folds < 0).any():
        raise RuntimeError("Some rows were not assigned to any fold.")

    out["partition"] = np.select(
        [folds <= 5, folds == 6, folds == 7, folds == 8, folds == 9],
        ["train", "val", "cal", "fuse", "test"],
        default="train",
    )

    for part in PARTITIONS:
        sub = out[out["partition"] == part]
        c0 = int((sub[label_col] == 0).sum())
        c1 = int((sub[label_col] == 1).sum())
        if len(out) >= 5000 and (c0 < min_docs_per_class or c1 < min_docs_per_class):
            raise RuntimeError(
                f"Partition {part!r} has too few samples (human={c0}, ai={c1}, "
                f"min_docs_per_class={min_docs_per_class})."
            )

    verify_no_group_leakage(out, group_col=group_col)
    return out


def verify_no_group_leakage(
    df: pd.DataFrame,
    group_col: str = "group_id",
    hash_col: str = "doc_sha256",
) -> None:
    """Assert zero group_id and zero doc_sha256 overlap across all 5 partitions."""
    parts = [p for p in PARTITIONS if (df["partition"] == p).any()]
    for i, p1 in enumerate(parts):
        g1 = set(df.loc[df["partition"] == p1, group_col])
        h1 = set(df.loc[df["partition"] == p1, hash_col]) if hash_col in df.columns else set()
        for p2 in parts[i + 1 :]:
            g2 = set(df.loc[df["partition"] == p2, group_col])
            if g1 & g2:
                raise AssertionError(f"Group leakage between {p1} and {p2}: {len(g1 & g2)} groups")
            if h1:
                h2 = set(df.loc[df["partition"] == p2, hash_col])
                if h1 & h2:
                    raise AssertionError(f"Hash leakage between {p1} and {p2}: {len(h1 & h2)}")
