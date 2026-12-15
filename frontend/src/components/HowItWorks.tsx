import React, { useState } from "react";

type SectionKey = "agent1" | "agent2" | "coordinator";

function ConfusionGrid({
  tn,
  fp,
  fn,
  tp,
}: {
  tn: number;
  fp: number;
  fn: number;
  tp: number;
}): React.JSX.Element {
  return (
    <div className="tx-table-wrap">
      <table className="tx-table" style={{ maxWidth: "440px" }}>
        <thead>
          <tr>
            <th>Actual / Predicted</th>
            <th style={{ textAlign: "right" }}>Human</th>
            <th style={{ textAlign: "right" }}>AI</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style={{ fontWeight: 600 }}>Human</td>
            <td style={{ textAlign: "right", fontWeight: 700, color: "var(--tx-teal)", background: "var(--tx-teal-soft)", fontVariantNumeric: "tabular-nums" }}>
              {tn.toLocaleString()}
            </td>
            <td style={{ textAlign: "right", fontWeight: 600, color: "var(--tx-error)", background: "var(--tx-error-soft)", fontVariantNumeric: "tabular-nums" }}>
              {fp.toLocaleString()}
            </td>
          </tr>
          <tr>
            <td style={{ fontWeight: 600 }}>AI</td>
            <td style={{ textAlign: "right", fontWeight: 600, color: "var(--tx-warning)", background: "var(--tx-warning-soft)", fontVariantNumeric: "tabular-nums" }}>
              {fn.toLocaleString()}
            </td>
            <td style={{ textAlign: "right", fontWeight: 700, color: "var(--tx-accent)", background: "var(--tx-surface-blue)", fontVariantNumeric: "tabular-nums" }}>
              {tp.toLocaleString()}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export function HowItWorks(): React.JSX.Element {
  const [active, setActive] = useState<SectionKey>("agent1");

  return (
    <main className="tx-subpage tx-page-enter">
      <div>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, letterSpacing: "-0.02em" }}>
          How It Works
        </h1>
        <p style={{ margin: "6px 0 0", fontSize: "14px", color: "var(--tx-ink-secondary)" }}>
          Explore the two independently trained machine-learning models and the deterministic LangGraph coordinator.
        </p>
      </div>

      {/* Interactive Selector */}
      <div className="tx-segmented" role="tablist" aria-label="Architecture components" style={{ alignSelf: "flex-start" }}>
        <button
          type="button"
          role="tab"
          aria-selected={active === "agent1"}
          className={active === "agent1" ? "active" : ""}
          onClick={() => setActive("agent1")}
        >
          Agent 1 — Stylometric SVM
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={active === "agent2"}
          className={active === "agent2" ? "active" : ""}
          onClick={() => setActive("agent2")}
        >
          Agent 2 — TF-IDF LinearSVC
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={active === "coordinator"}
          className={active === "coordinator" ? "active" : ""}
          onClick={() => setActive("coordinator")}
        >
          Coordinator — LangGraph
        </button>
      </div>

      {active === "agent1" && (
        <section className="tx-card tx-page-enter" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px", borderBottom: "1px solid var(--tx-border)", paddingBottom: "14px" }}>
            <div>
              <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 700 }}>
                Agent 1 — Stylometric SVM
              </h2>
              <p style={{ margin: "6px 0 0", fontSize: "13.5px", color: "var(--tx-ink-secondary)", maxWidth: "680px", lineHeight: 1.6 }}>
                Evaluates structural and stylistic characteristics rather than relying only on individual words. Trained on the <strong>DAIGT V2</strong> dataset using an <strong>RBF-kernel Support Vector Machine</strong> with probability calibration.
              </p>
            </div>
            <div style={{ fontSize: "12.5px", color: "var(--tx-ink-muted)", textAlign: "right" }}>
              <div>Algorithm: <strong style={{ color: "var(--tx-ink)" }}>RBF-kernel SVM</strong></div>
              <div>Primary dataset: <strong style={{ color: "var(--tx-ink)" }}>DAIGT V2</strong></div>
            </div>
          </div>

          <div className="tx-grid-2">
            <div>
              <h3 style={{ margin: "0 0 10px", fontSize: "14px", fontWeight: 600 }}>
                Extracted Stylometric Features
              </h3>
              <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "13.5px", color: "var(--tx-ink-secondary)", lineHeight: 1.75 }}>
                <li>Average sentence length &amp; sentence-length variation (burstiness)</li>
                <li>Vocabulary diversity (type-token ratio, root TTR, hapax legomena)</li>
                <li>Average word length &amp; character-level proportions</li>
                <li>Punctuation patterns (commas, semicolons, dashes, quotes)</li>
                <li>Function-word ratios &amp; readability indices (Flesch Reading Ease / Grade)</li>
              </ul>
            </div>

            <div>
              <h3 style={{ margin: "0 0 10px", fontSize: "14px", fontWeight: 600 }}>
                Primary Test Results (DAIGT V2, n = 4,486)
              </h3>
              <div className="tx-grid-3" style={{ gap: "10px" }}>
                {[
                  ["Test samples", "4,486"],
                  ["Precision", "93.34%"],
                  ["Recall", "93.77%"],
                  ["F1-score", "93.55%"],
                  ["ROC-AUC", "98.80%"],
                  ["Human FPR", "4.27%"],
                ].map(([label, value]) => (
                  <div key={label} style={{ padding: "10px 12px", background: "var(--tx-bg)", borderRadius: "var(--tx-radius-sm)", border: "1px solid var(--tx-border)" }}>
                    <div style={{ fontSize: "11.5px", color: "var(--tx-ink-muted)" }}>{label}</div>
                    <div style={{ fontSize: "16px", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{value}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div style={{ borderTop: "1px solid var(--tx-border)", paddingTop: "16px" }}>
            <h3 style={{ margin: "0 0 10px", fontSize: "14px", fontWeight: 600 }}>
              Primary Test Confusion Matrix (DAIGT V2)
            </h3>
            <ConfusionGrid tn={2620} fp={117} fn={109} tp={1640} />
          </div>
        </section>
      )}

      {active === "agent2" && (
        <section className="tx-card tx-page-enter" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px", borderBottom: "1px solid var(--tx-border)", paddingBottom: "14px" }}>
            <div>
              <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 700 }}>
                Agent 2 — TF-IDF Calibrated LinearSVC
              </h2>
              <p style={{ margin: "6px 0 0", fontSize: "13.5px", color: "var(--tx-ink-secondary)", maxWidth: "680px", lineHeight: 1.6 }}>
                Examines word and character patterns and their statistical distributions across prose. Trained on the <strong>HC3</strong> dataset using a <strong>Calibrated LinearSVC</strong> over combined word and character TF-IDF features.
              </p>
            </div>
            <div style={{ fontSize: "12.5px", color: "var(--tx-ink-muted)", textAlign: "right" }}>
              <div>Algorithm: <strong style={{ color: "var(--tx-ink)" }}>Calibrated LinearSVC</strong></div>
              <div>Primary dataset: <strong style={{ color: "var(--tx-ink)" }}>HC3</strong></div>
            </div>
          </div>

          <div className="tx-grid-2">
            <div>
              <h3 style={{ margin: "0 0 10px", fontSize: "14px", fontWeight: 600 }}>
                Vectorization &amp; Pattern Scope
              </h3>
              <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "13.5px", color: "var(--tx-ink-secondary)", lineHeight: 1.75 }}>
                <li>Word TF-IDF n-grams: <strong>1–3</strong> (captures formulaic transitions and phrasing)</li>
                <li>Character TF-IDF n-grams: <strong>3–5</strong> (captures subword and morphological cues)</li>
                <li>Vocabulary size: <strong>60,000</strong> features</li>
                <li>Platt / isotonic calibration for well-scaled probability outputs</li>
                <li>Exposes top contributing n-gram terms for transparent review</li>
              </ul>
            </div>

            <div>
              <h3 style={{ margin: "0 0 10px", fontSize: "14px", fontWeight: 600 }}>
                Primary Test Results (HC3, n = 6,500)
              </h3>
              <div className="tx-grid-3" style={{ gap: "10px" }}>
                {[
                  ["Test samples", "6,500"],
                  ["Precision", "99.23%"],
                  ["Recall", "99.54%"],
                  ["F1-score", "99.38%"],
                  ["ROC-AUC", "99.95%"],
                  ["Human FPR", "0.51%"],
                ].map(([label, value]) => (
                  <div key={label} style={{ padding: "10px 12px", background: "var(--tx-bg)", borderRadius: "var(--tx-radius-sm)", border: "1px solid var(--tx-border)" }}>
                    <div style={{ fontSize: "11.5px", color: "var(--tx-ink-muted)" }}>{label}</div>
                    <div style={{ fontSize: "16px", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{value}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div style={{ borderTop: "1px solid var(--tx-border)", paddingTop: "16px" }}>
            <h3 style={{ margin: "0 0 10px", fontSize: "14px", fontWeight: 600 }}>
              Primary Test Confusion Matrix (HC3)
            </h3>
            <ConfusionGrid tn={3883} fp={20} fn={12} tp={2585} />
          </div>
        </section>
      )}

      {active === "coordinator" && (
        <section className="tx-card tx-page-enter" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div style={{ borderBottom: "1px solid var(--tx-border)", paddingBottom: "14px" }}>
            <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 700 }}>
              Coordinator — LangGraph Orchestration
            </h2>
            <p style={{ margin: "6px 0 0", fontSize: "13.5px", color: "var(--tx-ink-secondary)", maxWidth: "740px", lineHeight: 1.6 }}>
              LangGraph serves strictly as a <strong>deterministic orchestration and decision layer</strong> — not a third ML model or external LLM. Both independent agents run on the normalized passage, and their calibrated probabilities are combined through frozen decision rules.
            </p>
          </div>

          {/* Flow Diagram */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "12px" }}>
            {[
              {
                step: "1. Input Guard",
                detail: "Normalizes text and checks length. Passages under 40 words are routed directly to Uncertain.",
              },
              {
                step: "2. Parallel Agents",
                detail: "Agent 1 (Stylometric SVM) and Agent 2 (TF-IDF LinearSVC) score the passage independently.",
              },
              {
                step: "3. Weighted Fusion",
                detail: "Combines calibrated probabilities using frozen logistic weights (w1 = 0.5441, w2 = 0.4515, intercept = -0.8703).",
              },
              {
                step: "4. Decision & Agreement",
                detail: "Applies final thresholds (≥ 0.90 AI-Leaning, ≤ 0.10 Human-Leaning) and checks inter-model agreement.",
              },
            ].map((node) => (
              <div
                key={node.step}
                style={{
                  padding: "14px",
                  background: "var(--tx-bg)",
                  borderRadius: "var(--tx-radius-md)",
                  border: "1px solid var(--tx-border)",
                  borderTop: "3px solid var(--tx-accent)",
                }}
              >
                <div style={{ fontSize: "13.5px", fontWeight: 700, color: "var(--tx-ink)", marginBottom: "6px" }}>
                  {node.step}
                </div>
                <div style={{ fontSize: "12.5px", color: "var(--tx-ink-secondary)", lineHeight: 1.55 }}>
                  {node.detail}
                </div>
              </div>
            ))}
          </div>

          <div className="tx-grid-2" style={{ borderTop: "1px solid var(--tx-border)", paddingTop: "16px" }}>
            <div>
              <h3 style={{ margin: "0 0 8px", fontSize: "14px", fontWeight: 600 }}>
                Agreement &amp; Decision Thresholds
              </h3>
              <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "13.5px", color: "var(--tx-ink-secondary)", lineHeight: 1.7 }}>
                <li><strong>AI-Leaning:</strong> Combined probability ≥ <strong>90.0%</strong></li>
                <li><strong>Human-Leaning:</strong> Combined probability ≤ <strong>10.0%</strong></li>
                <li><strong>Agreement bands:</strong> Full agreement, partial agreement (delta ≥ 79.09 pp), or disagreement (delta ≥ 98.36 pp)</li>
              </ul>
            </div>

            <div>
              <h3 style={{ margin: "0 0 8px", fontSize: 14, fontWeight: 600 }}>
                Why Uncertain Results Occur
              </h3>
              <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "13.5px", color: "var(--tx-ink-secondary)", lineHeight: 1.7 }}>
                <li>Passage is shorter than the 40-word minimum for reliable statistics.</li>
                <li>Combined probability falls in the middle band (between 10% and 90%).</li>
                <li>The two independent agents disagree strongly on the same text.</li>
              </ul>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
