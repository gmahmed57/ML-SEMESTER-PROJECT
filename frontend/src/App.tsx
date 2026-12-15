import "./styles/tokens.css";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  FileText,
  FileUp,
  History,
  Menu,
  PenLine,
  Trash2,
  X,
} from "lucide-react";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { analyzeText, extractTextFromFile, fetchHistory } from "./api/client";
import { FullScreenScanner } from "./components/FullScreenScanner";
import { HistoryPanel } from "./components/HistoryPanel";
import { HowItWorks } from "./components/HowItWorks";
import { MetricsDashboard } from "./components/MetricsDashboard";
import { ResultsReport } from "./components/ResultsReport";
import type { AnalyzeResponse, HistoryItem, SentenceHighlight } from "./types/api";

type NavTab = "detector" | "history" | "results" | "how";
type EditorMode = "write" | "upload";

const MIN_SCAN_MS = 5000;
const MAX_CALIBRATED_WORDS = 1500;
const EASE = [0.22, 1, 0.36, 1] as const;

function countWords(value: string): number {
  const trimmed = value.trim();
  return trimmed ? (trimmed.match(/[A-Za-z0-9']+/g)?.length ?? 0) : 0;
}

function sliceToMaxWords(value: string, maxWords: number): string {
  let seen = 0;
  const re = /[A-Za-z0-9']+/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(value)) !== null) {
    seen += 1;
    if (seen === maxWords) {
      return value.slice(0, match.index + match[0].length).trimEnd();
    }
  }
  return value;
}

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

function recentVerdictMeta(verdict: string): { label: string; color: string } {
  if (verdict === "ai_generated") return { label: "AI-Leaning", color: "var(--tx-error)" };
  if (verdict === "human_written") return { label: "Human-Leaning", color: "var(--tx-teal)" };
  return { label: "Uncertain", color: "var(--tx-warning)" };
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
  const [recentScans, setRecentScans] = useState<HistoryItem[]>([]);

  const loadRecent = useCallback(() => {
    fetchHistory()
      .then((items) => setRecentScans(items.slice(0, 3)))
      .catch(() => setRecentScans([]));
  }, []);

  useEffect(() => {
    loadRecent();
  }, [loadRecent]);

  const telemetry = useMemo(() => {
    const trimmed = text.trim();
    const words = countWords(text);
    const sentences = trimmed
      ? trimmed.split(/[.!?]+(?:\s|$)/).filter((s) => s.trim().length > 0).length
      : 0;
    const readSeconds = words > 0 ? Math.max(1, Math.round((words / 200) * 60)) : 0;
    const readLabel =
      readSeconds === 0
        ? "0s"
        : readSeconds < 60
          ? `~${readSeconds}s read`
          : `~${Math.ceil(readSeconds / 60)}m read`;
    return { words, sentences, readLabel };
  }, [text]);

  const overWordLimit = telemetry.words > MAX_CALIBRATED_WORDS;

  const trimToLimit = () => {
    setText((prev) => sliceToMaxWords(prev, MAX_CALIBRATED_WORDS));
    setError(null);
  };

  const clearEditor = () => {
    setText("");
    setUploadedName(null);
    setResult(null);
    setSelectedSentence(null);
    setError(null);
    setEditorMode("write");
  };

  const runAnalysis = async (passage: string) => {
    if (!passage.trim() || countWords(passage) > MAX_CALIBRATED_WORDS) return;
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
      if (saveToHistory) loadRecent();
    } catch (e) {
      await enforceMinDuration(startedAt);
      setError(e instanceof Error ? e.message : "Analysis failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleFile = async (file: File) => {
    setError(null);
    setSelectedSentence(null);
    let extracted: { filename: string; text: string };
    try {
      extracted = await extractTextFromFile(file);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read uploaded document.");
      return;
    }

    setUploadedName(extracted.filename);
    setText(extracted.text);
    setEditorMode("write");

    const nWords = countWords(extracted.text);
    if (nWords > MAX_CALIBRATED_WORDS) {
      setResult(null);
      return;
    }

    setLoading(true);
    const startedAt = performance.now();
    try {
      const data = await analyzeText(extracted.text, saveToHistory);
      await enforceMinDuration(startedAt);
      setResult(data);
      if (data.sentences.length > 0) {
        setSelectedSentence(data.sentences[0]);
      }
      if (saveToHistory) loadRecent();
    } catch (e) {
      await enforceMinDuration(startedAt);
      setError(e instanceof Error ? e.message : "Analysis failed.");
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

        {/* Modern Floating Dark Navy Sidebar */}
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
                      if (item.key === "detector") loadRecent();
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
                onBackToEditor={() => {
                  setResult(null);
                  loadRecent();
                }}
              />
            ) : (
              <motion.main
                key="editor"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.26, ease: EASE }}
                className="tx-editor-container"
              >
                {/* Clean Page Heading + File Pill (only when a file is uploaded) */}
                <div className="tx-editor-header">
                  <div>
                    <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, letterSpacing: "-0.02em" }}>
                      AI Text Detector
                    </h1>
                    <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--tx-ink-secondary)" }}>
                      Write, paste, or upload a document to evaluate writing style and n-gram patterns.
                    </p>
                  </div>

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

                {/* Main Editorial Writing Sheet */}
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
                      whileHover={!loading && text.trim() && !overWordLimit ? { scale: 1.02 } : undefined}
                      whileTap={!loading && text.trim() && !overWordLimit ? { scale: 0.98 } : undefined}
                      disabled={loading || !text.trim() || overWordLimit}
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
                            if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && text.trim() && !overWordLimit && !loading) {
                              e.preventDefault();
                              void runAnalysis(text);
                            }
                          }}
                          placeholder="Write or paste English prose here (40 – 1,500 words calibrated range), or drag and drop a .txt, .md, .pdf, or .docx file..."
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
                          minHeight: "340px",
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
                          Supports .docx, .pdf, .txt, and .md · Calibrated for 40 – 1,500 words (max 5 MB)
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

                  {/* Single-Line Live Telemetry + Save Switch Footer */}
                  <div className="tx-doc-footer">
                    <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap", fontVariantNumeric: "tabular-nums" }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                        <span
                          style={{
                            width: "7px",
                            height: "7px",
                            borderRadius: "50%",
                            background: overWordLimit
                              ? "var(--tx-error)"
                              : telemetry.words >= 40
                                ? "var(--tx-teal)"
                                : telemetry.words > 0
                                  ? "var(--tx-warning)"
                                  : "var(--tx-border-strong)",
                          }}
                        />
                        <strong style={{ color: overWordLimit ? "var(--tx-error)" : "var(--tx-ink)" }}>
                          {telemetry.words.toLocaleString()}
                        </strong>{" "}
                        / {MAX_CALIBRATED_WORDS.toLocaleString()} words
                      </span>
                      <span>·</span>
                      <span>{telemetry.sentences.toLocaleString()} sentences</span>
                      <span>·</span>
                      <span>{text.length.toLocaleString()} chars</span>
                      <span>·</span>
                      <span>{telemetry.readLabel}</span>
                      {telemetry.words > 0 && telemetry.words < 40 && (
                        <span style={{ color: "var(--tx-warning)", fontWeight: 500 }}>
                          · Min 40 words ({40 - telemetry.words} more)
                        </span>
                      )}
                      {overWordLimit && (
                        <>
                          <span style={{ color: "var(--tx-error)", fontWeight: 600 }}>
                            · Exceeds 1,500-word calibrated limit
                          </span>
                          <button
                            type="button"
                            onClick={trimToLimit}
                            style={{
                              border: "1px solid var(--tx-border-strong)",
                              background: "var(--tx-surface)",
                              color: "var(--tx-ink)",
                              borderRadius: "var(--tx-radius-sm)",
                              padding: "3px 9px",
                              fontSize: "12px",
                              fontWeight: 600,
                              cursor: "pointer",
                              fontFamily: "var(--tx-font)",
                            }}
                          >
                            Trim to 1,500 words
                          </button>
                        </>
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

                {/* Quiet Recent Checks Strip (shown only when saved history exists) */}
                {recentScans.length > 0 && (
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "4px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "12.5px", color: "var(--tx-ink-muted)" }}>
                      <span style={{ fontWeight: 600 }}>Recent Scans</span>
                      <button
                        type="button"
                        onClick={() => setNavTab("history")}
                        style={{
                          border: "none",
                          background: "transparent",
                          color: "var(--tx-accent)",
                          fontFamily: "var(--tx-font)",
                          fontSize: "12.5px",
                          fontWeight: 600,
                          cursor: "pointer",
                          padding: 0,
                        }}
                      >
                        View all →
                      </button>
                    </div>
                    <div className="tx-grid-3" style={{ gap: "12px" }}>
                      {recentScans.map((item) => {
                        const meta = recentVerdictMeta(item.verdict);
                        return (
                          <div
                            key={item.request_id}
                            className="tx-card"
                            style={{ padding: "12px 14px", display: "flex", flexDirection: "column", gap: "6px" }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "12px" }}>
                              <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontWeight: 600 }}>
                                <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: meta.color }} />
                                {meta.label}
                              </span>
                              <span style={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                                {item.percent_ai !== null ? `${item.percent_ai.toFixed(1)}%` : "—"}
                              </span>
                            </div>
                            <div
                              style={{
                                fontSize: "12px",
                                color: "var(--tx-ink-secondary)",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                              }}
                              title={item.preview}
                            >
                              {item.preview || "—"}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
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

          {navTab === "results" && <MetricsDashboard />}

          {navTab === "how" && <HowItWorks />}
        </div>
      </div>
    </MotionConfig>
  );
}

export default App;
