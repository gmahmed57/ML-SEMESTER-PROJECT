import { animate, motion, useMotionValue } from "framer-motion";
import { Activity, ArrowLeft, Check, FileDown, FileText, GitCompare, ShieldCheck } from "lucide-react";
import React, { useEffect, useState } from "react";
import type { AnalyzeResponse, SentenceHighlight } from "../types/api";
import { downloadAssessmentPdf, type SentenceFilter } from "../utils/pdfReport";
import { AgentComparisonCard } from "./AgentComparisonCard";
import { HighlightedDocument, SentenceTierLegend } from "./HighlightedDocument";
import { KpiStatCard } from "./KpiStatCard";

interface ResultsReportProps {
  data: AnalyzeResponse;
  filename: string | null;
  selectedSentence: SentenceHighlight | null;
  onSelectSentence: (s: SentenceHighlight) => void;
  onBackToEditor: () => void;
}

const EASE = [0.22, 1, 0.36, 1] as const;

function AnimatedPercent({ value }: { value: number | null }): React.JSX.Element {
  const mv = useMotionValue(0);
  const [display, setDisplay] = useState(value !== null ? "0.0%" : "—");

  useEffect(() => {
    if (value === null) {
      setDisplay("—");
      return;
    }
    mv.set(0);
    const controls = animate(mv, value, {
      duration: 0.65,
      ease: EASE,
      onUpdate: (latest) => setDisplay(`${latest.toFixed(1)}%`),
    });
    return () => controls.stop();
  }, [value, mv]);

  return <>{display}</>;
}

