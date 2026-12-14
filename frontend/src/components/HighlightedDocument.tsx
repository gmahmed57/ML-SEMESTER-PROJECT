import React, { useState } from "react";
import type { SentenceHighlight } from "../types/api";

export function HighlightedDocument({
  sentences,
}: {
  sentences: SentenceHighlight[];
}): React.JSX.Element {
  const [selected, setSelected] = useState<SentenceHighlight | null>(
    sentences.find((s) => s.label === "ai_strong" || s.label === "ai_moderate") ??
      sentences[0] ??
      null
  );

  if (sentences.length === 0) {
    return <></>;
  }

  const getClass = (label: SentenceHighlight["label"]) => {
    if (label === "ai_strong") return "tx-hl-high";
    if (label === "ai_moderate") return "tx-hl-mod";
    if (label === "human_leaning") return "tx-hl-human";
    return "tx-hl-neutral";
  };

  const formatTier = (label: SentenceHighlight["label"]) => {
    if (label === "ai_strong") return "High AI Signal";
    if (label === "ai_moderate") return "Moderate AI Signal";
    if (label === "human_leaning") return "Human-Leaning Signal";
    return "Neutral";
  };

  return (
    <section className="tx-card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <h2 style={{ fontSize: "15.5px", fontWeight: 600, margin: 0 }}>Sentence-Level Analysis</h2>
          <p style={{ margin: "2px 0 0", fontSize: "12.5px", color: "var(--tx-ink-secondary)" }}>
            Select any sentence to inspect its contextual window probability and linguistic signals.
          </p>
        </div>

        <div style={{ display: "flex", gap: "16px", fontSize: "12px", color: "var(--tx-ink-secondary)", flexWrap: "wrap" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <span style={{ width: "10px", height: "10px", borderRadius: "2px", background: "var(--tx-error-soft)", borderBottom: "1.5px solid var(--tx-error)" }} />
            High AI Signal (≥70%)
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <span style={{ width: "10px", height: "10px", borderRadius: "2px", background: "var(--tx-warning-soft)", borderBottom: "1.5px solid var(--tx-warning)" }} />
            Moderate AI Signal (50–69%)
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <span style={{ width: "10px", height: "10px", borderRadius: "2px", background: "var(--tx-success-soft)", borderBottom: "1.5px solid var(--tx-success)" }} />
            Human-Leaning (≤35%)
          </span>
        </div>
      </div>

      <div className="tx-grid-annotation">
        <div
          style={{
            background: "var(--tx-bg)",
            border: "1px solid var(--tx-border)",
            borderRadius: "var(--tx-radius-control)",
            padding: "16px",
            fontSize: "14.5px",
            lineHeight: 1.85,
            color: "var(--tx-ink)",
          }}
        >
          {sentences.map((s) => {
            const cls = getClass(s.label);
            const isSel = selected?.index === s.index;
            return (
              <React.Fragment key={s.index}>
                <span
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelected(s)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") setSelected(s);
                  }}
                  className={`${cls} ${isSel ? "selected" : ""}`}
                >
                  {s.text}
                </span>{" "}
              </React.Fragment>
            );
          })}
        </div>

        {selected && (
          <aside
            style={{
              background: "var(--tx-bg)",
              border: "1px solid var(--tx-border)",
              borderRadius: "var(--tx-radius-control)",
              padding: "16px",
            }}
          >
            <div style={{ fontSize: "11.5px", color: "var(--tx-ink-secondary)", fontWeight: 500 }}>
              Sentence #{selected.index + 1} · {formatTier(selected.label)}
            </div>
            <div style={{ fontSize: "24px", fontWeight: 700, margin: "6px 0 10px" }}>
              {(selected.ai_probability * 100).toFixed(1)}%
              <span style={{ fontSize: "12px", fontWeight: 500, color: "var(--tx-ink-secondary)", marginLeft: "6px" }}>
                AI probability
              </span>
            </div>

            <div style={{ fontSize: "12px", fontWeight: 600, color: "var(--tx-ink)", marginBottom: "6px" }}>
              Linguistic Signals
            </div>
            {selected.reasons.length > 0 ? (
              <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "12.5px", color: "var(--tx-ink-secondary)", lineHeight: 1.55 }}>
                {selected.reasons.map((r, idx) => (
                  <li key={`${r.code}-${idx}`}>{r.message}</li>
                ))}
              </ul>
            ) : (
              <p style={{ margin: 0, fontSize: "12.5px", color: "var(--tx-ink-muted)" }}>
                No distinct stylometric or lexical signal recorded for this window.
              </p>
            )}
          </aside>
        )}
      </div>
    </section>
  );
}
