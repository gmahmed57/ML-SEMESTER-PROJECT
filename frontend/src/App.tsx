import "./styles/tokens.css";
import React, { useEffect, useRef, useState } from "react";
import {
  Activity, ArrowRight, BookOpen, Check, ChevronDown, CircleHelp, Clock3,
  FileText, FileUp, History, Info, LayoutDashboard, LoaderCircle, RotateCcw,
  Sparkles, Trash2, Upload, X
} from "lucide-react";
import { analyzeText, clearHistory, extractTextFromFile, fetchHistory } from "./api/client";
import { AgentComparisonCard } from "./components/AgentComparisonCard";
import { AnalyzingOverlay } from "./components/AnalyzingOverlay";
import { HighlightedDocument } from "./components/HighlightedDocument";
import { MetricsDashboard } from "./components/MetricsDashboard";
import type { AnalyzeResponse, HistoryItem } from "./types/api";

type Page = "editor" | "history" | "benchmarks" | "about";
const SAMPLE = "I tried fixing the leaky kitchen tap myself on Saturday morning. Mostly, that meant soaking my shirt twice before I realized the washer had split down the middle. The hardware store was packed, so I waited behind someone buying forty pounds of grass seed. By noon the drip had finally stopped, though I still do not trust my own plumbing work.";

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function verdictCopy(data: AnalyzeResponse): { title: string; detail: string; tone: string } {
  if (data.verdict === "uncertain") return { title: "Not enough evidence", detail: data.uncertain_reason || "The text does not contain enough clear signals for a reliable result.", tone: "neutral" };
  if (data.verdict === "ai_generated") return { title: "More AI-like patterns found", detail: "The writing patterns lean toward AI-generated text. This is an estimate, not proof.", tone: "orange" };
  return { title: "More human-like patterns found", detail: "The writing patterns lean toward human-written text. This is an estimate, not proof.", tone: "green" };
}

