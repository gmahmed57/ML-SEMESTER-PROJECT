import React, { useEffect, useState } from "react";
import { fetchModelsStatus } from "../api/client";

interface EvalBlock {
  n_samples: number;
  agent1_stylometric: { roc_auc: number; pr_auc: number; brier_score: number; human_fpr: number };
  agent2_ngram: { roc_auc: number; pr_auc: number; brier_score: number; human_fpr: number };
  langgraph_coordinator: {
    roc_auc: number;
    pr_auc: number;
    brier_score: number;
    human_fpr: number;
    uncertain_rate: number;
  };
}

export function MetricsDashboard(): React.JSX.Element {
  const [matrix, setMatrix] = useState<Record<string, EvalBlock> | null>(null);

  useEffect(() => {
    void fetchModelsStatus()
      .then((res) => {
        const rep = res.cross_dataset_report as { evaluation_matrix?: Record<string, EvalBlock> } | undefined;
        if (rep?.evaluation_matrix) setMatrix(rep.evaluation_matrix);
      })
      .catch(() => setMatrix(null));
  }, []);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <section className="vt-card vt-animate-in">
        <h2 style={{ margin: "0 0 6px", fontSize: "16px" }}>
          Cross-Dataset & Multi-Agent Evaluation Matrix
        </h2>
        <p style={{ margin: "0 0 14px", fontSize: "12.5px", color: "var(--ink-muted)" }}>
          All figures are loaded directly from locked test-set evaluation reports (zero hardcoded metrics).
        </p>

        {!matrix ? (
          <p style={{ fontSize: "13px", color: "var(--ink-muted)" }}>Not measured / loading...</p>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
            <thead>
              <tr style={{ color: "var(--ink-muted)", borderBottom: "1px solid var(--border-subtle)" }}>
                <th align="left" style={{ padding: "8px 6px" }}>Test Partition</th>
                <th align="left" style={{ padding: "8px 6px" }}>N</th>
                <th align="left" style={{ padding: "8px 6px" }}>Agent 1 ROC</th>
                <th align="left" style={{ padding: "8px 6px" }}>Agent 2 ROC</th>
                <th align="left" style={{ padding: "8px 6px" }}>Coordinator ROC</th>
                <th align="left" style={{ padding: "8px 6px" }}>Human FPR</th>
                <th align="left" style={{ padding: "8px 6px" }}>Uncertain Rate</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(matrix).map(([name, m]) => (
                <tr key={name} style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                  <td style={{ padding: "10px 6px", fontWeight: 600 }}>{name}</td>
                  <td style={{ padding: "10px 6px" }}>{m.n_samples.toLocaleString()}</td>
                  <td style={{ padding: "10px 6px" }}>{m.agent1_stylometric.roc_auc.toFixed(4)}</td>
                  <td style={{ padding: "10px 6px" }}>{m.agent2_ngram.roc_auc.toFixed(4)}</td>
                  <td style={{ padding: "10px 6px", fontWeight: 700, color: "var(--accent-orange)" }}>
                    {m.langgraph_coordinator.roc_auc.toFixed(4)}
                  </td>
                  <td style={{ padding: "10px 6px" }}>{(m.langgraph_coordinator.human_fpr * 100).toFixed(2)}%</td>
                  <td style={{ padding: "10px 6px" }}>{(m.langgraph_coordinator.uncertain_rate * 100).toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="vt-card vt-animate-in">
        <h3 style={{ margin: "0 0 8px", fontSize: "15px" }}>Known Limitations & Methodology</h3>
        <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "13px", color: "var(--ink-secondary)", lineHeight: 1.6 }}>
          <li><strong>Minimum Length Guardrail:</strong> Passages under 40 words lack reliable stylometric variance and return <code>Uncertain</code>.</li>
          <li><strong>ESL & Formal Writing:</strong> Non-native or highly formulaic human prose can show lower burstiness and trigger conservative flags.</li>
          <li><strong>Paraphrased / Hybrid Text:</strong> Heavy human editing or paraphrasing degrades lexical n-gram recall.</li>
          <li><strong>No LLM Calls:</strong> LangGraph coordinates classical ML models deterministically; no external LLM is queried.</li>
        </ul>
      </section>
    </div>
  );
}
