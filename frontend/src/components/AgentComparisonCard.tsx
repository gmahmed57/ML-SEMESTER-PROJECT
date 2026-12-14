import React from "react";
import type { AnalyzeResponse } from "../types/api";

export function AgentComparisonCard({ data }: { data: AnalyzeResponse }): React.JSX.Element {
  const stylo = data.agents.stylometric;
  const ngram = data.agents.ngram;

  const sentScores = data.sentences.map((s) => s.ai_probability);
  const sentMean =
    sentScores.length > 0 ? sentScores.reduce((a, b) => a + b, 0) / sentScores.length : null;
  const sentStd =
    sentScores.length > 1 && sentMean !== null
      ? Math.sqrt(sentScores.reduce((a, b) => a + (b - sentMean) ** 2, 0) / sentScores.length)
      : null;

  const cards = [
    {
      name: "Stylometric & Burstiness Patterns",
      explanation:
        "Evaluates sentence-length variance (burstiness), vocabulary richness (TTR, hapax legomena), punctuation cadence, and readability.",
      score: stylo.p_ai !== null ? `${(stylo.p_ai * 100).toFixed(1)}% AI` : "Unavailable",
      pct: stylo.p_ai !== null ? stylo.p_ai * 100 : 0,
      meta: `Model: ${stylo.algorithm} · ${stylo.latency_ms} ms`,
      signals: stylo.reasons,
    },
    {
      name: "Lexical & N-Gram Patterns",
      explanation:
        "Evaluates word (1–3) and character (3–5) TF-IDF distributions to detect formulaic transitions and repetitive phrasing.",
      score: ngram.p_ai !== null ? `${(ngram.p_ai * 100).toFixed(1)}% AI` : "Unavailable",
      pct: ngram.p_ai !== null ? ngram.p_ai * 100 : 0,
      meta: `Model: ${ngram.algorithm} · ${ngram.latency_ms} ms`,
      signals: ngram.reasons,
    },
    {
      name: "Sentence-Level Consistency",
      explanation:
        "Measures how uniformly AI-leaning signals appear across individual 3-sentence contextual windows in the document.",
      score:
        sentStd !== null
          ? `SD ${(sentStd * 100).toFixed(1)}% (Mean ${(sentMean! * 100).toFixed(1)}%)`
          : "Not measured",
      pct: sentMean !== null ? sentMean * 100 : 0,
      meta: `${data.sentences.length} sentences evaluated`,
      signals: [],
    },
    {
      name: "Model Agreement & Consensus",
      explanation:
        "Compares calibrated probabilities between the two independent detectors. Large disagreements withhold a single verdict.",
      score: data.agreement_status.toUpperCase(),
      pct: data.agreement_delta !== null ? Math.min(100, data.agreement_delta * 100) : 0,
      meta:
        data.agreement_delta !== null
          ? `Probability delta: ${(data.agreement_delta * 100).toFixed(1)} percentage points`
          : "Delta unavailable",
      signals: [],
    },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <div className="tx-grid-2">
        {cards.map((c, idx) => (
          <section
            key={c.name}
            className={`tx-card tx-stagger-${(idx % 3) + 1}`}
            style={{ display: "flex", flexDirection: "column", gap: "12px" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "12px" }}>
              <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 600 }}>{c.name}</h3>
              <span style={{ fontSize: "14px", fontWeight: 700, color: "var(--tx-orange)", whiteSpace: "nowrap" }}>
                {c.score}
              </span>
            </div>

            <p style={{ margin: 0, fontSize: "13px", color: "var(--tx-ink-secondary)", lineHeight: 1.5 }}>
              {c.explanation}
            </p>

            <div style={{ height: "6px", borderRadius: "999px", background: "var(--tx-surface-muted)", overflow: "hidden" }}>
              <div
                className="tx-bar-fill"
                style={{
                  width: `${Math.max(0, Math.min(100, c.pct))}%`,
                  height: "100%",
                  background: "var(--tx-orange)",
                  borderRadius: "999px",
                }}
              />
            </div>

            <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)" }}>{c.meta}</div>

            {c.signals.length > 0 && (
              <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "12.5px", color: "var(--tx-ink-secondary)", lineHeight: 1.5 }}>
                {c.signals.map((r, i) => (
                  <li key={`${r.code}-${i}`}>{r.message}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      {data.sentences.length > 0 && (
        <section className="tx-card tx-stagger-2" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 600 }}>Per-Sentence Probability Distribution</h3>
            <span style={{ fontSize: "12px", color: "var(--tx-ink-secondary)" }}>
              {data.sentences.length} windows
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: "6px", height: "84px", paddingTop: "8px" }}>
            {data.sentences.slice(0, 36).map((s) => (
              <div
                key={s.index}
                title={`Sentence #${s.index + 1}: ${(s.ai_probability * 100).toFixed(1)}%`}
                style={{
                  flex: 1,
                  height: `${Math.max(10, Math.round(s.ai_probability * 100))}%`,
                  background: s.ai_probability >= 0.5 ? "var(--tx-orange)" : "#d6d3cd",
                  borderRadius: "4px 4px 2px 2px",
                  transition: "height 0.5s cubic-bezier(0.22, 1, 0.36, 1)",
                }}
              />
            ))}
          </div>
        </section>
      )}

      <section className="tx-card tx-stagger-3" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <div style={{ fontSize: "14px", fontWeight: 600 }}>Perplexity (External LLM Likelihood)</div>
          <p style={{ margin: "4px 0 0", fontSize: "13px", color: "var(--tx-ink-secondary)" }}>
            Not used — Textora relies strictly on calibrated classical ML models and never queries external LLMs.
          </p>
        </div>
        <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--tx-ink-secondary)" }}>
          Not measured by design
        </span>
      </section>
    </div>
  );
}
