import React, { useEffect, useState } from "react";

const EDITORIAL_QUOTES = [
  {
    quote: "Style is the dress of thought; a modest dress, neat, but not gaudy, will never be out of fashion.",
    author: "Samuel Johnson",
  },
  {
    quote: "The true test of writing is not uniformity, but the unmistakable rhythm of a thinking mind.",
    author: "Editorial Note",
  },
  {
    quote: "Clarity is the counterbalance of profound thoughts.",
    author: "Luc de Clapiers",
  },
];

const STEPS = [
  "Segmenting passage & checking readability",
  "Measuring sentence cadence & structural rhythm",
  "Evaluating lexical & phrasing patterns",
  "Calibrating final origin estimate",
];

export function AnalyzingOverlay(): React.JSX.Element {
  const [stepIdx, setStepIdx] = useState(0);
  const [quoteIdx] = useState(() => Math.floor(Math.random() * EDITORIAL_QUOTES.length));

  useEffect(() => {
    const id = setInterval(() => {
      setStepIdx((prev) => (prev + 1) % STEPS.length);
    }, 280);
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
        minHeight: "340px",
        gap: "18px",
      }}
    >
      <div style={{ position: "relative", width: "78px", height: "78px" }}>
        <svg width="78" height="78" viewBox="0 0 78 78" className="vt-ring-spin">
          <circle cx="39" cy="39" r="32" fill="none" stroke="#efece6" strokeWidth="5" />
          <circle
            cx="39"
            cy="39"
            r="32"
            fill="none"
            stroke="#f97316"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray="68 135"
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
          }}
        >
          <img
            src="/logo.png"
            alt="Textora"
            width={30}
            height={30}
            style={{ borderRadius: "8px", objectFit: "cover" }}
          />
        </div>
      </div>

      <div style={{ width: "100%", maxWidth: "280px" }}>
        <div style={{ fontSize: "14px", fontWeight: 700, color: "var(--ink-primary)" }}>
          Analyzing Document…
        </div>
        <div style={{ fontSize: "12px", color: "var(--accent-orange)", marginTop: "4px", fontWeight: 600 }}>
          {STEPS[stepIdx]}
        </div>
        <div
          style={{
            marginTop: "10px",
            height: "4px",
            borderRadius: "999px",
            background: "var(--bg-subtle)",
            overflow: "hidden",
          }}
        >
          <div
            className="vt-progress-fill"
            style={{
              height: "100%",
              background: "var(--accent-orange)",
              borderRadius: "999px",
            }}
          />
        </div>
      </div>

      <blockquote
        className="vt-serif"
        style={{
          margin: "4px 0 0",
          maxWidth: "330px",
          fontSize: "14.5px",
          fontStyle: "italic",
          color: "var(--ink-secondary)",
          lineHeight: 1.55,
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
