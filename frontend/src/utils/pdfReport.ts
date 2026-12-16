import { jsPDF } from "jspdf";
import type { AnalyzeResponse, SentenceHighlight } from "../types/api";

export type SentenceFilter = "all" | "ai_strong" | "ai_moderate" | "human_leaning";

function verdictLabel(verdict: AnalyzeResponse["verdict"]): string {
  if (verdict === "ai_generated") return "AI-Leaning";
  if (verdict === "human_written") return "Human-Leaning";
  return "Mixed / Uncertain";
}

function tierLabel(label: SentenceHighlight["label"]): string {
  if (label === "ai_strong") return "Strong AI-like";
  if (label === "ai_moderate") return "Moderate AI-like";
  if (label === "human_leaning") return "Human-leaning";
  return "Neutral / Mixed";
}

function tierRgb(label: SentenceHighlight["label"]): [number, number, number] {
  if (label === "ai_strong") return [220, 38, 38];
  if (label === "ai_moderate") return [234, 179, 8];
  if (label === "human_leaning") return [23, 168, 146];
  return [148, 163, 184];
}

function probRgb(pAi: number | null): [number, number, number] {
  if (pAi === null) return [148, 163, 184];
  if (pAi >= 0.7) return [220, 38, 38];
  if (pAi >= 0.5) return [234, 179, 8];
  if (pAi <= 0.35) return [23, 168, 146];
  return [148, 163, 184];
}

function filterTitle(filter: SentenceFilter): string {
  if (filter === "ai_strong") return "Strong AI-like Only";
  if (filter === "ai_moderate") return "Moderate AI-like Only";
  if (filter === "human_leaning") return "Human-leaning Only";
  return "All Sentences";
}

async function loadLogoDataUrl(): Promise<string | null> {
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const loaded = await new Promise<boolean>((resolve) => {
      img.onload = () => resolve(true);
      img.onerror = () => resolve(false);
      img.src = "/logo.png";
    });
    if (!loaded || img.naturalWidth === 0) return null;
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0);
    return canvas.toDataURL("image/png");
  } catch {
    return null;
  }
}

function wrapText(
  doc: jsPDF,
  text: string,
  maxWidth: number,
  fontStyle: "normal" | "bold" | "italic",
  fontSize: number
): string[] {
  doc.setFont("helvetica", fontStyle);
  doc.setFontSize(fontSize);
  return doc.splitTextToSize(text, maxWidth) as string[];
}

