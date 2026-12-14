import React, { useEffect, useState } from "react";
import { fetchModelsStatus } from "../api/client";

interface MetricsBlock {
  n_samples: number;
  pr_auc: number;
  roc_auc: number;
  brier_score: number;
  f1: number;
  precision: number;
  recall: number;
  human_fpr: number;
}

interface EvalMatrixRow {
  n_samples: number;
  agent1_stylometric: MetricsBlock;
  agent2_ngram: MetricsBlock;
  langgraph_coordinator: MetricsBlock & { uncertain_rate: number };
}

export function MetricsDashboard(): React.JSX.Element {
  const [matrix, setMatrix] = useState<Record<string, EvalMatrixRow> | null>(null);
  const [agent1Meta, setAgent1Meta] = useState<{ test_metrics?: MetricsBlock; selected_algorithm?: string } | null>(null);
  const [agent2Meta, setAgent2Meta] = useState<{ test_metrics?: MetricsBlock; selected_algorithm?: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void fetchModelsStatus()
      .then((res) => {
        const rep = res.cross_dataset_report as { evaluation_matrix?: Record<string, EvalMatrixRow> } | undefined;
        if (rep?.evaluation_matrix) setMatrix(rep.evaluation_matrix);
        const a1 = res.agent1 as { metadata?: { test_metrics?: MetricsBlock; selected_algorithm?: string } } | undefined;
        const a2 = res.agent2 as { metadata?: { test_metrics?: MetricsBlock; selected_algorithm?: string } } | undefined;
        if (a1?.metadata) setAgent1Meta(a1.metadata);
        if (a2?.metadata) setAgent2Meta(a2.metadata);
      })
      .catch(() => setError("Unable to load benchmark reports from backend."));
  }, []);

  const combined = matrix?.combined_test;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      {error && (
        <div className="tx-card" role="alert" style={{ borderColor: "var(--tx-error)" }}>
          {error}
        </div>
      )}

      {/* Top KPI Row (Fusion-style) */}
      {combined && (
        <div className="tx-grid-3">
          <section className="tx-card-accent tx-stagger-1">
            <div style={{ fontSize: "12px", opacity: 0.9 }}>Combined ROC-AUC</div>
            <div style={{ fontSize: "30px", fontWeight: 700, marginTop: "4px" }}>
              {combined.langgraph_coordinator.roc_auc.toFixed(4)}
            </div>
            <div style={{ fontSize: "12px", opacity: 0.9, marginTop: "2px" }}>
              Coordinated multi-agent score
            </div>
          </section>

          <section className="tx-card tx-stagger-2">
            <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)" }}>Human False-Positive Rate</div>
            <div style={{ fontSize: "30px", fontWeight: 700, marginTop: "4px" }}>
              {(combined.langgraph_coordinator.human_fpr * 100).toFixed(2)}%
            </div>
            <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)", marginTop: "2px" }}>
              Measured on locked human test prose
            </div>
          </section>

          <section className="tx-card tx-stagger-3">
            <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)" }}>Locked Test Corpus</div>
            <div style={{ fontSize: "30px", fontWeight: 700, marginTop: "4px" }}>
              {combined.n_samples.toLocaleString()}
            </div>
            <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)", marginTop: "2px" }}>
              Group-disjoint DAIGT V2 + HC3
            </div>
          </section>
        </div>
      )}

      {/* Dataset & Language Coverage */}
      <div className="tx-grid-2">
        <section className="tx-card tx-stagger-1">
          <h3 style={{ margin: "0 0 6px", fontSize: "15px", fontWeight: 600 }}>Dataset Coverage</h3>
          <p style={{ margin: 0, fontSize: "13px", color: "var(--tx-ink-secondary)", lineHeight: 1.55 }}>
            Evaluated on locked, group-disjoint test partitions from <strong>DAIGT V2</strong> (student essays, n=4,486) and <strong>HC3</strong> (Q&A across finance, medicine, Reddit, Wikipedia, n=6,500), with zero prompt or hash overlap.
          </p>
        </section>
        <section className="tx-card tx-stagger-2">
          <h3 style={{ margin: "0 0 6px", fontSize: "15px", fontWeight: 600 }}>Language & Scope Coverage</h3>
          <p style={{ margin: 0, fontSize: "13px", color: "var(--tx-ink-secondary)", lineHeight: 1.55 }}>
            Supports <strong>English prose (≥ 40 words)</strong>. Non-English text, source code, tables, and passages under 40 words are routed to Uncertain rather than scored.
          </p>
        </section>
      </div>

      {/* Visual Model Comparison Chart */}
      {combined && (
        <section className="tx-card tx-stagger-2">
          <h3 style={{ margin: "0 0 4px", fontSize: "15px", fontWeight: 600 }}>
            Model Comparison — Combined Cross-Dataset Test
          </h3>
          <p style={{ margin: "0 0 16px", fontSize: "12.5px", color: "var(--tx-ink-secondary)" }}>
            Individual detectors vs. coordinated multi-agent decision engine on ROC-AUC and Human False-Positive Rate.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {[
              { label: `Stylometric Detector (${agent1Meta?.selected_algorithm ?? "svm_rbf"})`, roc: combined.agent1_stylometric.roc_auc, fpr: combined.agent1_stylometric.human_fpr },
              { label: `Lexical N-Gram Detector (${agent2Meta?.selected_algorithm ?? "linear_svc_calibrated"})`, roc: combined.agent2_ngram.roc_auc, fpr: combined.agent2_ngram.human_fpr },
              { label: "Coordinated Multi-Agent System", roc: combined.langgraph_coordinator.roc_auc, fpr: combined.langgraph_coordinator.human_fpr, highlight: true },
            ].map((row) => (
              <div key={row.label} style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", flexWrap: "wrap", gap: "6px" }}>
                  <span style={{ fontWeight: row.highlight ? 700 : 500 }}>{row.label}</span>
                  <span style={{ color: "var(--tx-ink-secondary)" }}>
                    ROC-AUC <strong>{row.roc.toFixed(4)}</strong> · Human FPR {(row.fpr * 100).toFixed(2)}%
                  </span>
                </div>
                <div style={{ height: "8px", borderRadius: "999px", background: "var(--tx-surface-muted)", overflow: "hidden" }}>
                  <div
                    className="tx-bar-fill"
                    style={{
                      width: `${(row.roc * 100).toFixed(1)}%`,
                      height: "100%",
                      background: row.highlight ? "var(--tx-orange)" : "#a3a3a3",
                      borderRadius: "999px",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Detailed Metrics Table */}
      <section className="tx-card tx-stagger-3">
        <h3 style={{ margin: "0 0 4px", fontSize: "15px", fontWeight: 600 }}>
          Locked Test-Set Evaluation Matrix
        </h3>
        <p style={{ margin: "0 0 14px", fontSize: "12.5px", color: "var(--tx-ink-secondary)" }}>
          All figures are loaded directly from serialized evaluation reports.
        </p>

        {!matrix ? (
          <p style={{ fontSize: "13px", color: "var(--tx-ink-muted)" }}>Loading evaluation reports…</p>
        ) : (
          <div className="tx-table-wrap">
            <table className="tx-table">
              <thead>
                <tr>
                  <th>Benchmark Partition</th>
                  <th>N</th>
                  <th>Precision</th>
                  <th>Recall</th>
                  <th>F1-Score</th>
                  <th>ROC-AUC</th>
                  <th>Human FPR</th>
                  <th>Uncertain Rate</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(matrix).map(([name, m]) => {
                  const c = m.langgraph_coordinator;
                  return (
                    <tr key={name}>
                      <td style={{ fontWeight: 600 }}>{name}</td>
                      <td>{m.n_samples.toLocaleString()}</td>
                      <td>{c.precision.toFixed(4)}</td>
                      <td>{c.recall.toFixed(4)}</td>
                      <td>{c.f1.toFixed(4)}</td>
                      <td style={{ fontWeight: 700, color: "var(--tx-orange)" }}>{c.roc_auc.toFixed(4)}</td>
                      <td>{(c.human_fpr * 100).toFixed(2)}%</td>
                      <td>{(c.uncertain_rate * 100).toFixed(1)}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
