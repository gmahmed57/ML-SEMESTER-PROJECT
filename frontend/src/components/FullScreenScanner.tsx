import React, { useEffect, useState } from "react";

const STAGE_MESSAGES = [
  "Preparing document for analysis",
  "Examining sentence rhythm and writing style",
  "Analyzing word and character patterns",
  "Comparing independent model signals",
  "Reviewing model agreement",
  "Preparing your assessment",
];

const DOCUMENT_LINE_WIDTHS = [
  "94%",
  "88%",
  "96%",
  "72%",
  "91%",
  "85%",
  "95%",
  "64%",
  "90%",
  "82%",
];

interface FullScreenScannerProps {
  filename: string | null;
  wordCount: number;
}

export function FullScreenScanner({
  filename,
  wordCount,
}: FullScreenScannerProps): React.JSX.Element {
  const [stageIndex, setStageIndex] = useState(0);
  const [activeLine, setActiveLine] = useState(0);

  useEffect(() => {
    const stageTimer = window.setInterval(() => {
      setStageIndex((prev) => (prev + 1) % STAGE_MESSAGES.length);
    }, 1150);
    const lineTimer = window.setInterval(() => {
      setActiveLine((prev) => (prev + 1) % DOCUMENT_LINE_WIDTHS.length);
    }, 320);
    return () => {
      window.clearInterval(stageTimer);
      window.clearInterval(lineTimer);
    };
  }, []);

  return (
    <div
      className="tx-scanner-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Analyzing document"
    >
      <div className="tx-scanner-shell">
        {/* Stage Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "12px", flexWrap: "wrap" }}>
          <div>
            <div style={{ fontSize: "12px", fontWeight: 600, color: "var(--tx-accent)", letterSpacing: "0.03em", textTransform: "uppercase" }}>
              Document Analysis
            </div>
            <h2
              key={stageIndex}
              style={{
                margin: "4px 0 0",
                fontSize: "21px",
                fontWeight: 700,
                letterSpacing: "-0.02em",
                color: "var(--tx-ink)",
                animation: "txFadeIn 0.3s var(--tx-ease) both",
              }}
            >
              {STAGE_MESSAGES[stageIndex]}
            </h2>
          </div>

          <div style={{ fontSize: "12.5px", color: "var(--tx-ink-muted)", fontVariantNumeric: "tabular-nums" }}>
            {filename ? `${filename} · ` : ""}
            {wordCount > 0 ? `${wordCount.toLocaleString()} words` : "Reading file"}
          </div>
        </div>

        {/* Central Document Visualization with Vertical Scanning Beam */}
        <div className="tx-scanner-doc">
          <div className="tx-scanner-beam" aria-hidden="true" />
          <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", gap: "14px" }}>
            {DOCUMENT_LINE_WIDTHS.map((width, idx) => {
              const isIlluminated = idx === activeLine || idx === (activeLine + 1) % DOCUMENT_LINE_WIDTHS.length;
              return (
                <div
                  key={idx}
                  className={`tx-scan-line ${isIlluminated ? "active" : ""}`}
                  style={{ width }}
                />
              );
            })}
          </div>
        </div>

        {/* Subtle Pattern-Analysis Signals (Indeterminate) */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", fontSize: "12px", color: "var(--tx-ink-muted)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
              <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "var(--tx-accent)", animation: "txPulseLine 1.6s ease-in-out infinite" }} />
              Sentence rhythm
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
              <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "var(--tx-teal)", animation: "txPulseLine 1.6s ease-in-out 0.4s infinite" }} />
              N-gram patterns
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
              <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "var(--tx-accent)", animation: "txPulseLine 1.6s ease-in-out 0.8s infinite" }} />
              LangGraph calibration
            </span>
          </div>
          <span>Local inference</span>
        </div>
      </div>
    </div>
  );
}
