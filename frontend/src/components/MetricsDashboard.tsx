import React, { useEffect, useState } from "react";
import { fetchModelsStatus } from "../api/client";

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

const PARTITION_LABELS: Record<PartitionKey, string> = {
  dataset1_daigt_test: "DAIGT V2 (n = 4,486)",
  dataset2_hc3_test: "HC3 (n = 6,500)",
  combined_test: "Combined (n = 10,986)",
};

function ConfusionMatrixCard({
  title,
  m,
}: {
  title: string;
  m: MetricsBlock;
}): React.JSX.Element {
  return (
    <div className="tx-card" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "8px" }}>
        <div style={{ fontSize: "14px", fontWeight: 600 }}>{title}</div>
        <span style={{ fontSize: "11.5px", color: "var(--tx-ink-muted)" }}>
          Threshold {m.threshold !== undefined ? m.threshold.toFixed(2) : "0.50"} · n={m.n_samples.toLocaleString()}
        </span>
      </div>

      <table className="tx-table">
        <thead>
          <tr>
            <th>Actual / Predicted</th>
            <th style={{ textAlign: "right" }}>Predicted Human</th>
            <th style={{ textAlign: "right" }}>Predicted AI</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style={{ fontWeight: 600 }}>Actual Human</td>
            <td style={{ textAlign: "right", fontWeight: 700, color: "var(--tx-teal)", background: "var(--tx-teal-soft)", fontVariantNumeric: "tabular-nums" }}>
              {m.tn.toLocaleString()}
              <div style={{ fontSize: "10.5px", fontWeight: 500 }}>True Negative</div>
            </td>
            <td style={{ textAlign: "right", fontWeight: 600, color: "var(--tx-error)", background: "var(--tx-error-soft)", fontVariantNumeric: "tabular-nums" }}>
              {m.fp.toLocaleString()}
              <div style={{ fontSize: "10.5px", fontWeight: 500 }}>False Positive</div>
            </td>
          </tr>
          <tr>
            <td style={{ fontWeight: 600 }}>Actual AI</td>
            <td style={{ textAlign: "right", fontWeight: 600, color: "var(--tx-warning)", background: "var(--tx-warning-soft)", fontVariantNumeric: "tabular-nums" }}>
              {m.fn.toLocaleString()}
              <div style={{ fontSize: "10.5px", fontWeight: 500 }}>False Negative</div>
            </td>
            <td style={{ textAlign: "right", fontWeight: 700, color: "var(--tx-accent)", background: "var(--tx-surface-blue)", fontVariantNumeric: "tabular-nums" }}>
              {m.tp.toLocaleString()}
              <div style={{ fontSize: "10.5px", fontWeight: 500 }}>True Positive</div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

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
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      {error && (
        <div className="tx-card" role="alert" style={{ borderColor: "var(--tx-error)", color: "var(--tx-error)" }}>
          {error}
        </div>
      )}

      {/* Methodology note on cross-dataset comparison */}
      <section className="tx-card-accent">
        <div style={{ fontSize: "13.5px", fontWeight: 600, color: "var(--tx-ink)" }}>
          How to read these benchmarks
        </div>
        <p style={{ margin: "4px 0 0", fontSize: "13px", color: "var(--tx-ink-secondary)", lineHeight: 1.55 }}>
          Agent 1 (Stylometric SVM) was trained on <strong>DAIGT V2</strong> and Agent 2 (TF-IDF LinearSVC) was trained on <strong>HC3</strong>. Because their primary headline test results come from different datasets, the cross-dataset partitions below provide the direct same-partition comparison.
        </p>
      </section>

      {/* Top KPI Summary on Combined Partition */}
      {combined && (
        <div className="tx-grid-3">
          <section className="tx-card">
            <div style={{ fontSize: "12px", color: "var(--tx-ink-muted)" }}>Coordinator ROC-AUC (Combined)</div>
            <div style={{ fontSize: "28px", fontWeight: 700, marginTop: "4px", color: "var(--tx-accent)", fontVariantNumeric: "tabular-nums" }}>
              {(combined.langgraph_coordinator.roc_auc * 100).toFixed(2)}%
            </div>
            <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)", marginTop: "2px" }}>
              PR-AUC {(combined.langgraph_coordinator.pr_auc * 100).toFixed(2)}% · Calibration ECE {(combined.langgraph_coordinator.ece ?? 0).toFixed(4)}
            </div>
          </section>

          <section className="tx-card">
            <div style={{ fontSize: "12px", color: "var(--tx-ink-muted)" }}>Human False-Positive Rate</div>
            <div style={{ fontSize: "28px", fontWeight: 700, marginTop: "4px", color: "var(--tx-teal)", fontVariantNumeric: "tabular-nums" }}>
              {(combined.langgraph_coordinator.human_fpr * 100).toFixed(2)}%
            </div>
            <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)", marginTop: "2px" }}>
              Uncertain rate {(combined.langgraph_coordinator.uncertain_rate * 100).toFixed(1)}% at threshold 0.90
            </div>
          </section>

          <section className="tx-card">
            <div style={{ fontSize: "12px", color: "var(--tx-ink-muted)" }}>Locked Evaluation Samples</div>
            <div style={{ fontSize: "28px", fontWeight: 700, marginTop: "4px", fontVariantNumeric: "tabular-nums" }}>
              {combined.n_samples.toLocaleString()}
            </div>
            <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)", marginTop: "2px" }}>
              DAIGT V2 (4,486) + HC3 (6,500)
            </div>
          </section>
        </div>
      )}

      {/* A. Model Comparison Overview with Selectable Partitions */}
      {matrix && current && (
        <section className="tx-card" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
            <div>
              <h2 style={{ margin: 0, fontSize: "16px", fontWeight: 600 }}>
                Model Comparison Overview
              </h2>
              <p style={{ margin: "2px 0 0", fontSize: "12.5px", color: "var(--tx-ink-muted)" }}>
                Select a locked test partition to compare all three systems side by side.
              </p>
            </div>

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
                  <th style={{ textAlign: "right" }} title="Lower Brier score indicates better probability calibration">Brier</th>
                  <th style={{ textAlign: "right" }} title="Expected Calibration Error (lower is better)">ECE</th>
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

      {/* B. Confusion Matrices for the Selected Partition */}
      {current && (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div>
            <h2 style={{ margin: 0, fontSize: "16px", fontWeight: 600 }}>
              Confusion Matrices — {PARTITION_LABELS[partition]}
            </h2>
            <p style={{ margin: "2px 0 0", fontSize: "12.5px", color: "var(--tx-ink-muted)" }}>
              Actual sample counts (True Negative, False Positive, False Negative, True Positive) from the saved evaluation report.
            </p>
          </div>
          <div className="tx-grid-3">
            <ConfusionMatrixCard title="Stylometric SVM" m={current.agent1_stylometric} />
            <ConfusionMatrixCard title="TF-IDF LinearSVC" m={current.agent2_ngram} />
            <ConfusionMatrixCard title="LangGraph Coordinator" m={current.langgraph_coordinator} />
          </div>
        </div>
      )}

      {/* C. Cross-Dataset ROC-AUC Comparison */}
      {matrix && (
        <section className="tx-card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div>
            <h2 style={{ margin: 0, fontSize: "16px", fontWeight: 600 }}>
              Cross-Dataset Evaluation (ROC-AUC)
            </h2>
            <p style={{ margin: "2px 0 0", fontSize: "12.5px", color: "var(--tx-ink-muted)" }}>
              Each individual agent excels on its native domain, while the LangGraph Coordinator maintains strong ROC-AUC across both datasets and the combined corpus.
            </p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {(Object.keys(PARTITION_LABELS) as PartitionKey[]).map((key) => {
              const row = matrix[key];
              if (!row) return null;
              const bars = [
                { label: "Stylometric SVM", val: row.agent1_stylometric.roc_auc * 100, color: "#94a3b8" },
                { label: "TF-IDF LinearSVC", val: row.agent2_ngram.roc_auc * 100, color: "var(--tx-teal)" },
                { label: "Coordinator", val: row.langgraph_coordinator.roc_auc * 100, color: "var(--tx-accent)" },
              ];
              return (
                <div key={key} style={{ display: "flex", flexDirection: "column", gap: "8px", paddingBottom: "12px", borderBottom: "1px solid var(--tx-border)" }}>
                  <div style={{ fontSize: "13.5px", fontWeight: 600 }}>{PARTITION_LABELS[key]}</div>
                  {bars.map((b) => (
                    <div key={b.label} style={{ display: "grid", gridTemplateColumns: "130px minmax(0, 1fr) 64px", alignItems: "center", gap: "12px", fontSize: "12.5px" }}>
                      <span style={{ color: "var(--tx-ink-secondary)" }}>{b.label}</span>
                      <div style={{ height: "7px", borderRadius: "999px", background: "var(--tx-surface-subtle)", overflow: "hidden" }}>
                        <div
                          style={{
                            width: `${b.val.toFixed(2)}%`,
                            height: "100%",
                            background: b.color,
                            borderRadius: "999px",
                            transition: "width 0.5s var(--tx-ease)",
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
      )}
    </div>
  );
}
