import { motion } from "framer-motion";
import { Award, Database, GitMerge, ShieldCheck, Sliders, Target } from "lucide-react";
import React, { useState } from "react";
import { ConfusionMatrixCard } from "./ConfusionMatrixCard";
import { KpiStatCard } from "./KpiStatCard";

type SectionKey = "agent1" | "agent2" | "coordinator";

const EASE = [0.22, 1, 0.36, 1] as const;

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
            <KpiStatCard
              label="ROC-AUC (DAIGT V2)"
              value={<span style={{ color: "var(--tx-accent)" }}>98.80%</span>}
              subtext="RBF-kernel SVM"
              icon={<Award size={17} />}
              accentColor="var(--tx-accent)"
              iconBg="var(--tx-surface-blue)"
              ringPct={98.8}
              delay={0.04}
            />
            <KpiStatCard
              label="Precision / Recall"
              value="93.3% / 93.8%"
              subtext="F1-score"
              icon={<Target size={17} />}
              accentColor="var(--tx-accent)"
              iconBg="var(--tx-surface-blue)"
              ringPct={93.55}
              ringLabel="93.6%"
              delay={0.08}
            />
            <KpiStatCard
              label="Human FPR"
              value={<span style={{ color: "var(--tx-teal)" }}>4.27%</span>}
              subtext="117 of 2,737 human texts"
              icon={<ShieldCheck size={17} />}
              accentColor="var(--tx-teal)"
              iconBg="var(--tx-teal-soft)"
              ringPct={4.27}
              delay={0.12}
            />
            <KpiStatCard
              label="Test Samples"
              value="4,486"
              subtext="Locked DAIGT V2 split"
              icon={<Database size={17} />}
              accentColor="var(--tx-teal)"
              iconBg="var(--tx-teal-soft)"
              delay={0.16}
            />
          </div>

          {/* Row 2: 2-Column Main Analytics Bento */}
          <div className="tx-bento-main">
            <ConfusionMatrixCard
              title="Primary Test Confusion Matrix (DAIGT V2)"
              subtitle="Threshold 0.50 · 4,486 locked test samples"
              tn={2620}
              fp={117}
              fn={109}
              tp={1640}
            />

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
            <KpiStatCard
              label="ROC-AUC (HC3)"
              value={<span style={{ color: "var(--tx-accent)" }}>99.95%</span>}
              subtext="Calibrated LinearSVC"
              icon={<Award size={17} />}
              accentColor="var(--tx-accent)"
              iconBg="var(--tx-surface-blue)"
              ringPct={99.95}
              delay={0.04}
            />
            <KpiStatCard
              label="Precision / Recall"
              value="99.2% / 99.5%"
              subtext="F1-score"
              icon={<Target size={17} />}
              accentColor="var(--tx-accent)"
              iconBg="var(--tx-surface-blue)"
              ringPct={99.38}
              ringLabel="99.4%"
              delay={0.08}
            />
            <KpiStatCard
              label="Human FPR"
              value={<span style={{ color: "var(--tx-teal)" }}>0.51%</span>}
              subtext="20 of 3,903 human texts"
              icon={<ShieldCheck size={17} />}
              accentColor="var(--tx-teal)"
              iconBg="var(--tx-teal-soft)"
              ringPct={0.51}
              delay={0.12}
            />
            <KpiStatCard
              label="Vocabulary Size"
              value="60,000"
              subtext="6,500 HC3 test samples"
              icon={<Database size={17} />}
              accentColor="var(--tx-teal)"
              iconBg="var(--tx-teal-soft)"
              delay={0.16}
            />
          </div>

          {/* Row 2: 2-Column Main Analytics Bento */}
          <div className="tx-bento-main">
            <ConfusionMatrixCard
              title="Primary Test Confusion Matrix (HC3)"
              subtitle="Threshold 0.50 · 6,500 locked test samples"
              tn={3883}
              fp={20}
              fn={12}
              tp={2585}
            />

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
            <KpiStatCard
              label="Combined ROC-AUC"
              value={<span style={{ color: "var(--tx-accent)" }}>98.69%</span>}
              subtext="Across 10,986 test samples"
              icon={<Award size={17} />}
              accentColor="var(--tx-accent)"
              iconBg="var(--tx-surface-blue)"
              ringPct={98.69}
              delay={0.04}
            />
            <KpiStatCard
              label="Combined Human FPR"
              value={<span style={{ color: "var(--tx-teal)" }}>1.28%</span>}
              subtext="With uncertain abstinence"
              icon={<ShieldCheck size={17} />}
              accentColor="var(--tx-teal)"
              iconBg="var(--tx-teal-soft)"
              ringPct={1.28}
              delay={0.08}
            />
            <KpiStatCard
              label="Decision Thresholds"
              value="0.10 / 0.90"
              subtext="Human ≤10% · AI ≥90%"
              icon={<Sliders size={17} />}
              accentColor="var(--tx-accent)"
              iconBg="var(--tx-surface-blue)"
              delay={0.12}
            />
            <KpiStatCard
              label="Orchestration Layer"
              value="LangGraph"
              subtext="Deterministic — no LLMs"
              icon={<GitMerge size={17} />}
              accentColor="var(--tx-teal)"
              iconBg="var(--tx-teal-soft)"
              delay={0.16}
            />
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
