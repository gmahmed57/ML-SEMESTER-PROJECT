import React, { useEffect, useState } from "react";
import { clearHistory, fetchHistory } from "../api/client";
import type { HistoryItem } from "../types/api";

export function HistoryPanel(): React.JSX.Element {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      setItems(await fetchHistory());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleClear = async () => {
    await clearHistory();
    setItems([]);
  };

  return (
    <section className="vt-card vt-animate-in">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
        <div>
          <h2 style={{ margin: 0, fontSize: "16px" }}>Privacy-Safe Local History</h2>
          <p style={{ margin: "2px 0 0", fontSize: "12px", color: "var(--ink-muted)" }}>
            Stores only SHA-256 hash, 120-character preview, and verdict when opted in.
          </p>
        </div>
        <button type="button" className="vt-btn-ghost" onClick={() => void handleClear()}>
          Clear History
        </button>
      </div>

      {loading ? (
        <p style={{ fontSize: "13px", color: "var(--ink-muted)" }}>Loading...</p>
      ) : items.length === 0 ? (
        <p style={{ fontSize: "13px", color: "var(--ink-muted)" }}>No saved scans yet.</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
          <thead>
            <tr style={{ color: "var(--ink-muted)", borderBottom: "1px solid var(--border-subtle)" }}>
              <th align="left" style={{ padding: "8px 6px" }}>Preview</th>
              <th align="left" style={{ padding: "8px 6px" }}>Words</th>
              <th align="left" style={{ padding: "8px 6px" }}>Verdict</th>
              <th align="left" style={{ padding: "8px 6px" }}>AI %</th>
              <th align="left" style={{ padding: "8px 6px" }}>Time</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => (
              <tr key={it.request_id} style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                <td style={{ padding: "10px 6px", maxWidth: "340px" }}>{it.preview}…</td>
                <td style={{ padding: "10px 6px" }}>{it.n_words}</td>
                <td style={{ padding: "10px 6px", fontWeight: 600 }}>{it.verdict}</td>
                <td style={{ padding: "10px 6px" }}>
                  {it.percent_ai !== null ? `${it.percent_ai.toFixed(1)}%` : "—"}
                </td>
                <td style={{ padding: "10px 6px", color: "var(--ink-muted)" }}>
                  {new Date(it.created_at_utc).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
