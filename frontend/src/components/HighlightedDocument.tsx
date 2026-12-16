import React from "react";
import type { SentenceHighlight } from "../types/api";
import type { SentenceFilter } from "../utils/pdfReport";

export function SentenceTierLegend(): React.JSX.Element {
  return (
    <div style={{ display: "flex", gap: "14px", flexWrap: "wrap", fontSize: "12px", color: "var(--tx-ink-secondary)" }}>
      <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
        <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--tx-error)" }} />
        Strong AI-like (≥70%)
      </span>
      <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
        <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--tx-moderate)" }} />
        Moderate AI-like (50–69%)
      </span>
      <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
        <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--tx-neutral)" }} />
        Neutral / Mixed (36–49%)
      </span>
      <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
        <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--tx-teal)" }} />
        Human-leaning (≤35%)
      </span>
    </div>
  );
}

interface HighlightedDocumentProps {
  sentences: SentenceHighlight[];
  selectedIndex: number | null;
  filter: SentenceFilter;
  onFilterChange: (filter: SentenceFilter) => void;
  onSelect: (sentence: SentenceHighlight) => void;
}

export function HighlightedDocument({
  sentences,
  selectedIndex,
  filter,
  onFilterChange,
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

  const counts = {
    all: sentences.length,
    ai_strong: sentences.filter((s) => s.label === "ai_strong").length,
    ai_moderate: sentences.filter((s) => s.label === "ai_moderate").length,
    human_leaning: sentences.filter((s) => s.label === "human_leaning").length,
  };

  const visibleSentences =
    filter === "all" ? sentences : sentences.filter((s) => s.label === filter);

  return (
    <section className="tx-card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", paddingBottom: "12px", borderBottom: "1px solid var(--tx-border)" }}>
        <div>
          <h3 style={{ margin: 0, fontSize: "15.5px", fontWeight: 600 }}>
            Sentence-level review
          </h3>
          <p style={{ margin: "3px 0 0", fontSize: "12.5px", color: "var(--tx-ink-muted)" }}>
            Filter by signal tier or click any sentence to inspect its writing cues.
          </p>
        </div>

        <div className="tx-segmented" role="tablist" aria-label="Filter sentences by signal">
          <button
            type="button"
            role="tab"
            aria-selected={filter === "all"}
            className={filter === "all" ? "active" : ""}
            onClick={() => onFilterChange("all")}
          >
            All ({counts.all})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === "ai_strong"}
            className={filter === "ai_strong" ? "active" : ""}
            onClick={() => onFilterChange("ai_strong")}
          >
            AI ({counts.ai_strong})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === "ai_moderate"}
            className={filter === "ai_moderate" ? "active" : ""}
            onClick={() => onFilterChange("ai_moderate")}
          >
            Moderate ({counts.ai_moderate})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === "human_leaning"}
            className={filter === "human_leaning" ? "active" : ""}
            onClick={() => onFilterChange("human_leaning")}
          >
            Human ({counts.human_leaning})
          </button>
        </div>
      </div>

      {/* Legend */}
      <SentenceTierLegend />

      {visibleSentences.length === 0 ? (
        <p style={{ margin: "6px 0", fontSize: "13px", color: "var(--tx-ink-muted)" }}>
          No sentences matched this filter.
        </p>
      ) : filter === "all" ? (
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
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {visibleSentences.map((s) => {
            const isSelected = selectedIndex === s.index;
            return (
              <div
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
                style={{
                  padding: "12px 14px",
                  borderRadius: "var(--tx-radius-sm)",
                  border: isSelected ? "1.5px solid var(--tx-accent)" : "1px solid var(--tx-border)",
                  background: isSelected ? "var(--tx-surface-blue)" : "#fafbfd",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                  <span style={{ fontWeight: 600, color: "var(--tx-ink-muted)" }}>
                    Sentence #{s.index + 1}
                  </span>
                  <span style={{ fontWeight: 700, color: "var(--tx-accent)", fontVariantNumeric: "tabular-nums" }}>
                    {(s.ai_probability * 100).toFixed(1)}% AI-like
                  </span>
                </div>
                <div style={{ fontSize: "14px", lineHeight: 1.65, color: "var(--tx-ink)" }}>
                  {s.text}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
