import React, { useEffect, useState } from "react";

const QUOTES = [
  {
    quote: "Style is the dress of thought; a modest dress, neat, but not gaudy, will never be out of fashion.",
    author: "Samuel Johnson",
  },
  {
    quote: "Clarity is the counterbalance of profound thoughts.",
    author: "Luc de Clapiers",
  },
  {
    quote: "The true test of writing is not uniformity, but the unmistakable rhythm of a thinking mind.",
    author: "Textora Editorial Note",
  },
];

const STAGES = [
  "Normalizing text & segmenting sentences",
  "Extracting stylometric rhythm features",
  "Scoring lexical n-gram distributions",
  "Calibrating consensus & sentence signals",
];

export function AnalyzingOverlay(): React.JSX.Element {
  const [stageIdx, setStageIdx] = useState(0);
  const [quoteIdx] = useState(() => Math.floor(Math.random() * QUOTES.length));

  useEffect(() => {
    const id = setInterval(() => {
      setStageIdx((prev) => (prev + 1) % STAGES.length);
    }, 260);
    return () => clearInterval(id);
  }, []);

  const q = QUOTES[quoteIdx];

  return (
    <div
      className="tx-card"
      style={{
        height: "100%",
        minHeight: "340px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        gap: "16px",
      }}
    >
      <svg width="44" height="44" viewBox="0 0 44 44" className="tx-spin" aria-hidden="true">
        <circle cx="22" cy="22" r="18" fill="none" stroke="var(--tx-border)" strokeWidth="3.5" />
        <circle
          cx="22"
          cy="22"
          r="18"
          fill="none"
          stroke="var(--tx-orange)"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray="42 75"
        />
      </svg>

      <div>
        <div style={{ fontSize: "14px", fontWeight: 600, color: "var(--tx-ink)" }}>
          Analyzing Document
        </div>
        <div style={{ fontSize: "12.5px", color: "var(--tx-orange)", marginTop: "4px", fontWeight: 500 }}>
          {STAGES[stageIdx]}
        </div>
      </div>

      <blockquote
        style={{
          margin: "8px 0 0",
          maxWidth: "320px",
          fontSize: "13px",
          fontStyle: "italic",
          color: "var(--tx-ink-secondary)",
          lineHeight: 1.55,
        }}
      >
        “{q.quote}”
        <footer style={{ fontStyle: "normal", fontSize: "11.5px", color: "var(--tx-ink-muted)", marginTop: "6px" }}>
          — {q.author}
        </footer>
      </blockquote>
    </div>
  );
}
