"""Download Dataset 1 and Dataset 2 from Kaggle using local kaggle.json."""

from __future__ import annotations

import base64
import hashlib
import json
import urllib.request
from pathlib import Path

DATASETS = [
    (
        "dataset1",
        "thedrcat/daigt-v2-train-dataset",
        Path("data/raw/dataset1/daigt-v2-train-dataset.zip"),
    ),
    (
        "dataset2",
        "datascikhan/ai-vs-human-text-classification-benchmark-50k",
        Path("data/raw/dataset2/ai-vs-human-50k.zip"),
    ),
]


def download_all() -> None:
    creds = json.loads(Path("kaggle.json").read_text(encoding="utf-8"))
    auth = base64.b64encode(f"{creds['username']}:{creds['key']}".encode()).decode()

    for name, ref, dest in DATASETS:
        dest.parent.mkdir(parents=True, exist_ok=True)
        if dest.exists() and dest.stat().st_size > 0:
            sha = hashlib.sha256(dest.read_bytes()).hexdigest()
            print(f"[SKIP] {name} already exists ({dest.stat().st_size} bytes, sha256={sha[:12]})")
            continue
        url = f"https://www.kaggle.com/api/v1/datasets/download/{ref}"
        req = urllib.request.Request(url, headers={"Authorization": f"Basic {auth}"})
        with urllib.request.urlopen(req, timeout=180) as resp:
            data = resp.read()
        dest.write_bytes(data)
        sha = hashlib.sha256(data).hexdigest()
        print(f"[DOWNLOADED] {name} ({ref}): {len(data)} bytes, sha256={sha}")


if __name__ == "__main__":
    download_all()
