import "./styles/tokens.css";
import { ArrowRight, FileText, FileUp, Trash2, X } from "lucide-react";
import React, { useState } from "react";
import { analyzeText, extractTextFromFile } from "./api/client";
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
  const [uploadedName, setUploadedName] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [saveHistory, setSaveHistory] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const wordPct = Math.min(100, Math.round((wordCount / 40) * 100));

  const runAnalysis = async (passage: string) => {
    if (!passage.trim()) return;
    setError(null);
    setLoading(true);
    const minAnim = new Promise((res) => setTimeout(res, 1050));
    try {
      const [data] = await Promise.all([analyzeText(passage, saveHistory), minAnim]);
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Analysis failed");
    } finally {
      setLoading(false);
    }
  };

  const handleFile = async (file: File) => {
    setError(null);
    setLoading(true);
    try {
      const extracted = await extractTextFromFile(file);
      setUploadedName(extracted.filename);
      setText(extracted.text);
      const minAnim = new Promise((res) => setTimeout(res, 950));
      const [data] = await Promise.all([analyzeText(extracted.text, saveHistory), minAnim]);
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read document");
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  };

  const aiSentCount = result?.sentences.filter((s) => s.label === "ai_leaning").length ?? 0;
  const humanSentCount = result?.sentences.filter((s) => s.label === "human_leaning").length ?? 0;

  return (
    <div style={{ minHeight: "100vh", padding: "26px 24px 56px", maxWidth: "1160px", margin: "0 auto" }}>
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "14px",
          marginBottom: "24px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <img
            src="/logo.png"
            alt="Textora logo"
            width={40}
            height={40}
            style={{
              borderRadius: "12px",
              objectFit: "cover",
              border: "1px solid var(--border-subtle)",
              boxShadow: "0 2px 8px rgba(28, 25, 23, 0.06)",
            }}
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
              ["agents", "Signal Breakdown"],
              ["history", "Scan History"],
              ["metrics", "Benchmarks"],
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
        <div className="vt-card vt-animate-in" role="alert" style={{ marginBottom: "18px", borderColor: "#fca5a5" }}>
          <strong style={{ color: "#b91c1c" }}>Notice:</strong> {error}
        </div>
      )}

      {tab === "analyzer" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(0, 1.35fr) minmax(320px, 1fr)",
              gap: "18px",
              alignItems: "stretch",
            }}
          >
            {/* Left Bento Card: Editor & Document Dropzone */}
            <section
              className={`vt-card ${dragActive ? "vt-dropzone-active" : ""}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              style={{ display: "flex", flexDirection: "column", gap: "14px" }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span style={{ fontSize: "14.5px", fontWeight: 700 }}>Paste or Drop Document</span>
                  {uploadedName && (
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                        background: "var(--accent-orange-soft)",
                        color: "#9a3412",
                        padding: "3px 10px",
                        borderRadius: "999px",
                        fontSize: "11.5px",
                        fontWeight: 600,
                      }}
                    >
                      <FileText size={12} />
                      {uploadedName}
                      <button
                        type="button"
                        aria-label="Clear file"
                        onClick={() => setUploadedName(null)}
                        style={{ border: "none", background: "transparent", cursor: "pointer", padding: 0, color: "inherit" }}
                      >
                        <X size={12} />
                      </button>
                    </span>
                  )}
                </div>

                <div style={{ display: "flex", gap: "6px" }}>
                  <button type="button" className="vt-btn-ghost" onClick={() => { setUploadedName(null); setText(SAMPLE_HUMAN); }}>
                    Human Sample
                  </button>
                  <button type="button" className="vt-btn-ghost" onClick={() => { setUploadedName(null); setText(SAMPLE_AI); }}>
                    Synthetic Sample
                  </button>
                  {text && (
                    <button
                      type="button"
                      className="vt-btn-ghost"
                      aria-label="Clear text"
                      onClick={() => { setText(""); setUploadedName(null); setResult(null); }}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>

              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste any English article, essay, or report (40+ words), or drag & drop a .docx, .pdf, or .txt file here…"
                rows={10}
                style={{
                  width: "100%",
                  border: "1px solid var(--border-subtle)",
                  background: "var(--bg-canvas)",
                  borderRadius: "16px",
                  padding: "16px",
                  fontSize: "14px",
                  lineHeight: 1.65,
                  resize: "vertical",
                  fontFamily: "inherit",
                  color: "var(--ink-primary)",
                  outline: "none",
                }}
              />

              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "12px" }}>
                  <span style={{ color: wordCount >= 40 ? "var(--accent-sage)" : "var(--ink-muted)", fontWeight: 600 }}>
                    {wordCount} words {wordCount > 0 && wordCount < 40 ? "· add " + (40 - wordCount) + " more for full analysis" : wordCount >= 40 ? "· ready for analysis" : ""}
                  </span>
                  <span style={{ color: "var(--ink-muted)" }}>Supports .docx, .pdf, .txt</span>
                </div>
                <div style={{ height: "4px", borderRadius: "999px", background: "var(--bg-subtle)", overflow: "hidden" }}>
                  <div
                    style={{
                      width: `${wordPct}%`,
                      height: "100%",
                      background: wordCount >= 40 ? "var(--accent-sage)" : "var(--accent-orange)",
                      transition: "width 0.25s ease, background-color 0.25s ease",
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", marginTop: "2px" }}>
                <label style={{ fontSize: "12px", color: "var(--ink-secondary)", display: "inline-flex", alignItems: "center", gap: "6px", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={saveHistory}
                    onChange={(e) => setSaveHistory(e.target.checked)}
                  />
                  Save summary to local history
                </label>

                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  <label className="vt-btn-ghost" style={{ cursor: "pointer" }}>
                    <FileUp size={14} />
                    Upload Document
                    <input
                      type="file"
                      accept=".txt,.md,.pdf,.docx,.doc"
                      hidden
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleFile(f);
                        e.target.value = "";
                      }}
                    />
                  </label>

                  <button
                    type="button"
                    className="vt-btn-primary"
                    disabled={loading || !text.trim()}
                    onClick={() => void runAnalysis(text)}
                  >
                    {loading ? "Analyzing…" : "Analyze Text"}
                    <ArrowRight size={15} />
                  </button>
                </div>
              </div>
            </section>

            {/* Right Bento Stack */}
            <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
              {loading ? (
                <AnalyzingOverlay />
              ) : result ? (
                <>
                  <ProbabilityGauge data={result} />
                  <section className="vt-card-orange vt-animate-in" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <div>
                      <div style={{ fontSize: "11.5px", opacity: 0.9 }}>Flagged Sentences</div>
                      <div style={{ fontSize: "26px", fontWeight: 800, marginTop: "2px" }}>
                        {aiSentCount}
                        <span style={{ fontSize: "13px", fontWeight: 600, opacity: 0.9 }}>
                          {" "}/ {result.sentences.length}
                        </span>
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: "11.5px", opacity: 0.9 }}>Natural Sentences</div>
                      <div style={{ fontSize: "26px", fontWeight: 800, marginTop: "2px" }}>
                        {humanSentCount}
                        <span style={{ fontSize: "13px", fontWeight: 600, opacity: 0.9 }}>
                          {" "}/ {result.sentences.length}
                        </span>
                      </div>
                    </div>
                  </section>
                </>
              ) : (
                <>
                  <section className="vt-card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: "13px", fontWeight: 700, color: "var(--ink-secondary)" }}>
                        Origin Estimate
                      </span>
                      <span style={{ fontSize: "11.5px", fontWeight: 600, padding: "4px 10px", borderRadius: "999px", background: "var(--bg-subtle)", color: "var(--ink-muted)" }}>
                        Awaiting Input
                      </span>
                    </div>
                    <div style={{ textAlign: "center", padding: "24px 8px" }}>
                      <div style={{ fontSize: "34px", fontWeight: 800, color: "var(--ink-muted)", opacity: 0.45 }}>
                        —%
                      </div>
                      <p style={{ margin: "6px 0 0", fontSize: "13px", color: "var(--ink-muted)", lineHeight: 1.5 }}>
                        Submit a passage or upload a Word/PDF file to view calibrated confidence and sentence highlights.
                      </p>
                    </div>
                  </section>

                  <section className="vt-card-orange" style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    <div style={{ fontSize: "11.5px", fontWeight: 700, opacity: 0.9, letterSpacing: "0.03em", textTransform: "uppercase" }}>
                      Private & Transparent
                    </div>
                    <div style={{ fontSize: "18px", fontWeight: 700, lineHeight: 1.3 }}>
                      Sentence-level clarity without guesswork.
                    </div>
                    <p style={{ margin: 0, fontSize: "12.5px", opacity: 0.92, lineHeight: 1.5 }}>
                      Documents are processed locally and never stored unless you opt in. Short inputs under 40 words are marked uncertain rather than guessed.
                    </p>
                  </section>
                </>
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
              Analyze a document first to inspect the signal breakdown.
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
