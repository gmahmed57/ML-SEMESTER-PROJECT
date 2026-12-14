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

export async function extractTextFromFile(
  file: File
): Promise<{ filename: string; text: string }> {
  const form = new FormData();
  form.append("file", file);
  const resp = await fetch("/api/extract-text", { method: "POST", body: form });
  if (!resp.ok) {
    const err = await resp.json().catch(() => ({}));
    throw new Error((err as { detail?: string }).detail || `Upload failed (HTTP ${resp.status})`);
  }
  return (await resp.json()) as { filename: string; text: string };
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
