import "./styles/tokens.css";
import { ArrowRight, FileText, FileUp, ListChecks, PenLine, Search, Trash2, UploadCloud } from "lucide-react";
import React, { useState } from "react";
import { analyzeText, extractTextFromFile } from "./api/client";
import { AgentComparisonCard } from "./components/AgentComparisonCard";
import { AnalyzingOverlay } from "./components/AnalyzingOverlay";
import { HighlightedDocument } from "./components/HighlightedDocument";
import { MetricsDashboard } from "./components/MetricsDashboard";
import { ProbabilityGauge } from "./components/ProbabilityGauge";
import type { AnalyzeResponse } from "./types/api";

type NavTab = "analyzer" | "breakdown" | "benchmarks" | "about";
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

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  const runAnalysis = async (passage: string) => {
    if (!passage.trim()) return;
    setError(null);
    setLoading(true);
    const minAnim = new Promise((res) => setTimeout(res, 1000));
    try {
      const [data] = await Promise.all([analyzeText(passage, false), minAnim]);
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
      const minAnim = new Promise((res) => setTimeout(res, 900));
      const [data] = await Promise.all([analyzeText(extracted.text, false), minAnim]);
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

  return (
    <div className="tx-hero-bg" style={{ minHeight: "100vh" }}>
      <div className="tx-hero-wave" />

      <div style={{ position: "relative", zIndex: 1, maxWidth: "1140px", margin: "0 auto", padding: "22px 24px 64px" }}>
        {/* Clean Header */}
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "16px",
            marginBottom: "34px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <img
              src="/logo.png"
              alt="Textora logo"
              width={36}
              height={36}
              style={{ borderRadius: "9px", objectFit: "cover" }}
            />
            <span style={{ fontSize: "20px", fontWeight: 800, letterSpacing: "-0.02em" }}>
              Textora
            </span>
            <span style={{ color: "#d1d5db" }}>|</span>
            <span style={{ fontSize: "13px", color: "var(--ink-secondary)" }}>
              Understand the Origin of Every Text.
            </span>
          </div>

          <nav style={{ display: "flex", gap: "24px" }} aria-label="Main navigation">
            {(
              [
                ["analyzer", "Analyzer"],
                ["breakdown", "Signal Breakdown"],
                ["benchmarks", "Benchmarks"],
                ["about", "About"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`tx-nav-link ${navTab === key ? "active" : ""}`}
                onClick={() => setNavTab(key)}
              >
                {label}
              </button>
            ))}
          </nav>
        </header>

        {navTab === "analyzer" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
            {/* Hero Title */}
            <div>
              <h1 style={{ margin: 0, fontSize: "38px", fontWeight: 800, letterSpacing: "-0.03em", lineHeight: 1.1 }}>
                AI Text Detector
              </h1>
              <p style={{ margin: "8px 0 0", fontSize: "15.5px", color: "var(--ink-secondary)" }}>
                Check if your text is human-written or AI-generated with calibrated confidence and sentence-level highlights.
              </p>
            </div>

            {error && (
              <div className="vt-card vt-animate-in" role="alert" style={{ borderColor: "#fca5a5", padding: "14px 18px" }}>
                <strong style={{ color: "#b91c1c" }}>Notice:</strong> {error}
              </div>
            )}

            {/* Main 2-Column Workspace */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(0, 1.35fr) minmax(320px, 1fr)",
                gap: "22px",
                alignItems: "stretch",
              }}
            >
              {/* Left Card: Input with 3 clean tabs */}
              <section
                className={`vt-card ${dragActive ? "vt-dropzone-active" : ""}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                style={{ display: "flex", flexDirection: "column", gap: "14px", padding: "16px 22px 22px" }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border-subtle)" }}>
                  <div style={{ display: "flex", gap: "4px" }}>
                    <button
                      type="button"
                      className={`tx-card-tab ${inputTab === "paste" ? "active" : ""}`}
                      onClick={() => setInputTab("paste")}
                    >
                      <PenLine size={15} />
                      Paste Text
                    </button>
                    <button
                      type="button"
                      className={`tx-card-tab ${inputTab === "upload" ? "active" : ""}`}
                      onClick={() => setInputTab("upload")}
                    >
                      <UploadCloud size={15} />
                      Upload Document
                    </button>
                    <button
                      type="button"
                      className={`tx-card-tab ${inputTab === "sample" ? "active" : ""}`}
                      onClick={() => setInputTab("sample")}
                    >
                      <ListChecks size={15} />
                      Sample Text
                    </button>
                  </div>

                  {text && (
                    <button
                      type="button"
                      className="vt-btn-ghost"
                      aria-label="Clear text"
                      onClick={() => { setText(""); setUploadedName(null); setResult(null); }}
                      style={{ padding: "5px 10px" }}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>

                {inputTab === "paste" && (
                  <>
                    {uploadedName && (
                      <div style={{ fontSize: "12px", color: "var(--accent-orange-hover)", fontWeight: 600, display: "flex", alignItems: "center", gap: "6px" }}>
                        <FileText size={13} /> Loaded: {uploadedName}
                      </div>
                    )}
                    <textarea
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      placeholder="Paste your text here or write something to analyze (up to 20,000+ words)..."
                      rows={10}
                      style={{
                        width: "100%",
                        border: "1px solid var(--border-subtle)",
                        background: "#ffffff",
                        borderRadius: "12px",
                        padding: "14px",
                        fontSize: "14px",
                        lineHeight: 1.65,
                        resize: "vertical",
                        fontFamily: "inherit",
                        color: "var(--ink-primary)",
                        outline: "none",
                      }}
                    />
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "var(--ink-muted)" }}>
                      <span>
                        {wordCount.toLocaleString()} words · {text.length.toLocaleString()} characters
                      </span>
                      <span style={{ color: wordCount > 0 && wordCount < 40 ? "#d97706" : "var(--ink-muted)" }}>
                        {wordCount > 0 && wordCount < 40 ? `Need ${40 - wordCount} more words` : "Min 40 words · Max 150,000 chars"}
                      </span>
                    </div>
                  </>
                )}

                {inputTab === "upload" && (
                  <label
                    style={{
                      border: "2px dashed #d1d5db",
                      borderRadius: "14px",
                      padding: "54px 20px",
                      textAlign: "center",
                      cursor: "pointer",
                      background: "#faf9f7",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "10px",
                    }}
                  >
                    <FileUp size={28} color="var(--accent-orange)" />
                    <div style={{ fontSize: "14.5px", fontWeight: 700 }}>
                      Drop a Word (.docx), PDF, or Text file here
                    </div>
                    <div style={{ fontSize: "12.5px", color: "var(--ink-muted)" }}>
                      or click to browse from your computer (up to 5 MB)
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
                  <div style={{ display: "flex", flexDirection: "column", gap: "12px", padding: "12px 0" }}>
                    <button
                      type="button"
                      className="vt-btn-ghost"
                      style={{ justifyContent: "space-between", padding: "14px 16px" }}
                      onClick={() => { setUploadedName(null); setText(SAMPLE_HUMAN); setInputTab("paste"); }}
                    >
                      <span>Load Human-Written Narrative Sample</span>
                      <ArrowRight size={15} />
                    </button>
                    <button
                      type="button"
                      className="vt-btn-ghost"
                      style={{ justifyContent: "space-between", padding: "14px 16px" }}
                      onClick={() => { setUploadedName(null); setText(SAMPLE_AI); setInputTab("paste"); }}
                    >
                      <span>Load Machine-Generated Essay Sample</span>
                      <ArrowRight size={15} />
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  className="tx-btn-orange"
                  disabled={loading || !text.trim()}
                  onClick={() => void runAnalysis(text)}
                >
                  <Search size={16} />
                  {loading ? "Analyzing Text…" : "Analyze Text"}
                  <ArrowRight size={16} />
                </button>
              </section>

              {/* Right Card: Detection Result / Animation */}
              <div>
                {loading ? (
                  <AnalyzingOverlay />
                ) : result ? (
                  <ProbabilityGauge data={result} />
                ) : (
                  <div className="vt-card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", height: "100%" }}>
                    <div style={{ fontSize: "16px", fontWeight: 700 }}>Detection Result</div>
                    <div style={{ display: "flex", alignItems: "center", gap: "20px", padding: "18px 0" }}>
                      <div
                        style={{
                          width: "104px",
                          height: "104px",
                          borderRadius: "50%",
                          border: "10px solid #ffedd5",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: "20px",
                          fontWeight: 800,
                          color: "var(--ink-muted)",
                          flexShrink: 0,
                        }}
                      >
                        —%
                      </div>
                      <div>
                        <div style={{ fontSize: "18px", fontWeight: 700 }}>Ready to Analyze</div>
                        <p style={{ margin: "6px 0 0", fontSize: "13px", color: "var(--ink-muted)", lineHeight: 1.5 }}>
                          Paste text or upload a .docx / .pdf file on the left to inspect calibrated probabilities and sentence highlights.
                        </p>
                      </div>
                    </div>
                    <div style={{ fontSize: "12px", color: "var(--ink-muted)", borderTop: "1px solid var(--border-subtle)", paddingTop: "12px" }}>
                      Passages under 40 words are marked uncertain rather than guessed.
                    </div>
                  </div>
                )}
              </div>
            </div>

            {!loading && result && <HighlightedDocument sentences={result.sentences} />}
          </div>
        )}

        {navTab === "breakdown" && (
          result ? (
            <AgentComparisonCard data={result} />
          ) : (
            <section className="vt-card">
              <p style={{ margin: 0, fontSize: "13.5px", color: "var(--ink-muted)" }}>
                Run an analysis in the Analyzer tab to inspect the signal breakdown.
              </p>
            </section>
          )
        )}

        {navTab === "benchmarks" && <MetricsDashboard />}

        {navTab === "about" && (
          <section className="vt-card vt-animate-in" style={{ maxWidth: "760px" }}>
            <h2 style={{ margin: "0 0 10px", fontSize: "18px" }}>About Textora</h2>
            <p style={{ fontSize: "14px", color: "var(--ink-secondary)", lineHeight: 1.65 }}>
              Textora combines two independent, calibrated machine-learning detectors — one focused on writing rhythm and structural diversity, and one focused on lexical and subword phrasing — coordinated deterministically to estimate the origin of English prose.
            </p>
            <p style={{ fontSize: "13.5px", color: "var(--ink-muted)", lineHeight: 1.6 }}>
              No submitted text is persisted or sent to third-party services. All probabilities represent calibrated classifier estimates on evaluation benchmarks and should be used as decision support rather than standalone proof of authorship.
            </p>
          </section>
        )}
      </div>
    </div>
  );
}

export default App;
