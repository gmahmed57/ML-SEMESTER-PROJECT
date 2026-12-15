import { motion } from "framer-motion";
import { Award, Database, Gauge, ShieldCheck } from "lucide-react";
import React, { useEffect, useState } from "react";
import { fetchModelsStatus } from "../api/client";
import { ConfusionMatrixCard } from "./ConfusionMatrixCard";

interface MetricsBlock {
  n_samples: number;
  pr_auc: number;
  roc_auc: number;
  brier_score: number;
  ece?: number;
  f1: number;
  precision: number;
  recall: number;
  human_fpr: number;
  tn: number;
  fp: number;
  fn: number;
  tp: number;
  threshold?: number;
}

interface EvalMatrixRow {
  n_samples: number;
  agent1_stylometric: MetricsBlock;
  agent2_ngram: MetricsBlock;
  langgraph_coordinator: MetricsBlock & { uncertain_rate: number };
}

type PartitionKey = "dataset1_daigt_test" | "dataset2_hc3_test" | "combined_test";

const EASE = [0.22, 1, 0.36, 1] as const;

const PARTITION_LABELS: Record<PartitionKey, string> = {
  dataset1_daigt_test: "DAIGT V2 (4,486)",
  dataset2_hc3_test: "HC3 (6,500)",
  combined_test: "Combined (10,986)",
};