export async function downloadAssessmentPdf(
  data: AnalyzeResponse,
  filename: string | null,
  sentenceFilter: SentenceFilter = "all"
): Promise<void> {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const contentWidth = pageWidth - margin * 2;
  const footerReserve = 52;
  const logoDataUrl = await loadLogoDataUrl();

  let y = 0;

  const drawMainHeader = () => {
    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, pageWidth, 88, "F");

    // Top accent rule
    doc.setFillColor(80, 101, 232);
    doc.rect(0, 0, pageWidth, 4, "F");

    let textX = margin;
    if (logoDataUrl) {
      doc.addImage(logoDataUrl, "PNG", margin, 22, 40, 40);
      textX = margin + 52;
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(17);
    doc.setTextColor(17, 24, 39);
    doc.text("Textora", textX, 38);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(115, 128, 150);
    doc.text("Origin Assessment Report", textX, 54);

    const stamp = new Date().toLocaleString();
    doc.setFontSize(8.8);
    doc.text(`Generated: ${stamp}`, pageWidth - margin, 36, { align: "right" });
    doc.text(`Request ID: ${data.request_id.slice(0, 12)}`, pageWidth - margin, 51, {
      align: "right",
    });

    doc.setDrawColor(227, 232, 240);
    doc.setLineWidth(1);
    doc.line(margin, 76, pageWidth - margin, 76);

    y = 98;
  };

  const drawContinuationHeader = () => {
    doc.setFillColor(80, 101, 232);
    doc.rect(0, 0, pageWidth, 3, "F");
    if (logoDataUrl) {
      doc.addImage(logoDataUrl, "PNG", margin, 16, 18, 18);
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(17, 24, 39);
    doc.text("Textora — Origin Assessment Report", logoDataUrl ? margin + 24 : margin, 28);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(115, 128, 150);
    if (filename) {
      doc.text(filename, pageWidth - margin, 28, { align: "right" });
    }
    doc.setDrawColor(227, 232, 240);
    doc.line(margin, 42, pageWidth - margin, 42);
    y = 60;
  };

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - footerReserve) {
      doc.addPage();
      drawContinuationHeader();
    }
  };

  drawMainHeader();

  if (filename) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(80, 101, 232);
    doc.text(`Document: ${filename}`, margin, y);
    y += 18;
  }

  // Primary Assessment Summary Box
  const pctText = data.percent_ai !== null ? `${data.percent_ai.toFixed(1)}%` : "Uncertain";
  const vLabel = verdictLabel(data.verdict);
  const interp =
    data.verdict === "uncertain" || data.percent_ai === null
      ? data.uncertain_reason ||
        "Passages under 40 words or conflicting model signals are marked uncertain."
      : data.verdict === "human_written"
        ? `Calibrated estimate: ${(100 - data.percent_ai).toFixed(1)}% human-leaning (${data.percent_ai.toFixed(1)}% AI-like probability).`
        : `Calibrated estimate: ${data.percent_ai.toFixed(1)}% AI-like probability (${(100 - data.percent_ai).toFixed(1)}% human-leaning).`;

  const interpLines = wrapText(doc, interp, 250, "normal", 9.3);
  const summaryBoxH = Math.max(108, 86 + interpLines.length * 13 + 12);

  ensureSpace(summaryBoxH + 16);
  doc.setFillColor(244, 246, 250);
  doc.setDrawColor(227, 232, 240);
  doc.roundedRect(margin, y, contentWidth, summaryBoxH, 6, 6, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(115, 128, 150);
  doc.text("FINAL ASSESSMENT", margin + 16, y + 22);

  doc.setFontSize(26);
  doc.setTextColor(24, 35, 56);
  doc.text(pctText, margin + 16, y + 54);

  doc.setFontSize(11.5);
  if (data.verdict === "ai_generated") doc.setTextColor(185, 28, 28);
  else if (data.verdict === "human_written") doc.setTextColor(23, 168, 146);
  else doc.setTextColor(180, 83, 9);
  doc.text(vLabel, margin + 112, y + 52);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.3);
  doc.setTextColor(24, 35, 56);
  doc.text(interpLines, margin + 16, y + 76);

  // Right metrics column inside summary box
  const statsX = margin + 292;
  doc.setDrawColor(227, 232, 240);
  doc.line(statsX - 16, y + 16, statsX - 16, y + summaryBoxH - 16);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.3);
  doc.setTextColor(84, 98, 120);
  doc.text(`Words analyzed: ${data.n_words.toLocaleString()}`, statsX, y + 32);
  doc.text(`Characters: ${data.n_chars.toLocaleString()}`, statsX, y + 49);
  doc.text(
    `Agreement: ${data.agreement_status}${data.agreement_delta !== null ? ` (${(data.agreement_delta * 100).toFixed(1)} pp)` : ""}`,
    statsX,
    y + 66
  );
  doc.text(`Latency: ${Math.round(data.total_latency_ms)} ms`, statsX, y + 83);

  y += summaryBoxH + 16;

  // Disclaimer
  const discLines = wrapText(doc, `Note: ${data.disclaimer}`, contentWidth, "italic", 8.8);
  ensureSpace(discLines.length * 12 + 12);
  doc.setFont("helvetica", "italic");
  doc.setFontSize(8.8);
  doc.setTextColor(115, 128, 150);
  doc.text(discLines, margin, y);
  y += discLines.length * 12 + 14;

  // Warnings
  if (data.warnings.length > 0) {
    const warnLines = wrapText(
      doc,
      `Notice: ${data.warnings.join(" ")}`,
      contentWidth - 24,
      "normal",
      9
    );
    const boxH = warnLines.length * 12.5 + 18;
    ensureSpace(boxH + 12);
    doc.setFillColor(255, 251, 235);
    doc.setDrawColor(253, 230, 138);
    doc.roundedRect(margin, y, contentWidth, boxH, 4, 4, "FD");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(180, 83, 9);
    doc.text(warnLines, margin + 12, y + 16);
    y += boxH + 14;
  }

  // Model-Level Breakdown
  ensureSpace(90);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11.5);
  doc.setTextColor(24, 35, 56);
  doc.text("Model-Level Breakdown", margin, y);
  y += 12;

  const agents = [
    { label: "Agent 1 - Stylometric SVM", d: data.agents.stylometric },
    { label: "Agent 2 - TF-IDF LinearSVC", d: data.agents.ngram },
  ];

  for (const ag of agents) {
    const reasonText =
      ag.d.reasons.length > 0
        ? `Signals: ${ag.d.reasons.map((r) => r.message).join("; ")}`
        : "Signals: None recorded";
    const rLines = wrapText(doc, reasonText, contentWidth - 24, "normal", 8.8);
    const cardH = 56 + rLines.length * 12 + 8;

    ensureSpace(cardH + 10);
    doc.setDrawColor(227, 232, 240);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(margin, y, contentWidth, cardH, 4, 4, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(24, 35, 56);
    doc.text(ag.label, margin + 12, y + 18);

    const pText = ag.d.p_ai !== null ? `${(ag.d.p_ai * 100).toFixed(1)}% AI-like` : "Unavailable";
    const [pr, pg, pb] = probRgb(ag.d.p_ai);
    const isMod = ag.d.p_ai !== null && ag.d.p_ai >= 0.5 && ag.d.p_ai < 0.7;
    doc.setTextColor(isMod ? 161 : pr, isMod ? 98 : pg, isMod ? 7 : pb);
    doc.text(pText, pageWidth - margin - 12, y + 18, { align: "right" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.8);
    doc.setTextColor(115, 128, 150);
    doc.text(
      `Algorithm: ${ag.d.algorithm} | Latency: ${ag.d.latency_ms.toFixed(1)} ms`,
      margin + 12,
      y + 32
    );

    // Visual probability meter bar
    const meterW = contentWidth - 24;
    const meterY = y + 39;
    doc.setFillColor(240, 243, 248);
    doc.roundedRect(margin + 12, meterY, meterW, 5, 2.5, 2.5, "F");
    if (ag.d.p_ai !== null) {
      const fillW = Math.max(4, Math.min(meterW, ag.d.p_ai * meterW));
      doc.setFillColor(pr, pg, pb);
      doc.roundedRect(margin + 12, meterY, fillW, 5, 2.5, 2.5, "F");
    }

    doc.setTextColor(84, 98, 120);
    doc.text(rLines, margin + 12, y + 58);
    y += cardH + 10;
  }

  // Sentence-by-Sentence Signal Distribution Bar Graph
  if (data.sentences.length > 0) {
    const graphCardH = 166;
    ensureSpace(graphCardH + 16);

    doc.setDrawColor(227, 232, 240);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(margin, y, contentWidth, graphCardH, 6, 6, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(24, 35, 56);
    doc.text("Sentence-by-Sentence Signal Distribution", margin + 14, y + 20);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(115, 128, 150);
    doc.text(`${data.sentences.length} sentences`, pageWidth - margin - 14, y + 20, {
      align: "right",
    });

    const axisLeft = margin + 38;
    const plotRight = pageWidth - margin - 14;
    const plotW = plotRight - axisLeft;
    const plotTop = y + 36;
    const plotH = 88;
    const plotBottom = plotTop + plotH;

    // Horizontal reference gridlines (100%, 50%, 0%)
    const ticks: Array<{ pct: number; label: string }> = [
      { pct: 1.0, label: "100%" },
      { pct: 0.5, label: "50%" },
      { pct: 0.0, label: "0%" },
    ];
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    for (const tk of ticks) {
      const yy = plotBottom - tk.pct * plotH;
      doc.setDrawColor(235, 239, 246);
      doc.setLineWidth(0.7);
      doc.line(axisLeft, yy, plotRight, yy);
      doc.setTextColor(115, 128, 150);
      doc.text(tk.label, axisLeft - 5, yy + 2.5, { align: "right" });
    }

    // Bars bounded strictly inside [axisLeft, plotRight]
    const nBars = data.sentences.length;
    const barGap = nBars > 75 ? 1.1 : nBars > 35 ? 2.2 : 4.0;
    const rawBarW = (plotW - barGap * Math.max(0, nBars - 1)) / nBars;
    const barW = Math.min(24, Math.max(1.4, rawBarW));
    const totalBarsW = nBars * barW + Math.max(0, nBars - 1) * barGap;
    const startX = axisLeft + Math.max(0, (plotW - totalBarsW) / 2);

    data.sentences.forEach((s, i) => {
      const [br, bg, bb] = tierRgb(s.label);
      const bh = Math.max(4, Math.min(plotH, s.ai_probability * plotH));
      const bx = startX + i * (barW + barGap);
      const by = plotBottom - bh;
      doc.setFillColor(br, bg, bb);
      const r = Math.min(2, barW / 2.2);
      doc.roundedRect(bx, by, barW, bh, r, r, "F");
    });

    // Color legend inside graph card
    const legendItems: Array<{ label: string; rgb: [number, number, number] }> = [
      { label: "Strong AI (>=70%)", rgb: [220, 38, 38] },
      { label: "Moderate AI (50-69%)", rgb: [234, 179, 8] },
      { label: "Neutral (36-49%)", rgb: [148, 163, 184] },
      { label: "Human (<=35%)", rgb: [23, 168, 146] },
    ];
    let lx = margin + 16;
    const ly = y + 146;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    for (const item of legendItems) {
      doc.setFillColor(item.rgb[0], item.rgb[1], item.rgb[2]);
      doc.circle(lx + 3, ly - 2.5, 3, "F");
      doc.setTextColor(84, 98, 120);
      doc.text(item.label, lx + 9, ly);
      lx += doc.getTextWidth(item.label) + 24;
    }

    y += graphCardH + 14;
  }

  // Sentence-Level Breakdown Section
  const displayedSentences =
    sentenceFilter === "all"
      ? data.sentences
      : data.sentences.filter((s) => s.label === sentenceFilter);

  if (data.sentences.length > 0) {
    y += 8;
    ensureSpace(64);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11.5);
    doc.setTextColor(24, 35, 56);
    doc.text(
      `Sentence-Level Review - ${filterTitle(sentenceFilter)} (${displayedSentences.length} of ${data.sentences.length})`,
      margin,
      y
    );
    y += 14;

    if (displayedSentences.length === 0) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(115, 128, 150);
      doc.text("No sentences matched the selected filter.", margin, y);
      y += 18;
    }

    for (const s of displayedSentences) {
      const boxInnerWidth = contentWidth - 24;
      const sentLines = wrapText(doc, s.text, boxInnerWidth, "normal", 9.3);
      const reasonLine =
        s.reasons.length > 0
          ? s.reasons.map((r) => r.message).join(" | ")
          : "No specific pattern signal flagged.";
      const rLines = wrapText(doc, reasonLine, boxInnerWidth, "normal", 8.3);

      const sentHeight = sentLines.length * 13;
      const reasonHeight = rLines.length * 11.5;
      const rowH = 30 + sentHeight + 8 + reasonHeight + 10;

      ensureSpace(rowH + 8);

      doc.setDrawColor(227, 232, 240);
      doc.setFillColor(250, 251, 253);
      doc.roundedRect(margin, y, contentWidth, rowH, 4, 4, "FD");

      // Header row inside sentence card with tier color dot
      const [tr, tg, tb] = tierRgb(s.label);
      doc.setFillColor(tr, tg, tb);
      doc.circle(margin + 15, y + 14, 3, "F");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(24, 35, 56);
      doc.text(`#${s.index + 1} - ${tierLabel(s.label)}`, margin + 23, y + 17);

      doc.setTextColor(s.label === "ai_moderate" ? 161 : tr, s.label === "ai_moderate" ? 98 : tg, s.label === "ai_moderate" ? 7 : tb);
      doc.text(
        `${(s.ai_probability * 100).toFixed(1)}% AI-like`,
        pageWidth - margin - 12,
        y + 17,
        { align: "right" }
      );

      // Wrapped sentence text (rendered at exact font used for wrapText)
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.3);
      doc.setTextColor(24, 35, 56);
      doc.text(sentLines, margin + 12, y + 33);

      // Wrapped pattern cues
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.3);
      doc.setTextColor(115, 128, 150);
      doc.text(rLines, margin + 12, y + 33 + sentHeight + 4);

      y += rowH + 8;
    }
  }

  // Page Footers
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(227, 232, 240);
    doc.line(margin, pageHeight - 38, pageWidth - margin, pageHeight - 38);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(148, 163, 184);
    doc.text("Textora - Local Multi-Agent Text Analysis", margin, pageHeight - 24);
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 24, { align: "right" });
  }

  const baseName = filename
    ? filename.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9_-]+/g, "-")
    : `textora-report-${data.request_id.slice(0, 8)}`;
  doc.save(`${baseName}.pdf`);
}
