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
    if (label === "ai_strong") return "tx-sent-red";
    if (label === "ai_moderate") return "tx-sent-yellow";
    if (label === "human_leaning") return "tx-sent-green";
    return "tx-sent-neutral";
  };

  return (
    <section className="vt-card vt-animate-in" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
        <div>
          <h2 style={{ fontSize: "16px", margin: 0 }}>Sentence-Level Highlights</h2>
          <p style={{ margin: "2px 0 0", fontSize: "12px", color: "var(--ink-muted)" }}>
            Click any sentence to inspect its contextual probability and linguistic cues.
          </p>
        </div>
        <div style={{ display: "flex", gap: "14px", fontSize: "12px", fontWeight: 600, flexWrap: "wrap" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <span style={{ width: "12px", height: "12px", borderRadius: "3px", background: "#fee2e2", borderBottom: "2px solid #dc2626" }} />
            High AI Signal (≥70%)
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <span style={{ width: "12px", height: "12px", borderRadius: "3px", background: "#fef3c7", borderBottom: "2px solid #d97706" }} />
            Moderate AI Signal (50–69%)
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <span style={{ width: "12px", height: "12px", borderRadius: "3px", background: "#dcfce7", borderBottom: "2px solid #16a34a" }} />
            Human-leaning (≤35%)
          </span>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.7fr) minmax(240px, 1fr)", gap: "16px", alignItems: "start" }}>
        <div
          className="vt-serif"
          style={{
            background: "#faf9f7",
            border: "1px solid var(--border-subtle)",
            padding: "18px",
            borderRadius: "14px",
            fontSize: "16px",
            lineHeight: 1.85,
            color: "var(--ink-primary)",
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
              background: "#faf9f7",
              border: "1px solid var(--border-subtle)",
              borderRadius: "14px",
              padding: "16px",
            }}
          >
            <div style={{ fontSize: "11.5px", color: "var(--ink-muted)", fontWeight: 600 }}>
              Sentence #{selected.index + 1}
            </div>
            <div style={{ fontSize: "26px", fontWeight: 800, margin: "4px 0" }}>
              {(selected.ai_probability * 100).toFixed(1)}%
              <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--ink-muted)", marginLeft: "6px" }}>
                AI signal
              </span>
            </div>
            <div style={{ fontSize: "12.5px", fontWeight: 600, marginBottom: "10px", textTransform: "capitalize" }}>
              Tier: {selected.label.replace("_", " ")}
            </div>
            {selected.reasons.length > 0 ? (
              <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "12.5px", color: "var(--ink-secondary)", lineHeight: 1.5 }}>
                {selected.reasons.map((r, idx) => (
                  <li key={`${r.code}-${idx}`}>{r.message}</li>
                ))}
              </ul>
            ) : (
              <p style={{ margin: 0, fontSize: "12px", color: "var(--ink-muted)" }}>
                No strong stylometric or lexical deviation in this contextual window.
              </p>
            )}
          </aside>
        )}
      </div>
    </section>
  );
}
