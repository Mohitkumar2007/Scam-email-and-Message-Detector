import { Suspense, lazy, useCallback, useMemo, useState } from "react";
import { ShieldAlert, ShieldCheck, Mail, RefreshCcw } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Markdown from "react-markdown";

import { Sidebar } from "./components/Sidebar";
import { Topbar } from "./components/Topbar";
import { Tabs } from "./components/Tabs";
import { RedFlags } from "./components/RedFlags";
import { RiskMeter } from "./components/RiskMeter";
import { HistoryPanel } from "./components/HistoryPanel";
import { LoadingState } from "./components/LoadingState";
import { ErrorBanner } from "./components/ErrorBanner";
import { HighlightedText } from "./components/HighlightedText";
import { AnalysisActions } from "./components/AnalysisActions";
import { WarningBanner } from "./components/WarningBanner";

import { analyzeEmail, type AnalysisResult } from "./services/api";
import { useTheme } from "./hooks/useTheme";
import { useDebouncedCallback } from "./hooks/useDebouncedCallback";
import { useHistory } from "./hooks/useHistory";
import { formatPercent, riskColor } from "./utils/format";
import { getInfluentialTokens, getRiskHints } from "./utils/riskHints";

const RiskGauge = lazy(() =>
  import("./components/charts/RiskGauge").then((mod) => ({ default: mod.RiskGauge })),
);

const tabs = ["Overview", "Detailed Analysis", "Recommendations", "Raw JSON"];

