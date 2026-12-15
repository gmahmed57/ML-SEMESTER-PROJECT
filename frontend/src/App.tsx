import "./styles/tokens.css";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import {
  AlignLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  FileUp,
  History,
  Menu,
  PenLine,
  Trash2,
  Type,
  Upload,
  X,
} from "lucide-react";
import React, { useMemo, useState } from "react";
import { analyzeText, extractTextFromFile } from "./api/client";
import { FullScreenScanner } from "./components/FullScreenScanner";
import { HistoryPanel } from "./components/HistoryPanel";
import { HowItWorks } from "./components/HowItWorks";
import { MetricsDashboard } from "./components/MetricsDashboard";
import { ResultsReport } from "./components/ResultsReport";
import type { AnalyzeResponse, SentenceHighlight } from "./types/api";

type NavTab = "detector" | "history" | "results" | "how";
type EditorMode = "write" | "upload";

const MIN_SCAN_MS = 5000;
const EASE = [0.22, 1, 0.36, 1] as const;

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

  const telemetry = useMemo(() => {
    const trimmed = text.trim();
    const words = trimmed ? (trimmed.match(/[A-Za-z0-9']+/g)?.length ?? 0) : 0;
    const sentences = trimmed
      ? trimmed.split(/[.!?]+(?:\s|$)/).filter((s) => s.trim().length > 0).length
      : 0;
    const readSeconds = words > 0 ? Math.max(1, Math.round((words / 200) * 60)) : 0;
    const readLabel =
      readSeconds === 0
        ? "0s"
        : readSeconds < 60
          ? `~${readSeconds}s`
          : `~${Math.ceil(readSeconds / 60)}m`;
    const thresholdPct = Math.min(100, Math.round((words / 40) * 100));
    return { words, sentences, readLabel, thresholdPct };
  }, [text]);

  const clearEditor = () => {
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
      setEditorMode("write");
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
          {loading && <FullScreenScanner filename={uploadedName} wordCount={telemetry.words} />}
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

        {/* Modern Floating Dark Navy Sidebar with Cobalt Pill */}
        <motion.aside
          layout
          transition={{ duration: 0.22, ease: EASE }}
          className={`tx-sidebar ${sidebarCollapsed ? "collapsed" : ""} ${mobileNavOpen ? "open" : ""}`}
          aria-label="Primary navigation"
        >
          <div>
            <div className="tx-sidebar-brand">
              <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
                <div
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "10px",
                    background: "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "3px",
                    flexShrink: 0,
                  }}
                >
                  <img
                    src="/logo.png"
                    alt="Textora"
                    width={30}
                    height={30}
                    style={{ borderRadius: "7px", objectFit: "cover" }}
                  />
                </div>
                <div className="tx-brand-text">
                  <div style={{ fontSize: "16px", fontWeight: 700, letterSpacing: "-0.01em", lineHeight: 1.2 }}>
                    Textora
                  </div>
                </div>
              </div>

              <motion.button
                type="button"
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.94 }}
                className="tx-sidebar-collapse-circle"
                onClick={() => setSidebarCollapsed((v) => !v)}
                title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
                aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              >
                {sidebarCollapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
              </motion.button>
            </div>

            <nav className="tx-sidebar-nav">
              {navItems.map((item) => {
                const isActive = navTab === item.key;
                return (
                  <motion.button
                    key={item.key}
                    type="button"
                    title={sidebarCollapsed ? item.label : undefined}
                    className={`tx-side-link ${isActive ? "active" : ""}`}
                    whileHover={{ x: sidebarCollapsed ? 0 : 2 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.14 }}
                    onClick={() => {
                      setNavTab(item.key);
                      setMobileNavOpen(false);
                    }}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="txSidebarPill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        style={{
                          position: "absolute",
                          inset: 0,
                          borderRadius: "999px",
                          background: "var(--tx-accent)",
                          boxShadow: "0 6px 18px rgba(80, 101, 232, 0.35)",
                          zIndex: 0,
                        }}
                      />
                    )}
                    <span style={{ position: "relative", zIndex: 1, display: "inline-flex", alignItems: "center" }}>
                      {item.icon}
                    </span>
                    <span className="tx-side-label" style={{ position: "relative", zIndex: 1 }}>
                      {item.label}
                    </span>
                  </motion.button>
                );
              })}
            </nav>
          </div>

          <div />
        </motion.aside>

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
              <motion.main
                key="editor"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.26, ease: EASE }}
                className="tx-editor-container"
              >
                {/* Header Row with Input Mode Switcher */}
                <div className="tx-editor-header">
                  <div>
                    <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, letterSpacing: "-0.02em" }}>
                      AI Text Detector
                    </h1>
                    <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--tx-ink-secondary)" }}>
                      Paste prose or upload a document to inspect calibrated stylometric and n-gram signals.
                    </p>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                    {uploadedName && (
                      <div
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "7px",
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

                    <div className="tx-segmented" role="tablist" aria-label="Document input mode">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={editorMode === "write"}
                        className={editorMode === "write" ? "active" : ""}
                        onClick={() => setEditorMode("write")}
                      >
                        Write / Paste
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={editorMode === "upload"}
                        className={editorMode === "upload" ? "active" : ""}
                        onClick={() => setEditorMode("upload")}
                      >
                        Upload File
                      </button>
                    </div>
                  </div>
                </div>

                {/* Live Writing Telemetry Bento Strip */}
                <div className="tx-kpi-grid">
                  <motion.section whileHover={{ y: -2 }} transition={{ duration: 0.16 }} className="tx-kpi-card">
                    <div className="tx-kpi-head">
                      <span style={{ fontSize: "12.5px", color: "var(--tx-ink-muted)", fontWeight: 600 }}>
                        Word Count
                      </span>
                      <span
                        className="tx-kpi-icon"
                        style={{
                          background: telemetry.words >= 40 ? "var(--tx-teal-soft)" : "var(--tx-surface-blue)",
                          color: telemetry.words >= 40 ? "var(--tx-teal)" : "var(--tx-accent)",
                        }}
                      >
                        <FileText size={16} />
                      </span>
                    </div>
                    <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "8px" }}>
                      <span style={{ fontSize: "26px", fontWeight: 700, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>
                        {telemetry.words.toLocaleString()}
                      </span>
                      <span style={{ fontSize: "12px", fontWeight: 600, color: telemetry.words >= 40 ? "var(--tx-teal)" : "var(--tx-ink-muted)" }}>
                        {telemetry.words >= 40 ? "Ready" : `${telemetry.words}/40 min`}
                      </span>
                    </div>
                    <div style={{ height: "4px", borderRadius: "999px", background: "var(--tx-surface-subtle)", overflow: "hidden" }}>
                      <motion.div
                        animate={{ width: `${telemetry.thresholdPct}%` }}
                        transition={{ duration: 0.25, ease: EASE }}
                        style={{
                          height: "100%",
                          borderRadius: "999px",
                          background: telemetry.words >= 40 ? "var(--tx-teal)" : "var(--tx-accent)",
                        }}
                      />
                    </div>
                  </motion.section>

                  <motion.section whileHover={{ y: -2 }} transition={{ duration: 0.16 }} className="tx-kpi-card">
                    <div className="tx-kpi-head">
                      <span style={{ fontSize: "12.5px", color: "var(--tx-ink-muted)", fontWeight: 600 }}>
                        Sentences
                      </span>
                      <span className="tx-kpi-icon" style={{ background: "var(--tx-surface-blue)", color: "var(--tx-accent)" }}>
                        <AlignLeft size={16} />
                      </span>
                    </div>
                    <div style={{ fontSize: "26px", fontWeight: 700, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>
                      {telemetry.sentences.toLocaleString()}
                    </div>
                    <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)" }}>
                      Up to 120 scored per scan
                    </div>
                  </motion.section>

                  <motion.section whileHover={{ y: -2 }} transition={{ duration: 0.16 }} className="tx-kpi-card">
                    <div className="tx-kpi-head">
                      <span style={{ fontSize: "12.5px", color: "var(--tx-ink-muted)", fontWeight: 600 }}>
                        Characters
                      </span>
                      <span className="tx-kpi-icon" style={{ background: "var(--tx-teal-soft)", color: "var(--tx-teal)" }}>
                        <Type size={16} />
                      </span>
                    </div>
                    <div style={{ fontSize: "26px", fontWeight: 700, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>
                      {text.length.toLocaleString()}
                    </div>
                    <div style={{ height: "4px", borderRadius: "999px", background: "var(--tx-surface-subtle)", overflow: "hidden" }}>
                      <div
                        style={{
                          width: `${Math.min(100, Math.round((text.length / 150000) * 100))}%`,
                          height: "100%",
                          borderRadius: "999px",
                          background: "var(--tx-teal)",
                          transition: "width 0.25s ease",
                        }}
                      />
                    </div>
                  </motion.section>

                  <motion.section whileHover={{ y: -2 }} transition={{ duration: 0.16 }} className="tx-kpi-card">
                    <div className="tx-kpi-head">
                      <span style={{ fontSize: "12.5px", color: "var(--tx-ink-muted)", fontWeight: 600 }}>
                        Estimated Read
                      </span>
                      <span className="tx-kpi-icon" style={{ background: "var(--tx-surface-blue)", color: "var(--tx-accent)" }}>
                        <Clock size={16} />
                      </span>
                    </div>
                    <div style={{ fontSize: "26px", fontWeight: 700, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>
                      {telemetry.readLabel}
                    </div>
                    <div style={{ fontSize: "12px", color: "var(--tx-ink-secondary)" }}>
                      At 200 words / min
                    </div>
                  </motion.section>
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

                {/* Main Editorial Sheet */}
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
                          setEditorMode("write");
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
                          setEditorMode("write");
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

                    <motion.button
                      type="button"
                      className="tx-btn-primary"
                      whileHover={!loading && text.trim() ? { scale: 1.02 } : undefined}
                      whileTap={!loading && text.trim() ? { scale: 0.98 } : undefined}
                      disabled={loading || !text.trim()}
                      onClick={() => void runAnalysis(text)}
                    >
                      <span>Analyze</span>
                      <ArrowRight size={14} />
                    </motion.button>
                  </div>

                  <AnimatePresence mode="wait">
                    {editorMode === "write" ? (
                      <motion.div
                        key="write-pane"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.16 }}
                        style={{ flex: 1, display: "flex", flexDirection: "column" }}
                      >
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
                          onKeyDown={(e) => {
                            if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && text.trim() && !loading) {
                              e.preventDefault();
                              void runAnalysis(text);
                            }
                          }}
                          placeholder="Write or paste English prose here (minimum 40 words recommended), or drag and drop a .txt, .md, .pdf, or .docx file..."
                        />
                      </motion.div>
                    ) : (
                      <motion.label
                        key="upload-pane"
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.18, ease: EASE }}
                        style={{
                          flex: 1,
                          minHeight: "320px",
                          margin: "24px 28px",
                          border: "1.5px dashed var(--tx-border-strong)",
                          borderRadius: "var(--tx-radius-md)",
                          background: "var(--tx-bg)",
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "10px",
                          cursor: "pointer",
                          textAlign: "center",
                          padding: "24px",
                        }}
                      >
                        <div
                          style={{
                            width: "44px",
                            height: "44px",
                            borderRadius: "10px",
                            background: "var(--tx-surface-blue)",
                            color: "var(--tx-accent)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <FileUp size={22} />
                        </div>
                        <div style={{ fontSize: "15px", fontWeight: 600, color: "var(--tx-ink)" }}>
                          Drop a document here, or click to browse
                        </div>
                        <div style={{ fontSize: "13px", color: "var(--tx-ink-muted)" }}>
                          Supports .docx, .pdf, .txt, and .md up to 5 MB (150,000 characters)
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
                      </motion.label>
                    )}
                  </AnimatePresence>

                  <div className="tx-doc-footer">
                    <div style={{ display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
                      {telemetry.words > 0 && telemetry.words < 40 ? (
                        <span style={{ color: "var(--tx-warning)", fontWeight: 500 }}>
                          Minimum 40 words recommended ({40 - telemetry.words} more)
                        </span>
                      ) : (
                        <span>Supports .txt, .md, .pdf, .docx · Press Ctrl+Enter to analyze</span>
                      )}
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={saveToHistory}
                      onClick={() => setSaveToHistory((v) => !v)}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "8px",
                        border: "none",
                        background: "transparent",
                        padding: 0,
                        cursor: "pointer",
                        fontFamily: "var(--tx-font)",
                        fontSize: "12.5px",
                        color: "var(--tx-ink-secondary)",
                      }}
                    >
                      <span
                        style={{
                          width: "32px",
                          height: "18px",
                          borderRadius: "999px",
                          background: saveToHistory ? "var(--tx-accent)" : "var(--tx-border-strong)",
                          padding: "2px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: saveToHistory ? "flex-end" : "flex-start",
                          transition: "background 0.18s ease",
                        }}
                      >
                        <motion.span
                          layout
                          transition={{ type: "spring", stiffness: 500, damping: 32 }}
                          style={{
                            width: "14px",
                            height: "14px",
                            borderRadius: "50%",
                            background: "#ffffff",
                          }}
                        />
                      </span>
                      <span>Save to history</span>
                    </button>
                  </div>
                </section>
              </motion.main>
            ))}

          {navTab === "history" && (
            <main key="history" className="tx-subpage tx-page-enter">
              <div>
                <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, letterSpacing: "-0.02em" }}>
                  History
                </h1>
                <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--tx-ink-secondary)" }}>
                  Recent checks stored locally in SQLite (SHA-256 hashes and short previews only — full text is never saved).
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
