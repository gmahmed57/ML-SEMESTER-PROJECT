import { motion } from "framer-motion";
import { AlertCircle, Database, RefreshCw, Search, ShieldAlert, ShieldCheck, Trash2 } from "lucide-react";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { clearHistory, fetchHistory } from "../api/client";
import type { HistoryItem } from "../types/api";

type VerdictFilter = "all" | "ai_generated" | "human_written" | "uncertain";

const EASE = [0.22, 1, 0.36, 1] as const;

function formatVerdict(verdict: string): { label: string; color: string } {
  if (verdict === "ai_generated") {
    return { label: "AI-Leaning", color: "var(--tx-error)" };
  }
  if (verdict === "human_written") {
    return { label: "Human-Leaning", color: "var(--tx-teal)" };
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

  const stats = useMemo(() => {
    let ai = 0;
    let human = 0;
    let uncertain = 0;
    let wordsTotal = 0;
    for (const item of items) {
      wordsTotal += item.n_words;
      if (item.verdict === "ai_generated") ai += 1;
      else if (item.verdict === "human_written") human += 1;
      else uncertain += 1;
    }
    return { total: items.length, ai, human, uncertain, wordsTotal };
  }, [items]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: EASE }}
      style={{ display: "flex", flexDirection: "column", gap: "20px" }}
    >
      {/* Row 1: 4-Column Modern KPI Strip */}
      <div className="tx-kpi-grid">
        <motion.section whileHover={{ y: -2 }} transition={{ duration: 0.16 }} className="tx-kpi-card">
          <div className="tx-kpi-head">
            <span style={{ fontSize: "12.5px", color: "var(--tx-ink-muted)", fontWeight: 600 }}>Saved Scans</span>
            <span className="tx-kpi-icon" style={{ background: "var(--tx-surface-blue)", color: "var(--tx-accent)" }}>
              <Database size={16} />
            </span>
          </div>
          <div style={{ fontSize: "28px", fontWeight: 700, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>
            {stats.total}
          </div>
          <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)" }}>
            Stored locally in SQLite
          </div>
        </motion.section>

        <motion.section whileHover={{ y: -2 }} transition={{ duration: 0.16 }} className="tx-kpi-card">
          <div className="tx-kpi-head">
            <span style={{ fontSize: "12.5px", color: "var(--tx-ink-muted)", fontWeight: 600 }}>AI-Leaning</span>
            <span className="tx-kpi-icon" style={{ background: "var(--tx-error-soft)", color: "var(--tx-error)" }}>
              <ShieldAlert size={16} />
            </span>
          </div>
          <div style={{ fontSize: "28px", fontWeight: 700, letterSpacing: "-0.02em", color: "var(--tx-error)", fontVariantNumeric: "tabular-nums" }}>
            {stats.ai}
          </div>
          <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)" }}>
            Above 90% threshold
          </div>
        </motion.section>

        <motion.section whileHover={{ y: -2 }} transition={{ duration: 0.16 }} className="tx-kpi-card">
          <div className="tx-kpi-head">
            <span style={{ fontSize: "12.5px", color: "var(--tx-ink-muted)", fontWeight: 600 }}>Human-Leaning</span>
            <span className="tx-kpi-icon" style={{ background: "var(--tx-teal-soft)", color: "var(--tx-teal)" }}>
              <ShieldCheck size={16} />
            </span>
          </div>
          <div style={{ fontSize: "28px", fontWeight: 700, letterSpacing: "-0.02em", color: "var(--tx-teal)", fontVariantNumeric: "tabular-nums" }}>
            {stats.human}
          </div>
          <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)" }}>
            Below 10% threshold
          </div>
        </motion.section>

        <motion.section whileHover={{ y: -2 }} transition={{ duration: 0.16 }} className="tx-kpi-card">
          <div className="tx-kpi-head">
            <span style={{ fontSize: "12.5px", color: "var(--tx-ink-muted)", fontWeight: 600 }}>Uncertain / Mixed</span>
            <span className="tx-kpi-icon" style={{ background: "var(--tx-warning-soft)", color: "var(--tx-warning)" }}>
              <AlertCircle size={16} />
            </span>
          </div>
          <div style={{ fontSize: "28px", fontWeight: 700, letterSpacing: "-0.02em", color: "var(--tx-warning)", fontVariantNumeric: "tabular-nums" }}>
            {stats.uncertain}
          </div>
          <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)", fontVariantNumeric: "tabular-nums" }}>
            {stats.wordsTotal.toLocaleString()} total words scanned
          </div>
        </motion.section>
      </div>

      {/* Row 2: 2-Column Main Analytics Bento */}
      <div className="tx-bento-main">
        <section className="tx-card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "10px", flexWrap: "wrap" }}>
            <div>
              <h2 style={{ margin: 0, fontSize: "15.5px", fontWeight: 600 }}>
                Recent Scan Probabilities
              </h2>
              <p style={{ margin: "3px 0 0", fontSize: "12.5px", color: "var(--tx-ink-muted)" }}>
                AI-like score across your most recent 24 local scans.
              </p>
            </div>
            <span style={{ fontSize: "12px", color: "var(--tx-ink-muted)", fontVariantNumeric: "tabular-nums" }}>
              {Math.min(items.length, 24)} shown
            </span>
          </div>

          {items.length > 0 ? (
            <div
              style={{
                display: "flex",
                alignItems: "flex-end",
                gap: "6px",
                height: "136px",
                paddingTop: "10px",
                borderBottom: "1px solid var(--tx-border)",
                paddingBottom: "8px",
              }}
            >
              {items.slice(0, 24).map((item, idx) => {
                const v = formatVerdict(item.verdict);
                const h = Math.max(12, Math.round(item.percent_ai ?? 20));
                return (
                  <motion.div
                    key={item.request_id}
                    title={`${v.label}: ${item.percent_ai !== null ? `${item.percent_ai.toFixed(1)}%` : "Uncertain"} (${item.n_words} words)`}
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{ duration: 0.3, delay: Math.min(idx * 0.02, 0.3), ease: EASE }}
                    style={{
                      flex: 1,
                      maxWidth: "32px",
                      height: `${h}%`,
                      background: v.color,
                      borderRadius: "4px 4px 2px 2px",
                      transformOrigin: "bottom",
                    }}
                  />
                );
              })}
            </div>
          ) : (
            <div style={{ padding: "36px 0", textAlign: "center", fontSize: "13px", color: "var(--tx-ink-muted)" }}>
              No scan history recorded yet.
            </div>
          )}

          <div style={{ fontSize: "12px", color: "var(--tx-ink-muted)" }}>
            Privacy: Only SHA-256 document hashes and short previews are stored locally — full passages are never saved.
          </div>
        </section>

        {/* Featured Cobalt Summary Panel */}
        <section
          style={{
            background: "var(--tx-accent)",
            color: "#ffffff",
            borderRadius: "var(--tx-radius-md)",
            padding: "22px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: "16px",
          }}
        >
          <div>
            <div style={{ fontSize: "11.5px", fontWeight: 600, letterSpacing: "0.05em", textTransform: "uppercase", opacity: 0.85 }}>
              Local Storage Overview
            </div>
            <div style={{ fontSize: "24px", fontWeight: 700, marginTop: "6px", letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>
              {stats.total} {stats.total === 1 ? "Entry" : "Entries"}
            </div>
            <p style={{ margin: "8px 0 0", fontSize: "13px", lineHeight: 1.55, opacity: 0.94 }}>
              Filter scans by text preview or classification, or clear your local SQLite audit log anytime.
            </p>
          </div>

          <div
            style={{
              background: "rgba(17, 24, 39, 0.18)",
              borderRadius: "var(--tx-radius-sm)",
              padding: "12px 14px",
              display: "flex",
              flexDirection: "column",
              gap: "8px",
              fontSize: "12.5px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ opacity: 0.9 }}>Filtered matches</span>
              <strong style={{ fontVariantNumeric: "tabular-nums" }}>{filtered.length}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ opacity: 0.9 }}>Total words audited</span>
              <strong style={{ fontVariantNumeric: "tabular-nums" }}>{stats.wordsTotal.toLocaleString()}</strong>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleClear()}
            disabled={clearing || items.length === 0}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              height: "38px",
              width: "100%",
              border: "none",
              borderRadius: "var(--tx-radius-sm)",
              background: "#ffffff",
              color: items.length > 0 ? "var(--tx-error)" : "var(--tx-ink-muted)",
              fontFamily: "var(--tx-font)",
              fontSize: "13px",
              fontWeight: 600,
              cursor: items.length === 0 ? "not-allowed" : "pointer",
              opacity: items.length === 0 ? 0.65 : 1,
            }}
          >
            <Trash2 size={14} />
            {clearing ? "Clearing…" : "Clear Scan History"}
          </button>
        </section>
      </div>

      {/* Row 3: Search, Filter & History Table */}
      <section className="tx-card" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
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
                  borderRadius: "var(--tx-radius-sm)",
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
                borderRadius: "var(--tx-radius-sm)",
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

          <button
            type="button"
            className="tx-btn-secondary"
            onClick={() => void load()}
            disabled={loading}
          >
            <RefreshCw size={13} />
            Refresh
          </button>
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
              ? "No saved scans yet. Run an analysis in AI Detector with Save to history enabled."
              : "No scans match your current filter."}
          </p>
        ) : (
          <div className="tx-table-wrap">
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
                        <div style={{ fontSize: "11px", color: "var(--tx-ink-muted)", marginTop: "2px", fontFamily: "var(--tx-mono)" }}>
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
    </motion.div>
  );
}
