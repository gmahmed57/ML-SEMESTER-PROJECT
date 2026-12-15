import { motion } from "framer-motion";
import { Award, Database, GitMerge, ShieldCheck, Sliders, Target } from "lucide-react";
import React, { useState } from "react";

type SectionKey = "agent1" | "agent2" | "coordinator";

const EASE = [0.22, 1, 0.36, 1] as const;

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
      <table className="tx-table">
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
    <motion.main
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: EASE }}
      className="tx-subpage"
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "14px" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, letterSpacing: "-0.02em" }}>
            How It Works
          </h1>
          <p style={{ margin: "6px 0 0", fontSize: "14px", color: "var(--tx-ink-secondary)" }}>
            Inspect both trained ML detection models and the deterministic LangGraph coordinator.
          </p>
        </div>

        <div className="tx-segmented" role="tablist" aria-label="Architecture components">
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
      </div>

      {active === "agent1" && (
        <motion.div
          key="agent1"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: EASE }}
          style={{ display: "flex", flexDirection: "column", gap: "20px" }}
        >
          {/* Row 1: 4-Column Modern KPI Strip */}
          <div className="tx-kpi-grid">
            <motion.section whileHover={{ y: -2 }} transition={{ duration: 0.16 }} className="tx-kpi-card">
              <div className="tx-kpi-head">
                <span style={{ fontSize: "12.5px", color: "var(--tx-ink-muted)", fontWeight: 600 }}>ROC-AUC (DAIGT V2)</span>
                <span className="tx-kpi-icon" style={{ background: "var(--tx-surface-blue)", color: "var(--tx-accent)" }}><Award size={16} /></span>
              </div>
              <div style={{ fontSize: "26px", fontWeight: 700, color: "var(--tx-accent)", letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>98.80%</div>
              <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)" }}>RBF-kernel SVM</div>
            </motion.section>
            <motion.section whileHover={{ y: -2 }} transition={{ duration: 0.16 }} className="tx-kpi-card">
              <div className="tx-kpi-head">
                <span style={{ fontSize: "12.5px", color: "var(--tx-ink-muted)", fontWeight: 600 }}>Precision / Recall</span>
                <span className="tx-kpi-icon" style={{ background: "var(--tx-surface-blue)", color: "var(--tx-accent)" }}><Target size={16} /></span>
              </div>
              <div style={{ fontSize: "26px", fontWeight: 700, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>93.3% / 93.8%</div>
              <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)" }}>F1-score 93.55%</div>
            </motion.section>
            <motion.section whileHover={{ y: -2 }} transition={{ duration: 0.16 }} className="tx-kpi-card">
              <div className="tx-kpi-head">
                <span style={{ fontSize: "12.5px", color: "var(--tx-ink-muted)", fontWeight: 600 }}>Human FPR</span>
                <span className="tx-kpi-icon" style={{ background: "var(--tx-teal-soft)", color: "var(--tx-teal)" }}><ShieldCheck size={16} /></span>
              </div>
              <div style={{ fontSize: "26px", fontWeight: 700, color: "var(--tx-teal)", letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>4.27%</div>
              <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)" }}>117 of 2,737 human texts</div>
            </motion.section>
            <motion.section whileHover={{ y: -2 }} transition={{ duration: 0.16 }} className="tx-kpi-card">
              <div className="tx-kpi-head">
                <span style={{ fontSize: "12.5px", color: "var(--tx-ink-muted)", fontWeight: 600 }}>Test Samples</span>
                <span className="tx-kpi-icon" style={{ background: "var(--tx-teal-soft)", color: "var(--tx-teal)" }}><Database size={16} /></span>
              </div>
              <div style={{ fontSize: "26px", fontWeight: 700, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>4,486</div>
              <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)" }}>Locked DAIGT V2 split</div>
            </motion.section>
          </div>

          {/* Row 2: 2-Column Main Analytics Bento */}
          <div className="tx-bento-main">
            <section className="tx-card" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div>
                <h2 style={{ margin: 0, fontSize: "16px", fontWeight: 600 }}>Primary Test Confusion Matrix (DAIGT V2)</h2>
                <p style={{ margin: "3px 0 0", fontSize: "12.5px", color: "var(--tx-ink-muted)" }}>
                  Evaluates structural and stylistic characteristics rather than relying only on individual words.
                </p>
              </div>
              <ConfusionGrid tn={2620} fp={117} fn={109} tp={1640} />
            </section>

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
                  Agent 1 — Stylometric SVM
                </div>
                <div style={{ fontSize: "22px", fontWeight: 700, marginTop: "6px" }}>Writing Rhythm &amp; Style</div>
                <p style={{ margin: "8px 0 0", fontSize: "13px", lineHeight: 1.55, opacity: 0.94 }}>
                  Measures sentence-length variation, vocabulary richness, punctuation cadence, function-word ratios, and readability metrics.
                </p>
              </div>
              <div style={{ background: "rgba(17, 24, 39, 0.18)", borderRadius: "var(--tx-radius-sm)", padding: "12px 14px", fontSize: "12.5px", display: "flex", flexDirection: "column", gap: "6px" }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ opacity: 0.9 }}>Precision</span><strong>93.34%</strong></div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ opacity: 0.9 }}>Recall</span><strong>93.77%</strong></div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ opacity: 0.9 }}>F1-Score</span><strong>93.55%</strong></div>
              </div>
            </section>
          </div>

          <section className="tx-card">
            <h3 style={{ margin: "0 0 10px", fontSize: "15px", fontWeight: 600 }}>Stylometric Feature Groups</h3>
            <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "13.5px", color: "var(--tx-ink-secondary)", lineHeight: 1.75 }}>
              <li>Average sentence length &amp; sentence-length variation (burstiness)</li>
              <li>Vocabulary diversity (type-token ratio, root TTR, hapax legomena ratio)</li>
              <li>Average word length &amp; uppercase/digit ratios</li>
              <li>Punctuation patterns (commas, semicolons, colons, dashes, quotes)</li>
              <li>Function-word ratios &amp; readability indices (Flesch Reading Ease / Grade)</li>
            </ul>
          </section>
        </motion.div>
      )}

      {active === "agent2" && (
        <motion.div
          key="agent2"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: EASE }}
          style={{ display: "flex", flexDirection: "column", gap: "20px" }}
        >
          {/* Row 1: 4-Column Modern KPI Strip */}
          <div className="tx-kpi-grid">
            <motion.section whileHover={{ y: -2 }} transition={{ duration: 0.16 }} className="tx-kpi-card">
              <div className="tx-kpi-head">
                <span style={{ fontSize: "12.5px", color: "var(--tx-ink-muted)", fontWeight: 600 }}>ROC-AUC (HC3)</span>
                <span className="tx-kpi-icon" style={{ background: "var(--tx-surface-blue)", color: "var(--tx-accent)" }}><Award size={16} /></span>
              </div>
              <div style={{ fontSize: "26px", fontWeight: 700, color: "var(--tx-accent)", letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>99.95%</div>
              <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)" }}>Calibrated LinearSVC</div>
            </motion.section>
            <motion.section whileHover={{ y: -2 }} transition={{ duration: 0.16 }} className="tx-kpi-card">
              <div className="tx-kpi-head">
                <span style={{ fontSize: "12.5px", color: "var(--tx-ink-muted)", fontWeight: 600 }}>Precision / Recall</span>
                <span className="tx-kpi-icon" style={{ background: "var(--tx-surface-blue)", color: "var(--tx-accent)" }}><Target size={16} /></span>
              </div>
              <div style={{ fontSize: "26px", fontWeight: 700, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>99.2% / 99.5%</div>
              <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)" }}>F1-score 99.38%</div>
            </motion.section>
            <motion.section whileHover={{ y: -2 }} transition={{ duration: 0.16 }} className="tx-kpi-card">
              <div className="tx-kpi-head">
                <span style={{ fontSize: "12.5px", color: "var(--tx-ink-muted)", fontWeight: 600 }}>Human FPR</span>
                <span className="tx-kpi-icon" style={{ background: "var(--tx-teal-soft)", color: "var(--tx-teal)" }}><ShieldCheck size={16} /></span>
              </div>
              <div style={{ fontSize: "26px", fontWeight: 700, color: "var(--tx-teal)", letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>0.51%</div>
              <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)" }}>20 of 3,903 human texts</div>
            </motion.section>
            <motion.section whileHover={{ y: -2 }} transition={{ duration: 0.16 }} className="tx-kpi-card">
              <div className="tx-kpi-head">
                <span style={{ fontSize: "12.5px", color: "var(--tx-ink-muted)", fontWeight: 600 }}>Vocabulary Size</span>
                <span className="tx-kpi-icon" style={{ background: "var(--tx-teal-soft)", color: "var(--tx-teal)" }}><Database size={16} /></span>
              </div>
              <div style={{ fontSize: "26px", fontWeight: 700, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>60,000</div>
              <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)" }}>6,500 HC3 test samples</div>
            </motion.section>
          </div>

          {/* Row 2: 2-Column Main Analytics Bento */}
          <div className="tx-bento-main">
            <section className="tx-card" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div>
                <h2 style={{ margin: 0, fontSize: "16px", fontWeight: 600 }}>Primary Test Confusion Matrix (HC3)</h2>
                <p style={{ margin: "3px 0 0", fontSize: "12.5px", color: "var(--tx-ink-muted)" }}>
                  Examines word and character TF-IDF n-gram statistical distributions.
                </p>
              </div>
              <ConfusionGrid tn={3883} fp={20} fn={12} tp={2585} />
            </section>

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
                  Agent 2 — TF-IDF LinearSVC
                </div>
                <div style={{ fontSize: "22px", fontWeight: 700, marginTop: "6px" }}>Word &amp; Character N-Grams</div>
                <p style={{ margin: "8px 0 0", fontSize: "13px", lineHeight: 1.55, opacity: 0.94 }}>
                  Combines word 1–3 n-grams and character 3–5 n-grams across a 60,000-term vocabulary to detect formulaic transitions.
                </p>
              </div>
              <div style={{ background: "rgba(17, 24, 39, 0.18)", borderRadius: "var(--tx-radius-sm)", padding: "12px 14px", fontSize: "12.5px", display: "flex", flexDirection: "column", gap: "6px" }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ opacity: 0.9 }}>Precision</span><strong>99.23%</strong></div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ opacity: 0.9 }}>Recall</span><strong>99.54%</strong></div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ opacity: 0.9 }}>F1-Score</span><strong>99.38%</strong></div>
              </div>
            </section>
          </div>

          <section className="tx-card">
            <h3 style={{ margin: "0 0 10px", fontSize: "15px", fontWeight: 600 }}>Vectorization &amp; Pattern Scope</h3>
            <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "13.5px", color: "var(--tx-ink-secondary)", lineHeight: 1.75 }}>
              <li>Word TF-IDF n-grams: <strong>1–3</strong> (captures formulaic multi-word phrasing)</li>
              <li>Character TF-IDF n-grams: <strong>3–5</strong> (captures subword and morphological habits)</li>
              <li>Vocabulary cap: <strong>60,000</strong> features with calibrated probability outputs</li>
              <li>Surfaces top contributing n-grams for sentence and document explanations</li>
            </ul>
          </section>
        </motion.div>
      )}

      {active === "coordinator" && (
        <motion.div
          key="coordinator"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: EASE }}
          style={{ display: "flex", flexDirection: "column", gap: "20px" }}
        >
          {/* Row 1: 4-Column Modern KPI Strip */}
          <div className="tx-kpi-grid">
            <motion.section whileHover={{ y: -2 }} transition={{ duration: 0.16 }} className="tx-kpi-card">
              <div className="tx-kpi-head">
                <span style={{ fontSize: "12.5px", color: "var(--tx-ink-muted)", fontWeight: 600 }}>Combined ROC-AUC</span>
                <span className="tx-kpi-icon" style={{ background: "var(--tx-surface-blue)", color: "var(--tx-accent)" }}><Award size={16} /></span>
              </div>
              <div style={{ fontSize: "26px", fontWeight: 700, color: "var(--tx-accent)", letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>98.69%</div>
              <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)" }}>Across 10,986 test samples</div>
            </motion.section>
            <motion.section whileHover={{ y: -2 }} transition={{ duration: 0.16 }} className="tx-kpi-card">
              <div className="tx-kpi-head">
                <span style={{ fontSize: "12.5px", color: "var(--tx-ink-muted)", fontWeight: 600 }}>Combined Human FPR</span>
                <span className="tx-kpi-icon" style={{ background: "var(--tx-teal-soft)", color: "var(--tx-teal)" }}><ShieldCheck size={16} /></span>
              </div>
              <div style={{ fontSize: "26px", fontWeight: 700, color: "var(--tx-teal)", letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>1.28%</div>
              <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)" }}>With uncertain abstinence</div>
            </motion.section>
            <motion.section whileHover={{ y: -2 }} transition={{ duration: 0.16 }} className="tx-kpi-card">
              <div className="tx-kpi-head">
                <span style={{ fontSize: "12.5px", color: "var(--tx-ink-muted)", fontWeight: 600 }}>Decision Thresholds</span>
                <span className="tx-kpi-icon" style={{ background: "var(--tx-surface-blue)", color: "var(--tx-accent)" }}><Sliders size={16} /></span>
              </div>
              <div style={{ fontSize: "26px", fontWeight: 700, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>0.10 / 0.90</div>
              <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)" }}>Human ≤10% · AI ≥90%</div>
            </motion.section>
            <motion.section whileHover={{ y: -2 }} transition={{ duration: 0.16 }} className="tx-kpi-card">
              <div className="tx-kpi-head">
                <span style={{ fontSize: "12.5px", color: "var(--tx-ink-muted)", fontWeight: 600 }}>Orchestration Layer</span>
                <span className="tx-kpi-icon" style={{ background: "var(--tx-teal-soft)", color: "var(--tx-teal)" }}><GitMerge size={16} /></span>
              </div>
              <div style={{ fontSize: "26px", fontWeight: 700, letterSpacing: "-0.02em" }}>LangGraph</div>
              <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)" }}>Deterministic — no LLMs</div>
            </motion.section>
          </div>

          {/* Row 2: 2-Column Main Analytics Bento */}
          <div className="tx-bento-main">
            <section className="tx-card" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div>
                <h2 style={{ margin: 0, fontSize: "16px", fontWeight: 600 }}>LangGraph Decision Workflow</h2>
                <p style={{ margin: "3px 0 0", fontSize: "12.5px", color: "var(--tx-ink-muted)" }}>
                  LangGraph is the orchestration and decision layer (not a third ML model).
                </p>
              </div>
              <div className="tx-grid-2">
                {[
                  {
                    step: "1. Input & Length Guard",
                    detail: "Normalizes text and checks length. Passages under 40 words are routed directly to Uncertain.",
                  },
                  {
                    step: "2. Independent Agent Scoring",
                    detail: "Runs Agent 1 (Stylometric SVM) and Agent 2 (TF-IDF LinearSVC) without touching raw files externally.",
                  },
                  {
                    step: "3. Weighted Probability Fusion",
                    detail: "Applies frozen logistic fusion weights (w1 = 0.5441, w2 = 0.4515, intercept = -0.8703).",
                  },
                  {
                    step: "4. Agreement & Abstention",
                    detail: "Evaluates inter-model delta and abstains as Uncertain when signals fall between 10% and 90% or conflict strongly.",
                  },
                ].map((node) => (
                  <div
                    key={node.step}
                    style={{
                      padding: "14px",
                      background: "var(--tx-bg)",
                      borderRadius: "var(--tx-radius-sm)",
                      border: "1px solid var(--tx-border)",
                      borderTop: "3px solid var(--tx-accent)",
                    }}
                  >
                    <div style={{ fontSize: "13.5px", fontWeight: 700, marginBottom: "5px" }}>{node.step}</div>
                    <div style={{ fontSize: "12.5px", color: "var(--tx-ink-secondary)", lineHeight: 1.5 }}>{node.detail}</div>
                  </div>
                ))}
              </div>
            </section>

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
                  Why Uncertain Happens
                </div>
                <div style={{ fontSize: "22px", fontWeight: 700, marginTop: "6px" }}>Designed Abstention</div>
                <p style={{ margin: "8px 0 0", fontSize: "13px", lineHeight: 1.55, opacity: 0.94 }}>
                  When passages are short (&lt; 40 words), borderline (10%–90%), or trigger disagreement between style and n-gram models, Textora avoids forcing a false verdict.
                </p>
              </div>
              <div style={{ background: "rgba(17, 24, 39, 0.18)", borderRadius: "var(--tx-radius-sm)", padding: "12px 14px", fontSize: "12.5px", display: "flex", flexDirection: "column", gap: "6px" }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ opacity: 0.9 }}>AI Threshold</span><strong>≥ 90.0%</strong></div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ opacity: 0.9 }}>Human Threshold</span><strong>≤ 10.0%</strong></div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ opacity: 0.9 }}>Combined ROC-AUC</span><strong>98.69%</strong></div>
              </div>
            </section>
          </div>
        </motion.div>
      )}
    </motion.main>
  );
}
