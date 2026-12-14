"""Artifact persistence, SHA-256 verification, and environment capture (IR-10)."""

from __future__ import annotations

import hashlib
import importlib.metadata
import json
import platform
import subprocess
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from text_core.features.schema import FEATURE_SCHEMA_SHA256, FEATURE_SET_VERSION
from text_core.ngram import PREPROCESSING_VERSION


class ArtifactVerificationError(RuntimeError):
    """Raised when an artifact fails SHA-256 or schema-version verification."""


def file_sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def capture_environment() -> dict[str, Any]:
    pkgs = {}
    for name in ("scikit-learn", "numpy", "pandas", "scipy", "langgraph", "pysbd", "fastapi"):
        try:
            pkgs[name] = importlib.metadata.version(name)
        except importlib.metadata.PackageNotFoundError:
            pass
    try:
        git_sha = (
            subprocess.check_output(
                ["git", "rev-parse", "--short", "HEAD"], stderr=subprocess.DEVNULL
            )
            .decode()
            .strip()
        )
    except Exception:
        git_sha = "unknown"

    return {
        "captured_at_utc": datetime.now(UTC).isoformat(),
        "python_version": platform.python_version(),
        "platform": platform.platform(),
        "git_sha": git_sha,
        "packages": pkgs,
    }


def verify_agent_metadata(meta_path: Path, model_path: Path, expected_agent: str) -> dict[str, Any]:
    if not meta_path.exists():
        raise ArtifactVerificationError(f"Missing metadata.json: {meta_path}")
    if not model_path.exists():
        raise ArtifactVerificationError(f"Missing model.joblib: {model_path}")

    meta = json.loads(meta_path.read_text(encoding="utf-8"))
    if meta.get("agent_name") != expected_agent:
        raise ArtifactVerificationError(
            f"Agent mismatch: expected {expected_agent!r}, got {meta.get('agent_name')!r}"
        )
    if meta.get("feature_set_version") != FEATURE_SET_VERSION:
        raise ArtifactVerificationError("Feature set version mismatch.")
    if meta.get("preprocessing_version") != PREPROCESSING_VERSION:
        raise ArtifactVerificationError("Preprocessing version mismatch.")
    if expected_agent == "agent1_stylometric":
        if meta.get("feature_schema_sha256") != FEATURE_SCHEMA_SHA256:
            raise ArtifactVerificationError("Stylometric feature schema SHA-256 mismatch.")
    expected_sha = meta.get("model_sha256")
    actual_sha = file_sha256(model_path)
    if expected_sha and expected_sha != actual_sha:
        raise ArtifactVerificationError(
            f"Model SHA-256 mismatch: expected {expected_sha}, got {actual_sha}"
        )
    return meta
