import React from "react";
import type { AnalyzeResponse } from "../types/api";

export function AgentComparisonCard({ data }: { data: AnalyzeResponse }): React.JSX.Element {
  const agents = [
    {
      title: "Agent 1 — Stylometric & Structural",
      subtitle: "Trained on DAIGT V2 (20 handcrafted writing-rhythm features)",
      info: data.agents.stylometric,
    },
    {
      title: "Agent 2 — Lexical N-Gram & TF-IDF",
      subtitle: "Trained on HC3 (60,000 word + character n-grams)",
      info: data.agents.ngram,
    },
  ];

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "18px" }}>
      {agents.map((a) => {
        const pct = a.info.p_ai !== null ? (a.info.p_ai * 100).toFixed(1) : null;
        return (
          <section key={a.title} className="vt-card vt-animate-in" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div>
              <h3 style={{ margin: 0, fontSize: "15.5px" }}>{a.title}</h3>
              <p style={{ margin: "2px 0 0", fontSize: "12px", color: "var(--ink-muted)" }}>
                {a.subtitle}
              </p>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", background: "var(--bg-canvas)", padding: "14px", borderRadius: "14px" }}>
              <div>
                <div style={{ fontSize: "11.5px", color: "var(--ink-muted)" }}>Calibrated AI Probability</div>
                <div style={{ fontSize: "28px", fontWeight: 800 }}>
                  {pct !== null ? `${pct}%` : "Skipped"}
                </div>
              </div>
              <div style={{ textAlign: "right", fontSize: "12px", color: "var(--ink-secondary)" }}>
                <div>Model: <strong>{a.info.algorithm}</strong></div>
                <div>Latency: {a.info.latency_ms} ms</div>
              </div>
            </div>

            <div>
              <div style={{ fontSize: "12px", fontWeight: 700, marginBottom: "6px", color: "var(--ink-secondary)" }}>
                Detected Signals
              </div>
              {a.info.reasons.length > 0 ? (
                <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "12.5px", color: "var(--ink-secondary)", lineHeight: 1.5 }}>
                  {a.info.reasons.map((r, i) => (
                    <li key={`${r.code}-${i}`}>{r.message}</li>
                  ))}
                </ul>
              ) : (
                <p style={{ margin: 0, fontSize: "12px", color: "var(--ink-muted)" }}>
                  No strong individual signal recorded.
                </p>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
