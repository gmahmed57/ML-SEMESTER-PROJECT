import React from "react";

interface ConfusionMatrixCardProps {
  title: string;
  subtitle?: string;
  tn: number;
  fp: number;
  fn: number;
  tp: number;
  threshold?: number;
  nSamples?: number;
}

export function ConfusionMatrixCard({
  title,
  subtitle,
  tn,
  fp,
  fn,
  tp,
  threshold,
  nSamples,
}: ConfusionMatrixCardProps): React.JSX.Element {
  const actualHuman = tn + fp;
  const actualAi = fn + tp;
  const pct = (val: number, total: number) =>
    total > 0 ? `${((val / total) * 100).toFixed(1)}%` : "0.0%";

  const metaLine =
    subtitle ??
    `Threshold ${threshold !== undefined ? threshold.toFixed(2) : "0.50"} · ${(nSamples ?? actualHuman + actualAi).toLocaleString()} samples`;

  return (
    <div
      className="tx-card"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "14px",
        padding: "18px 20px",
      }}
    >
      {/* Consistent 2-line Header across all cards */}
      <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
        <div
          style={{
            fontSize: "14.5px",
            fontWeight: 700,
            color: "var(--tx-ink)",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
          title={title}
        >
          {title}
        </div>
        <div style={{ fontSize: "12px", color: "var(--tx-ink-muted)", fontVariantNumeric: "tabular-nums" }}>
          {metaLine}
        </div>
      </div>

      {/* Symmetrical 2x2 Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "64px repeat(2, minmax(0, 1fr))",
          gap: "8px",
          alignItems: "center",
        }}
      >
        {/* Column Header Row */}
        <div style={{ fontSize: "11px", fontWeight: 600, color: "var(--tx-ink-muted)", textTransform: "uppercase", letterSpacing: "0.03em" }}>
          Actual
        </div>
        <div style={{ fontSize: "11.5px", fontWeight: 600, color: "var(--tx-ink-secondary)", textAlign: "center" }}>
          Pred. Human
        </div>
        <div style={{ fontSize: "11.5px", fontWeight: 600, color: "var(--tx-ink-secondary)", textAlign: "center" }}>
          Pred. AI
        </div>

        {/* Actual Human Row */}
        <div style={{ fontSize: "12px", fontWeight: 600, color: "var(--tx-ink-secondary)" }}>
          Human
        </div>
        <div
          style={{
            background: "var(--tx-teal-soft)",
            border: "1px solid rgba(23, 168, 146, 0.22)",
            borderRadius: "var(--tx-radius-sm)",
            padding: "10px 8px",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: "17px", fontWeight: 700, color: "var(--tx-teal)", fontVariantNumeric: "tabular-nums" }}>
            {tn.toLocaleString()}
          </div>
          <div style={{ fontSize: "11px", fontWeight: 500, color: "var(--tx-teal)", marginTop: "2px" }}>
            TN · {pct(tn, actualHuman)}
          </div>
        </div>
        <div
          style={{
            background: "var(--tx-error-soft)",
            border: "1px solid rgba(185, 28, 28, 0.18)",
            borderRadius: "var(--tx-radius-sm)",
            padding: "10px 8px",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: "17px", fontWeight: 700, color: "var(--tx-error)", fontVariantNumeric: "tabular-nums" }}>
            {fp.toLocaleString()}
          </div>
          <div style={{ fontSize: "11px", fontWeight: 500, color: "var(--tx-error)", marginTop: "2px" }}>
            FP · {pct(fp, actualHuman)}
          </div>
        </div>

        {/* Actual AI Row */}
        <div style={{ fontSize: "12px", fontWeight: 600, color: "var(--tx-ink-secondary)" }}>
          AI
        </div>
        <div
          style={{
            background: "var(--tx-warning-soft)",
            border: "1px solid rgba(180, 83, 9, 0.18)",
            borderRadius: "var(--tx-radius-sm)",
            padding: "10px 8px",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: "17px", fontWeight: 700, color: "var(--tx-warning)", fontVariantNumeric: "tabular-nums" }}>
            {fn.toLocaleString()}
          </div>
          <div style={{ fontSize: "11px", fontWeight: 500, color: "var(--tx-warning)", marginTop: "2px" }}>
            FN · {pct(fn, actualAi)}
          </div>
        </div>
        <div
          style={{
            background: "var(--tx-surface-blue)",
            border: "1px solid rgba(80, 101, 232, 0.22)",
            borderRadius: "var(--tx-radius-sm)",
            padding: "10px 8px",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: "17px", fontWeight: 700, color: "var(--tx-accent)", fontVariantNumeric: "tabular-nums" }}>
            {tp.toLocaleString()}
          </div>
          <div style={{ fontSize: "11px", fontWeight: 500, color: "var(--tx-accent)", marginTop: "2px" }}>
            TP · {pct(tp, actualAi)}
          </div>
        </div>
      </div>
    </div>
  );
}
