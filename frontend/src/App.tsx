import "./styles/tokens.css";
import { FileUp, Sparkles } from "lucide-react";
import React, { useState } from "react";
import { analyzeFile, analyzeText } from "./api/client";
import { AgentComparisonCard } from "./components/AgentComparisonCard";
import { AnalyzingOverlay } from "./components/AnalyzingOverlay";
import { HighlightedDocument } from "./components/HighlightedDocument";
import { HistoryPanel } from "./components/HistoryPanel";
import { MetricsDashboard } from "./components/MetricsDashboard";
import { ProbabilityGauge } from "./components/ProbabilityGauge";
import type { AnalyzeResponse } from "./types/api";

type TabKey = "analyzer" | "agents" | "history" | "metrics";

const SAMPLE_AI =
  "In contemporary society, artificial intelligence plays an increasingly pivotal role in transforming communication, education, and economic productivity. Furthermore, it is important to note that these technological advancements offer both remarkable opportunities and complex ethical challenges. Consequently, stakeholders must carefully evaluate regulatory frameworks while fostering sustainable innovation across global communities.";

const SAMPLE_HUMAN =
  "I tried fixing the leaky kitchen tap myself on Saturday morning, which mostly meant soaking my shirt twice before realizing the washer had split down the middle. Hardware stores were packed, of course, so I waited twenty minutes behind someone buying forty pounds of grass seed. By noon the drip finally stopped, though I still don't trust my own plumbing work.";

export function App(): React.JSX.Element {
  const [tab, setTab] = useState<TabKey>("analyzer");
  const [text, setText] = useState("");
  const [saveHistory, setSaveHistory] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  const runAnalysis = async (fn: () => Promise<AnalyzeResponse>) => {
    setError(null);
    setLoading(true);
    const minAnim = new Promise((res) => setTimeout(res, 950));
    try {
      const [data] = await Promise.all([fn(), minAnim]);
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Analysis failed");
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyze = () => {
    if (!text.trim()) return;
    void runAnalysis(() => analyzeText(text, saveHistory));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    void runAnalysis(() => analyzeFile(file, saveHistory));
  };

  return (
    <div style={{ minHeight: "100vh", padding: "28px 24px 56px", maxWidth: "1140px", margin: "0 auto" }}>
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "14px",
          marginBottom: "26px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "11px" }}>
          <img
            src="/logo.png"
            alt="Textora logo"
            width={38}
            height={38}
            style={{ borderRadius: "11px", objectFit: "cover", border: "1px solid var(--border-subtle)" }}
          />
          <div>
            <h1 style={{ margin: 0, fontSize: "20px", fontWeight: 800, letterSpacing: "-0.02em" }}>
              Textora
            </h1>
            <span style={{ fontSize: "12px", color: "var(--ink-muted)" }}>
              Understand the Origin of Every Text.
            </span>
          </div>
        </div>

        <nav className="vt-pill-nav" aria-label="Main navigation">
          {(
            [
              ["analyzer", "Document Analyzer"],
              ["agents", "Agent Breakdown"],
              ["history", "Scan History"],
              ["metrics", "Model Metrics"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`vt-pill-tab ${tab === key ? "active" : ""}`}
              onClick={() => setTab(key)}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>

      {error && (
        <div className="vt-card" role="alert" style={{ marginBottom: "18px", borderColor: "#fca5a5" }}>
          <strong style={{ color: "#b91c1c" }}>Error:</strong> {error}
        </div>
      )}

      {tab === "analyzer" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: "18px", alignItems: "stretch" }}>
            <section className="vt-card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                <span style={{ fontSize: "14px", fontWeight: 700 }}>Input Passage</span>
                <div style={{ display: "flex", gap: "6px" }}>
                  <button type="button" className="vt-btn-ghost" onClick={() => setText(SAMPLE_HUMAN)}>
                    Sample Human
                  </button>
                  <button type="button" className="vt-btn-ghost" onClick={() => setText(SAMPLE_AI)}>
                    Sample AI
                  </button>
                </div>
              </div>

              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste English prose (at least 40 words) or upload a .txt / .pdf document..."
                rows={9}
                style={{
                  width: "100%",
                  border: "1px solid var(--border-subtle)",
                  background: "var(--bg-canvas)",
                  borderRadius: "16px",
                  padding: "14px",
                  fontSize: "14px",
                  lineHeight: 1.6,
                  resize: "vertical",
                  fontFamily: "inherit",
                  color: "var(--ink-primary)",
                }}
              />

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                <div style={{ fontSize: "12px", color: wordCount > 0 && wordCount < 40 ? "#b45309" : "var(--ink-muted)", fontWeight: 600 }}>
                  {wordCount} words {wordCount > 0 && wordCount < 40 ? "(minimum 40 words required)" : ""}
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                  <label style={{ fontSize: "12px", color: "var(--ink-secondary)", display: "inline-flex", alignItems: "center", gap: "5px" }}>
                    <input
                      type="checkbox"
                      checked={saveHistory}
                      onChange={(e) => setSaveHistory(e.target.checked)}
                    />
                    Save to local history
                  </label>

                  <label className="vt-btn-ghost" style={{ cursor: "pointer" }}>
                    <FileUp size={15} />
                    Upload .txt/.pdf
                    <input type="file" accept=".txt,.pdf" hidden onChange={handleFileUpload} />
                  </label>

                  <button
                    type="button"
                    className="vt-btn-primary"
                    disabled={loading || !text.trim()}
                    onClick={handleAnalyze}
                  >
                    <Sparkles size={15} />
                    {loading ? "Analyzing..." : "Analyze Text"}
                  </button>
                </div>
              </div>
            </section>

            <div>
              {loading ? (
                <AnalyzingOverlay />
              ) : result ? (
                <ProbabilityGauge data={result} />
              ) : (
                <div className="vt-card-orange" style={{ height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "300px" }}>
                  <div>
                    <div style={{ fontSize: "12px", fontWeight: 700, opacity: 0.9 }}>
                      Dual-Agent Architecture
                    </div>
                    <h2 style={{ fontSize: "26px", margin: "10px 0 8px", lineHeight: 1.2 }}>
                      Transparent Linguistic Verification
                    </h2>
                    <p style={{ margin: 0, fontSize: "13.5px", opacity: 0.92, lineHeight: 1.55 }}>
                      Textora evaluates passages independently through a Stylometric Agent (DAIGT V2) and a Lexical N-Gram Agent (HC3), coordinated deterministically via LangGraph.
                    </p>
                  </div>
                  <div style={{ fontSize: "12px", opacity: 0.9, borderTop: "1px solid rgba(255,255,255,0.25)", paddingTop: "12px" }}>
                    Paste at least 40 words on the left to inspect calibrated probabilities and sentence-level highlights.
                  </div>
                </div>
              )}
            </div>
          </div>

          {!loading && result && <HighlightedDocument sentences={result.sentences} />}
        </div>
      )}

      {tab === "agents" && (
        result ? (
          <AgentComparisonCard data={result} />
        ) : (
          <section className="vt-card">
            <p style={{ margin: 0, fontSize: "13.5px", color: "var(--ink-muted)" }}>
              Run an analysis in the Document Analyzer tab to inspect per-agent predictions and signals.
            </p>
          </section>
        )
      )}

      {tab === "history" && <HistoryPanel />}
      {tab === "metrics" && <MetricsDashboard />}
    </div>
  );
}

export default App;
