import React, { useEffect, useMemo, useState } from "react";

const ANALYSIS_MESSAGES = [
  "Preparing document for analysis.",
  "Examining writing style.",
  "Identifying word and character patterns.",
  "Comparing linguistic signals.",
  "Reviewing model agreement.",
  "Preparing the assessment.",
];

interface FullScreenScannerProps {
  text: string;
  title: string;
}

export function FullScreenScanner({ text, title }: FullScreenScannerProps): React.JSX.Element {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setStepIdx((prev) => (prev + 1) % ANALYSIS_MESSAGES.length);
    }, 1150);
    return () => window.clearInterval(id);
  }, []);

  const previewLines = useMemo(() => {
    const snippet = text.trim().slice(0, 1400);
    const sentences = snippet
      .split(/(?<=[.!?])\s+/)
      .filter(Boolean)
      .slice(0, 10);
    return sentences.length > 0 ? sentences : [snippet || "Reading uploaded document…"];
  }, [text]);

  const activeLine = stepIdx % previewLines.length;

  return (
    <div
      className="tx-scanner-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Analyzing document"
    >
      <div className="tx-scanner-frame">
        {/* Top Scanner Status */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "12px", flexWrap: "wrap" }}>
          <div>
            <div style={{ fontSize: "12px", fontWeight: 600, color: "var(--tx-orange)", letterSpacing: "0.02em" }}>
              Textora Analysis
            </div>
            <h2 style={{ margin: "2px 0 0", fontSize: "20px", fontWeight: 700, letterSpacing: "-0.02em", color: "var(--tx-ink)" }}>
              {ANALYSIS_MESSAGES[stepIdx]}
            </h2>
          </div>
          <span style={{ fontSize: "12.5px", color: "var(--tx-ink-muted)", maxWidth: "240px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {title}
          </span>
        </div>

        {/* Indeterminate Scanning Bar */}
        <div className="tx-scanner-bar-track" aria-hidden="true">
          <div className="tx-scanner-bar-thumb" />
        </div>

        {/* Central Document Sheet with Horizontal Scanning Beam */}
        <div className="tx-scanner-doc">
          <div className="tx-scanner-beam" aria-hidden="true" />
          <div style={{ position: "relative", zIndex: 1, fontSize: "15.5px", lineHeight: 1.85, color: "var(--tx-ink-secondary)" }}>
            {previewLines.map((line, i) => {
              const isIlluminated = i === activeLine;
              return (
                <span
                  key={i}
                  style={{
                    color: isIlluminated ? "var(--tx-ink)" : "var(--tx-ink-secondary)",
                    background: isIlluminated ? "rgba(234, 88, 12, 0.08)" : "transparent",
                    borderRadius: "3px",
                    padding: "1px 2px",
                    transition: "background 0.35s ease, color 0.35s ease",
                  }}
                >
                  {line}{" "}
                </span>
              );
            })}
            {text.length > 1400 && (
              <span style={{ color: "var(--tx-ink-muted)" }}>…</span>
            )}
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "var(--tx-ink-muted)" }}>
          <span>Evaluating stylometric rhythm and lexical n-gram patterns</span>
          <span>Local inference · No external LLMs</span>
        </div>
      </div>
    </div>
  );
}