export default function App() {
  const { theme, setTheme } = useTheme();
  const { history, addItem, clear } = useHistory();
  const [section, setSection] = useState("analyze");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [activeTab, setActiveTab] = useState(tabs[0]);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAnalyze = useCallback(async () => {
    if (!body.trim()) {
      setError("Please provide email content.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await analyzeEmail({ subject, body });
      setResult(data);
      addItem({ subject, body, result: data });
    } catch (err: any) {
      const message = err?.message?.includes("Failed to fetch")
        ? "Network error. Is the backend running?"
        : err?.message || "Unexpected error.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [subject, body, addItem]);

  const debouncedAnalyze = useDebouncedCallback(handleAnalyze, 350);

  const handleHistorySelect = (item: any) => {
    setSubject(item.subject);
    setBody(item.body);
    setResult(item.result);
    setActiveTab("Overview");
    setSection("analyze");
  };

  const probability = result?.probability ?? 0;
  const isBorderline = probability >= 0.35 && probability <= 0.55;
  const contextHints = useMemo(() => getRiskHints(body), [body]);
  const influentialTokens = useMemo(() => getInfluentialTokens(body), [body]);

  const riskIcon = useMemo(() => {
    if (!result) return null;
    if (result.riskLevel === "High") return <ShieldAlert className="w-5 h-5 text-red-300" />;
    if (result.riskLevel === "Medium") return <ShieldAlert className="w-5 h-5 text-amber-300" />;
    return <ShieldCheck className="w-5 h-5 text-emerald-300" />;
  }, [result]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex relative overflow-hidden">
      <div className="absolute -top-20 -left-20 w-72 h-72 bg-cyan-500/20 blur-[120px] rounded-full" />
      <div className="absolute top-40 -right-16 w-72 h-72 bg-blue-500/20 blur-[120px] rounded-full" />
      <Sidebar onNav={setSection} active={section} />

      <div className="flex-1 flex flex-col">
        <Topbar
          theme={theme}
          onToggleTheme={() => setTheme(theme === "dark" ? "light" : "dark")}
        />

        <main className="p-6 lg:p-8 grid lg:grid-cols-[2fr,1fr] gap-6">
          <section className="space-y-6">
            <div className="glass-strong rounded-3xl p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Threat Analysis</p>
                  <h1 className="text-2xl font-semibold text-slate-100 mt-2">Email Intelligence Scan</h1>
                  <p className="text-sm text-slate-400 mt-2 max-w-xl">
                    Paste the full message to run phishing detection and behavioral risk scoring.
                  </p>
                </div>
                <div className="hidden md:flex items-center gap-3 text-sm text-slate-400">
                  <Mail className="w-5 h-5 text-cyan-300" />
                  <span>Secure pipeline</span>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4 mt-6">
                <div>
                  <label className="text-xs uppercase tracking-[0.2em] text-slate-500">Subject</label>
                  <input
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Urgent: Your account will be suspended"
                    className="mt-2 w-full bg-slate-900/60 border border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-500/60"
                  />
                </div>
                <div>
                  <label className="text-xs uppercase tracking-[0.2em] text-slate-500">Actions</label>
                  <div className="mt-2 flex gap-3">
                    <button
                      onClick={() => debouncedAnalyze()}
                      disabled={loading}
                      className="px-5 py-3 rounded-xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-200 text-sm font-medium hover:bg-cyan-500/30 transition"
                    >
                      {loading ? "Analyzing..." : "Analyze"}
                    </button>
                    <button
                      onClick={() => {
                        setSubject("");
                        setBody("");
                        setResult(null);
                        setError(null);
                      }}
                      className="px-5 py-3 rounded-xl bg-slate-900/60 border border-slate-700 text-slate-300 text-sm hover:bg-slate-900/80 transition"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <label className="text-xs uppercase tracking-[0.2em] text-slate-500">Email Body</label>
                <textarea
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Paste the full email body here..."
                  rows={10}
                  className="mt-2 w-full bg-slate-900/60 border border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-500/60 font-mono"
                />
              </div>
            </div>

            {error && <ErrorBanner message={error} onRetry={() => debouncedAnalyze()} />}

            {loading && <LoadingState />}

            {!loading && result && (
              <div className="glass rounded-3xl p-6 space-y-6">
                <div className={`border rounded-2xl p-5 ${riskColor(result.riskLevel)}`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em]">Risk Level</p>
                      <h2 className="text-2xl font-semibold">{result.riskLevel}</h2>
                      <p className="text-sm mt-2 text-slate-200">{result.summary}</p>
                      {isBorderline && (
                        <span className="inline-flex mt-3 items-center gap-2 text-xs px-3 py-1 rounded-full bg-amber-500/20 text-amber-200 border border-amber-500/40">
                          Borderline confidence (35–55%)
                        </span>
                      )}
                    </div>
                    <div className="flex flex-col items-center gap-3">
                      {riskIcon}
                      <span className="text-xs uppercase tracking-[0.2em]">
                        Confidence {formatPercent(probability)}
                      </span>
                    </div>
                  </div>
                  <div className="mt-4">
                    <RiskMeter value={probability} />
                  </div>
                </div>

                <WarningBanner level={result.riskLevel} />

                {contextHints.length > 0 && (
                  <div className="glass rounded-2xl p-4">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Context Risk Hints</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {contextHints.map((hint) => (
                        <span
                          key={hint}
                          className="px-3 py-1 rounded-full text-xs font-medium bg-slate-800/70 border border-slate-700 text-slate-200"
                        >
                          {hint}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid md:grid-cols-[1.2fr,1fr] gap-6">
                  <div className="glass rounded-2xl p-5">
                    <h3 className="text-sm uppercase tracking-[0.2em] text-slate-400">Red Flags</h3>
                    <div className="mt-3">
                      <RedFlags flags={result.redFlags} />
                    </div>
                    <div className="mt-6">
                      <h4 className="text-xs uppercase tracking-[0.2em] text-slate-500">Highlighted Body</h4>
                      <div className="mt-3 glass rounded-xl p-4">
                        <HighlightedText text={body} terms={result.redFlags} />
                      </div>
                    </div>
                  </div>
                  <div className="glass rounded-2xl p-5">
                    <h3 className="text-sm uppercase tracking-[0.2em] text-slate-400">Probability Gauge</h3>
                    <Suspense fallback={<div className="text-sm text-slate-400">Loading chart...</div>}>
                      <RiskGauge value={probability} />
                    </Suspense>
                    <div className="mt-6">
                      <AnalysisActions summary={result.summary} />
                    </div>
                  </div>
                </div>

                <Tabs tabs={tabs} active={activeTab} onChange={setActiveTab} />
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="glass rounded-2xl p-6"
                  >
                    {activeTab === "Overview" && (
                      <div className="space-y-4">
                        <p className="text-sm text-slate-300">{result.summary}</p>
                        <div className="flex items-center gap-3 text-xs text-slate-400">
                          <span>Model Label: {result.label}</span>
                          <span>Probability: {formatPercent(probability)}</span>
                        </div>
                        {influentialTokens.length > 0 && (
                          <div>
                            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Likely Influential Tokens</p>
                            <div className="mt-2 flex flex-wrap gap-2">
                              {influentialTokens.map((token) => (
                                <span
                                  key={token}
                                  className="px-2.5 py-1 rounded-full text-xs bg-cyan-500/10 text-cyan-200 border border-cyan-500/30"
                                >
                                  {token}
                                </span>
                              ))}
                            </div>
                            <p className="text-xs text-slate-500 mt-2">
                              Heuristic explanation based on common phishing indicators (not model attribution).
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                    {activeTab === "Detailed Analysis" && (
                      <div className="prose prose-invert max-w-none">
                        <Markdown>{result.detailedAnalysis}</Markdown>
                      </div>
                    )}
                    {activeTab === "Recommendations" && (
                      <ul className="space-y-3 text-sm text-slate-300">
                        {result.recommendations.map((rec) => (
                          <li key={rec} className="flex items-start gap-2">
                            <span className="mt-1 w-2 h-2 rounded-full bg-cyan-400" />
                            <span>{rec}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {activeTab === "Raw JSON" && (
                      <pre className="text-xs text-slate-300 glass rounded-xl p-4 overflow-auto">
                        {JSON.stringify(result, null, 2)}
                      </pre>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            )}
          </section>

          <section className="space-y-6">
            <HistoryPanel items={history} onSelect={handleHistorySelect} onClear={clear} />

            <div className="glass rounded-2xl p-5 space-y-3">
              <h3 className="text-sm uppercase tracking-[0.2em] text-slate-400">Quick Actions</h3>
              <button
                onClick={() => debouncedAnalyze()}
                className="w-full px-4 py-3 rounded-xl bg-slate-900/70 border border-slate-700 text-slate-200 text-sm flex items-center justify-center gap-2 hover:bg-slate-900/90 transition"
              >
                <RefreshCcw className="w-4 h-4" />
                Re-run Analysis
              </button>
            </div>
          </section>
        </main>
        <footer className="px-6 pb-8 text-center text-sm text-slate-400">
          <a href="https://github.com/mohitkumar2007" target="_blank" rel="noreferrer">
            Made By{" "}
            <span className="font-semibold text-blue-400 underline underline-offset-4">
              Mohit Kumar A
            </span>
          </a>
        </footer>
      </div>
    </div>
  );
}
