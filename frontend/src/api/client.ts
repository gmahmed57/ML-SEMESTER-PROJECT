import type { AnalyzeResponse, HistoryItem } from "../types/api";

export async function analyzeText(
  text: string,
  saveToHistory: boolean
): Promise<AnalyzeResponse> {
  const resp = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, include_sentences: true, save_to_history: saveToHistory }),
  });
  if (!resp.ok) {
    throw new Error(`Analysis failed (HTTP ${resp.status})`);
  }
  return (await resp.json()) as AnalyzeResponse;
}

export async function analyzeFile(
  file: File,
  saveToHistory: boolean
): Promise<AnalyzeResponse> {
  const form = new FormData();
  form.append("file", file);
  form.append("include_sentences", "true");
  form.append("save_to_history", String(saveToHistory));
  const resp = await fetch("/api/analyze/file", { method: "POST", body: form });
  if (!resp.ok) {
    throw new Error(`File analysis failed (HTTP ${resp.status})`);
  }
  return (await resp.json()) as AnalyzeResponse;
}

export async function fetchModelsStatus(): Promise<Record<string, unknown>> {
  const resp = await fetch("/api/models/status");
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  return (await resp.json()) as Record<string, unknown>;
}

export async function fetchHistory(): Promise<HistoryItem[]> {
  const resp = await fetch("/api/history");
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  return (await resp.json()) as HistoryItem[];
}

export async function clearHistory(): Promise<void> {
  await fetch("/api/history", { method: "DELETE" });
}
