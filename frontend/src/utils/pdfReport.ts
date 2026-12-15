import { jsPDF } from "jspdf";
import type { AnalyzeResponse } from "../types/api";

function verdictLabel(verdict: AnalyzeResponse["verdict"]): string {
  if (verdict === "ai_generated") return "AI-Leaning";
  if (verdict === "human_written") return "Human-Leaning";
  return "Mixed / Uncertain";
}

function tierLabel(label: string): string {
  if (label === "ai_strong") return "Strong AI-like";
  if (label === "ai_moderate") return "Moderate AI-like";
  if (label === "human_leaning") return "Human-leaning";
  return "Neutral";
}

export function downloadAssessmentPdf(data: AnalyzeResponse, filename: string | null): void {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const contentWidth = pageWidth - margin * 2;
  let y = 0;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 54) {
      doc.addPage();
      y = 48;
    }
  };

  // Top Branded Navy Banner
  doc.setFillColor(17, 24, 39);
  doc.rect(0, 0, pageWidth, 84, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("Textora", margin, 36);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  doc.setTextColor(203, 213, 225);
  doc.text("Origin Assessment Report", margin, 54);

  const stamp = new Date().toLocaleString();
  doc.setFontSize(9);
  doc.text(`Generated: ${stamp}`, pageWidth - margin, 36, { align: "right" });
  doc.text(`Request ID: ${data.request_id.slice(0, 12)}`, pageWidth - margin, 52, { align: "right" });

  y = 108;

  // Document Info Strip (only if file uploaded or general metrics)
  if (filename) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(80, 101, 232);
    doc.text(`Document: ${filename}`, margin, y);
    y += 18;
  }

  // Primary Assessment Box
  const pctText = data.percent_ai !== null ? `${data.percent_ai.toFixed(1)}%` : "Uncertain";
  const vLabel = verdictLabel(data.verdict);

  doc.setFillColor(244, 246, 250);
  doc.setDrawColor(227, 232, 240);
  doc.roundedRect(margin, y, contentWidth, 108, 6, 6, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(115, 128, 150);
  doc.text("FINAL ASSESSMENT", margin + 16, y + 22);

  doc.setFontSize(26);
  doc.setTextColor(24, 35, 56);
  doc.text(pctText, margin + 16, y + 54);

  doc.setFontSize(12);
  if (data.verdict === "ai_generated") doc.setTextColor(185, 28, 28);
  else if (data.verdict === "human_written") doc.setTextColor(23, 168, 146);
  else doc.setTextColor(180, 83, 9);
  doc.text(vLabel, margin + 115, y + 52);

  // Summary Stats inside box right column
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(84, 98, 120);
  doc.text(`Words analyzed: ${data.n_words.toLocaleString()}`, margin + 290, y + 32);
  doc.text(`Characters: ${data.n_chars.toLocaleString()}`, margin + 290, y + 48);
  doc.text(
    `Model agreement: ${data.agreement_status}${data.agreement_delta !== null ? ` (${(data.agreement_delta * 100).toFixed(1)} pp diff)` : ""}`,
    margin + 290,
    y + 64
  );
  doc.text(`Processing latency: ${Math.round(data.total_latency_ms)} ms`, margin + 290, y + 80);

  // Interpretation line
  const interp =
    data.verdict === "uncertain" || data.percent_ai === null
      ? data.uncertain_reason || "Passages under 40 words or conflicting model signals are marked uncertain."
      : data.verdict === "human_written"
        ? `Calibrated estimate: ${(100 - data.percent_ai).toFixed(1)}% human-leaning (${data.percent_ai.toFixed(1)}% AI-like probability).`
        : `Calibrated estimate: ${data.percent_ai.toFixed(1)}% AI-like probability (${(100 - data.percent_ai).toFixed(1)}% human-leaning).`;

  doc.setFontSize(9.5);
  doc.setTextColor(24, 35, 56);
  doc.text(interp, margin + 16, y + 88, { maxWidth: contentWidth - 32 });

  y += 126;

  // Disclaimer Box
  doc.setFont("helvetica", "italic");
  doc.setFontSize(8.8);
  doc.setTextColor(115, 128, 150);
  const discLines = doc.splitTextToSize(`Note: ${data.disclaimer}`, contentWidth);
  doc.text(discLines, margin, y);
  y += discLines.length * 12 + 14;

  // Warnings if present
  if (data.warnings.length > 0) {
    ensureSpace(44);
    doc.setFillColor(255, 251, 235);
    doc.setDrawColor(253, 230, 138);
    const warnLines = doc.splitTextToSize(`Notice: ${data.warnings.join(" ")}`, contentWidth - 24);
    const boxH = warnLines.length * 12 + 16;
    doc.roundedRect(margin, y, contentWidth, boxH, 4, 4, "FD");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(180, 83, 9);
    doc.text(warnLines, margin + 12, y + 16);
    y += boxH + 16;
  }

  // Model-Level Comparison Section
  ensureSpace(120);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(24, 35, 56);
  doc.text("Model-Level Breakdown", margin, y);
  y += 12;

  const agents = [
    { label: "Agent 1 — Stylometric SVM", d: data.agents.stylometric },
    { label: "Agent 2 — TF-IDF LinearSVC", d: data.agents.ngram },
  ];

  for (const ag of agents) {
    ensureSpace(64);
    doc.setDrawColor(227, 232, 240);
    doc.setFillColor(255, 255, 255);
    const reasonText =
      ag.d.reasons.length > 0
        ? `Signals: ${ag.d.reasons.map((r) => r.message).join("; ")}`
        : "Signals: None recorded";
    const rLines = doc.splitTextToSize(reasonText, contentWidth - 24);
    const cardH = 38 + rLines.length * 11;
    doc.roundedRect(margin, y, contentWidth, cardH, 4, 4, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(24, 35, 56);
    doc.text(ag.label, margin + 12, y + 17);

    const pText = ag.d.p_ai !== null ? `${(ag.d.p_ai * 100).toFixed(1)}% AI-like` : "Unavailable";
    doc.setTextColor(80, 101, 232);
    doc.text(pText, pageWidth - margin - 12, y + 17, { align: "right" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.8);
    doc.setTextColor(115, 128, 150);
    doc.text(`Algorithm: ${ag.d.algorithm} · Latency: ${ag.d.latency_ms.toFixed(1)} ms`, margin + 12, y + 31);

    doc.setTextColor(84, 98, 120);
    doc.text(rLines, margin + 12, y + 44);
    y += cardH + 10;
  }

  // Sentence-Level Breakdown Section
  if (data.sentences.length > 0) {
    y += 6;
    ensureSpace(50);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(24, 35, 56);
    doc.text(`Sentence-Level Review (${data.sentences.length} sentences)`, margin, y);
    y += 14;

    for (const s of data.sentences) {
      const sentLines = doc.splitTextToSize(s.text, contentWidth - 20);
      const reasonLine =
        s.reasons.length > 0 ? s.reasons.map((r) => r.message).join(" · ") : "No specific signal flagged.";
      const rLines = doc.splitTextToSize(reasonLine, contentWidth - 20);
      const rowH = 24 + sentLines.length * 11 + rLines.length * 10 + 8;

      ensureSpace(rowH + 6);

      doc.setDrawColor(227, 232, 240);
      doc.setFillColor(250, 251, 253);
      doc.roundedRect(margin, y, contentWidth, rowH, 4, 4, "FD");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(24, 35, 56);
      doc.text(`#${s.index + 1} · ${tierLabel(s.label)}`, margin + 10, y + 15);

      doc.setTextColor(80, 101, 232);
      doc.text(`${(s.ai_probability * 100).toFixed(1)}% AI-like`, pageWidth - margin - 10, y + 15, {
        align: "right",
      });

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.2);
      doc.setTextColor(24, 35, 56);
      doc.text(sentLines, margin + 10, y + 29);

      doc.setFontSize(8.3);
      doc.setTextColor(115, 128, 150);
      doc.text(rLines, margin + 10, y + 29 + sentLines.length * 11 + 3);

      y += rowH + 8;
    }
  }

  // Page Footers
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(148, 163, 184);
    doc.text("Textora — Local Multi-Agent Text Analysis", margin, pageHeight - 24);
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 24, { align: "right" });
  }

  const baseName = filename
    ? filename.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9_-]+/g, "-")
    : `textora-report-${data.request_id.slice(0, 8)}`;
  doc.save(`${baseName}.pdf`);
}
