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
    if (label === "ai_strong") return "Strong AI-like pattern";
    if (label === "ai_moderate") return "Some AI-like patterns";
    if (label === "human_leaning") return "More human-like patterns";
    return "Neutral";
  };

  return (
    <section className="tx-card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <h2 style={{ fontSize: "15.5px", fontWeight: 600, margin: 0 }}>Check each sentence</h2>
          <p style={{ margin: "2px 0 0", fontSize: "12.5px", color: "var(--tx-ink-secondary)" }}>
            Select a sentence to see the writing patterns the model noticed.
          </p>
        </div>

        <div style={{ display: "flex", gap: "18px", fontSize: "12.5px", color: "var(--tx-ink-secondary)", flexWrap: "wrap" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--tx-error)" }} />
            Strong AI-like pattern
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--tx-warning)" }} />
            Some AI-like patterns
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--tx-success)" }} />
            More human-like patterns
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
                AI-like score
              </span>
            </div>

            <div style={{ fontSize: "12px", fontWeight: 600, color: "var(--tx-ink)", marginBottom: "6px" }}>
              Writing clues
            </div>
            {selected.reasons.length > 0 ? (
              <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "12.5px", color: "var(--tx-ink-secondary)", lineHeight: 1.55 }}>
                {selected.reasons.map((r, idx) => (
                  <li key={`${r.code}-${idx}`}>{r.message}</li>
                ))}
              </ul>
            ) : (
              <p style={{ margin: 0, fontSize: "12.5px", color: "var(--tx-ink-muted)" }}>
                No clear writing pattern was found in this sentence.
              </p>
            )}
          </aside>
        )}
      </div>
    </section>
  );
}
