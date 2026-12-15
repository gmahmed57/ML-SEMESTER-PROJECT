import "./styles/tokens.css";
import { ArrowRight, FileText, FileUp, ListChecks, PenLine, Trash2, UploadCloud } from "lucide-react";
import React, { useState } from "react";
import { analyzeText, extractTextFromFile } from "./api/client";
import { AgentComparisonCard } from "./components/AgentComparisonCard";
import { AnalyzingOverlay } from "./components/AnalyzingOverlay";
import { HighlightedDocument } from "./components/HighlightedDocument";
import { HistoryPanel } from "./components/HistoryPanel";
import { MetricsDashboard } from "./components/MetricsDashboard";
import { ProbabilityGauge } from "./components/ProbabilityGauge";
import type { AnalyzeResponse } from "./types/api";

type NavTab = "analyzer" | "breakdown" | "history" | "benchmarks" | "about";
type InputTab = "paste" | "upload" | "sample";

const SAMPLE_AI =
  "In contemporary society, artificial intelligence plays an increasingly pivotal role in transforming communication, education, and economic productivity. Furthermore, it is important to note that these technological advancements offer both remarkable opportunities and complex ethical challenges. Consequently, stakeholders must carefully evaluate regulatory frameworks while fostering sustainable innovation across global communities.";

const SAMPLE_HUMAN =
  "I tried fixing the leaky kitchen tap myself on Saturday morning, which mostly meant soaking my shirt twice before realizing the washer had split down the middle. Hardware stores were packed, of course, so I waited twenty minutes behind someone buying forty pounds of grass seed. By noon the drip finally stopped, though I still don't trust my own plumbing work.";