export function MetricsDashboard(): React.JSX.Element {
  const [matrix, setMatrix] = useState<Record<PartitionKey, EvalMatrixRow> | null>(null);
  const [partition, setPartition] = useState<PartitionKey>("combined_test");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void fetchModelsStatus()
      .then((res) => {
        const rep = res.cross_dataset_report as
          | { evaluation_matrix?: Record<PartitionKey, EvalMatrixRow> }
          | undefined;
        if (rep?.evaluation_matrix) {
          setMatrix(rep.evaluation_matrix);
        } else {
          setError("Evaluation report is not available from backend.");
        }
      })
      .catch(() => setError("Unable to load evaluation reports from backend."));
  }, []);

  const current = matrix?.[partition];
  const combined = matrix?.combined_test;

  return (
    <motion.main
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: EASE }}
      className="tx-subpage"
    >
      {/* Top Page Header + Single Global Partition Selector */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "14px" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, letterSpacing: "-0.02em" }}>
            Model Results
          </h1>
          <p style={{ margin: "6px 0 0", fontSize: "14px", color: "var(--tx-ink-secondary)" }}>
            Evaluation metrics, confusion matrices, and cross-dataset comparisons from saved test reports.
          </p>
        </div>

        {matrix && (
          <div className="tx-segmented" role="tablist" aria-label="Evaluation dataset partition">
            {(Object.keys(PARTITION_LABELS) as PartitionKey[]).map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={partition === key}
                className={partition === key ? "active" : ""}
                onClick={() => setPartition(key)}
              >
                {PARTITION_LABELS[key]}
              </button>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="tx-card" role="alert" style={{ borderColor: "var(--tx-error)", color: "var(--tx-error)" }}>
          {error}
        </div>
      )}

      {/* Row 1: 4-Column Modern KPI Strip */}
      {current && (
        <div className="tx-kpi-grid">
          <motion.section whileHover={{ y: -2 }} transition={{ duration: 0.16 }} className="tx-kpi-card">
            <div className="tx-kpi-head">
              <span style={{ fontSize: "12.5px", color: "var(--tx-ink-muted)", fontWeight: 600 }}>Coordinator ROC-AUC</span>
              <span className="tx-kpi-icon" style={{ background: "var(--tx-surface-blue)", color: "var(--tx-accent)" }}>
                <Award size={16} />
              </span>
            </div>
            <div style={{ fontSize: "28px", fontWeight: 700, color: "var(--tx-accent)", letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>
              {(current.langgraph_coordinator.roc_auc * 100).toFixed(2)}%
            </div>
            <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)" }}>
              PR-AUC {(current.langgraph_coordinator.pr_auc * 100).toFixed(2)}%
            </div>
          </motion.section>

          <motion.section whileHover={{ y: -2 }} transition={{ duration: 0.16 }} className="tx-kpi-card">
            <div className="tx-kpi-head">
              <span style={{ fontSize: "12.5px", color: "var(--tx-ink-muted)", fontWeight: 600 }}>Human False-Positive Rate</span>
              <span className="tx-kpi-icon" style={{ background: "var(--tx-teal-soft)", color: "var(--tx-teal)" }}>
                <ShieldCheck size={16} />
              </span>
            </div>
            <div style={{ fontSize: "28px", fontWeight: 700, color: "var(--tx-teal)", letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>
              {(current.langgraph_coordinator.human_fpr * 100).toFixed(2)}%
            </div>
            <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)" }}>
              {current.langgraph_coordinator.fp.toLocaleString()} false positives
            </div>
          </motion.section>

          <motion.section whileHover={{ y: -2 }} transition={{ duration: 0.16 }} className="tx-kpi-card">
            <div className="tx-kpi-head">
              <span style={{ fontSize: "12.5px", color: "var(--tx-ink-muted)", fontWeight: 600 }}>Calibration (ECE / Brier)</span>
              <span className="tx-kpi-icon" style={{ background: "var(--tx-surface-blue)", color: "var(--tx-accent)" }}>
                <Gauge size={16} />
              </span>
            </div>
            <div style={{ fontSize: "28px", fontWeight: 700, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>
              {(current.langgraph_coordinator.ece ?? 0).toFixed(4)}
            </div>
            <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)", fontVariantNumeric: "tabular-nums" }}>
              Brier {current.langgraph_coordinator.brier_score.toFixed(4)}
            </div>
          </motion.section>

          <motion.section whileHover={{ y: -2 }} transition={{ duration: 0.16 }} className="tx-kpi-card">
            <div className="tx-kpi-head">
              <span style={{ fontSize: "12.5px", color: "var(--tx-ink-muted)", fontWeight: 600 }}>Locked Test Samples</span>
              <span className="tx-kpi-icon" style={{ background: "var(--tx-teal-soft)", color: "var(--tx-teal)" }}>
                <Database size={16} />
              </span>
            </div>
            <div style={{ fontSize: "28px", fontWeight: 700, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>
              {current.n_samples.toLocaleString()}
            </div>
            <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)", fontVariantNumeric: "tabular-nums" }}>
              Uncertain rate {(current.langgraph_coordinator.uncertain_rate * 100).toFixed(1)}%
            </div>
          </motion.section>
        </div>
      )}

      {/* Row 2: 2-Column Main Analytics Bento */}
      {matrix && combined && (
        <div className="tx-bento-main">
          <section className="tx-card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "16px" }}>
            <div>
              <h2 style={{ margin: 0, fontSize: "16px", fontWeight: 600 }}>
                Cross-Dataset Evaluation (ROC-AUC)
              </h2>
              <p style={{ margin: "3px 0 0", fontSize: "12.5px", color: "var(--tx-ink-muted)" }}>
                Same-partition ROC-AUC across DAIGT V2, HC3, and the combined test corpus.
              </p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              {(Object.keys(PARTITION_LABELS) as PartitionKey[]).map((key) => {
                const row = matrix[key];
                if (!row) return null;
                const bars = [
                  { label: "Stylometric SVM", val: row.agent1_stylometric.roc_auc * 100, color: "#94a3b8" },
                  { label: "TF-IDF LinearSVC", val: row.agent2_ngram.roc_auc * 100, color: "var(--tx-teal)" },
                  { label: "Coordinator", val: row.langgraph_coordinator.roc_auc * 100, color: "var(--tx-accent)" },
                ];
                return (
                  <div key={key} style={{ display: "flex", flexDirection: "column", gap: "7px", paddingBottom: "10px", borderBottom: "1px solid var(--tx-border)" }}>
                    <div style={{ fontSize: "13px", fontWeight: 600 }}>{PARTITION_LABELS[key]}</div>
                    {bars.map((b) => (
                      <div key={b.label} style={{ display: "grid", gridTemplateColumns: "124px minmax(0, 1fr) 62px", alignItems: "center", gap: "10px", fontSize: "12.5px" }}>
                        <span style={{ color: "var(--tx-ink-secondary)" }}>{b.label}</span>
                        <div style={{ height: "7px", borderRadius: "999px", background: "var(--tx-surface-subtle)", overflow: "hidden" }}>
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${b.val.toFixed(2)}%` }}
                            transition={{ duration: 0.45, ease: EASE }}
                            style={{
                              height: "100%",
                              background: b.color,
                              borderRadius: "999px",
                            }}
                          />
                        </div>
                        <span style={{ textAlign: "right", fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                          {b.val.toFixed(2)}%
                        </span>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Featured Cobalt Evaluation Methodology Panel (no duplicate partition buttons) */}
          <section
            style={{
              background: "var(--tx-accent)",
              color: "#ffffff",
              borderRadius: "var(--tx-radius-lg)",
              padding: "22px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "16px",
            }}
          >
            <div>
              <div style={{ fontSize: "11.5px", fontWeight: 600, letterSpacing: "0.05em", textTransform: "uppercase", opacity: 0.85 }}>
                Evaluation Methodology
              </div>
              <div style={{ fontSize: "22px", fontWeight: 700, marginTop: "6px", letterSpacing: "-0.02em" }}>
                Same-Partition Comparison
              </div>
              <p style={{ margin: "8px 0 0", fontSize: "13px", lineHeight: 1.55, opacity: 0.94 }}>
                Agent 1 was trained on <strong>DAIGT V2</strong> and Agent 2 on <strong>HC3</strong>. Because their native test splits differ, cross-dataset partitions provide the apples-to-apples comparison.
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
                <span style={{ opacity: 0.9 }}>Combined Coordinator ROC-AUC</span>
                <strong style={{ fontVariantNumeric: "tabular-nums" }}>
                  {(combined.langgraph_coordinator.roc_auc * 100).toFixed(2)}%
                </strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ opacity: 0.9 }}>Combined Human FPR</span>
                <strong style={{ fontVariantNumeric: "tabular-nums" }}>
                  {(combined.langgraph_coordinator.human_fpr * 100).toFixed(2)}%
                </strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ opacity: 0.9 }}>Active Partition</span>
                <strong>{PARTITION_LABELS[partition]}</strong>
              </div>
            </div>

            <div style={{ fontSize: "12px", opacity: 0.88, lineHeight: 1.5 }}>
              All metrics are loaded directly from saved backend evaluation reports.
            </div>
          </section>
        </div>
      )}

      {/* Row 3: Model Comparison Table (Clean, no duplicate selector) */}
      {matrix && current && (
        <section className="tx-card" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div>
            <h2 style={{ margin: 0, fontSize: "16px", fontWeight: 600 }}>
              Model Comparison — {PARTITION_LABELS[partition]}
            </h2>
            <p style={{ margin: "2px 0 0", fontSize: "12.5px", color: "var(--tx-ink-muted)" }}>
              Precision, Recall, F1-score, ROC-AUC, PR-AUC, calibration error, and false-positive rate.
            </p>
          </div>

          <div className="tx-table-wrap">
            <table className="tx-table">
              <thead>
                <tr>
                  <th>System</th>
                  <th style={{ textAlign: "right" }} title="Share of AI predictions that were actually AI">Precision</th>
                  <th style={{ textAlign: "right" }} title="Share of actual AI passages detected">Recall</th>
                  <th style={{ textAlign: "right" }} title="Harmonic mean of precision and recall">F1-Score</th>
                  <th style={{ textAlign: "right" }} title="Ranking separation across all thresholds">ROC-AUC</th>
                  <th style={{ textAlign: "right" }} title="Precision-Recall area under curve">PR-AUC</th>
                  <th style={{ textAlign: "right" }} title="Lower Brier score indicates better calibration">Brier</th>
                  <th style={{ textAlign: "right" }} title="Expected Calibration Error">ECE</th>
                  <th style={{ textAlign: "right" }} title="Human-written passages flagged as AI">Human FPR</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { name: "Stylometric SVM (Agent 1)", m: current.agent1_stylometric },
                  { name: "TF-IDF LinearSVC (Agent 2)", m: current.agent2_ngram },
                  { name: "LangGraph Coordinator", m: current.langgraph_coordinator, highlight: true },
                ].map((row) => (
                  <tr key={row.name}>
                    <td style={{ fontWeight: row.highlight ? 700 : 600, color: row.highlight ? "var(--tx-accent)" : "var(--tx-ink)" }}>
                      {row.name}
                    </td>
                    <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{(row.m.precision * 100).toFixed(2)}%</td>
                    <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{(row.m.recall * 100).toFixed(2)}%</td>
                    <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{(row.m.f1 * 100).toFixed(2)}%</td>
                    <td style={{ textAlign: "right", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{(row.m.roc_auc * 100).toFixed(2)}%</td>
                    <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{(row.m.pr_auc * 100).toFixed(2)}%</td>
                    <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{row.m.brier_score.toFixed(4)}</td>
                    <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{(row.m.ece ?? 0).toFixed(4)}</td>
                    <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{(row.m.human_fpr * 100).toFixed(2)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Row 4: Aligned 2x2 Confusion Matrices */}
      {current && (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div>
            <h2 style={{ margin: 0, fontSize: "16px", fontWeight: 600 }}>
              Confusion Matrices — {PARTITION_LABELS[partition]}
            </h2>
            <p style={{ margin: "2px 0 0", fontSize: "12.5px", color: "var(--tx-ink-muted)" }}>
              Sample counts and row shares (True Negative, False Positive, False Negative, True Positive) from the saved evaluation report.
            </p>
          </div>
          <div className="tx-grid-3">
            <ConfusionMatrixCard
              title="Stylometric SVM"
              tn={current.agent1_stylometric.tn}
              fp={current.agent1_stylometric.fp}
              fn={current.agent1_stylometric.fn}
              tp={current.agent1_stylometric.tp}
              threshold={current.agent1_stylometric.threshold}
              nSamples={current.agent1_stylometric.n_samples}
            />
            <ConfusionMatrixCard
              title="TF-IDF LinearSVC"
              tn={current.agent2_ngram.tn}
              fp={current.agent2_ngram.fp}
              fn={current.agent2_ngram.fn}
              tp={current.agent2_ngram.tp}
              threshold={current.agent2_ngram.threshold}
              nSamples={current.agent2_ngram.n_samples}
            />
            <ConfusionMatrixCard
              title="LangGraph Coordinator"
              tn={current.langgraph_coordinator.tn}
              fp={current.langgraph_coordinator.fp}
              fn={current.langgraph_coordinator.fn}
              tp={current.langgraph_coordinator.tp}
              threshold={current.langgraph_coordinator.threshold}
              nSamples={current.langgraph_coordinator.n_samples}
            />
          </div>
        </div>
      )}
    </motion.main>
  );
}
