"""Exact SHA-256 and MinHash LSH near-duplicate clustering."""

from __future__ import annotations

import hashlib
from collections import defaultdict

from datasketch import MinHash, MinHashLSH

from text_core.normalize import normalize_text, text_sha256


def _shingles(text: str, k: int = 5) -> set[str]:
    words = text.lower().split()
    if len(words) < k:
        return {" ".join(words)} if words else set()
    return {" ".join(words[i : i + k]) for i in range(len(words) - k + 1)}


def deduplicate_and_cluster(
    texts: list[str],
    jaccard_threshold: float = 0.85,
    num_perm: int = 32,
) -> tuple[list[int], list[str], list[str]]:
    """
    Remove exact normalized duplicates and cluster near-duplicates via MinHash LSH.
    Returns (kept_indices, doc_hashes, near_dup_cluster_ids).
    """
    seen_hashes: set[str] = set()
    kept_indices: list[int] = []
    doc_hashes: list[str] = []
    minhashes: list[MinHash] = []

    lsh = MinHashLSH(threshold=jaccard_threshold, num_perm=num_perm)
    parent: dict[int, int] = {}

    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def union(a: int, b: int) -> None:
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[rb] = ra

    for idx, raw in enumerate(texts):
        norm = normalize_text(raw)
        h = text_sha256(norm)
        if h in seen_hashes:
            continue
        seen_hashes.add(h)

        pos = len(kept_indices)
        kept_indices.append(idx)
        doc_hashes.append(h)
        parent[pos] = pos

        mh = MinHash(num_perm=num_perm)
        sh_bytes = [sh.encode("utf-8") for sh in _shingles(norm)]
        if sh_bytes:
            mh.update_batch(sh_bytes)
        minhashes.append(mh)

        matches = lsh.query(mh)
        for m_key in matches:
            union(pos, int(m_key))
        lsh.insert(str(pos), mh)

    # Assign stable cluster IDs
    root_to_cid: dict[int, str] = {}
    cluster_ids: list[str] = []
    cluster_members: dict[int, list[int]] = defaultdict(list)
    for pos in range(len(kept_indices)):
        r = find(pos)
        cluster_members[r].append(pos)

    for r in cluster_members:
        cid = hashlib.sha256(doc_hashes[r].encode("utf-8")).hexdigest()[:12]
        root_to_cid[r] = f"nd_{cid}"

    for pos in range(len(kept_indices)):
        cluster_ids.append(root_to_cid[find(pos)])

    return kept_indices, doc_hashes, cluster_ids
