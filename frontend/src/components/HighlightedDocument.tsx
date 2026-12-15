import React from "react";
import type { SentenceHighlight } from "../types/api";

interface HighlightedDocumentProps {
  sentences: SentenceHighlight[];
  selectedIndex: number | null;
  onSelect: (sentence: SentenceHighlight) => void;
}

export function HighlightedDocument({
  sentences,
  selectedIndex,
  onSelect,
}: HighlightedDocumentProps): React.JSX.Element {
  const getClass = (label: SentenceHighlight["label"], isSelected: boolean) => {
    const base =
      label === "ai_strong"
        ? "tx-sent tx-sent-strong"
        : label === "ai_moderate"
          ? "tx-sent tx-sent-moderate"
          : label === "human_leaning"
            ? "tx-sent tx-sent-human"
            : "tx-sent tx-sent-neutral";
    return isSelected ? `${base} selected` : base;
  };

  if (sentences.length === 0) {
    return (
      <div className="tx-card">
        <h3 style={{ margin: "0 0 6px", fontSize: "15px", fontWeight: 600 }}>
          Sentence-level review
        </h3>
        <p style={{ margin: 0, fontSize: "13px", color: "var(--tx-ink-muted)" }}>
          Sentence-level probabilities are not available for passages under 40 words.
        </p>
      </div>
    );
  }

  return (
    <section className="tx-card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", paddingBottom: "12px", borderBottom: "1px solid var(--tx-border)" }}>
        <div>
          <h3 style={{ margin: 0, fontSize: "15.5px", fontWeight: 600 }}>
            Sentence-level review
          </h3>
          <p style={{ margin: "3px 0 0", fontSize: "12.5px", color: "var(--tx-ink-muted)" }}>
            Select any sentence to inspect its calibrated probability and pattern signals.
          </p>
        </div>

        <div style={{ display: "flex", gap: "14px", flexWrap: "wrap", fontSize: "12px", color: "var(--tx-ink-secondary)" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--tx-error)" }} />
            Strong AI-like (≥70%)
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--tx-warning)" }} />
            Moderate AI-like (50–69%)
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--tx-teal)" }} />
            Human-leaning (≤35%)
          </span>
        </div>
      </div>

      <div style={{ fontSize: "15px", lineHeight: 1.85, color: "var(--tx-ink)" }}>
        {sentences.map((s) => {
          const isSelected = selectedIndex === s.index;
          return (
            <span
              key={s.index}
              role="button"
              tabIndex={0}
              onClick={() => onSelect(s)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect(s);
                }
              }}
              className={getClass(s.label, isSelected)}
              title={`Sentence #${s.index + 1}: ${(s.ai_probability * 100).toFixed(1)}% AI-like probability`}
            >
              {s.text}{" "}
            </span>
          );
        })}
      </div>
    </section>
  );
}
