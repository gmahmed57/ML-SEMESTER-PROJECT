import { ChevronDown, ChevronRight } from "lucide-react";
import React, { useState } from "react";
import type { AnalyzeResponse, SentenceHighlight } from "../types/api";

interface AnalysisInspectorProps {
  data: AnalyzeResponse | null;
  selectedSentence: SentenceHighlight | null;
}

export function AnalysisInspector({
  data,
  selectedSentence,
}: AnalysisInspectorProps): React.JSX.Element {
  const [agentsExpanded, setAgentsExpanded] = useState(true);

  if (!data) {
    return (
      <aside className="tx-inspector" aria-label="Assessment inspector">
        <div>
          <div style={{ fontSize: "15px", fontWeight: 600, color: "var(--tx-ink)" }}>
            Assessment
          </div>
          <p style={{ margin: "6px 0 0", fontSize: "13px", color: "var(--tx-ink-secondary)", lineHeight: 1.6 }}>
            Write or paste at least 40 words in the document editor, or upload a .docx, .pdf, .txt, or .md file, then click <strong>Analyze</strong>.
          </p>
        </div>

        <div style={{ borderTop: "1px solid var(--tx-border)", paddingTop: "14px" }}>
          <div style={{ fontSize: "12.5px", fontWeight: 600, color: "var(--tx-ink)", marginBottom: "8px" }}>
            What gets evaluated
          </div>
          <div className="tx-kv-list">
            <div className="tx-kv-row">
              <span style={{ color: "var(--tx-ink-secondary)" }}>Writing rhythm</span>
              <span style={{ fontWeight: 500 }}>Stylometric SVM</span>
            </div>
            <div className="tx-kv-row">
              <span style={{ color: "var(--tx-ink-secondary)" }}>Word &amp; phrase patterns</span>
              <span style={{ fontWeight: 500 }}>TF-IDF LinearSVC</span>
            </div>
            <div className="tx-kv-row">
              <span style={{ color: "var(--tx-ink-secondary)" }}>Sentence review</span>
              <span style={{ fontWeight: 500 }}>Inline highlights</span>
            </div>
          </div>
        </div>

        <p style={{ margin: "auto 0 0", fontSize: "12px", color: "var(--tx-ink-muted)", lineHeight: 1.55, borderTop: "1px solid var(--tx-border)", paddingTop: "14px" }}>
          Calibrated probabilities indicate pattern similarity on evaluation datasets — not proof of authorship or the exact percentage of text written by AI.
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

  const stylo = data.agents.stylometric;
  const ngram = data.agents.ngram;
  const styloPct = stylo.p_ai !== null ? stylo.p_ai * 100 : null;
  const ngramPct = ngram.p_ai !== null ? ngram.p_ai * 100 : null;

  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = pct !== null ? circumference * (1 - pct / 100) : circumference;

  return (
    <aside className="tx-inspector tx-page-enter" aria-label="Assessment inspector">
      {/* Score Reveal Header */}
      <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
        <div style={{ position: "relative", width: "84px", height: "84px", flexShrink: 0 }}>
          <svg width="84" height="84" viewBox="0 0 84 84" style={{ transform: "rotate(-90deg)" }}>
            <circle
              cx="42"
              cy="42"
              r={radius}
              fill="none"
              stroke="var(--tx-surface-muted)"
              strokeWidth="7"
            />
            <circle
              cx="42"
              cy="42"
              r={radius}
              fill="none"
              stroke={verdictColor}
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ transition: "stroke-dashoffset 0.6s cubic-bezier(0.22, 1, 0.36, 1)" }}
            />
          </svg>
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "16px",
              fontWeight: 700,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {pct !== null ? `${pct.toFixed(1)}%` : "—"}
          </div>
        </div>

        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: "17px", fontWeight: 700, color: verdictColor, lineHeight: 1.2 }}>
            {verdictTitle}
          </div>
          <p style={{ margin: "5px 0 0", fontSize: "12.5px", color: "var(--tx-ink-secondary)", lineHeight: 1.5 }}>
            {summary}
          </p>
        </div>
      </div>

      {/* Document Metrics */}
      <div style={{ borderTop: "1px solid var(--tx-border)", paddingTop: "8px" }}>
        <div className="tx-kv-list">
          <div className="tx-kv-row">
            <span style={{ color: "var(--tx-ink-secondary)" }}>Words analyzed</span>
            <span style={{ fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
              {data.n_words.toLocaleString()}
            </span>
          </div>
          <div className="tx-kv-row">
            <span style={{ color: "var(--tx-ink-secondary)" }}>Analysis duration</span>
            <span style={{ fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
              {Math.round(data.total_latency_ms).toLocaleString()} ms
            </span>
          </div>
          <div className="tx-kv-row">
            <span style={{ color: "var(--tx-ink-secondary)" }}>Model agreement</span>
            <span style={{ fontWeight: 600 }}>
              <span style={{ textTransform: "capitalize" }}>{data.agreement_status}</span>
              {data.agreement_delta !== null
                ? ` (${(data.agreement_delta * 100).toFixed(1)} pp diff)`
                : ""}
            </span>
          </div>
        </div>
      </div>

      {/* Expandable Individual Agent Comparison */}
      <div style={{ borderTop: "1px solid var(--tx-border)", paddingTop: "12px" }}>
        <button
          type="button"
          onClick={() => setAgentsExpanded((v) => !v)}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
            padding: 0,
            border: "none",
            background: "transparent",
            color: "var(--tx-ink)",
            fontFamily: "var(--tx-font)",
            fontSize: "13px",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          <span>Agent comparison</span>
          {agentsExpanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
        </button>

        {agentsExpanded && (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "12px" }}>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12.5px", marginBottom: "4px" }}>
                <span style={{ fontWeight: 500 }}>Writing style ({stylo.algorithm})</span>
                <span style={{ fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                  {styloPct !== null ? `${styloPct.toFixed(1)}%` : "—"}
                </span>
              </div>
              <div style={{ height: "5px", borderRadius: "999px", background: "var(--tx-surface-muted)", overflow: "hidden" }}>
                <div style={{ width: `${styloPct ?? 0}%`, height: "100%", background: "var(--tx-orange)", transition: "width 0.45s var(--tx-ease)" }} />
              </div>
              {stylo.reasons.length > 0 && (
                <div style={{ fontSize: "11.5px", color: "var(--tx-ink-muted)", marginTop: "4px" }}>
                  {stylo.reasons[0].message}
                </div>
              )}
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12.5px", marginBottom: "4px" }}>
                <span style={{ fontWeight: 500 }}>Word patterns ({ngram.algorithm})</span>
                <span style={{ fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                  {ngramPct !== null ? `${ngramPct.toFixed(1)}%` : "—"}
                </span>
              </div>
              <div style={{ height: "5px", borderRadius: "999px", background: "var(--tx-surface-muted)", overflow: "hidden" }}>
                <div style={{ width: `${ngramPct ?? 0}%`, height: "100%", background: "var(--tx-orange)", transition: "width 0.45s var(--tx-ease)" }} />
              </div>
              {ngram.reasons.length > 0 && (
                <div style={{ fontSize: "11.5px", color: "var(--tx-ink-muted)", marginTop: "4px" }}>
                  {ngram.reasons[0].message}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Selected Sentence Details */}
      {selectedSentence && (
        <div style={{ borderTop: "1px solid var(--tx-border)", paddingTop: "12px" }}>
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
              No distinct writing pattern recorded for this sentence.
            </div>
          )}
        </div>
      )}

      <p style={{ margin: "auto 0 0", fontSize: "11.5px", color: "var(--tx-ink-muted)", lineHeight: 1.5, borderTop: "1px solid var(--tx-border)", paddingTop: "12px" }}>
        {data.disclaimer}
      </p>
    </aside>
  );
}
