import React from "react";
import type { AnalyzeResponse, SentenceHighlight } from "../types/api";

interface AnalysisInspectorProps {
  loading: boolean;
  data: AnalyzeResponse | null;
  selectedSentence: SentenceHighlight | null;
}

export function AnalysisInspector({
  loading,
  data,
  selectedSentence,
}: AnalysisInspectorProps): React.JSX.Element {
  if (loading) {
    return (
      <aside className="tx-inspector" aria-label="Analysis results">
        <div className="tx-panel">
          <div style={{ fontSize: "13px", fontWeight: 600, color: "var(--tx-ink)" }}>
            Checking document…
          </div>
          <p style={{ margin: "6px 0 12px", fontSize: "12.5px", color: "var(--tx-ink-muted)" }}>
            Running stylometric and word-pattern models across your text.
          </p>
          <div
            style={{
              height: "4px",
              borderRadius: "999px",
              background: "var(--tx-surface-subtle)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: "65%",
                height: "100%",
                background: "var(--tx-orange)",
                borderRadius: "999px",
              }}
            />
          </div>
        </div>
      </aside>
    );
  }

  if (!data) {
    return (
      <aside className="tx-inspector" aria-label="Analysis results">
        <div className="tx-panel">
          <div style={{ fontSize: "12px", fontWeight: 600, color: "var(--tx-ink-muted)", textTransform: "uppercase", letterSpacing: "0.04em" }}>
            Document Inspector
          </div>
          <div style={{ fontSize: "16px", fontWeight: 600, marginTop: "6px" }}>
            Ready to check
          </div>
          <p style={{ margin: "6px 0 0", fontSize: "13px", color: "var(--tx-ink-secondary)", lineHeight: 1.55 }}>
            Write or paste at least 40 words, or upload a .docx, .pdf, .txt, or .md file, then click <strong>Check Text</strong>.
          </p>
        </div>

        <div className="tx-panel">
          <div style={{ fontSize: "13px", fontWeight: 600, marginBottom: "8px" }}>
            What Textora evaluates
          </div>
          <div className="tx-kv-list">
            <div className="tx-kv-row">
              <span style={{ color: "var(--tx-ink-secondary)" }}>Writing rhythm</span>
              <span style={{ fontWeight: 500, color: "var(--tx-ink)" }}>Stylometric SVM</span>
            </div>
            <div className="tx-kv-row">
              <span style={{ color: "var(--tx-ink-secondary)" }}>Word &amp; phrase patterns</span>
              <span style={{ fontWeight: 500, color: "var(--tx-ink)" }}>TF-IDF LinearSVC</span>
            </div>
            <div className="tx-kv-row">
              <span style={{ color: "var(--tx-ink-secondary)" }}>Sentence review</span>
              <span style={{ fontWeight: 500, color: "var(--tx-ink)" }}>Inline highlights</span>
            </div>
          </div>
        </div>

        <p style={{ margin: 0, fontSize: "12px", color: "var(--tx-ink-muted)", lineHeight: 1.55, padding: "0 2px" }}>
          Calibrated probabilities indicate pattern similarity on evaluation datasets — not proof of authorship or the exact share of AI-written words.
        </p>
      </aside>
    );
  }

  const pct = data.percent_ai;
  const isUncertain = data.verdict === "uncertain" || pct === null;

  let verdictTitle = "Mixed / Uncertain";
  let verdictColor = "var(--tx-warning)";
  if (data.verdict === "ai_generated") {
    verdictTitle = "AI-Leaning";
    verdictColor = "var(--tx-error)";
  } else if (data.verdict === "human_written") {
    verdictTitle = "Human-Leaning";
    verdictColor = "var(--tx-success)";
  }

  const summary = isUncertain
    ? data.uncertain_reason || "Passages under 40 words or conflicting model scores are marked uncertain."
    : data.verdict === "human_written"
      ? `Calibrated estimate: ${(100 - pct).toFixed(1)}% human-leaning (${pct.toFixed(1)}% AI-leaning).`
      : `Calibrated estimate: ${pct.toFixed(1)}% AI-leaning (${(100 - pct).toFixed(1)}% human-leaning).`;

  const styloPct = data.agents.stylometric.p_ai !== null ? data.agents.stylometric.p_ai * 100 : null;
  const ngramPct = data.agents.ngram.p_ai !== null ? data.agents.ngram.p_ai * 100 : null;

  return (
    <aside className="tx-inspector" aria-label="Analysis results">
      {/* Primary Verdict Panel */}
      <div className="tx-panel">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "8px" }}>
          <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--tx-ink-muted)", textTransform: "uppercase", letterSpacing: "0.04em" }}>
            Result
          </span>
          <span style={{ fontSize: "12.5px", fontWeight: 600, color: verdictColor }}>
            {verdictTitle}
          </span>
        </div>

        <div style={{ fontSize: "34px", fontWeight: 700, letterSpacing: "-0.03em", marginTop: "6px", fontVariantNumeric: "tabular-nums" }}>
          {pct !== null ? `${pct.toFixed(1)}%` : "—"}
          <span style={{ fontSize: "13px", fontWeight: 500, color: "var(--tx-ink-muted)", marginLeft: "6px" }}>
            AI-leaning probability
          </span>
        </div>

        {/* Spectrum bar */}
        <div
          style={{
            height: "7px",
            borderRadius: "999px",
            background: "var(--tx-surface-subtle)",
            overflow: "hidden",
            marginTop: "12px",
          }}
        >
          <div
            style={{
              width: `${pct !== null ? Math.max(2, Math.min(100, pct)) : 0}%`,
              height: "100%",
              background: verdictColor,
              borderRadius: "999px",
              transition: "width 0.35s ease",
            }}
          />
        </div>

        <p style={{ margin: "10px 0 0", fontSize: "12.5px", color: "var(--tx-ink-secondary)", lineHeight: 1.5 }}>
          {summary}
        </p>
      </div>

      {/* Document Metrics */}
      <div className="tx-panel">
        <div className="tx-kv-list">
          <div className="tx-kv-row">
            <span style={{ color: "var(--tx-ink-secondary)" }}>Words</span>
            <span style={{ fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
              {data.n_words.toLocaleString()}
            </span>
          </div>
          <div className="tx-kv-row">
            <span style={{ color: "var(--tx-ink-secondary)" }}>Processing time</span>
            <span style={{ fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
              {Math.round(data.total_latency_ms).toLocaleString()} ms
            </span>
          </div>
          <div className="tx-kv-row">
            <span style={{ color: "var(--tx-ink-secondary)" }}>Model agreement</span>
            <span style={{ fontWeight: 600, textTransform: "capitalize" }}>
              {data.agreement_status}
            </span>
          </div>
        </div>
      </div>

      {/* Model Breakdown Mini-Bars */}
      <div className="tx-panel">
        <div style={{ fontSize: "13px", fontWeight: 600, marginBottom: "10px" }}>
          Detector Breakdown
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12.5px", marginBottom: "4px" }}>
              <span style={{ color: "var(--tx-ink-secondary)" }}>Writing style</span>
              <span style={{ fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                {styloPct !== null ? `${styloPct.toFixed(1)}%` : "—"}
              </span>
            </div>
            <div style={{ height: "5px", borderRadius: "999px", background: "var(--tx-surface-subtle)", overflow: "hidden" }}>
              <div style={{ width: `${styloPct ?? 0}%`, height: "100%", background: "var(--tx-orange)" }} />
            </div>
          </div>

          <div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12.5px", marginBottom: "4px" }}>
              <span style={{ color: "var(--tx-ink-secondary)" }}>Word patterns</span>
              <span style={{ fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                {ngramPct !== null ? `${ngramPct.toFixed(1)}%` : "—"}
              </span>
            </div>
            <div style={{ height: "5px", borderRadius: "999px", background: "var(--tx-surface-subtle)", overflow: "hidden" }}>
              <div style={{ width: `${ngramPct ?? 0}%`, height: "100%", background: "var(--tx-orange)" }} />
            </div>
          </div>
        </div>
      </div>

      {/* Selected Sentence Details */}
      {selectedSentence && (
        <div className="tx-panel" style={{ borderColor: "var(--tx-orange-border)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "6px" }}>
            <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--tx-ink-muted)" }}>
              Sentence #{selectedSentence.index + 1}
            </span>
            <span style={{ fontSize: "13px", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
              {(selectedSentence.ai_probability * 100).toFixed(1)}% AI-like
            </span>
          </div>
          <p style={{ margin: "0 0 8px", fontSize: "12.5px", color: "var(--tx-ink)", lineHeight: 1.5, fontStyle: "italic" }}>
            “{selectedSentence.text}”
          </p>
          {selectedSentence.reasons.length > 0 ? (
            <ul style={{ margin: 0, paddingLeft: "16px", fontSize: "12px", color: "var(--tx-ink-secondary)", lineHeight: 1.5 }}>
              {selectedSentence.reasons.map((r, idx) => (
                <li key={`${r.code}-${idx}`}>{r.message}</li>
              ))}
            </ul>
          ) : (
            <div style={{ fontSize: "12px", color: "var(--tx-ink-muted)" }}>
              No distinct pattern note for this sentence.
            </div>
          )}
        </div>
      )}

      <p style={{ margin: 0, fontSize: "11.5px", color: "var(--tx-ink-muted)", lineHeight: 1.5, padding: "0 2px" }}>
        {data.disclaimer}
      </p>
    </aside>
  );
}
