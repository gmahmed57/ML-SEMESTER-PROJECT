import { FileText, ShieldCheck, Zap } from "lucide-react";
import React from "react";
import type { AnalyzeResponse } from "../types/api";

export function ProbabilityGauge({ data }: { data: AnalyzeResponse }): React.JSX.Element {
  const pct = data.percent_ai;
  const pctHuman = data.percent_human;
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const filled = pct !== null ? (Math.max(0, Math.min(100, pct)) / 100) * circumference : 0;

  let ringColor = "#9ca3af";
  let titleText = "Uncertain";
  let titleColor = "#4b5563";
  let descText = "Insufficient signal to classify reliably.";

  if (data.verdict === "ai_generated") {
    ringColor = "#f97316";
    titleText = "Likely AI-Generated";
    titleColor = "#f97316";
    descText = `This text has a ${pct?.toFixed(1)}% probability of being AI-generated.`;
  } else if (data.verdict === "human_written") {
    ringColor = "#16a34a";
    titleText = "Likely Human-Written";
    titleColor = "#16a34a";
    descText = `This text has a ${pctHuman?.toFixed(1)}% probability of being human-written.`;
  } else if (data.uncertain_reason === "too_short") {
    titleText = "Too Short (< 40 words)";
    descText = "Provide at least 40 words for a reliable calibrated estimate.";
  } else if (data.uncertain_reason === "agents_disagree") {
    titleText = "Mixed / Disagreement";
    descText = "Independent detectors disagreed; result withheld rather than guessed.";
  } else if (data.uncertain_reason === "borderline") {
    ringColor = "#f97316";
    titleText = "Mixed / Borderline";
    titleColor = "#ea580c";
    descText = `This text has a ${pct?.toFixed(1)}% probability of being AI-generated.`;
  }

  return (
    <div className="vt-card vt-animate-in" style={{ display: "flex", flexDirection: "column", gap: "20px", height: "100%" }}>
      <div style={{ fontSize: "16px", fontWeight: 700, color: "var(--ink-primary)" }}>
        Detection Result
      </div>

      {/* Circular Donut Gauge + Status */}
      <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
        <div style={{ position: "relative", width: "108px", height: "108px", flexShrink: 0 }}>
          <svg width="108" height="108" viewBox="0 0 108 108" style={{ transform: "rotate(-90deg)" }}>
            <circle
              cx="54"
              cy="54"
              r={radius}
              fill="none"
              stroke="#ffedd5"
              strokeWidth="10"
            />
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
                style={{ transition: "stroke-dasharray 0.75s cubic-bezier(0.22, 1, 0.36, 1)" }}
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
              fontWeight: 800,
              color: "var(--ink-primary)",
            }}
          >
            {pct !== null ? `${pct.toFixed(1)}%` : "—"}
          </div>
        </div>

        <div>
          <div style={{ fontSize: "20px", fontWeight: 800, color: titleColor, lineHeight: 1.2 }}>
            {titleText}
          </div>
          <p style={{ margin: "6px 0 0", fontSize: "13px", color: "var(--ink-secondary)", lineHeight: 1.45 }}>
            {descText}
          </p>
        </div>
      </div>

      {/* 3-Column Stats */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr 1fr",
          gap: "10px",
          paddingTop: "14px",
          borderTop: "1px solid var(--border-subtle)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <FileText size={16} color="var(--ink-muted)" />
          <div>
            <div style={{ fontSize: "11px", color: "var(--ink-muted)" }}>Words</div>
            <div style={{ fontSize: "13.5px", fontWeight: 700 }}>{data.n_words}</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <Zap size={16} color="var(--ink-muted)" />
          <div>
            <div style={{ fontSize: "11px", color: "var(--ink-muted)" }}>Latency</div>
            <div style={{ fontSize: "13.5px", fontWeight: 700 }}>{Math.round(data.total_latency_ms)} ms</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <ShieldCheck size={16} color="var(--ink-muted)" />
          <div>
            <div style={{ fontSize: "11px", color: "var(--ink-muted)" }}>Consensus</div>
            <div style={{ fontSize: "13.5px", fontWeight: 700, textTransform: "capitalize" }}>
              {data.agreement_status}
            </div>
          </div>
        </div>
      </div>

      {/* Signal Analysis Stacked Bar */}
      <div style={{ display: "flex", flexDirection: "column", gap: "8px", paddingTop: "8px", borderTop: "1px solid var(--border-subtle)" }}>
        <div style={{ fontSize: "13px", fontWeight: 700 }}>Signal Analysis</div>
        <div style={{ height: "8px", borderRadius: "999px", background: "#e5e7eb", overflow: "hidden" }}>
          <div
            style={{
              width: `${pct ?? 0}%`,
              height: "100%",
              background: ringColor,
              borderRadius: "999px",
              transition: "width 0.7s cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "var(--ink-secondary)" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: ringColor }} />
            AI Signals
          </span>
          <strong>{pct !== null ? `${pct.toFixed(1)}%` : "—"}</strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "var(--ink-secondary)" }}>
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
