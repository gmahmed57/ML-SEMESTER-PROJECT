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
      <p style={{ margin: 0, fontSize: "14px", color: "var(--tx-ink-muted)" }}>
        No sentence-level highlights available for this passage (minimum 40 words required).
      </p>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "10px",
          paddingBottom: "12px",
          borderBottom: "1px solid var(--tx-border)",
          fontSize: "12px",
          color: "var(--tx-ink-muted)",
        }}
      >
        <span>Click any highlighted sentence to inspect it in the right panel.</span>
        <div style={{ display: "flex", gap: "14px", flexWrap: "wrap" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--tx-error)" }} />
            Strong AI-like
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--tx-warning)" }} />
            Moderate AI-like
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--tx-success)" }} />
            Human-leaning
          </span>
        </div>
      </div>

      <div style={{ fontSize: "15.5px", lineHeight: 1.85, color: "var(--tx-ink)" }}>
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
              title={`Sentence #${s.index + 1}: ${(s.ai_probability * 100).toFixed(1)}% AI-like`}
            >
              {s.text}{" "}
            </span>
          );
        })}
      </div>
    </div>
  );
}
