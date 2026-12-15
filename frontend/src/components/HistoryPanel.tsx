import { RefreshCw, Search, Trash2 } from "lucide-react";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { clearHistory, fetchHistory } from "../api/client";
import type { HistoryItem } from "../types/api";

type VerdictFilter = "all" | "ai_generated" | "human_written" | "uncertain";

function formatVerdict(verdict: string): { label: string; color: string } {
  if (verdict === "ai_generated") {
    return { label: "AI-Leaning", color: "var(--tx-error)" };
  }
  if (verdict === "human_written") {
    return { label: "Human-Leaning", color: "var(--tx-success)" };
  }
  return { label: "Uncertain", color: "var(--tx-warning)" };
}

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function HistoryPanel(): React.JSX.Element {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<VerdictFilter>("all");

  const load = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const data = await fetchHistory();
      setItems(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load scan history.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleClear = async () => {
    setError(null);
    setClearing(true);
    try {
      await clearHistory();
      setItems([]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not clear scan history.");
    } finally {
      setClearing(false);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (filter !== "all" && item.verdict !== filter) return false;
      if (!q) return true;
      return (
        item.preview.toLowerCase().includes(q) ||
        item.doc_sha256.toLowerCase().includes(q)
      );
    });
  }, [items, query, filter]);

  const counts = useMemo(() => {
    let ai = 0;
    let human = 0;
    let uncertain = 0;
    for (const item of items) {
      if (item.verdict === "ai_generated") ai += 1;
      else if (item.verdict === "human_written") human += 1;
      else uncertain += 1;
    }
    return { total: items.length, ai, human, uncertain };
  }, [items]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      {/* Summary Row */}
      <div className="tx-grid-3">
        <section className="tx-card tx-stagger-1">
          <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)" }}>Saved Scans</div>
          <div style={{ fontSize: "28px", fontWeight: 700, marginTop: "4px", fontVariantNumeric: "tabular-nums" }}>
            {counts.total}
          </div>
          <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)", marginTop: "2px" }}>
            Stored locally in SQLite (hashes &amp; previews only)
          </div>
        </section>

        <section className="tx-card tx-stagger-2">
          <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)" }}>AI-Leaning / Human-Leaning</div>
          <div style={{ fontSize: "28px", fontWeight: 700, marginTop: "4px", fontVariantNumeric: "tabular-nums" }}>
            {counts.ai} / {counts.human}
          </div>
          <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)", marginTop: "2px" }}>
            Calibrated predictions across saved scans
          </div>
        </section>

        <section className="tx-card tx-stagger-3">
          <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)" }}>Uncertain</div>
          <div style={{ fontSize: "28px", fontWeight: 700, marginTop: "4px", fontVariantNumeric: "tabular-nums" }}>
            {counts.uncertain}
          </div>
          <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)", marginTop: "2px" }}>
            Short passages or model disagreement
          </div>
        </section>
      </div>

      {/* Controls & Table */}
      <section className="tx-card tx-stagger-2" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", flex: "1 1 280px" }}>
            <div style={{ position: "relative", flex: "1 1 220px", maxWidth: "320px" }}>
              <Search
                size={14}
                style={{
                  position: "absolute",
                  left: "11px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--tx-ink-muted)",
                  pointerEvents: "none",
                }}
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter by preview or hash…"
                aria-label="Filter scan history"
                style={{
                  width: "100%",
                  height: "34px",
                  padding: "0 12px 0 32px",
                  borderRadius: "var(--tx-radius-control)",
                  border: "1px solid var(--tx-border)",
                  background: "var(--tx-bg)",
                  color: "var(--tx-ink)",
                  fontFamily: "var(--tx-font)",
                  fontSize: "13px",
                  outline: "none",
                }}
              />
            </div>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as VerdictFilter)}
              aria-label="Filter by verdict"
              style={{
                height: "34px",
                padding: "0 10px",
                borderRadius: "var(--tx-radius-control)",
                border: "1px solid var(--tx-border)",
                background: "var(--tx-surface)",
                color: "var(--tx-ink)",
                fontFamily: "var(--tx-font)",
                fontSize: "13px",
                cursor: "pointer",
              }}
            >
              <option value="all">All verdicts</option>
              <option value="ai_generated">AI-Leaning</option>
              <option value="human_written">Human-Leaning</option>
              <option value="uncertain">Uncertain</option>
            </select>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <button
              type="button"
              className="tx-btn-secondary"
              onClick={() => void load()}
              disabled={loading}
            >
              <RefreshCw size={13} />
              Refresh
            </button>
            <button
              type="button"
              className="tx-btn-secondary"
              onClick={() => void handleClear()}
              disabled={clearing || items.length === 0}
              style={{ color: items.length > 0 ? "var(--tx-error)" : undefined }}
            >
              <Trash2 size={13} />
              {clearing ? "Clearing…" : "Clear History"}
            </button>
          </div>
        </div>

        {error && (
          <div style={{ fontSize: "13px", color: "var(--tx-error)" }} role="alert">
            {error}
          </div>
        )}

        {loading ? (
          <p style={{ margin: "8px 0", fontSize: "13.5px", color: "var(--tx-ink-secondary)" }}>
            Loading scan history…
          </p>
        ) : filtered.length === 0 ? (
          <p style={{ margin: "8px 0", fontSize: "13.5px", color: "var(--tx-ink-secondary)" }}>
            {items.length === 0
              ? "No saved scans yet. Run an analysis in the Analyzer tab with Save to history enabled."
              : "No scans match your current filter."}
          </p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="tx-table">
              <thead>
                <tr>
                  <th>Passage Preview</th>
                  <th>Classification</th>
                  <th style={{ textAlign: "right" }}>AI Prob.</th>
                  <th style={{ textAlign: "right" }}>Words</th>
                  <th style={{ textAlign: "right" }}>Scanned</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => {
                  const v = formatVerdict(item.verdict);
                  return (
                    <tr key={item.request_id}>
                      <td style={{ maxWidth: "420px" }}>
                        <div
                          style={{
                            fontSize: "13px",
                            color: "var(--tx-ink)",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                          title={item.preview}
                        >
                          {item.preview || "—"}
                        </div>
                        <div style={{ fontSize: "11px", color: "var(--tx-ink-muted)", marginTop: "2px" }}>
                          SHA-256: {item.doc_sha256.slice(0, 12)}
                        </div>
                      </td>
                      <td>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "7px", fontWeight: 600, fontSize: "13px" }}>
                          <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: v.color, flexShrink: 0 }} />
                          {v.label}
                        </span>
                      </td>
                      <td style={{ textAlign: "right", fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                        {item.percent_ai !== null ? `${item.percent_ai.toFixed(1)}%` : "—"}
                      </td>
                      <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
                        {item.n_words.toLocaleString()}
                      </td>
                      <td style={{ textAlign: "right", fontSize: "12px", color: "var(--tx-ink-secondary)", whiteSpace: "nowrap" }}>
                        {formatTimestamp(item.created_at_utc)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
