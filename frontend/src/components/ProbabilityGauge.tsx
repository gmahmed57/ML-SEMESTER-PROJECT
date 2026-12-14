import React from "react";
import type { AnalyzeResponse } from "../types/api";

export function ProbabilityGauge({ data }: { data: AnalyzeResponse }): React.JSX.Element {
  const pct = data.percent_ai;
  const arcLen = 220;
  const filled = pct !== null ? (Math.max(0, Math.min(100, pct)) / 100) * arcLen : 0;

  let stroke = "#78716c";
  let badgeBg = "#efece6";
  let badgeFg = "#57534e";
  let label = "Uncertain";

  if (data.verdict === "ai_generated") {
    stroke = "#f97316";
    badgeBg = "#ffedd5";
    badgeFg = "#9a3412";
    label = "Likely Machine-Generated";
  } else if (data.verdict === "human_written") {
    stroke = "#16a34a";
    badgeBg = "#dcfce7";
    badgeFg = "#166534";
    label = "Likely Human-Written";
  } else if (data.uncertain_reason === "too_short") {
    label = "Uncertain (< 40 words)";
  } else if (data.uncertain_reason === "agents_disagree") {
    label = "Uncertain (Agents Disagree)";
  } else if (data.uncertain_reason === "borderline") {
    stroke = "#d97706";
    badgeBg = "#fef3c7";
    badgeFg = "#92400e";
    label = "Borderline / Inconclusive";
  }

  return (
    <div className="vt-card vt-animate-in" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: "13px", fontWeight: 700, color: "var(--ink-secondary)" }}>
          Calibrated Estimate
        </span>
        <span
          style={{
            padding: "5px 12px",
            borderRadius: "999px",
            fontSize: "12px",
            fontWeight: 700,
            background: badgeBg,
            color: badgeFg,
          }}
        >
          {label}
        </span>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "20px", padding: "6px 0" }}>
        <svg width="160" height="92" viewBox="0 0 180 102" aria-label="Probability gauge">
          <path
            d="M 20 90 A 70 70 0 0 1 160 90"
            fill="none"
            stroke="#efece6"
            strokeWidth="14"
            strokeLinecap="round"
          />
          {pct !== null && (
            <path
              d="M 20 90 A 70 70 0 0 1 160 90"
              fill="none"
              stroke={stroke}
              strokeWidth="14"
              strokeLinecap="round"
              strokeDasharray={`${filled} ${arcLen}`}
              style={{ transition: "stroke-dasharray 0.7s cubic-bezier(0.22, 1, 0.36, 1)" }}
            />
          )}
        </svg>

        <div>
          <div style={{ fontSize: "38px", fontWeight: 800, letterSpacing: "-0.03em", lineHeight: 1 }}>
            {pct !== null ? `${pct.toFixed(1)}%` : "—"}
          </div>
          <div style={{ fontSize: "12.5px", color: "var(--ink-muted)", marginTop: "6px" }}>
            {pct !== null
              ? `AI-generated probability · ${data.percent_human?.toFixed(1)}% Human`
              : "Score withheld by safety guardrail"}
          </div>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr 1fr",
          gap: "8px",
          background: "var(--bg-canvas)",
          padding: "12px",
          borderRadius: "14px",
          fontSize: "12px",
        }}
      >
        <div>
          <div style={{ color: "var(--ink-muted)" }}>Agreement</div>
          <div style={{ fontWeight: 700, marginTop: "2px", textTransform: "capitalize" }}>
            {data.agreement_status}
          </div>
        </div>
        <div>
          <div style={{ color: "var(--ink-muted)" }}>Words</div>
          <div style={{ fontWeight: 700, marginTop: "2px" }}>{data.n_words}</div>
        </div>
        <div>
          <div style={{ color: "var(--ink-muted)" }}>Latency</div>
          <div style={{ fontWeight: 700, marginTop: "2px" }}>{data.total_latency_ms} ms</div>
        </div>
      </div>

      <p style={{ margin: 0, fontSize: "11.5px", color: "var(--ink-muted)", lineHeight: 1.45 }}>
        {data.disclaimer}
      </p>
    </div>
  );
}