export function App(): React.JSX.Element {
  const [navTab, setNavTab] = useState<NavTab>("analyzer");
  const [inputTab, setInputTab] = useState<InputTab>("paste");
  const [text, setText] = useState("");
  const [uploadedName, setUploadedName] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [saveToHistory, setSaveToHistory] = useState(true);

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  const runAnalysis = async (passage: string) => {
    if (!passage.trim()) return;
    setError(null);
    setLoading(true);
    const minAnim = new Promise((res) => setTimeout(res, 900));
    try {
      const [data] = await Promise.all([analyzeText(passage, saveToHistory), minAnim]);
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
      setInputTab("paste");
      const minAnim = new Promise((res) => setTimeout(res, 850));
      const [data] = await Promise.all([analyzeText(extracted.text, saveToHistory), minAnim]);
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read uploaded document.");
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

  return (
    <div className="tx-page-wrap">
      <svg
        className="tx-hero-wave"
        viewBox="0 0 800 460"
        fill="none"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="txWaveGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f56619" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#f56619" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M120 0 C260 120, 420 20, 800 180 L800 0 Z"
          fill="url(#txWaveGrad)"
        />
        <path
          d="M240 0 C380 180, 560 90, 800 280 L800 0 Z"
          fill="url(#txWaveGrad)"
        />
      </svg>

      <div className="tx-shell">
        <header className="tx-header">
          <div className="tx-brand">
            <img
              src="/logo.png"
              alt="Textora"
              width={34}
              height={34}
              style={{ borderRadius: "8px", objectFit: "cover" }}
            />
            <span style={{ fontSize: "18px", fontWeight: 700, letterSpacing: "-0.02em" }}>
              Textora
            </span>
            <span style={{ color: "var(--tx-border)" }}>|</span>
            <span style={{ fontSize: "13px", color: "var(--tx-ink-secondary)" }}>
              Understand the Origin of Every Text.
            </span>
          </div>

        <nav className="tx-nav-pill-bar" aria-label="Main navigation">
          {(
            [
              ["analyzer", "Analyzer"],
              ["breakdown", "Signal Breakdown"],
              ["history", "Scan History"],
              ["benchmarks", "Benchmarks"],
              ["about", "About"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`tx-nav-item ${navTab === key ? "active" : ""}`}
              onClick={() => setNavTab(key)}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>

      {navTab === "analyzer" && (
        <main key="analyzer" className="tx-animate-page" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: "28px", fontWeight: 700, letterSpacing: "-0.025em" }}>
              AI Text Detector
            </h1>
            <p style={{ margin: "6px 0 0", fontSize: "14.5px", color: "var(--tx-ink-secondary)" }}>
              Analyze text to identify AI-generated patterns with calibrated confidence and sentence-level insights.
            </p>
          </div>

          {error && (
            <div className="tx-card" role="alert" style={{ borderColor: "var(--tx-error)", padding: "12px 16px" }}>
              <strong style={{ color: "var(--tx-error)" }}>Error:</strong> {error}
            </div>
          )}

          <div className="tx-grid-main">
            {/* Left: Document Editor */}
            <section
              className={`tx-card tx-stagger-1 ${dragActive ? "drop-active" : ""}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              style={{ display: "flex", flexDirection: "column", gap: "14px", paddingTop: "10px" }}
            >
              <div className="tx-tab-bar">
                <div className="tx-tab-group">
                  <button
                    type="button"
                    className={`tx-tab-btn ${inputTab === "paste" ? "active" : ""}`}
                    onClick={() => setInputTab("paste")}
                  >
                    <PenLine size={14} />
                    Paste Text
                  </button>
                  <button
                    type="button"
                    className={`tx-tab-btn ${inputTab === "upload" ? "active" : ""}`}
                    onClick={() => setInputTab("upload")}
                  >
                    <UploadCloud size={14} />
                    Upload Document
                  </button>
                  <button
                    type="button"
                    className={`tx-tab-btn ${inputTab === "sample" ? "active" : ""}`}
                    onClick={() => setInputTab("sample")}
                  >
                    <ListChecks size={14} />
                    Sample Text
                  </button>
                </div>

                {text && (
                  <button
                    type="button"
                    className="tx-btn-secondary"
                    aria-label="Clear text"
                    onClick={() => {
                      setText("");
                      setUploadedName(null);
                      setResult(null);
                      setError(null);
                    }}
                  >
                    <Trash2 size={13} />
                    Clear
                  </button>
                )}
              </div>

              {inputTab === "paste" && (
                <>
                  {uploadedName && (
                    <div style={{ fontSize: "12px", color: "var(--tx-orange)", fontWeight: 600, display: "flex", alignItems: "center", gap: "6px" }}>
                      <FileText size={13} /> Loaded file: {uploadedName}
                    </div>
                  )}
                  <textarea
                    className="tx-textarea"
                    value={text}
                    onChange={(e) => {
                      const next = e.target.value;
                      setText(next);
                      if (!next.trim()) {
                        setUploadedName(null);
                        setResult(null);
                        setError(null);
                      }
                    }}
                    placeholder="Paste English prose here (minimum 40 words, up to 150,000 characters), or drop a .docx, .pdf, or .txt file..."
                  />
                  <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "8px", fontSize: "12px", color: "var(--tx-ink-secondary)" }}>
                    <span>
                      {wordCount.toLocaleString()} words · {text.length.toLocaleString()} / 150,000 characters
                    </span>
                    <span style={{ color: wordCount > 0 && wordCount < 40 ? "var(--tx-warning)" : "var(--tx-ink-secondary)" }}>
                      {wordCount > 0 && wordCount < 40
                        ? `Add ${40 - wordCount} more words (min 40)`
                        : "Supports .docx, .pdf, .txt, .md"}
                    </span>
                  </div>
                </>
              )}

              {inputTab === "upload" && (
                <label
                  style={{
                    border: "1.5px dashed var(--tx-border)",
                    borderRadius: "var(--tx-radius-control)",
                    padding: "56px 20px",
                    textAlign: "center",
                    cursor: "pointer",
                    background: "var(--tx-bg)",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <FileUp size={24} color="var(--tx-orange)" />
                  <div style={{ fontSize: "14px", fontWeight: 600 }}>
                    Drag and drop a document, or click to browse
                  </div>
                  <div style={{ fontSize: "12.5px", color: "var(--tx-ink-secondary)" }}>
                    Accepted formats: .docx, .pdf, .txt, .md (max 5 MB / 150,000 characters)
                  </div>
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
              )}

              {inputTab === "sample" && (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px", padding: "12px 0" }}>
                  <button
                    type="button"
                    className="tx-btn-secondary"
                    style={{ height: "44px", justifyContent: "space-between", borderRadius: "var(--tx-radius-control)" }}
                    onClick={() => {
                      setUploadedName(null);
                      setText(SAMPLE_HUMAN);
                      setInputTab("paste");
                    }}
                  >
                    <span>Human-Written Narrative Example</span>
                    <ArrowRight size={14} />
                  </button>
                  <button
                    type="button"
                    className="tx-btn-secondary"
                    style={{ height: "44px", justifyContent: "space-between", borderRadius: "var(--tx-radius-control)" }}
                    onClick={() => {
                      setUploadedName(null);
                      setText(SAMPLE_AI);
                      setInputTab("paste");
                    }}
                  >
                    <span>Synthetic Essay Example</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                <label style={{ display: "inline-flex", alignItems: "center", gap: "7px", fontSize: "12.5px", color: "var(--tx-ink-secondary)", cursor: "pointer", userSelect: "none" }}>
                  <input
                    type="checkbox"
                    checked={saveToHistory}
                    onChange={(e) => setSaveToHistory(e.target.checked)}
                    style={{ accentColor: "var(--tx-orange)", cursor: "pointer" }}
                  />
                  Save to scan history
                </label>
              </div>

              <button
                type="button"
                className="tx-btn-primary"
                disabled={loading || !text.trim()}
                onClick={() => void runAnalysis(text)}
              >
                {loading ? "Analyzing Text…" : "Analyze Text"}
                <ArrowRight size={15} />
              </button>
            </section>

            {/* Right: Detection Result */}
            <div>
              {loading ? (
                <AnalyzingOverlay />
              ) : result ? (
                <ProbabilityGauge data={result} />
              ) : (
                <div
                  className="tx-card tx-stagger-2"
                  style={{
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: "18px",
                  }}
                >
                  <div style={{ fontSize: "16px", fontWeight: 700 }}>Detection Result</div>
                  <div style={{ display: "flex", alignItems: "center", gap: "20px", padding: "12px 0" }}>
                    <div
                      style={{
                        width: "108px",
                        height: "108px",
                        borderRadius: "50%",
                        border: "10px solid var(--tx-orange-soft)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "20px",
                        fontWeight: 700,
                        color: "var(--tx-ink-muted)",
                        flexShrink: 0,
                      }}
                    >
                      —%
                    </div>
                    <div>
                      <div style={{ fontSize: "18px", fontWeight: 700 }}>Ready to Analyze</div>
                      <p style={{ margin: "6px 0 0", fontSize: "13px", color: "var(--tx-ink-secondary)", lineHeight: 1.5 }}>
                        Paste text or upload a .docx, .pdf, or .txt file to view calibrated probabilities and sentence highlights.
                      </p>
                    </div>
                  </div>
                  <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)", borderTop: "1px solid var(--tx-border)", paddingTop: "12px" }}>
                    Passages under 40 words are marked uncertain rather than guessed.
                  </div>
                </div>
              )}
            </div>
          </div>

          {!loading && result && <HighlightedDocument sentences={result.sentences} />}
        </main>
      )}

      {navTab === "breakdown" && (
        <main key="breakdown" className="tx-animate-page" style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: "26px", fontWeight: 700, letterSpacing: "-0.02em" }}>
              Signal Breakdown
            </h1>
            <p style={{ margin: "6px 0 0", fontSize: "14.5px", color: "var(--tx-ink-secondary)" }}>
              Inspect how stylometric rhythm, lexical phrasing, and sentence consistency contributed to the current document estimate.
            </p>
          </div>
          {result ? (
            <AgentComparisonCard data={result} />
          ) : (
            <section className="tx-card tx-stagger-1">
              <p style={{ margin: 0, color: "var(--tx-ink-secondary)" }}>
                Analyze a document in the Analyzer tab first to view its measured signal breakdown.
              </p>
            </section>
          )}
        </main>
      )}

      {navTab === "history" && (
        <main key="history" className="tx-animate-page" style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: "26px", fontWeight: 700, letterSpacing: "-0.02em" }}>
              Scan History
            </h1>
            <p style={{ margin: "6px 0 0", fontSize: "14.5px", color: "var(--tx-ink-secondary)" }}>
              Review recent document checks stored locally in SQLite (hashes and short previews only — full text is never stored).
            </p>
          </div>
          <HistoryPanel />
        </main>
      )}

      {navTab === "benchmarks" && (
        <main key="benchmarks" className="tx-animate-page" style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: "26px", fontWeight: 700, letterSpacing: "-0.02em" }}>
              Model Benchmarks
            </h1>
            <p style={{ margin: "6px 0 0", fontSize: "14.5px", color: "var(--tx-ink-secondary)" }}>
              Verified precision, recall, F1-score, ROC-AUC, and false-positive rates measured on locked cross-dataset test splits.
            </p>
          </div>
          <MetricsDashboard />
        </main>
      )}

      {navTab === "about" && (
        <main key="about" className="tx-animate-page" style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: "26px", fontWeight: 700, letterSpacing: "-0.02em" }}>
              About Textora
            </h1>
            <p style={{ margin: "6px 0 0", fontSize: "14.5px", color: "var(--tx-ink-secondary)" }}>
              Architecture, calibration methodology, and responsible-use boundaries.
            </p>
          </div>
          <div className="tx-grid-2">
            <section className="tx-card tx-stagger-1" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <h2 style={{ margin: 0, fontSize: "16px", fontWeight: 600 }}>How Textora Works</h2>
              <p style={{ margin: 0, fontSize: "13.5px", color: "var(--tx-ink-secondary)", lineHeight: 1.65 }}>
                Textora coordinates two independently trained classical machine-learning detectors — one evaluating stylometric rhythm and structural diversity, and one evaluating word and character n-gram distributions — through a deterministic decision engine.
              </p>
            </section>
            <section className="tx-card tx-stagger-2" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <h2 style={{ margin: 0, fontSize: "16px", fontWeight: 600 }}>Privacy & Scope</h2>
              <p style={{ margin: 0, fontSize: "13.5px", color: "var(--tx-ink-secondary)", lineHeight: 1.65 }}>
                Submitted documents are processed locally and never sent to external LLM APIs. Results represent calibrated classifier probabilities on English prose (≥ 40 words) and should be used as decision support rather than standalone proof of authorship.
              </p>
            </section>
          </div>
        </main>
      )}
      </div>
    </div>
  );
}

export default App;
