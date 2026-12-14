import { Clock, FileText, GitCompare } from "lucide-react";
import React from "react";
import type { AnalyzeResponse } from "../types/api";

export function ProbabilityGauge({ data }: { data: AnalyzeResponse }): React.JSX.Element {
  const pct = data.percent_ai;
  const pctHuman = data.percent_human;
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const filled = pct !== null ? (Math.max(0, Math.min(100, pct)) / 100) * circumference : 0;

  let ringColor = "var(--tx-ink-muted)";
  let classification = "Mixed / Borderline";
  let summary = "Insufficient signal to classify reliably.";

  if (data.verdict === "ai_generated") {
    ringColor = "var(--tx-orange)";
    classification = "AI-Leaning";
    summary = `Calibrated estimate: ${pct?.toFixed(1)}% AI-generated, ${pctHuman?.toFixed(1)}% human-written.`;
  } else if (data.verdict === "human_written") {
    ringColor = "var(--tx-success)";
    classification = "Human-Leaning";
    summary = `Calibrated estimate: ${pctHuman?.toFixed(1)}% human-written, ${pct?.toFixed(1)}% AI-generated.`;
  } else if (data.uncertain_reason === "too_short") {
    classification = "Uncertain (< 40 words)";
    summary = "Passages under 40 words lack statistical stability and are withheld.";
  } else if (data.uncertain_reason === "agents_disagree") {
    classification = "Mixed / Disagreement";
    summary = "Independent detectors disagreed beyond threshold; score withheld.";
  } else if (data.uncertain_reason === "borderline") {
    ringColor = "var(--tx-warning)";
    classification = "Mixed / Borderline";
    summary = `Calibrated estimate: ${pct?.toFixed(1)}% AI-generated, ${pctHuman?.toFixed(1)}% human-written.`;
  }

  const flaggedCount = data.sentences.filter(
    (s) => s.label === "ai_strong" || s.label === "ai_moderate"
  ).length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px", height: "100%" }}>
      <div className="tx-card tx-stagger-1" style={{ display: "flex", flexDirection: "column", gap: "18px", flex: 1 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ margin: 0, fontSize: "15px", fontWeight: 600 }}>Detection Result</h2>
          <span style={{ fontSize: "12px", color: "var(--tx-ink-secondary)", fontWeight: 600 }}>
            {classification}
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div style={{ position: "relative", width: "102px", height: "102px", flexShrink: 0 }}>
            <svg width="102" height="102" viewBox="0 0 102 102" style={{ transform: "rotate(-90deg)" }}>
              <circle cx="51" cy="51" r={radius} fill="none" stroke="var(--tx-surface-muted)" strokeWidth="9" />
              {pct !== null && (
                <circle
                  cx="51"
                  cy="51"
                  r={radius}
                  fill="none"
                  stroke={ringColor}
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={`${filled} ${circumference}`}
                  style={{ transition: "stroke-dasharray 0.7s cubic-bezier(0.22, 1, 0.36, 1)" }}
                />
              )}
            </svg>
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "20px",
                fontWeight: 700,
                color: "var(--tx-ink)",
              }}
            >
              {pct !== null ? `${pct.toFixed(1)}%` : "—"}
            </div>
          </div>

          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: "18px", fontWeight: 700, color: ringColor, lineHeight: 1.25 }}>
              {classification}
            </div>
            <p style={{ margin: "6px 0 0", fontSize: "13px", color: "var(--tx-ink-secondary)", lineHeight: 1.5 }}>
              {summary}
            </p>
          </div>
        </div>

        <div
          className="tx-grid-3"
          style={{
            paddingTop: "14px",
            borderTop: "1px solid var(--tx-border)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <FileText size={15} color="var(--tx-ink-secondary)" />
            <div>
              <div style={{ fontSize: "11.5px", color: "var(--tx-ink-secondary)" }}>Words</div>
              <div style={{ fontSize: "13.5px", fontWeight: 600 }}>{data.n_words.toLocaleString()}</div>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Clock size={15} color="var(--tx-ink-secondary)" />
            <div>
              <div style={{ fontSize: "11.5px", color: "var(--tx-ink-secondary)" }}>Latency</div>
              <div style={{ fontSize: "13.5px", fontWeight: 600 }}>{Math.round(data.total_latency_ms)} ms</div>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <GitCompare size={15} color="var(--tx-ink-secondary)" />
            <div>
              <div style={{ fontSize: "11.5px", color: "var(--tx-ink-secondary)" }}>Consensus</div>
              <div style={{ fontSize: "13.5px", fontWeight: 600, textTransform: "capitalize" }}>
                {data.agreement_status}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Warm Orange Bento Summary Card */}
      <div className="tx-card-accent tx-stagger-2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
        <div>
          <div style={{ fontSize: "11.5px", opacity: 0.9 }}>AI vs. Human Split</div>
          <div style={{ fontSize: "24px", fontWeight: 700, marginTop: "2px" }}>
            {pct !== null ? `${pct.toFixed(1)}%` : "—"}
            <span style={{ fontSize: "12.5px", fontWeight: 500, opacity: 0.9 }}>
              {pctHuman !== null ? ` / ${pctHuman.toFixed(1)}%` : ""}
            </span>
          </div>
        </div>
        <div>
          <div style={{ fontSize: "11.5px", opacity: 0.9 }}>Flagged Sentences</div>
          <div style={{ fontSize: "24px", fontWeight: 700, marginTop: "2px" }}>
            {flaggedCount}
            <span style={{ fontSize: "12.5px", fontWeight: 500, opacity: 0.9 }}>
              {" "}/ {data.sentences.length}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
