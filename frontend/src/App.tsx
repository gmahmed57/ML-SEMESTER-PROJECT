import "./styles/tokens.css";
import { AnimatePresence, MotionConfig } from "framer-motion";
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
import React, { useState } from "react";
import { analyzeText, extractTextFromFile } from "./api/client";
import { FullScreenScanner } from "./components/FullScreenScanner";
import { HistoryPanel } from "./components/HistoryPanel";
import { HowItWorks } from "./components/HowItWorks";
import { MetricsDashboard } from "./components/MetricsDashboard";
import { ResultsReport } from "./components/ResultsReport";
import type { AnalyzeResponse, SentenceHighlight } from "./types/api";

type NavTab = "detector" | "history" | "results" | "how";

const MIN_SCAN_MS = 5000;

const SAMPLE_AI =
  "In contemporary society, artificial intelligence plays an increasingly pivotal role in transforming communication, education, and economic productivity. Furthermore, it is important to note that these technological advancements offer both remarkable opportunities and complex ethical challenges. Consequently, stakeholders must carefully evaluate regulatory frameworks while fostering sustainable innovation across global communities.";

const SAMPLE_HUMAN =
  "I tried fixing the leaky kitchen tap myself on Saturday morning, which mostly meant soaking my shirt twice before realizing the washer had split down the middle. Hardware stores were packed, of course, so I waited twenty minutes behind someone buying forty pounds of grass seed. By noon the drip finally stopped, though I still don't trust my own plumbing work.";

async function enforceMinDuration(startedAt: number): Promise<void> {
  const elapsed = performance.now() - startedAt;
  const remaining = MIN_SCAN_MS - elapsed;
  if (remaining > 0) {
    await new Promise((resolve) => window.setTimeout(resolve, remaining));
  }
}

