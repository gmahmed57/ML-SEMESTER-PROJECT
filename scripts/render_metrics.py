"""Render docs/RESULTS.md and README.md metrics block strictly from JSON reports (IR-1)."""

from __future__ import annotations

import json
import re
from pathlib import Path


def _fmt(val: float | int | None, digits: int = 4) -> str:
    if val is None:
        return "Not measured"
    if isinstance(val, int):
        return f"{val:,}"
    return f"{val:.{digits}f}"


def main() -> None:
    a1 = json.loads(Path("reports/agent1/test_metrics.json").read_text(encoding="utf-8"))
    a2 = json.loads(Path("reports/agent2/test_metrics.json").read_text(encoding="utf-8"))
    coord = json.loads(
        Path("reports/coordinator/cross_dataset_report.json").read_text(encoding="utf-8")
    )
    mat = coord["evaluation_matrix"]

    def _agent_row(label: str, ds: str, m: dict) -> str:
        return (
            f"| {label} | {ds} | {m['n_samples']:,} | {_fmt(m['pr_auc'])} | "
            f"{_fmt(m['roc_auc'])} | {_fmt(m['brier_score'])} | {_fmt(m['ece'])} | "
            f"{_fmt(m['f1'])} | {_fmt(m['human_fpr'])} |"
        )

    lines = [
        "## Experimental Results (Generated from Locked Test Reports)",
        "",
        "### Individual Agents (Locked Test Partitions)",
        "| Agent | Dataset | N | PR-AUC | ROC-AUC | Brier | ECE | F1 | Human FPR |",
        "|---|---|---:|---:|---:|---:|---:|---:|---:|",
        _agent_row("Agent 1 (Stylometric SVM-RBF)", "DAIGT V2", a1),
        _agent_row("Agent 2 (N-Gram LinearSVC)", "HC3", a2),
        "",
        "### Cross-Dataset & LangGraph Coordinator Matrix",
        (
            "| Test Partition | N | Agent 1 ROC | Agent 2 ROC | "
            "Coordinator ROC | Coordinator Human FPR | Uncertain Rate |"
        ),
        "|---|---:|---:|---:|---:|---:|---:|",
    ]
    for name, block in mat.items():
        c = block["langgraph_coordinator"]
        lines.append(
            f"| `{name}` | {block['n_samples']:,} | "
            f"{_fmt(block['agent1_stylometric']['roc_auc'])} | "
            f"{_fmt(block['agent2_ngram']['roc_auc'])} | "
            f"**{_fmt(c['roc_auc'])}** | {_fmt(c['human_fpr'])} | {_fmt(c['uncertain_rate'])} |"
        )

    rendered = "\n".join(lines)
    Path("docs/RESULTS.md").write_text(rendered + "\n", encoding="utf-8")

    readme_path = Path("README.md")
    readme = readme_path.read_text(encoding="utf-8")
    new_readme = re.sub(
        r"<!-- RESULTS:START -->.*?<!-- RESULTS:END -->",
        f"<!-- RESULTS:START -->\n{rendered}\n<!-- RESULTS:END -->",
        readme,
        flags=re.DOTALL,
    )
    readme_path.write_text(new_readme, encoding="utf-8")
    print("[render_metrics] Updated docs/RESULTS.md and README.md")


if __name__ == "__main__":
    main()
