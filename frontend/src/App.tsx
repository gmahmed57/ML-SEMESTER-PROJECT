import "./styles/tokens.css";
import {
  BarChart3,
  BookOpen,
  FileText,
  History,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  PenLine,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import React, { useEffect, useState } from "react";
import { analyzeText, extractTextFromFile, fetchModelsStatus } from "./api/client";
import { AnalysisInspector } from "./components/AnalysisInspector";
import { FullScreenScanner } from "./components/FullScreenScanner";
import { HighlightedDocument } from "./components/HighlightedDocument";
import { HistoryPanel } from "./components/HistoryPanel";
import { MetricsDashboard } from "./components/MetricsDashboard";
import type { AnalyzeResponse, SentenceHighlight } from "./types/api";

type NavTab = "detector" | "history" | "results" | "how";
type EditorMode = "write" | "review";

const SAMPLE_AI =
  "In contemporary society, artificial intelligence plays an increasingly pivotal role in transforming communication, education, and economic productivity. Furthermore, it is important to note that these technological advancements offer both remarkable opportunities and complex ethical challenges. Consequently, stakeholders must carefully evaluate regulatory frameworks while fostering sustainable innovation across global communities.";

const SAMPLE_HUMAN =
  "I tried fixing the leaky kitchen tap myself on Saturday morning, which mostly meant soaking my shirt twice before realizing the washer had split down the middle. Hardware stores were packed, of course, so I waited twenty minutes behind someone buying forty pounds of grass seed. By noon the drip finally stopped, though I still don't trust my own plumbing work.";

export function App(): React.JSX.Element {
  const [navTab, setNavTab] = useState<NavTab>("detector");
  const [editorMode, setEditorMode] = useState<EditorMode>("write");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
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
    { key: "detector", label: "AI Detector", icon: <PenLine size={16} /> },
    { key: "history", label: "History", icon: <History size={16} /> },
    { key: "results", label: "Model Results", icon: <BarChart3 size={16} /> },
    { key: "how", label: "How It Works", icon: <BookOpen size={16} /> },
  ];

  const pageTitle: Record<NavTab, string> = {
    detector: uploadedName || "Untitled document",
    history: "History",
    results: "Model Results",
    how: "How It Works",
  };

  return (
    <div className="tx-app">
      {loading && (
        <FullScreenScanner
          text={text}
          title={uploadedName || "Untitled document"}
        />
      )}

      {mobileNavOpen && (
        <div
          onClick={() => setMobileNavOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(20, 20, 19, 0.25)",
            zIndex: 35,
          }}
        />
      )}

      {/* Collapsible Left Navigation Sidebar */}
      <aside
        className={`tx-sidebar ${sidebarCollapsed ? "collapsed" : ""} ${mobileNavOpen ? "open" : ""}`}
        aria-label="Primary navigation"
      >
        <div>
          <div className="tx-sidebar-brand">
            <img
              src="/logo.png"
              alt="Textora"
              width={28}
              height={28}
              style={{ borderRadius: "6px", objectFit: "cover", flexShrink: 0 }}
            />
            <div className="tx-brand-text">
              <div style={{ fontSize: "15.5px", fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.2 }}>
                Textora
              </div>
            </div>
          </div>

          <nav className="tx-sidebar-nav">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                title={sidebarCollapsed ? item.label : undefined}
                className={`tx-side-link ${navTab === item.key ? "active" : ""}`}
                onClick={() => {
                  setNavTab(item.key);
                  setMobileNavOpen(false);
                }}
              >
                {item.icon}
                <span className="tx-side-label">{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="tx-sidebar-footer">
          {modelsReady === false && (
            <div
              title="Backend models not loaded — check /api/models/status"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: sidebarCollapsed ? "center" : "flex-start",
                gap: "8px",
                padding: "6px 10px",
                fontSize: "12px",
                color: "var(--tx-warning)",
              }}
            >
              <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "var(--tx-warning)", flexShrink: 0 }} />
              <span className="tx-side-label">Models offline</span>
            </div>
          )}

          <button
            type="button"
            className="tx-side-link tx-collapse-btn"
            onClick={() => setSidebarCollapsed((v) => !v)}
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {sidebarCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
            <span className="tx-side-label">Collapse</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="tx-main">
        {/* Top Workspace Bar */}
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
            {navTab === "detector" && (
              <span style={{ fontSize: "12.5px", color: "var(--tx-ink-muted)", fontVariantNumeric: "tabular-nums" }}>
                {wordCount.toLocaleString()} words · {text.length.toLocaleString()} / 150,000 chars
              </span>
            )}
          </div>

          {navTab === "detector" && (
            <div className="tx-toolbar-group">
              {result && (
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
                    onClick={() => setEditorMode("review")}
                  >
                    Review
                  </button>
                </div>
              )}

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
                  setUploadedName("Human Sample");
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
                  setUploadedName("Synthetic Sample");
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
                Analyze
              </button>
            </div>
          )}
        </header>

        {/* Active View */}
        {navTab === "detector" && (
          <div className="tx-workspace tx-page-enter">
            <div className="tx-editor-stage">
              <section
                className={`tx-doc-sheet ${dragActive ? "drop-active" : ""}`}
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
                      margin: "16px 28px 0",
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

                <div className="tx-doc-body">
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
                      placeholder="Start writing or paste English prose (minimum 40 words, up to 150,000 characters). You can also drag and drop a .docx, .pdf, .txt, or .md file onto this page."
                    />
                  )}
                </div>

                <div className="tx-doc-footer">
                  <label style={{ display: "inline-flex", alignItems: "center", gap: "7px", cursor: "pointer", userSelect: "none" }}>
                    <input
                      type="checkbox"
                      checked={saveToHistory}
                      onChange={(e) => setSaveToHistory(e.target.checked)}
                      style={{ accentColor: "var(--tx-orange)", cursor: "pointer" }}
                    />
                    Save to history
                  </label>

                  <span style={{ color: wordCount > 0 && wordCount < 40 ? "var(--tx-warning)" : "var(--tx-ink-muted)" }}>
                    {wordCount > 0 && wordCount < 40
                      ? `Add ${40 - wordCount} more words for full analysis (min 40)`
                      : "Supports .docx, .pdf, .txt, .md (max 5 MB / 150,000 chars)"}
                  </span>
                </div>
              </section>
            </div>

            <AnalysisInspector
              data={result}
              selectedSentence={selectedSentence}
            />
          </div>
        )}

        {navTab === "history" && (
          <main key="history" className="tx-subpage tx-page-enter">
            <div>
              <h1 style={{ margin: 0, fontSize: "22px", fontWeight: 700, letterSpacing: "-0.02em" }}>
                History
              </h1>
              <p style={{ margin: "4px 0 0", fontSize: "13.5px", color: "var(--tx-ink-secondary)" }}>
                Recent checks stored locally in SQLite (SHA-256 hashes and short previews only — full text is never saved).
              </p>
            </div>
            <HistoryPanel />
          </main>
        )}

        {navTab === "results" && (
          <main key="results" className="tx-subpage tx-page-enter">
            <div>
              <h1 style={{ margin: 0, fontSize: "22px", fontWeight: 700, letterSpacing: "-0.02em" }}>
                Model Results
              </h1>
              <p style={{ margin: "4px 0 0", fontSize: "13.5px", color: "var(--tx-ink-secondary)" }}>
                Measured performance on locked, group-disjoint evaluation datasets.
              </p>
            </div>
            <MetricsDashboard />
          </main>
        )}

        {navTab === "how" && (
          <main key="how" className="tx-subpage tx-page-enter">
            <div>
              <h1 style={{ margin: 0, fontSize: "22px", fontWeight: 700, letterSpacing: "-0.02em" }}>
                How It Works
              </h1>
              <p style={{ margin: "4px 0 0", fontSize: "13.5px", color: "var(--tx-ink-secondary)" }}>
                How Textora evaluates text locally and how to interpret its results responsibly.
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
                  Submitted text is processed locally and never sent to external LLMs. Calibrated probabilities measure pattern similarity on English prose (≥ 40 words) and should never be treated as proof of authorship or the exact percentage of AI-written words.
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
