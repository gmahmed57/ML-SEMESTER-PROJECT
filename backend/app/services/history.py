"""Privacy-preserving local SQLite scan history (stores hash + 120-char preview only)."""

from __future__ import annotations

import sqlite3
from datetime import UTC, datetime
from pathlib import Path

from backend.app.schemas import HistoryItem


class HistoryStore:
    def __init__(self, db_path: Path | str = Path("data/interim/veritext_history.sqlite3")) -> None:
        self.db_path = Path(db_path)
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._init_db()

    def _conn(self) -> sqlite3.Connection:
        c = sqlite3.connect(self.db_path)
        c.row_factory = sqlite3.Row
        return c

    def _init_db(self) -> None:
        with self._conn() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS scans (
                    request_id TEXT PRIMARY KEY,
                    doc_sha256 TEXT NOT NULL,
                    preview TEXT NOT NULL,
                    n_words INTEGER NOT NULL,
                    verdict TEXT NOT NULL,
                    percent_ai REAL,
                    created_at_utc TEXT NOT NULL
                )
                """
            )

    def add(
        self,
        *,
        request_id: str,
        doc_sha256: str,
        normalized_text: str,
        n_words: int,
        verdict: str,
        percent_ai: float | None,
    ) -> None:
        preview = normalized_text[:120].replace("\n", " ")
        now = datetime.now(UTC).isoformat()
        with self._conn() as conn:
            conn.execute(
                """
                INSERT OR REPLACE INTO scans (
                    request_id, doc_sha256, preview, n_words, verdict, percent_ai, created_at_utc
                ) VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (request_id, doc_sha256, preview, n_words, verdict, percent_ai, now),
            )

    def list_recent(self, limit: int = 50) -> list[HistoryItem]:
        with self._conn() as conn:
            rows = conn.execute(
                "SELECT * FROM scans ORDER BY created_at_utc DESC LIMIT ?", (limit,)
            ).fetchall()
        return [HistoryItem(**dict(r)) for r in rows]

    def clear(self) -> int:
        with self._conn() as conn:
            cur = conn.execute("DELETE FROM scans")
            return int(cur.rowcount)