export function ResultsReport({
  data,
  filename,
  selectedSentence,
  onSelectSentence,
  onBackToEditor,
}: ResultsReportProps): React.JSX.Element {
  const [downloaded, setDownloaded] = useState(false);
  const [sentenceFilter, setSentenceFilter] = useState<SentenceFilter>("all");

  const pct = data.percent_ai;
  const humanPct = pct !== null ? 100 - pct : null;
  const isUncertain = data.verdict === "uncertain" || pct === null;

  let verdictTitle = "Mixed / Uncertain";
  let verdictTone = "var(--tx-warning)";

  if (data.verdict === "ai_generated") {
    verdictTitle = "AI-Leaning";
    verdictTone = "var(--tx-error)";
  } else if (data.verdict === "human_written") {
    verdictTitle = "Human-Leaning";
    verdictTone = "var(--tx-teal)";
  }

  const interpretation = isUncertain
    ? data.uncertain_reason ||
      "Passages under 40 words or with conflicting model signals are marked uncertain rather than guessed."
    : data.verdict === "human_written"
      ? `Calibrated estimate indicates ${humanPct!.toFixed(1)}% human-leaning probability (${pct.toFixed(1)}% AI-like probability).`
      : `Calibrated estimate indicates ${pct.toFixed(1)}% AI-like probability (${humanPct!.toFixed(1)}% human-leaning probability).`;

  const flaggedCount = data.sentences.filter(
    (s) => s.label === "ai_strong" || s.label === "ai_moderate"
  ).length;

  const styloPct =
    data.agents.stylometric.p_ai !== null
      ? `${(data.agents.stylometric.p_ai * 100).toFixed(1)}%`
      : "N/A";
  const ngramPct =
    data.agents.ngram.p_ai !== null
      ? `${(data.agents.ngram.p_ai * 100).toFixed(1)}%`
      : "N/A";

  const handleDownloadPdf = async () => {
    await downloadAssessmentPdf(data, filename, sentenceFilter);
    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 2200);
  };

  return (
    <motion.main
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: EASE }}
      className="tx-results-container"
    >
      {/* Top Action Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "14px", flexWrap: "wrap" }}>
          <button
            type="button"
            className="tx-btn-secondary"
            onClick={onBackToEditor}
          >
            <ArrowLeft size={14} />
            Back to Editor
          </button>
          <div>
            <h1 style={{ margin: 0, fontSize: "22px", fontWeight: 700, letterSpacing: "-0.02em", color: "var(--tx-ink)" }}>
              Final Assessment
            </h1>
            {filename && (
              <div style={{ fontSize: "12.5px", color: "var(--tx-ink-muted)", marginTop: "2px" }}>
                Document: <strong style={{ color: "var(--tx-ink-secondary)" }}>{filename}</strong>
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          className="tx-btn-primary"
          onClick={() => void handleDownloadPdf()}
        >
          {downloaded ? <Check size={15} /> : <FileDown size={15} />}
          {downloaded ? "PDF Downloaded" : "Download PDF Report"}
        </button>
      </div>

      {/* Warning Notice (if short passage or mixed signal) */}
      {data.warnings.length > 0 && (
        <div
          style={{
            padding: "11px 16px",
            borderRadius: "var(--tx-radius-md)",
            background: "var(--tx-warning-soft)",
            border: "1px solid #fde68a",
            color: "var(--tx-warning)",
            fontSize: "13px",
          }}
        >
          {data.warnings.join(" ")}
        </div>
      )}

      {/* Row 1: 4-Column Modern KPI Strip */}
      <div className="tx-kpi-grid">
        <KpiStatCard
          label="AI-Like Probability"
          value={<span style={{ color: verdictTone }}><AnimatedPercent value={pct} /></span>}
          subtext={<>Classification: <strong>{verdictTitle}</strong></>}
          icon={<Activity size={17} />}
          accentColor={verdictTone}
          iconBg={data.verdict === "ai_generated" ? "var(--tx-error-soft)" : data.verdict === "human_written" ? "var(--tx-teal-soft)" : "var(--tx-warning-soft)"}
          sparkline={data.sentences.map((s) => s.ai_probability)}
          topAccent={verdictTone}
          pulseAlert={data.verdict === "ai_generated"}
          delay={0.04}
        />

        <KpiStatCard
          label="Human-Leaning Signal"
          value={<AnimatedPercent value={humanPct} />}
          subtext="Complement of calibrated score"
          icon={<ShieldCheck size={17} />}
          accentColor="var(--tx-teal)"
          iconBg="var(--tx-teal-soft)"
          sparkline={data.sentences.map((s) => 1 - s.ai_probability)}
          delay={0.08}
        />

        <KpiStatCard
          label="Words Analyzed"
          value={data.n_words.toLocaleString()}
          subtext={
            data.sentences.length > 0
              ? `${flaggedCount} of ${data.sentences.length} scored sentences flagged`
              : `${data.n_chars.toLocaleString()} characters`
          }
          icon={<FileText size={17} />}
          accentColor="var(--tx-accent)"
          iconBg="var(--tx-surface-blue)"
          delay={0.12}
        />

        <KpiStatCard
          label="Model Agreement"
          value={<span style={{ textTransform: "capitalize" }}>{data.agreement_status}</span>}
          subtext={
            <>
              {Math.round(data.total_latency_ms).toLocaleString()} ms latency
              {data.agreement_delta !== null ? ` · ${(data.agreement_delta * 100).toFixed(1)} pp delta` : ""}
            </>
          }
          icon={<GitCompare size={17} />}
          accentColor="var(--tx-accent)"
          iconBg="var(--tx-surface-blue)"
          delay={0.16}
        />
      </div>

      {/* Row 2: Main Analytics Bento (Sentence Signal Chart + Cobalt Summary Card) */}
      <div className="tx-bento-main">
        <section
          className="tx-card"
          style={{
            minWidth: 0,
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: "16px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "10px" }}>
            <div>
              <h2 style={{ margin: 0, fontSize: "15.5px", fontWeight: 600 }}>
                Sentence-by-Sentence Signal Distribution
              </h2>
              <p style={{ margin: "3px 0 0", fontSize: "12.5px", color: "var(--tx-ink-muted)" }}>
                Click any bar below to inspect that sentence&apos;s text and model signals.
              </p>
            </div>
            <span style={{ fontSize: "12px", color: "var(--tx-ink-muted)", fontVariantNumeric: "tabular-nums" }}>
              {data.sentences.length} sentences
            </span>
          </div>

          {data.sentences.length > 0 ? (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: `repeat(${data.sentences.length}, minmax(0, 1fr))`,
                alignItems: "end",
                gap: data.sentences.length > 75 ? "1.5px" : data.sentences.length > 35 ? "3px" : "5px",
                width: "100%",
                minWidth: 0,
                height: "148px",
                paddingTop: "12px",
                borderBottom: "1px solid var(--tx-border)",
                paddingBottom: "8px",
                overflow: "hidden",
              }}
            >
              {data.sentences.map((s, idx) => {
                const isSelected = selectedSentence?.index === s.index;
                const barColor =
                  s.label === "ai_strong"
                    ? "var(--tx-error)"
                    : s.label === "ai_moderate"
                      ? "var(--tx-moderate)"
                      : s.label === "human_leaning"
                        ? "var(--tx-teal)"
                        : "var(--tx-neutral)";
                const heightPct = Math.max(12, Math.round(s.ai_probability * 100));

                return (
                  <motion.button
                    key={s.index}
                    type="button"
                    onClick={() => onSelectSentence(s)}
                    title={`Sentence #${s.index + 1}: ${(s.ai_probability * 100).toFixed(1)}% AI-like`}
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{ duration: 0.35, delay: Math.min(idx * 0.015, 0.35), ease: EASE }}
                    style={{
                      width: "100%",
                      maxWidth: "36px",
                      justifySelf: "center",
                      minWidth: 0,
                      height: `${heightPct}%`,
                      minHeight: "14px",
                      border: isSelected ? "2px solid var(--tx-ink)" : "none",
                      borderRadius: "3px 3px 1px 1px",
                      background: barColor,
                      opacity: selectedSentence && !isSelected ? 0.55 : 1,
                      cursor: "pointer",
                      transformOrigin: "bottom",
                      padding: 0,
                      transition: "opacity 0.15s ease",
                    }}
                  />
                );
              })}
            </div>
          ) : (
            <div style={{ padding: "36px 0", textAlign: "center", fontSize: "13px", color: "var(--tx-ink-muted)" }}>
              Per-sentence signal visualization requires at least 40 words.
            </div>
          )}

          <SentenceTierLegend />

          <div style={{ fontSize: "12px", color: "var(--tx-ink-muted)", lineHeight: 1.5 }}>
            {data.disclaimer}
          </div>
        </section>

        {/* Featured Cobalt Verdict Summary Panel */}
        <section
          style={{
            background: "var(--tx-accent)",
            color: "#ffffff",
            borderRadius: "var(--tx-radius-md)",
            padding: "22px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: "16px",
          }}
        >
          <div>
            <div style={{ fontSize: "11.5px", fontWeight: 600, letterSpacing: "0.05em", textTransform: "uppercase", opacity: 0.85 }}>
              Coordinated Assessment
            </div>
            <div style={{ fontSize: "24px", fontWeight: 700, marginTop: "6px", letterSpacing: "-0.02em" }}>
              {verdictTitle}
            </div>
            <p style={{ margin: "8px 0 0", fontSize: "13px", lineHeight: 1.55, opacity: 0.94 }}>
              {interpretation}
            </p>
          </div>

          <div
            style={{
              background: "rgba(17, 24, 39, 0.18)",
              borderRadius: "var(--tx-radius-sm)",
              padding: "12px 14px",
              display: "flex",
              flexDirection: "column",
              gap: "8px",
              fontSize: "12.5px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ opacity: 0.9 }}>Agent 1 (Stylometric SVM)</span>
              <strong style={{ fontVariantNumeric: "tabular-nums" }}>{styloPct}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ opacity: 0.9 }}>Agent 2 (TF-IDF LinearSVC)</span>
              <strong style={{ fontVariantNumeric: "tabular-nums" }}>{ngramPct}</strong>
            </div>
          </div>

          <div style={{ fontSize: "12px", opacity: 0.9, lineHeight: 1.55 }}>
            Threshold rule: ≥90% AI-Leaning, ≤10% Human-Leaning; intermediate or conflicting scores report Uncertain.
          </div>
        </section>
      </div>

      {/* Row 3: Sentence-Level Review + Selected Sentence Detail */}
      <div className="tx-results-grid">
        <HighlightedDocument
          sentences={data.sentences}
          selectedIndex={selectedSentence?.index ?? null}
          filter={sentenceFilter}
          onFilterChange={setSentenceFilter}
          onSelect={onSelectSentence}
        />

        <aside className="tx-card" style={{ position: "sticky", top: "20px", display: "flex", flexDirection: "column", gap: "12px" }}>
          <div style={{ fontSize: "12px", fontWeight: 600, color: "var(--tx-ink-muted)", textTransform: "uppercase", letterSpacing: "0.04em" }}>
            Selected Sentence
          </div>

          {selectedSentence ? (
            <motion.div
              key={selectedSentence.index}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: EASE }}
              style={{ display: "flex", flexDirection: "column", gap: "12px" }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <span style={{ fontSize: "13px", fontWeight: 600, color: "var(--tx-ink-secondary)" }}>
                  Sentence #{selectedSentence.index + 1}
                </span>
                <span style={{ fontSize: "20px", fontWeight: 700, color: "var(--tx-accent)", fontVariantNumeric: "tabular-nums" }}>
                  {(selectedSentence.ai_probability * 100).toFixed(1)}%
                  <span style={{ fontSize: "12px", fontWeight: 500, color: "var(--tx-ink-muted)", marginLeft: "4px" }}>
                    AI-like
                  </span>
                </span>
              </div>

              <p style={{ margin: 0, fontSize: "13px", color: "var(--tx-ink)", lineHeight: 1.6, background: "var(--tx-bg)", padding: "12px", borderRadius: "var(--tx-radius-sm)", border: "1px solid var(--tx-border)" }}>
                “{selectedSentence.text}”
              </p>

              <div>
                <div style={{ fontSize: "12.5px", fontWeight: 600, marginBottom: "6px" }}>
                  Pattern signals
                </div>
                {selectedSentence.reasons.length > 0 ? (
                  <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "12.5px", color: "var(--tx-ink-secondary)", lineHeight: 1.55 }}>
                    {selectedSentence.reasons.map((r, idx) => (
                      <li key={`${r.code}-${idx}`}>{r.message}</li>
                    ))}
                  </ul>
                ) : (
                  <p style={{ margin: 0, fontSize: "12.5px", color: "var(--tx-ink-muted)" }}>
                    No distinct pattern signal recorded for this sentence.
                  </p>
                )}
              </div>
            </motion.div>
          ) : (
            <p style={{ margin: 0, fontSize: "13px", color: "var(--tx-ink-muted)" }}>
              Click a highlighted sentence or bar above to inspect its probability and signals.
            </p>
          )}
        </aside>
      </div>

      {/* Row 4: Model-Level Analysis */}
      <AgentComparisonCard data={data} />
    </motion.main>
  );
}