export function App(): React.JSX.Element {
  const [page, setPage] = useState<Page>("editor");
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("");
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const chars = text.length;
  const ready = text.trim().length > 0 && !loading;

  useEffect(() => {
    if (page !== "history") return;
    setHistoryLoading(true);
    setHistoryError("");
    fetchHistory().then(setHistory).catch((e: unknown) => setHistoryError(e instanceof Error ? e.message : "Could not load history.")).finally(() => setHistoryLoading(false));
  }, [page]);

  const runAnalysis = async (content: string) => {
    if (!content.trim()) return;
    setError("");
    setLoading(true);
    try {
      const data = await analyzeText(content, true);
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "We could not analyze this text. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleFile = async (file: File) => {
    setError("");
    setLoading(true);
    try {
      const extracted = await extractTextFromFile(file);
      setFileName(extracted.filename || file.name);
      setText(extracted.text);
      const data = await analyzeText(extracted.text, true);
      setResult(data);
      setPage("editor");
    } catch (e) {
      setError(e instanceof Error ? e.message : "We could not read this document. Try a TXT, MD, PDF, or DOCX file.");
    } finally {
      setLoading(false);
    }
  };

  const clearEditor = () => { setText(""); setFileName(""); setResult(null); setError(""); };
  const resultCopy = result ? verdictCopy(result) : null;
  const score = result?.percent_ai;

  return (
    <div className="app">
      <aside className="sidebar">
        <a className="brand" href="#" onClick={(e) => { e.preventDefault(); setPage("editor"); }}>
          <img src="/logo.png" alt="" />
          <span>Textora</span>
        </a>
        <div className="side-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          <button className={page === "editor" ? "active" : ""} onClick={() => setPage("editor")}><FileText size={18}/> <span>AI detector</span></button>
          <button className={page === "history" ? "active" : ""} onClick={() => setPage("history")}><History size={18}/> <span>History</span></button>
          <div className="side-divider"/>
          <div className="side-label">LEARN</div>
          <button className={page === "benchmarks" ? "active" : ""} onClick={() => setPage("benchmarks")}><Activity size={18}/> <span>Model results</span></button>
          <button className={page === "about" ? "active" : ""} onClick={() => setPage("about")}><CircleHelp size={18}/> <span>How it works</span></button>
        </nav>
        <div className="sidebar-bottom">
          <div className="privacy-note"><Info size={16}/><p>Your text is checked by our own detection models. Results are estimates, not proof.</p></div>
          <div className="sidebar-version">Textora <span>·</span> AI text analysis</div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><span className="crumb-slash">/</span><strong>{page === "editor" ? "AI detector" : page === "history" ? "History" : page === "benchmarks" ? "Model results" : "How it works"}</strong></div>
          <div className="topbar-right"><span className="system-status"><i/> Detection system</span></div>
        </header>

        {page === "editor" && <main className="content">
          <div className="page-heading">
            <div><div className="eyebrow">TEXT ANALYSIS</div><h1>Check your text</h1><p>Paste your writing or upload a document to see what patterns our models find.</p></div>
            <button className="quiet-button" onClick={() => { setText(SAMPLE); setFileName(""); setResult(null); setError(""); }}><BookOpen size={16}/> Try sample text</button>
          </div>

          {error && <div className="error-banner" role="alert"><Info size={17}/><span>{error}</span><button onClick={() => setError("")} aria-label="Dismiss error"><X size={16}/></button></div>}

          <div className="workspace-grid">
            <section className="editor-panel">
              <div className="panel-top"><div><h2>Your text</h2><p>Paste text or add a document</p></div><button className="icon-button" onClick={clearEditor} disabled={!text} title="Clear text"><Trash2 size={17}/></button></div>
              <div className="editor-tabs"><span className="tab-current"><FileText size={15}/> Write or paste</span><button onClick={() => fileInput.current?.click()}><Upload size={15}/> Upload file</button><input ref={fileInput} type="file" accept=".txt,.md,.pdf,.docx,.doc" hidden onChange={(e) => { const file = e.target.files?.[0]; if (file) void handleFile(file); e.currentTarget.value = ""; }}/></div>
              {fileName && <div className="file-chip"><FileText size={14}/>{fileName}<button onClick={() => setFileName("")} aria-label="Remove file name"><X size={13}/></button></div>}
              <div className={`textarea-wrap ${dragging ? "dragging" : ""}`} onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(e) => { e.preventDefault(); setDragging(false); const file = e.dataTransfer.files?.[0]; if (file) void handleFile(file); }}>
                <textarea value={text} onChange={(e) => { setText(e.target.value); setResult(null); setError(""); }} placeholder="Start typing or paste your text here…\n\nFor a more useful result, use a complete passage rather than a single sentence." aria-label="Text to check"/>
                {dragging && <div className="drop-overlay"><Upload size={24}/><strong>Drop your document here</strong></div>}
              </div>
              <div className="editor-footer"><span>{words.toLocaleString()} words <span className="dot-separator">·</span> {chars.toLocaleString()} / 150,000 characters</span><span className={words > 0 && words < 40 ? "word-warning" : ""}>{words > 0 && words < 40 ? `${40 - words} more words recommended` : "TXT, MD, PDF, DOCX"}</span></div>
              <button className="analyze-button" disabled={!ready} onClick={() => void runAnalysis(text)}>{loading ? <><LoaderCircle className="spin" size={17}/> Checking text…</> : <>Check text <ArrowRight size={17}/></>}</button>
              <p className="editor-hint">Texts under 40 words may not provide enough information for a useful result.</p>
            </section>

            <section className="result-panel">
              {loading ? <div className="loading-result"><AnalyzingOverlay/></div> : result && resultCopy ? <div className="result-card">
                <div className="result-head"><div><div className="eyebrow">YOUR RESULT</div><h2>Analysis summary</h2></div><span className="result-time"><Clock3 size={14}/>{(result.total_latency_ms / 1000).toFixed(1)}s</span></div>
                <div className={`verdict-block ${resultCopy.tone}`}><div className="verdict-mark">{result.verdict === "uncertain" ? <Info size={22}/> : result.verdict === "ai_generated" ? <Activity size={22}/> : <Check size={22}/>}</div><div><h3>{resultCopy.title}</h3><p>{resultCopy.detail}</p></div></div>
                <div className="score-area"><div className="score-copy"><span>AI-like patterns</span><strong>{score == null || result.verdict === "uncertain" ? "—" : `${Math.round(score)}%`}</strong><small>{score == null || result.verdict === "uncertain" ? "No reliable score for this text" : "Estimated share of AI-like signals"}</small></div><div className="score-track"><div style={{width: score == null || result.verdict === "uncertain" ? "0%" : `${Math.max(0,Math.min(100,score))}%`}}/></div><div className="score-labels"><span>More human-like</span><span>More AI-like</span></div></div>
                <div className="result-facts"><div><span>Words checked</span><strong>{result.n_words.toLocaleString()}</strong></div><div><span>Model agreement</span><strong>{result.agreement_status === "agree" ? "Both models agree" : result.agreement_status === "disagree" ? "Models differ" : result.agreement_status === "partial" ? "Partial agreement" : "Not available"}</strong></div></div>
                {result.warnings.length > 0 && <div className="warning-list">{result.warnings.map((warning, i) => <p key={i}><Info size={14}/>{warning}</p>)}</div>}
                <p className="disclaimer">AI detectors can make mistakes. Do not use this result alone to judge who wrote a text.</p>
              </div> : <div className="empty-result"><div className="empty-icon"><Sparkles size={23}/></div><h2>Your result will appear here</h2><p>Once you check your text, you’ll see a clear summary and a closer look at the writing patterns.</p><div className="empty-divider"/><div className="empty-point"><Check size={15}/> A clear, easy-to-read result</div><div className="empty-point"><Check size={15}/> Sentence-by-sentence highlights</div><div className="empty-point"><Check size={15}/> A breakdown of the two models</div></div>}
            </section>
          </div>

          {result && !loading && <div className="details-section"><div className="section-heading"><div><div className="eyebrow">MORE DETAIL</div><h2>Inside your text</h2><p>Explore which sentences showed different writing patterns.</p></div></div><HighlightedDocument sentences={result.sentences}/><div className="model-breakdown"><div className="section-heading"><div><h2>How the models read your text</h2><p>Two different checks help build the final result.</p></div></div><AgentComparisonCard data={result}/></div></div>}
        </main>}

        {page === "history" && <main className="content narrow-content"><div className="page-heading"><div><div className="eyebrow">YOUR WORK</div><h1>Recent checks</h1><p>Documents you have checked before, saved for quick reference.</p></div><button className="quiet-button" onClick={() => { setHistoryLoading(true); clearHistory().then(() => setHistory([])).catch(() => setHistoryError("Could not clear history.")).finally(() => setHistoryLoading(false)); }} disabled={!history.length || historyLoading}><Trash2 size={16}/> Clear history</button></div>
          {historyError && <div className="error-banner" role="alert">{historyError}</div>}
          {historyLoading ? <div className="history-empty"><LoaderCircle className="spin" size={22}/><p>Loading your history…</p></div> : history.length ? <div className="history-list">{history.map((item) => <article className="history-row" key={item.request_id}><div className="history-file-icon"><FileText size={19}/></div><div className="history-main"><strong>{item.preview || "Untitled text"}</strong><span>{item.n_words.toLocaleString()} words <span className="dot-separator">·</span> {formatDate(item.created_at_utc)}</span></div><div className="history-result"><strong>{item.verdict === "uncertain" ? "Not enough evidence" : item.verdict === "ai_generated" ? "More AI-like" : "More human-like"}</strong><span>{item.percent_ai == null ? "No score" : `${Math.round(item.percent_ai)}% AI-like`}</span></div></article>)}</div> : <div className="history-empty"><History size={25}/><h2>No checks yet</h2><p>Your saved analyses will show up here.</p><button className="analyze-button compact" onClick={() => setPage("editor")}>Check some text <ArrowRight size={16}/></button></div>}
        </main>}

        {page === "benchmarks" && <main className="content narrow-content"><div className="page-heading"><div><div className="eyebrow">MODEL QUALITY</div><h1>How the models perform</h1><p>See how the detector was tested and how its results compare across datasets.</p></div></div><div className="benchmark-intro"><Info size={17}/><p>These results come from held-out test data. They describe model performance on those datasets and do not guarantee a correct result for every document.</p></div><MetricsDashboard/></main>}

        {page === "about" && <main className="content narrow-content"><div className="page-heading"><div><div className="eyebrow">ABOUT TEXTORA</div><h1>How it works</h1><p>A simple look at how your text is checked.</p></div></div><div className="how-grid"><article className="how-card"><span>01</span><h2>Writing style</h2><p>The first model looks at things like sentence length, punctuation, and how varied the writing feels.</p></article><article className="how-card"><span>02</span><h2>Word patterns</h2><p>The second model checks how words and groups of characters are used throughout the text.</p></article><article className="how-card"><span>03</span><h2>One shared result</h2><p>The system compares both model outputs and combines them. If the evidence is weak or the models disagree, the result can be marked uncertain.</p></article></div><div className="responsible-card"><Info size={19}/><div><h2>Use results with care</h2><p>No AI detector can reliably prove who wrote a piece of text. Writing style varies, and human writing can sometimes look AI-like. Use this tool as one source of information, not as a final decision.</p></div></div></main>}
      </div>
    </div>
  );
}

export default App;
