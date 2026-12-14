"""Partition fit-guard (IR-4): ensures components only fit on allowed document IDs."""

from __future__ import annotations

import hashlib
from collections.abc import Sequence


class PartitionLeakageError(RuntimeError):
    """Raised when a component attempts to fit on a forbidden partition."""


def compute_doc_ids_sha256(doc_ids: Sequence[str]) -> str:
    joined = "\n".join(sorted(str(d) for d in doc_ids))
    return hashlib.sha256(joined.encode("utf-8")).hexdigest()


class FitGuard:
    """Records and validates the partition hash passed to .fit()."""

    def __init__(self, allowed_partition: str, allowed_doc_ids: Sequence[str]) -> None:
        self.allowed_partition = allowed_partition
        self.allowed_set = set(str(d) for d in allowed_doc_ids)
        self.allowed_sha256 = compute_doc_ids_sha256(list(self.allowed_set))
        self.recorded_fits: list[dict[str, str | int]] = []

    def check_and_record(self, step_name: str, fit_doc_ids: Sequence[str]) -> str:
        fit_set = set(str(d) for d in fit_doc_ids)
        extra = fit_set - self.allowed_set
        if extra:
            raise PartitionLeakageError(
                f"Step {step_name!r} attempted to fit on {len(extra)} docs outside "
                f"partition {self.allowed_partition!r}."
            )
        fit_hash = compute_doc_ids_sha256(list(fit_set))
        self.recorded_fits.append(
            {
                "step": step_name,
                "partition": self.allowed_partition,
                "n_docs": len(fit_set),
                "fit_ids_sha256": fit_hash,
            }
        )
        return fit_hash
