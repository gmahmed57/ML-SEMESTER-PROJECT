import { ArrowLeft, Check, Copy } from "lucide-react";
import React, { useState } from "react";
import type { AnalyzeResponse, SentenceHighlight } from "../types/api";
import { AgentComparisonCard } from "./AgentComparisonCard";
import { HighlightedDocument } from "./HighlightedDocument";

interface ResultsReportProps {
  data: AnalyzeResponse;
  filename: string | null;
  selectedSentence: SentenceHighlight | null;
  onSelectSentence: (s: SentenceHighlight) => void;
  onBackToEditor: () => void;
}

export function ResultsReport({
  data,
  filename,
  selectedSentence,
  onSelectSentence,
  onBackToEditor,
}: ResultsReportProps): React.JSX.Element {
  const [copied, setCopied] = useState(false);

  const pct = data.percent_ai;
  const isUncertain = data.verdict === "uncertain" || pct === null;

  let verdictTitle = "Mixed / Uncertain";
  let verdictColor = "var(--tx-warning)";
  let verdictBg = "var(--tx-warning-soft)";

  if (data.verdict === "ai_generated") {
    verdictTitle = "AI-Leaning";
    verdictColor = "var(--tx-error)";
    verdictBg = "var(--tx-error-soft)";
  } else if (data.verdict === "human_written") {
    verdictTitle = "Human-Leaning";
    verdictColor = "var(--tx-teal)";
    verdictBg = "var(--tx-teal-soft)";
  }

  const interpretation = isUncertain
    ? data.uncertain_reason ||
      "Passages under 40 words or with conflicting model signals are marked uncertain rather than guessed."
    : data.verdict === "human_written"
      ? `Calibrated estimate indicates ${(100 - pct).toFixed(1)}% human-leaning probability (${pct.toFixed(1)}% AI-like probability).`
      : `Calibrated estimate indicates ${pct.toFixed(1)}% AI-like probability (${(100 - pct).toFixed(1)}% human-leaning probability).`;

  const handleCopySummary = async () => {
    const styloVal =
      data.agents.stylometric.p_ai !== null
        ? `${(data.agents.stylometric.p_ai * 100).toFixed(1)}%`
        : "N/A";
    const ngramVal =
      data.agents.ngram.p_ai !== null
        ? `${(data.agents.ngram.p_ai * 100).toFixed(1)}%`
        : "N/A";

    const lines = [
      "Textora Analysis Summary",
      filename ? `Document: ${filename}` : null,
      `Assessment: ${verdictTitle}`,
      `AI-like probability: ${pct !== null ? `${pct.toFixed(1)}%` : "Uncertain"}`,
      `Words analyzed: ${data.n_words.toLocaleString()}`,
      `Model agreement: ${data.agreement_status}${data.agreement_delta !== null ? ` (${(data.agreement_delta * 100).toFixed(1)} pp difference)` : ""}`,
      `Agent 1 (Stylometric SVM): ${styloVal}`,
      `Agent 2 (TF-IDF LinearSVC): ${ngramVal}`,
      `Processing latency: ${Math.round(data.total_latency_ms)} ms`,
      `Note: ${data.disclaimer}`,
    ]
      .filter(Boolean)
      .join("\n");

    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  return (
    <main className="tx-results-container tx-page-enter">
      {/* Top Action Bar */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
          <button
            type="button"
            className="tx-btn-secondary"
            onClick={onBackToEditor}
          >
            <ArrowLeft size={14} />
            Back to Editor
          </button>
          {filename && (
            <span style={{ fontSize: "13px", fontWeight: 600, color: "var(--tx-ink)" }}>
              {filename}
            </span>
          )}
        </div>

        <button
          type="button"
          className="tx-btn-secondary"
          onClick={() => void handleCopySummary()}
        >
          {copied ? <Check size={14} color="var(--tx-teal)" /> : <Copy size={14} />}
          {copied ? "Copied summary" : "Copy Analysis Summary"}
        </button>
      </div>

      {/* Primary Assessment Banner */}
      <section className="tx-card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "20px" }}>
          <div style={{ maxWidth: "640px" }}>
            <div style={{ fontSize: "12px", fontWeight: 600, color: "var(--tx-ink-muted)", textTransform: "uppercase", letterSpacing: "0.04em" }}>
              Final Assessment
            </div>
            <div style={{ display: "flex", alignItems: "baseline", gap: "14px", flexWrap: "wrap", marginTop: "6px" }}>
              <span
                style={{
                  fontSize: "34px",
                  fontWeight: 700,
                  letterSpacing: "-0.03em",
                  color: "var(--tx-ink)",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {pct !== null ? `${pct.toFixed(1)}%` : "—"}
              </span>
              <span
                style={{
                  fontSize: "14px",
                  fontWeight: 600,
                  color: verdictColor,
                  background: verdictBg,
                  padding: "4px 10px",
                  borderRadius: "var(--tx-radius-sm)",
                }}
              >
                {verdictTitle}
              </span>
            </div>
            <p style={{ margin: "8px 0 0", fontSize: "13.5px", color: "var(--tx-ink-secondary)", lineHeight: 1.55 }}>
              {interpretation}
            </p>
          </div>

          {/* Key Metrics Strip */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, minmax(90px, auto))",
              gap: "20px",
              padding: "12px 16px",
              background: "var(--tx-bg)",
              borderRadius: "var(--tx-radius-md)",
              border: "1px solid var(--tx-border)",
            }}
          >
            <div>
              <div style={{ fontSize: "11.5px", color: "var(--tx-ink-muted)" }}>Words</div>
              <div style={{ fontSize: "16px", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                {data.n_words.toLocaleString()}
              </div>
            </div>
            <div>
              <div style={{ fontSize: "11.5px", color: "var(--tx-ink-muted)" }}>Agreement</div>
              <div style={{ fontSize: "16px", fontWeight: 700, textTransform: "capitalize" }}>
                {data.agreement_status}
              </div>
            </div>
            <div>
              <div style={{ fontSize: "11.5px", color: "var(--tx-ink-muted)" }}>Latency</div>
              <div style={{ fontSize: "16px", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                {Math.round(data.total_latency_ms).toLocaleString()} ms
              </div>
            </div>
          </div>
        </div>

        {data.warnings.length > 0 && (
          <div
            style={{
              padding: "10px 14px",
              borderRadius: "var(--tx-radius-sm)",
              background: "var(--tx-warning-soft)",
              border: "1px solid #fde68a",
              color: "var(--tx-warning)",
              fontSize: "13px",
            }}
          >
            {data.warnings.join(" ")}
          </div>
        )}

        <div style={{ fontSize: "12px", color: "var(--tx-ink-muted)", borderTop: "1px solid var(--tx-border)", paddingTop: "12px" }}>
          {data.disclaimer}
        </div>
      </section>

      {/* Sentence-Level Review + Selected Sentence Inspector */}
      <div className="tx-results-grid">
        <HighlightedDocument
          sentences={data.sentences}
          selectedIndex={selectedSentence?.index ?? null}
          onSelect={onSelectSentence}
        />

        <aside className="tx-card" style={{ position: "sticky", top: "20px", display: "flex", flexDirection: "column", gap: "12px" }}>
          <div style={{ fontSize: "12px", fontWeight: 600, color: "var(--tx-ink-muted)", textTransform: "uppercase", letterSpacing: "0.04em" }}>
            Selected Sentence
          </div>

          {selectedSentence ? (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <span style={{ fontSize: "13px", fontWeight: 600, color: "var(--tx-ink-secondary)" }}>
                  Sentence #{selectedSentence.index + 1}
                </span>
                <span style={{ fontSize: "20px", fontWeight: 700, color: "var(--tx-accent)", fontVariantNumeric: "tabular-nums" }}>
                  {(selectedSentence.ai_probability * 100).toFixed(1)}%
                  <span style={{ fontSize: "12px", fontWeight: 500, color: "var(--tx-ink-muted)", marginLeft: "4px" }}>
                    AI-like
                  </span>
                </span>
              </div>

              <p style={{ margin: 0, fontSize: "13px", color: "var(--tx-ink)", lineHeight: 1.6, background: "var(--tx-bg)", padding: "12px", borderRadius: "var(--tx-radius-sm)", border: "1px solid var(--tx-border)" }}>
                “{selectedSentence.text}”
              </p>

              <div>
                <div style={{ fontSize: "12.5px", fontWeight: 600, marginBottom: "6px" }}>
                  Pattern signals
                </div>
                {selectedSentence.reasons.length > 0 ? (
                  <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "12.5px", color: "var(--tx-ink-secondary)", lineHeight: 1.55 }}>
                    {selectedSentence.reasons.map((r, idx) => (
                      <li key={`${r.code}-${idx}`}>{r.message}</li>
                    ))}
                  </ul>
                ) : (
                  <p style={{ margin: 0, fontSize: "12.5px", color: "var(--tx-ink-muted)" }}>
                    No distinct pattern signal recorded for this sentence.
                  </p>
                )}
              </div>
            </>
          ) : (
            <p style={{ margin: 0, fontSize: "13px", color: "var(--tx-ink-muted)" }}>
              Click a highlighted sentence on the left to inspect its probability and signals.
            </p>
          )}
        </aside>
      </div>

      {/* Model-Level Analysis */}
      <AgentComparisonCard data={data} />
    </main>
  );
}
