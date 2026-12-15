import React from "react";
import type { AnalyzeResponse } from "../types/api";

export function AgentComparisonCard({ data }: { data: AnalyzeResponse }): React.JSX.Element {
  const stylo = data.agents.stylometric;
  const ngram = data.agents.ngram;

  const models = [
    {
      name: "Agent 1 — Stylometric SVM",
      method:
        "Evaluates sentence-length rhythm, vocabulary diversity, punctuation cadence, function-word ratios, and readability features.",
      algorithm: stylo.algorithm,
      pAi: stylo.p_ai,
      latency: stylo.latency_ms,
      status: stylo.status,
      reasons: stylo.reasons,
      error: stylo.error,
    },
    {
      name: "Agent 2 — TF-IDF LinearSVC",
      method:
        "Evaluates word (1–3) and character (3–5) TF-IDF n-gram distributions to identify formulaic transitions and repetitive phrasing.",
      algorithm: ngram.algorithm,
      pAi: ngram.p_ai,
      latency: ngram.latency_ms,
      status: ngram.status,
      reasons: ngram.reasons,
      error: ngram.error,
    },
  ];

  return (
    <section className="tx-card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: "10px", paddingBottom: "12px", borderBottom: "1px solid var(--tx-border)" }}>
        <div>
          <h3 style={{ margin: 0, fontSize: "15.5px", fontWeight: 600 }}>
            Model-level analysis
          </h3>
          <p style={{ margin: "3px 0 0", fontSize: "12.5px", color: "var(--tx-ink-muted)" }}>
            Independent calibrated probabilities and signals from each detection model.
          </p>
        </div>
        <div style={{ fontSize: "12.5px", color: "var(--tx-ink-secondary)" }}>
          Agreement: <strong style={{ textTransform: "capitalize", color: "var(--tx-ink)" }}>{data.agreement_status}</strong>
          {data.agreement_delta !== null && (
            <span> · {(data.agreement_delta * 100).toFixed(1)} pp difference</span>
          )}
        </div>
      </div>

      <div className="tx-grid-2">
        {models.map((m) => (
          <div
            key={m.name}
            style={{
              border: "1px solid var(--tx-border)",
              borderRadius: "var(--tx-radius-md)",
              padding: "16px",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
              background: "#fafbfd",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "10px" }}>
              <div style={{ fontSize: "14px", fontWeight: 600, color: "var(--tx-ink)" }}>
                {m.name}
              </div>
              <div style={{ fontSize: "16px", fontWeight: 700, color: "var(--tx-accent)", fontVariantNumeric: "tabular-nums" }}>
                {m.pAi !== null ? `${(m.pAi * 100).toFixed(1)}%` : "Unavailable"}
              </div>
            </div>

            <p style={{ margin: 0, fontSize: "12.5px", color: "var(--tx-ink-secondary)", lineHeight: 1.55 }}>
              {m.method}
            </p>

            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "var(--tx-ink-muted)", borderTop: "1px solid var(--tx-border)", paddingTop: "8px" }}>
              <span>Algorithm: {m.algorithm}</span>
              <span>{m.latency.toFixed(1)} ms</span>
            </div>

            {m.error && (
              <div style={{ fontSize: "12px", color: "var(--tx-error)" }}>
                {m.error}
              </div>
            )}

            {m.reasons.length > 0 && (
              <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "12.5px", color: "var(--tx-ink-secondary)", lineHeight: 1.55 }}>
                {m.reasons.map((r, i) => (
                  <li key={`${r.code}-${i}`}>{r.message}</li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
