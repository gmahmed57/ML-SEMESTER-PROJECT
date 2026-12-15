import "./styles/tokens.css";
import {
  Activity,
  BarChart3,
  BookOpen,
  FileText,
  History,
  Menu,
  PenLine,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import React, { useEffect, useState } from "react";
import { analyzeText, extractTextFromFile, fetchModelsStatus } from "./api/client";
import { AgentComparisonCard } from "./components/AgentComparisonCard";
import { AnalysisInspector } from "./components/AnalysisInspector";
import { HighlightedDocument } from "./components/HighlightedDocument";
import { HistoryPanel } from "./components/HistoryPanel";
import { MetricsDashboard } from "./components/MetricsDashboard";
import type { AnalyzeResponse, SentenceHighlight } from "./types/api";

type NavTab = "editor" | "breakdown" | "history" | "benchmarks" | "about";
type EditorMode = "write" | "review";

const SAMPLE_AI =
  "In contemporary society, artificial intelligence plays an increasingly pivotal role in transforming communication, education, and economic productivity. Furthermore, it is important to note that these technological advancements offer both remarkable opportunities and complex ethical challenges. Consequently, stakeholders must carefully evaluate regulatory frameworks while fostering sustainable innovation across global communities.";

const SAMPLE_HUMAN =
  "I tried fixing the leaky kitchen tap myself on Saturday morning, which mostly meant soaking my shirt twice before realizing the washer had split down the middle. Hardware stores were packed, of course, so I waited twenty minutes behind someone buying forty pounds of grass seed. By noon the drip finally stopped, though I still don't trust my own plumbing work.";

export function App(): React.JSX.Element {
  const [navTab, setNavTab] = useState<NavTab>("editor");
  const [editorMode, setEditorMode] = useState<EditorMode>("write");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [text, setText] = useState("");
  const [uploadedName, setUploadedName] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [selectedSentence, setSelectedSentence] = useState<SentenceHighlight | null>(null);
  const [saveToHistory, setSaveToHistory] = useState(true);
  const [modelsReady, setModelsReady] = useState<boolean | null>(null);

  useEffect(() => {
    fetchModelsStatus()
      .then((s) => setModelsReady(Boolean((s as { ready?: boolean }).ready)))
      .catch(() => setModelsReady(false));
  }, []);

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  const resetAll = () => {
    setText("");
    setUploadedName(null);
    setResult(null);
    setSelectedSentence(null);
    setError(null);
    setEditorMode("write");
  };

  const runAnalysis = async (passage: string) => {
    if (!passage.trim()) return;
    setError(null);
    setLoading(true);
    setSelectedSentence(null);
    try {
      const data = await analyzeText(passage, saveToHistory);
      setResult(data);
      if (data.sentences.length > 0) {
        setSelectedSentence(data.sentences[0]);
        setEditorMode("review");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Analysis failed");
    } finally {
      setLoading(false);
    }
  };

  const handleFile = async (file: File) => {
    setError(null);
    setLoading(true);
    setSelectedSentence(null);
    try {
      const extracted = await extractTextFromFile(file);
      setUploadedName(extracted.filename);
      setText(extracted.text);
      const data = await analyzeText(extracted.text, saveToHistory);
      setResult(data);
      if (data.sentences.length > 0) {
        setSelectedSentence(data.sentences[0]);
        setEditorMode("review");
      } else {
        setEditorMode("write");
      }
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

  const navItems: Array<{ key: NavTab; label: string; icon: React.ReactNode }> = [
    { key: "editor", label: "Editor", icon: <PenLine size={15} /> },
    { key: "breakdown", label: "Signal Breakdown", icon: <Activity size={15} /> },
    { key: "history", label: "Scan History", icon: <History size={15} /> },
    { key: "benchmarks", label: "Benchmarks", icon: <BarChart3 size={15} /> },
    { key: "about", label: "Methodology", icon: <BookOpen size={15} /> },
  ];

  const pageTitle: Record<NavTab, string> = {
    editor: uploadedName || "Untitled document",
    breakdown: "Signal Breakdown",
    history: "Scan History",
    benchmarks: "Model Benchmarks",
    about: "Methodology & Responsible Use",
  };

  return (
    <div className="tx-app">
      {mobileNavOpen && (
        <div
          onClick={() => setMobileNavOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(17, 24, 39, 0.25)",
            zIndex: 35,
          }}
        />
      )}

      {/* Left Navigation Sidebar */}
      <aside className={`tx-sidebar ${mobileNavOpen ? "open" : ""}`} aria-label="Workspace navigation">
        <div>
          <div className="tx-sidebar-brand">
            <img
              src="/logo.png"
              alt="Textora"
              width={28}
              height={28}
              style={{ borderRadius: "6px", objectFit: "cover" }}
            />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: "15px", fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.2 }}>
                Textora
              </div>
              <div style={{ fontSize: "11px", color: "var(--tx-ink-muted)" }}>
                AI Text Detector
              </div>
            </div>
          </div>

          <nav className="tx-sidebar-nav">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                className={`tx-side-link ${navTab === item.key ? "active" : ""}`}
                onClick={() => {
                  setNavTab(item.key);
                  setMobileNavOpen(false);
                }}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="tx-sidebar-footer">
          <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
            <span
              style={{
                width: "7px",
                height: "7px",
                borderRadius: "50%",
                background:
                  modelsReady === true
                    ? "var(--tx-success)"
                    : modelsReady === false
                      ? "var(--tx-warning)"
                      : "var(--tx-ink-muted)",
                flexShrink: 0,
              }}
            />
            <span>
              {modelsReady === true
                ? "Both models ready"
                : modelsReady === false
                  ? "Models unavailable"
                  : "Checking models…"}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="tx-main">
        {/* Top Workspace Toolbar */}
        <header className="tx-toolbar">
          <div className="tx-toolbar-group" style={{ minWidth: 0 }}>
            <button
              type="button"
              className="tx-mobile-menu-btn"
              aria-label="Toggle navigation"
              onClick={() => setMobileNavOpen((v) => !v)}
            >
              {mobileNavOpen ? <X size={16} /> : <Menu size={16} />}
            </button>
            <FileText size={15} color="var(--tx-ink-muted)" />
            <span
              style={{
                fontWeight: 600,
                fontSize: "14px",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                maxWidth: "260px",
              }}
              title={pageTitle[navTab]}
            >
              {pageTitle[navTab]}
            </span>
            {navTab === "editor" && (
              <span style={{ fontSize: "12.5px", color: "var(--tx-ink-muted)", fontVariantNumeric: "tabular-nums" }}>
                {wordCount.toLocaleString()} words · {text.length.toLocaleString()} chars
              </span>
            )}
          </div>

          {navTab === "editor" && (
            <div className="tx-toolbar-group">
              <div className="tx-segmented" role="tablist" aria-label="Editor view mode">
                <button
                  type="button"
                  role="tab"
                  aria-selected={editorMode === "write"}
                  className={editorMode === "write" ? "active" : ""}
                  onClick={() => setEditorMode("write")}
                >
                  Write
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={editorMode === "review"}
                  className={editorMode === "review" ? "active" : ""}
                  disabled={!result}
                  onClick={() => setEditorMode("review")}
                >
                  Review
                </button>
              </div>

              <label className="tx-btn-secondary" style={{ cursor: "pointer" }}>
                <Upload size={13} />
                <span>Upload</span>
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
                className="tx-btn-secondary"
                onClick={() => {
                  setUploadedName("Sample — Human");
                  setText(SAMPLE_HUMAN);
                  setResult(null);
                  setSelectedSentence(null);
                  setEditorMode("write");
                }}
              >
                Human sample
              </button>

              <button
                type="button"
                className="tx-btn-secondary"
                onClick={() => {
                  setUploadedName("Sample — AI");
                  setText(SAMPLE_AI);
                  setResult(null);
                  setSelectedSentence(null);
                  setEditorMode("write");
                }}
              >
                AI sample
              </button>

              {text && (
                <button
                  type="button"
                  className="tx-btn-secondary"
                  aria-label="Clear text"
                  onClick={resetAll}
                >
                  <Trash2 size={13} />
                  <span>Clear</span>
                </button>
              )}

              <button
                type="button"
                className="tx-btn-primary"
                disabled={loading || !text.trim()}
                onClick={() => void runAnalysis(text)}
              >
                {loading ? "Checking…" : "Check Text"}
              </button>
            </div>
          )}
        </header>

        {/* Active View */}
        {navTab === "editor" && (
          <div className="tx-workspace">
            <section
              className={`tx-editor-pane ${dragActive ? "drop-active" : ""}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
            >
              {error && (
                <div
                  role="alert"
                  style={{
                    margin: "14px 24px 0",
                    padding: "10px 14px",
                    borderRadius: "var(--tx-radius-sm)",
                    border: "1px solid var(--tx-error)",
                    background: "var(--tx-error-soft)",
                    color: "var(--tx-error)",
                    fontSize: "13px",
                  }}
                >
                  <strong>Error:</strong> {error}
                </div>
              )}

              <div className="tx-editor-inner">
                {editorMode === "review" && result ? (
                  <HighlightedDocument
                    sentences={result.sentences}
                    selectedIndex={selectedSentence?.index ?? null}
                    onSelect={(s) => setSelectedSentence(s)}
                  />
                ) : (
                  <textarea
                    className="tx-doc-textarea"
                    value={text}
                    onChange={(e) => {
                      const next = e.target.value;
                      setText(next);
                      if (!next.trim()) {
                        setUploadedName(null);
                        setResult(null);
                        setSelectedSentence(null);
                        setError(null);
                      }
                    }}
                    placeholder="Start writing or paste English prose (minimum 40 words, up to 150,000 characters). You can also drag and drop a .docx, .pdf, .txt, or .md file here."
                  />
                )}
              </div>

              <div className="tx-editor-statusbar">
                <label style={{ display: "inline-flex", alignItems: "center", gap: "7px", cursor: "pointer", userSelect: "none" }}>
                  <input
                    type="checkbox"
                    checked={saveToHistory}
                    onChange={(e) => setSaveToHistory(e.target.checked)}
                    style={{ accentColor: "var(--tx-orange)", cursor: "pointer" }}
                  />
                  Save checks to local history
                </label>

                <span style={{ color: wordCount > 0 && wordCount < 40 ? "var(--tx-warning)" : "var(--tx-ink-muted)" }}>
                  {wordCount > 0 && wordCount < 40
                    ? `Add ${40 - wordCount} more words for a full check (min 40)`
                    : "Supports .docx, .pdf, .txt, .md (max 5 MB / 150,000 chars)"}
                </span>
              </div>
            </section>

            <AnalysisInspector
              loading={loading}
              data={result}
              selectedSentence={selectedSentence}
            />
          </div>
        )}

        {navTab === "breakdown" && (
          <main className="tx-subpage">
            <div>
              <h1 style={{ margin: 0, fontSize: "22px", fontWeight: 700, letterSpacing: "-0.02em" }}>
                Signal Breakdown
              </h1>
              <p style={{ margin: "4px 0 0", fontSize: "13.5px", color: "var(--tx-ink-secondary)" }}>
                Detailed breakdown of how writing style, word patterns, and sentence consistency scored on the current document.
              </p>
            </div>
            {result ? (
              <AgentComparisonCard data={result} />
            ) : (
              <section className="tx-card">
                <p style={{ margin: 0, color: "var(--tx-ink-secondary)" }}>
                  Check a document in the <strong>Editor</strong> first to inspect its signal breakdown.
                </p>
              </section>
            )}
          </main>
        )}

        {navTab === "history" && (
          <main className="tx-subpage">
            <div>
              <h1 style={{ margin: 0, fontSize: "22px", fontWeight: 700, letterSpacing: "-0.02em" }}>
                Scan History
              </h1>
              <p style={{ margin: "4px 0 0", fontSize: "13.5px", color: "var(--tx-ink-secondary)" }}>
                Recent checks stored locally in SQLite (SHA-256 hashes and short previews only — full text is never saved).
              </p>
            </div>
            <HistoryPanel />
          </main>
        )}

        {navTab === "benchmarks" && (
          <main className="tx-subpage">
            <div>
              <h1 style={{ margin: 0, fontSize: "22px", fontWeight: 700, letterSpacing: "-0.02em" }}>
                Model Benchmarks
              </h1>
              <p style={{ margin: "4px 0 0", fontSize: "13.5px", color: "var(--tx-ink-secondary)" }}>
                Measured performance on locked, group-disjoint evaluation datasets.
              </p>
            </div>
            <MetricsDashboard />
          </main>
        )}

        {navTab === "about" && (
          <main className="tx-subpage">
            <div>
              <h1 style={{ margin: 0, fontSize: "22px", fontWeight: 700, letterSpacing: "-0.02em" }}>
                Methodology &amp; Responsible Use
              </h1>
              <p style={{ margin: "4px 0 0", fontSize: "13.5px", color: "var(--tx-ink-secondary)" }}>
                How Textora evaluates text locally and what its probabilities mean.
              </p>
            </div>
            <div className="tx-grid-2">
              <section className="tx-card">
                <h2 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600 }}>
                  Two Independent Models
                </h2>
                <p style={{ margin: 0, fontSize: "13.5px", color: "var(--tx-ink-secondary)", lineHeight: 1.6 }}>
                  Textora runs two locally trained classical ML detectors — a Stylometric SVM evaluating sentence rhythm and vocabulary diversity, and a TF-IDF LinearSVC evaluating word and character n-grams — coordinated through a deterministic LangGraph workflow.
                </p>
              </section>
              <section className="tx-card">
                <h2 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600 }}>
                  Responsible Interpretation
                </h2>
                <p style={{ margin: 0, fontSize: "13.5px", color: "var(--tx-ink-secondary)", lineHeight: 1.6 }}>
                  Submitted text is processed locally and never sent to external LLMs. Calibrated probabilities measure pattern similarity on English prose (≥ 40 words) and should never be treated as standalone proof of authorship or the exact fraction of AI-written words.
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
