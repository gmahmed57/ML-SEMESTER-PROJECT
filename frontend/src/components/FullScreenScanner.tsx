import { AnimatePresence, motion } from "framer-motion";
import { FileSearch } from "lucide-react";
import React, { useEffect, useState } from "react";

const STAGE_MESSAGES = [
  "Preparing document for analysis",
  "Examining sentence rhythm and writing style",
  "Analyzing word and character patterns",
  "Comparing independent model signals",
  "Reviewing model agreement",
  "Preparing your assessment",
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

  useEffect(() => {
    const timer = window.setInterval(() => {
      setStageIndex((prev) => (prev + 1) % STAGE_MESSAGES.length);
    }, 1150);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className="tx-scanner-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Analyzing document"
    >
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        style={{
          width: "100%",
          maxWidth: "460px",
          background: "var(--tx-surface)",
          border: "1px solid var(--tx-border)",
          borderRadius: "14px",
          boxShadow: "0 18px 48px rgba(17, 24, 39, 0.08)",
          padding: "36px 32px 30px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          gap: "22px",
        }}
      >
        {/* Precision Framer Motion Orbital Loader */}
        <div style={{ position: "relative", width: "88px", height: "88px", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <motion.svg
            width="88"
            height="88"
            viewBox="0 0 88 88"
            style={{ position: "absolute", inset: 0 }}
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 2.6, ease: "linear" }}
          >
            <circle
              cx="44"
              cy="44"
              r="38"
              fill="none"
              stroke="var(--tx-border)"
              strokeWidth="2.5"
            />
            <circle
              cx="44"
              cy="44"
              r="38"
              fill="none"
              stroke="var(--tx-accent)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="64 180"
            />
          </motion.svg>

          <motion.svg
            width="64"
            height="64"
            viewBox="0 0 64 64"
            style={{ position: "absolute" }}
            animate={{ rotate: -360 }}
            transition={{ repeat: Infinity, duration: 3.8, ease: "linear" }}
          >
            <circle
              cx="32"
              cy="32"
              r="26"
              fill="none"
              stroke="var(--tx-teal)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="34 130"
              opacity={0.85}
            />
          </motion.svg>

          <div
            style={{
              width: "40px",
              height: "40px",
              borderRadius: "10px",
              background: "var(--tx-surface-blue)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--tx-accent)",
            }}
          >
            <FileSearch size={19} strokeWidth={2} />
          </div>
        </div>

        {/* Crossfading Stage Description */}
        <div style={{ width: "100%" }}>
          <div style={{ fontSize: "11.5px", fontWeight: 600, color: "var(--tx-accent)", letterSpacing: "0.06em", textTransform: "uppercase" }}>
            Textora Analysis
          </div>
          <div style={{ minHeight: "30px", marginTop: "6px", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <AnimatePresence mode="wait">
              <motion.h2
                key={stageIndex}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  margin: 0,
                  fontSize: "17px",
                  fontWeight: 600,
                  letterSpacing: "-0.01em",
                  color: "var(--tx-ink)",
                }}
              >
                {STAGE_MESSAGES[stageIndex]}
              </motion.h2>
            </AnimatePresence>
          </div>
          <div style={{ marginTop: "6px", fontSize: "12.5px", color: "var(--tx-ink-muted)", fontVariantNumeric: "tabular-nums" }}>
            {filename ? `${filename} · ` : ""}
            {wordCount > 0 ? `${wordCount.toLocaleString()} words` : "Preparing text"}
          </div>
        </div>

        {/* Calm Hairline Spectrum Wave */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "5px", height: "22px" }} aria-hidden="true">
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <motion.span
              key={i}
              animate={{
                scaleY: [0.35, 1, 0.45],
                opacity: [0.45, 1, 0.45],
              }}
              transition={{
                repeat: Infinity,
                duration: 1.25,
                delay: i * 0.11,
                ease: "easeInOut",
              }}
              style={{
                width: "3px",
                height: "20px",
                borderRadius: "999px",
                background: i % 2 === 0 ? "var(--tx-accent)" : "var(--tx-teal)",
                transformOrigin: "center",
              }}
            />
          ))}
        </div>

        {/* Indeterminate Track */}
        <div style={{ width: "100%", height: "3px", borderRadius: "999px", background: "var(--tx-surface-subtle)", overflow: "hidden", position: "relative" }}>
          <motion.div
            animate={{ x: ["-40%", "140%"] }}
            transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
            style={{
              width: "40%",
              height: "100%",
              borderRadius: "999px",
              background: "linear-gradient(90deg, var(--tx-accent), var(--tx-teal))",
            }}
          />
        </div>

        <div style={{ fontSize: "11.5px", color: "var(--tx-ink-muted)" }}>
          Dual-model calibration via local inference
        </div>
      </motion.div>
    </motion.div>
  );
}
