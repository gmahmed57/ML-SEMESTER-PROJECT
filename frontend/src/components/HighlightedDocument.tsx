import React, { useState } from "react";
import type { SentenceHighlight } from "../types/api";

export function HighlightedDocument({
  sentences,
}: {
  sentences: SentenceHighlight[];
}): React.JSX.Element {
  const [selected, setSelected] = useState<SentenceHighlight | null>(
    sentences.find((s) => s.label === "ai_leaning") ?? sentences[0] ?? null
  );

  if (sentences.length === 0) {
    return (
      <div className="vt-card">
        <p style={{ margin: 0, fontSize: "13px", color: "var(--ink-muted)" }}>
          Sentence-level attribution is shown once a valid passage (≥ 40 words) is analyzed.
        </p>
      </div>
    );
  }

  return (
    <section className="vt-card vt-animate-in" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
        <div>
          <h2 style={{ fontSize: "16px", margin: 0 }}>Sentence-Level Attribution</h2>
          <p style={{ margin: "2px 0 0", fontSize: "12px", color: "var(--ink-muted)" }}>
            Click any highlighted sentence to inspect its contextual window score and linguistic signals.
          </p>
        </div>
        <div style={{ display: "flex", gap: "12px", fontSize: "12px", fontWeight: 600 }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <span style={{ width: "12px", height: "12px", borderRadius: "3px", background: "#ffedd5", borderBottom: "2px solid #f97316" }} />
            AI-leaning
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <span style={{ width: "12px", height: "12px", borderRadius: "3px", background: "#ecfdf5", borderBottom: "2px solid #16a34a" }} />
            Human-leaning
          </span>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.7fr) minmax(240px, 1fr)", gap: "16px", alignItems: "start" }}>
        <div
          className="vt-serif"
          style={{
            background: "var(--bg-canvas)",
            padding: "18px",
            borderRadius: "16px",
            fontSize: "16px",
            lineHeight: 1.8,
            color: "var(--ink-primary)",
          }}
        >
          {sentences.map((s) => {
            const cls =
              s.label === "ai_leaning"
                ? "vt-sent-ai"
                : s.label === "human_leaning"
                  ? "vt-sent-human"
                  : "vt-sent-neutral";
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
              background: "var(--bg-canvas)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "16px",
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
              Category: {selected.label.replace("_", " ")}
            </div>
            {selected.reasons.length > 0 ? (
              <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "12.5px", color: "var(--ink-secondary)", lineHeight: 1.5 }}>
                {selected.reasons.map((r, idx) => (
                  <li key={`${r.code}-${idx}`}>{r.message}</li>
                ))}
              </ul>
            ) : (
              <p style={{ margin: 0, fontSize: "12px", color: "var(--ink-muted)" }}>
                No strong stylometric or n-gram deviation in this contextual window.
              </p>
            )}
          </aside>
        )}
      </div>
    </section>
  );
}
