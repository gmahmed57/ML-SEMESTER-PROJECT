import { Clock, FileText, GitCompare } from "lucide-react";
import React from "react";
import type { AnalyzeResponse } from "../types/api";

export function ProbabilityGauge({ data }: { data: AnalyzeResponse }): React.JSX.Element {
  const pct = data.percent_ai;
  const pctHuman = data.percent_human;
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const filled = pct !== null ? (Math.max(0, Math.min(100, pct)) / 100) * circumference : 0;

  let ringColor = "var(--tx-ink-muted)";
  let classification = "Mixed / Borderline";
  let summary = "Insufficient signal to classify reliably.";

  if (data.verdict === "ai_generated") {
    ringColor = "var(--tx-orange)";
    classification = "AI-Leaning";
    summary = `This passage has a ${pct?.toFixed(1)}% calibrated probability of being AI-generated.`;
  } else if (data.verdict === "human_written") {
    ringColor = "var(--tx-success)";
    classification = "Human-Leaning";
    summary = `This passage has a ${pctHuman?.toFixed(1)}% calibrated probability of being human-written.`;
  } else if (data.uncertain_reason === "too_short") {
    classification = "Uncertain (< 40 words)";
    summary = "Passages under 40 words lack statistical stability and are withheld.";
  } else if (data.uncertain_reason === "agents_disagree") {
    classification = "Mixed / Disagreement";
    summary = "Independent detectors disagreed beyond threshold; score withheld.";
  } else if (data.uncertain_reason === "borderline") {
    ringColor = "var(--tx-warning)";
    classification = "Mixed / Borderline";
    summary = `This passage has a ${pct?.toFixed(1)}% calibrated probability of being AI-generated.`;
  }

  return (
    <div className="tx-card tx-stagger-2" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "20px", height: "100%" }}>
      <div style={{ fontSize: "16px", fontWeight: 700 }}>Detection Result</div>

      <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
        <div style={{ position: "relative", width: "108px", height: "108px", flexShrink: 0 }}>
          <svg width="108" height="108" viewBox="0 0 108 108" style={{ transform: "rotate(-90deg)" }}>
            <circle cx="54" cy="54" r={radius} fill="none" stroke="var(--tx-orange-soft)" strokeWidth="10" />
            {pct !== null && (
              <circle
                cx="54"
                cy="54"
                r={radius}
                fill="none"
                stroke={ringColor}
                strokeWidth="10"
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
              fontSize: "21px",
              fontWeight: 700,
              color: "var(--tx-ink)",
            }}
          >
            {pct !== null ? `${pct.toFixed(1)}%` : "—"}
          </div>
        </div>

        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: "20px", fontWeight: 700, color: ringColor, lineHeight: 1.25 }}>
            {classification}
          </div>
          <p style={{ margin: "6px 0 0", fontSize: "13px", color: "var(--tx-ink-secondary)", lineHeight: 1.5 }}>
            {summary}
          </p>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          paddingTop: "16px",
          borderTop: "1px solid var(--tx-border)",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "4px", paddingRight: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", fontWeight: 500, color: "var(--tx-ink-secondary)" }}>
            <FileText size={13} />
            <span>Words</span>
          </div>
          <div style={{ fontSize: "15px", fontWeight: 700, fontVariantNumeric: "tabular-nums", color: "var(--tx-ink)" }}>
            {data.n_words.toLocaleString()}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "4px", padding: "0 12px", borderLeft: "1px solid var(--tx-border)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", fontWeight: 500, color: "var(--tx-ink-secondary)" }}>
            <Clock size={13} />
            <span>Latency</span>
          </div>
          <div style={{ fontSize: "15px", fontWeight: 700, fontVariantNumeric: "tabular-nums", color: "var(--tx-ink)" }}>
            {Math.round(data.total_latency_ms).toLocaleString()} ms
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "4px", paddingLeft: "12px", borderLeft: "1px solid var(--tx-border)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", fontWeight: 500, color: "var(--tx-ink-secondary)" }}>
            <GitCompare size={13} />
            <span>Consensus</span>
          </div>
          <div style={{ fontSize: "15px", fontWeight: 700, textTransform: "capitalize", color: "var(--tx-ink)" }}>
            {data.agreement_status}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "8px", paddingTop: "14px", borderTop: "1px solid var(--tx-border)" }}>
        <div style={{ fontSize: "13px", fontWeight: 600 }}>Signal Analysis</div>
        <div style={{ height: "7px", borderRadius: "999px", background: "var(--tx-surface-muted)", overflow: "hidden" }}>
          <div
            className="tx-bar-fill"
            style={{
              width: `${pct ?? 0}%`,
              height: "100%",
              background: ringColor,
              borderRadius: "999px",
            }}
          />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12.5px", color: "var(--tx-ink-secondary)" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: ringColor }} />
            AI Signals
          </span>
          <strong>{pct !== null ? `${pct.toFixed(1)}%` : "—"}</strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12.5px", color: "var(--tx-ink-secondary)" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#d1d5db" }} />
            Human Signals
          </span>
          <strong>{pctHuman !== null ? `${pctHuman.toFixed(1)}%` : "—"}</strong>
        </div>
      </div>
    </div>
  );
}