export function App(): React.JSX.Element {
  const [navTab, setNavTab] = useState<NavTab>("detector");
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

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  const clearEditor = () => {
    setText("");
    setUploadedName(null);
    setResult(null);
    setSelectedSentence(null);
    setError(null);
  };

  const runAnalysis = async (passage: string) => {
    if (!passage.trim()) return;
    setError(null);
    setLoading(true);
    setSelectedSentence(null);
    const startedAt = performance.now();
    try {
      const data = await analyzeText(passage, saveToHistory);
      await enforceMinDuration(startedAt);
      setResult(data);
      if (data.sentences.length > 0) {
        setSelectedSentence(data.sentences[0]);
      }
    } catch (e) {
      await enforceMinDuration(startedAt);
      setError(e instanceof Error ? e.message : "Analysis failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleFile = async (file: File) => {
    setError(null);
    setLoading(true);
    setSelectedSentence(null);
    const startedAt = performance.now();
    try {
      const extracted = await extractTextFromFile(file);
      setUploadedName(extracted.filename);
      setText(extracted.text);
      const data = await analyzeText(extracted.text, saveToHistory);
      await enforceMinDuration(startedAt);
      setResult(data);
      if (data.sentences.length > 0) {
        setSelectedSentence(data.sentences[0]);
      }
    } catch (e) {
      await enforceMinDuration(startedAt);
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

  return (
    <MotionConfig reducedMotion="user">
    <div className="tx-app">
      <AnimatePresence>
        {loading && <FullScreenScanner filename={uploadedName} wordCount={wordCount} />}
      </AnimatePresence>

      {mobileNavOpen && (
        <div
          onClick={() => setMobileNavOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(17, 24, 39, 0.45)",
            zIndex: 45,
          }}
        />
      )}

      {/* Dark Navy Sidebar */}
      <aside
        className={`tx-sidebar ${sidebarCollapsed ? "collapsed" : ""} ${mobileNavOpen ? "open" : ""}`}
        aria-label="Primary navigation"
      >
        <div>
          <div className="tx-sidebar-brand">
            <img
              src="/logo.png"
              alt="Textora"
              width={30}
              height={30}
              style={{ borderRadius: "7px", objectFit: "cover", flexShrink: 0 }}
            />
            <div className="tx-brand-text">
              <div style={{ fontSize: "16px", fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.2 }}>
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

      {/* Main Content */}
      <div className="tx-main">
        {/* Mobile Header */}
        <header className="tx-mobile-bar">
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <img
              src="/logo.png"
              alt="Textora"
              width={26}
              height={26}
              style={{ borderRadius: "6px", objectFit: "cover" }}
            />
            <span style={{ fontSize: "15px", fontWeight: 700 }}>Textora</span>
          </div>
          <button
            type="button"
            className="tx-mobile-menu-btn"
            aria-label="Open navigation menu"
            onClick={() => setMobileNavOpen((v) => !v)}
          >
            {mobileNavOpen ? <X size={16} /> : <Menu size={16} />}
            <span>Menu</span>
          </button>
        </header>

        {navTab === "detector" &&
          (result ? (
            <ResultsReport
              data={result}
              filename={uploadedName}
              selectedSentence={selectedSentence}
              onSelectSentence={setSelectedSentence}
              onBackToEditor={() => setResult(null)}
            />
          ) : (
            <main key="editor" className="tx-editor-container tx-page-enter">
              <div className="tx-editor-header">
                <div>
                  <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, letterSpacing: "-0.02em" }}>
                    AI Text Detector
                  </h1>
                  <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--tx-ink-secondary)" }}>
                    Paste prose or upload a document to evaluate writing style and n-gram patterns.
                  </p>
                </div>

                {uploadedName && (
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "8px",
                      padding: "6px 12px",
                      borderRadius: "var(--tx-radius-sm)",
                      background: "var(--tx-surface-blue)",
                      color: "var(--tx-accent)",
                      fontSize: "12.5px",
                      fontWeight: 600,
                    }}
                  >
                    <FileText size={14} />
                    <span>{uploadedName}</span>
                  </div>
                )}
              </div>

              {error && (
                <div
                  role="alert"
                  style={{
                    padding: "11px 14px",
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

              <section
                className={`tx-doc-sheet ${dragActive ? "drop-active" : ""}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
              >
                <div className="tx-doc-toolbar">
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    <label className="tx-btn-secondary" style={{ cursor: "pointer" }}>
                      <Upload size={13} />
                      <span>Upload Document</span>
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
                        setUploadedName(null);
                        setText(SAMPLE_HUMAN);
                        setResult(null);
                        setError(null);
                      }}
                    >
                      Human Sample
                    </button>

                    <button
                      type="button"
                      className="tx-btn-secondary"
                      onClick={() => {
                        setUploadedName(null);
                        setText(SAMPLE_AI);
                        setResult(null);
                        setError(null);
                      }}
                    >
                      AI Sample
                    </button>

                    {text && (
                      <button
                        type="button"
                        className="tx-btn-secondary"
                        aria-label="Clear editor"
                        onClick={clearEditor}
                      >
                        <Trash2 size={13} />
                        <span>Clear</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    className="tx-btn-primary"
                    disabled={loading || !text.trim()}
                    onClick={() => void runAnalysis(text)}
                  >
                    Analyze
                  </button>
                </div>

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
                  placeholder="Write or paste English prose here, or drag and drop a .txt, .md, .pdf, or .docx file..."
                />

                <div className="tx-doc-footer">
                  <div style={{ display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
                    <span style={{ fontVariantNumeric: "tabular-nums" }}>
                      {wordCount.toLocaleString()} words · {text.length.toLocaleString()} / 150,000 characters
                    </span>
                    {wordCount > 0 && wordCount < 40 && (
                      <span style={{ color: "var(--tx-warning)", fontWeight: 500 }}>
                        Minimum 40 words recommended ({40 - wordCount} more)
                      </span>
                    )}
                  </div>

                  <label style={{ display: "inline-flex", alignItems: "center", gap: "7px", cursor: "pointer", userSelect: "none" }}>
                    <input
                      type="checkbox"
                      checked={saveToHistory}
                      onChange={(e) => setSaveToHistory(e.target.checked)}
                      style={{ accentColor: "var(--tx-accent)", cursor: "pointer" }}
                    />
                    Save to history
                  </label>
                </div>
              </section>
            </main>
          ))}

        {navTab === "history" && (
          <main key="history" className="tx-subpage tx-page-enter">
            <div>
              <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, letterSpacing: "-0.02em" }}>
                History
              </h1>
              <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--tx-ink-secondary)" }}>
                Recent checks stored locally in SQLite (SHA-256 hashes and short previews only — full text is never stored).
              </p>
            </div>
            <HistoryPanel />
          </main>
        )}

        {navTab === "results" && (
          <main key="results" className="tx-subpage tx-page-enter">
            <div>
              <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, letterSpacing: "-0.02em" }}>
                Model Results
              </h1>
              <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--tx-ink-secondary)" }}>
                Evaluation metrics, confusion matrices, and cross-dataset comparisons from saved test reports.
              </p>
            </div>
            <MetricsDashboard />
          </main>
        )}

        {navTab === "how" && <HowItWorks />}
      </div>
    </div>
    </MotionConfig>
  );
}

export default App;
