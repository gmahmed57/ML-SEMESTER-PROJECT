import React, { useEffect, useState } from "react";

const EDITORIAL_QUOTES = [
  {
    quote: "Style is the dress of thought; a modest dress, neat, but not gaudy, will never be out of fashion.",
    author: "Samuel Johnson",
  },
  {
    quote: "The true test of writing is not uniformity, but the unmistakable rhythm of a thinking mind.",
    author: "Textora Editorial Note",
  },
  {
    quote: "Clarity is the counterbalance of profound thoughts.",
    author: "Luc de Clapiers",
  },
];

const STEPS = [
  "Normalizing prose & segmenting sentences",
  "Extracting 20 stylometric rhythm features",
  "Evaluating 60,000 word & character n-grams",
  "Computing LangGraph consensus & calibration",
];

export function AnalyzingOverlay(): React.JSX.Element {
  const [stepIdx, setStepIdx] = useState(0);
  const [quoteIdx] = useState(() => Math.floor(Math.random() * EDITORIAL_QUOTES.length));

  useEffect(() => {
    const id = setInterval(() => {
      setStepIdx((prev) => (prev + 1) % STEPS.length);
    }, 260);
    return () => clearInterval(id);
  }, []);

  const q = EDITORIAL_QUOTES[quoteIdx];

  return (
    <div
      className="vt-card vt-animate-in"
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        minHeight: "300px",
        gap: "18px",
      }}
    >
      <div style={{ position: "relative", width: "74px", height: "74px" }}>
        <svg width="74" height="74" viewBox="0 0 74 74" className="vt-ring-spin">
          <circle
            cx="37"
            cy="37"
            r="31"
            fill="none"
            stroke="#efece6"
            strokeWidth="5"
          />
          <circle
            cx="37"
            cy="37"
            r="31"
            fill="none"
            stroke="#f97316"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray="65 130"
          />
        </svg>
        <div
          className="vt-pulse-soft"
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: 800,
            fontSize: "15px",
            color: "var(--ink-primary)",
          }}
        >
          T
        </div>
      </div>

      <div>
        <div style={{ fontSize: "14px", fontWeight: 700, color: "var(--ink-primary)" }}>
          Analyzing Passage...
        </div>
        <div style={{ fontSize: "12.5px", color: "var(--accent-orange)", marginTop: "4px", fontWeight: 600 }}>
          {STEPS[stepIdx]}
        </div>
      </div>

      <blockquote
        className="vt-serif"
        style={{
          margin: "8px 0 0",
          maxWidth: "340px",
          fontSize: "14.5px",
          fontStyle: "italic",
          color: "var(--ink-secondary)",
          lineHeight: 1.5,
        }}
      >
        “{q.quote}”
        <footer
          style={{
            fontFamily: "Plus Jakarta Sans, sans-serif",
            fontStyle: "normal",
            fontSize: "11.5px",
            color: "var(--ink-muted)",
            marginTop: "6px",
          }}
        >
          — {q.author}
        </footer>
      </blockquote>
    </div>
  );
}
