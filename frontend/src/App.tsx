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

const SAMPLE_AI = `The Power of Small Habits in Achieving Success

Success is often considered the result of extraordinary talent, intelligence, or luck. However, the reality is that most successful people achieve their goals through small, consistent actions repeated over a long period. A person does not become successful overnight. Instead, success is built through discipline, patience, determination, and the willingness to improve every day.

Small habits play an important role in shaping our future. Reading a few pages of a book daily, learning a new skill, exercising regularly, or managing time effectively may seem like simple activities. However, when these actions become part of our daily routine, they can produce remarkable results. For example, a student who studies for just one hour every day may develop a stronger understanding of a subject than someone who studies for several hours only before examinations.

One of the biggest challenges people face is maintaining consistency. Many individuals begin their journey with great motivation but eventually lose interest when they do not see immediate results. They expect quick improvements and become disappointed when progress takes longer than expected. This mindset often prevents them from reaching their goals. It is important to understand that meaningful achievements require time and continuous effort.

Another important factor is discipline. Motivation can change depending on our mood, environment, and circumstances, but discipline encourages us to continue working even when we do not feel motivated. Successful individuals understand that completing important tasks is not always exciting. Sometimes, progress requires making difficult decisions, sacrificing temporary pleasures, and staying focused on long-term objectives.

Technology has also changed the way people develop habits and pursue success. Today, students can access thousands of educational resources through the internet. They can learn programming, improve communication skills, explore different industries, and connect with professionals worldwide. However, technology can also become a distraction when it is not used wisely. Spending excessive time on social media, entertainment, and unnecessary activities can reduce productivity. Therefore, learning to manage digital distractions is essential.

Failure is another unavoidable part of personal development. People often consider failure a sign of weakness, but it can actually provide valuable lessons. Every mistake offers an opportunity to understand what went wrong and how to improve. Instead of giving up after facing difficulties, individuals should analyze their experiences and use them to make better decisions in the future.

Furthermore, setting realistic goals can make personal growth easier. Large objectives sometimes feel overwhelming, especially when we do not know where to begin. Breaking them into smaller tasks makes the journey more manageable. For instance, someone who wants to become a professional software developer can start by learning programming fundamentals, practicing problem-solving, building small projects, and gradually exploring advanced technologies.

The environment and people around us also influence our habits. Spending time with individuals who encourage learning, positive thinking, and personal development can improve our attitude. Similarly, maintaining a healthy balance between work, education, relationships, and physical well-being helps us remain productive without becoming exhausted.

In conclusion, success is not determined by a single achievement or moment. It is the outcome of countless small decisions made consistently over time. Developing positive habits, maintaining discipline, learning from mistakes, and staying committed to our goals can gradually transform our lives. Everyone has the ability to improve, regardless of their background or current circumstances. The most important step is to begin today, remain consistent, and never underestimate the power of small actions.`;

const SAMPLE_HUMAN = `Overview

The capital structure of a company is one of the key decision-making points along with investment decisions and distribution decisions. The capital structure shows how much financial leverage a company has on its books in relation to other capital such as equity. Potential investors look at the capital structure and identify the amount of debt raised by the company and this helps them to assess the risk of financial distress. A high risk of financial distress is associated with bankruptcy. Yet, having too little debt on the books can prevent the company from keeping up with the industry growth rates. Therefore, it is important to understand the key elements of the capital structure and its influence on company value (Chowdhury and Chowdhury, 2010).

Importance of Capital Structure

The capital structure of a firm is essentially the distribution of debt and equity that form part of its total capital. In order to value a company, one of the first few criteria is to estimate the amount of leverage on its books as it helps to assess the cost of capital (Bradley et al., 1984). There has been an ongoing debate as to what is the optimal capital structure for a firm. There can be various combinations of debt and equity in the capital structure. Each combination can lead to a change in the company valuation. Although there have been studies that suggested the irrelevance of capital structure (Modigliani and Miller, 1958), it is widely accepted that the capital structure plays a critical role in company valuation when realistic assumptions are used (Abor, 2005).

There are various prominent theories on the topic of capital structure. The Pecking Order Theory states that companies have a preference to raise debt before raising fresh equity since the costs of debt are lower (Myers, 1984). On the other hand, the Trade-Off Theory states that debt is good for a company’s capital structure up to an extent. The primary benefit of debt on the books of a company comes in the form of a tax shield since interest payments are made with pre-tax money. Secondly, debt can often be a cheaper alternative to equity. Often, the rate of return demanded by equity holders is higher than the annual interest rate paid on debt. In such cases, it is good to have a certain proportion of debt in the capital structure. Accordingly, the presence of debt in the capital structure can result in a higher valuation for the company (Leary and Roberts, 2010). However, as the proportion of debt rises in the capital structure, the costs and risks of financial distress increase. Therefore, a low debt capital structure can be perceived as an indicator that the company is a safer investment. Therefore, capital structure decisions can define the actual valuation of a company (Antwi et al., 2012). Additionally, the capital structure can have a major impact on the value of a firm by affecting both the cost of capital and future cash flows. If the debt is kept to a moderate level, this ensures that the financing costs for the company remain low. Hence, the cost of capital will be low. This, in turn, results in improved performance of the company in terms of net present value (NPV) of future cash flows. At the same time, if the company does not have too much debt, there will be slower outflow of cash in the form of interest payments. Hence, more earnings will be retained (Chinaemerem and Anthony, 2012). The value of a firm is directly related to the expected cash flows and inversely related to the cost of capital. Thus, a moderate level of debt in the total financing mix is often viewed as the optimal capital structure when the benefits of debt are utilised while not allowing for the risk of financial distress to go up significantly (Myers, 2001).

It is valid to note that the Modigliani and Miller (1958) theory states that the company value does not depend on the capital structure if all other external factors are constant. However, this theory is based on unrealistic assumptions such as the absence of taxes, agency costs, and bankruptcy costs. Financial distress can lead to legal and other bankruptcy costs, which can be a potential hurdle. Therefore, the lesser the amount of leverage on the books, the better it is for the firm value. However, if the company enjoys a rate of return on new investments in excess of the cost of debt, the new debt will improve return on equity (ROE) and value of the company. Nevertheless, it has been noted in empirical studies that firms with less debt tend to perform better when it comes to profitability (Jouida, 2018).

Additionally, there is another argument that the capital structure can have other forms of indirect bearing on a firm’s valuation. For example, the capital structure of a company is noted to have an effect on the agency costs and firm investment strategy. If the company uses external debt financing to make new investments, the top management will be more prudent in their strategic investments and capital expenditure as inability to repay debts will hurt both the shareholders and managers. At the same time, if bad investments are financed with equity, mostly shareholders will lose (O'Brien, 2003). A firm’s tax structure is also important when it comes to its overall valuation. The firms which focus on maximising the benefits of tax shields by raising debt often do not consider the risk involved with being highly leveraged. This, in turn, leads to a capital structure which is riskier. Such firms suffer in terms of their valuation, thereby implying that the capital structure can impact the value (Masulis, 1983). Additionally, being highly leveraged reduces the flexibility of the company and increases both the cost of issuing new debt and the cost of equity at the moment (King and Santor, 2008).

Conclusion

Thus, it can be concluded that the capital structure of a firm has a direct impact on its value. This happens by means of direct factors such as the cost of capital and future cash flows, as well as indirect factors such as strategy, decision making, agency costs and tax structure. Since debt is found to have both positive and negative features, it can be summarised that companies which manage to keep debt levels to a moderate level are more likely to have a better valuation and thus become more attractive to potential investors.`;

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
