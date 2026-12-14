export interface ReasonSignal {
  code: string;
  message: string;
}

export interface AgentBreakdown {
  status: string;
  algorithm: string;
  p_ai_raw: number | null;
  p_ai: number | null;
  reasons: ReasonSignal[];
  latency_ms: number;
  error?: string | null;
}

export interface SentenceHighlight {
  index: number;
  text: string;
  start_char: number;
  end_char: number;
  ai_probability: number;
  label: "ai_strong" | "ai_moderate" | "human_leaning" | "neutral";
  reason_codes: string[];
  reasons: ReasonSignal[];
}

export interface AnalyzeResponse {
  request_id: string;
  verdict: "ai_generated" | "human_written" | "uncertain";
  uncertain_reason: string | null;
  p_ai: number | null;
  p_human: number | null;
  percent_ai: number | null;
  percent_human: number | null;
  agreement_status: "agree" | "partial" | "disagree" | "n/a";
  agreement_delta: number | null;
  n_words: number;
  n_chars: number;
  agents: {
    stylometric: AgentBreakdown;
    ngram: AgentBreakdown;
  };
  sentences: SentenceHighlight[];
  warnings: string[];
  total_latency_ms: number;
  disclaimer: string;
}

export interface HistoryItem {
  request_id: string;
  doc_sha256: string;
  preview: string;
  n_words: number;
  verdict: string;
  percent_ai: number | null;
  created_at_utc: string;
}
