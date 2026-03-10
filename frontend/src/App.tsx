import { useCallback, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import Markdown from "react-markdown";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Clock3,
  MoonStar,
  Shield,
  Sparkles,
  SunMedium,
  Zap,
} from "lucide-react";

import { AnalyzeButton } from "./components/AnalyzeButton";
import { AnalysisActions } from "./components/AnalysisActions";
import { GlassCard } from "./components/GlassCard";
import { HighlightedText } from "./components/HighlightedText";
import { HistoryPanel } from "./components/HistoryPanel";
import { LoadingState } from "./components/LoadingState";
import { RiskMeter } from "./components/RiskMeter";
import { StatusBadge } from "./components/StatusBadge";
import { Tabs } from "./components/Tabs";
import { useDebouncedCallback } from "./hooks/useDebouncedCallback";
import { useHistory } from "./hooks/useHistory";
import { useTheme } from "./hooks/useTheme";
import { analyzeEmail, type AnalysisResult } from "./services/api";
import { formatPercent } from "./utils/format";
import { getInfluentialTokens, getRiskHints } from "./utils/riskHints";

const tabs = ["Overview", "Threat signals", "Recommendations", "Raw JSON"];

function MetricTile({
  label,
  value,
  hint,
  tone = "neutral",
}: {
  label: string;
  value: string;
  hint: string;
  tone?: "neutral" | "danger" | "safe";
}) {
  const toneClass =
    tone === "danger"
      ? "tone-danger"
      : tone === "safe"
        ? "tone-safe"
        : "surface-soft text-strong";

  return (
    <div className={`rounded-2xl border p-4 ${toneClass}`}>
      <p className="text-faint text-[11px] uppercase tracking-[0.28em]">{label}</p>
      <p className="mt-3 text-2xl font-semibold">{value}</p>
      <p className="text-muted mt-2 text-sm">{hint}</p>
    </div>
  );
}

function EmptyResults() {
  return (
    <GlassCard className="min-h-[680px] overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(14,165,233,0.22),transparent_42%),linear-gradient(180deg,rgba(255,255,255,0.03),transparent)]" />
      <div className="relative flex h-full flex-col justify-between gap-8 p-8">
        <div>
          <div className="tone-brand inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium">
            <Sparkles className="h-3.5 w-3.5" />
            AI analysis workspace
          </div>
          <h2 className="text-strong mt-6 max-w-md text-3xl font-semibold tracking-tight">
            Threat scoring, social-engineering cues, and remediation guidance in one panel.
          </h2>
          <p className="text-soft mt-3 max-w-lg text-sm leading-6">
            Submit an email on the left to generate a security-grade risk review with highlighted
            suspicious language and recommended next steps.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <MetricTile label="Signal coverage" value="24+" hint="Urgency, spoofing, credential and payment patterns." />
          <MetricTile label="Response speed" value="< 2s" hint="Fast scoring pipeline for analyst workflows." />
          <MetricTile label="Output" value="Actionable" hint="Summary, badge, score meter, and recommendations." />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {[
            "Risk badge updates as probability changes",
            "Suspicious words highlighted directly in the email body",
            "Dark mode with glassmorphism and motion-driven transitions",
            "Reusable UI components for future product scaling",
          ].map((item) => (
            <div
              key={item}
              className="surface-soft rounded-2xl px-4 py-4 text-sm text-[var(--text-soft)]"
            >
              <div className="flex items-start gap-3">
                <div className="tone-brand mt-0.5 rounded-full p-1.5">
                  <ChevronRight className="h-3.5 w-3.5" />
                </div>
                <span>{item}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </GlassCard>
  );
}

export default function App() {
  const { theme, setTheme } = useTheme();
  const { history, addItem, clear } = useHistory();
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [activeTab, setActiveTab] = useState(tabs[0]);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAnalyze = useCallback(async () => {
    if (!body.trim()) {
      setError("Paste the suspicious email body before running analysis.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await analyzeEmail({ subject, body });
      setResult(data);
      addItem({ subject, body, result: data });
      setActiveTab("Overview");
    } catch (err: any) {
      const message = err?.message?.includes("Failed to fetch")
        ? "Network error. Start the backend API and try again."
        : err?.message || "Unexpected analysis error.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [addItem, body, subject]);

  const debouncedAnalyze = useDebouncedCallback(handleAnalyze, 250);

  const handleHistorySelect = useCallback((item: any) => {
    setSubject(item.subject);
    setBody(item.body);
    setResult(item.result);
    setActiveTab("Overview");
    setError(null);
  }, []);

  const probability = result?.probability ?? 0;
  const score = `${Math.round(probability * 100)}/100`;
  const contextHints = useMemo(() => getRiskHints(body), [body]);
  const influentialTokens = useMemo(() => getInfluentialTokens(body), [body]);
  const suspiciousTerms = useMemo(
    () => Array.from(new Set([...(result?.redFlags ?? []), ...influentialTokens])),
    [influentialTokens, result?.redFlags],
  );

  const detectionLabel =
    result?.riskLevel === "High"
      ? "Immediate threat"
      : result?.riskLevel === "Medium"
        ? "Needs review"
        : result?.riskLevel === "Low"
          ? "Appears safer"
          : "Awaiting scan";

  return (
    <div className="relative min-h-screen overflow-hidden bg-[var(--app-bg)] text-[var(--app-fg)]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(14,165,233,0.16),transparent_28%),radial-gradient(circle_at_top_right,_rgba(59,130,246,0.16),transparent_30%),radial-gradient(circle_at_bottom,_rgba(244,63,94,0.08),transparent_35%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[linear-gradient(180deg,rgba(8,145,178,0.16),transparent)]" />

      <div className="relative mx-auto flex min-h-screen w-full max-w-[1600px] flex-col px-4 py-4 sm:px-6 lg:px-8">
        <motion.header
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="header-surface overflow-hidden rounded-[32px]"
        >
          <div className="grid gap-8 px-6 py-7 lg:grid-cols-[1.25fr,0.75fr] lg:px-8">
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <div className="inline-flex items-center gap-3">
                  <div className="header-orb flex h-12 w-12 items-center justify-center rounded-2xl">
                    <Shield className="h-6 w-6 text-[var(--brand-soft-fg)]" />
                  </div>
                  <div>
                    <p className="text-xs font-medium uppercase tracking-[0.32em] text-[var(--brand-soft-fg)]">
                      PhishGuard
                    </p>
                    <p className="text-soft text-sm">Email threat triage console</p>
                  </div>
                </div>

                <button
                  onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                  className="surface-soft surface-soft-hover text-strong inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-sm"
                >
                  {theme === "dark" ? (
                    <SunMedium className="h-4 w-4 text-amber-200" />
                  ) : (
                    <MoonStar className="text-soft h-4 w-4" />
                  )}
                  {theme === "dark" ? "Light mode" : "Dark mode"}
                </button>
              </div>

              <div>
                <p className="tone-brand inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium uppercase tracking-[0.24em]">
                  <Zap className="h-3.5 w-3.5" />
                  Security AI workspace
                </p>
                <h1 className="text-strong mt-5 max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl">
                  Analyze suspicious emails with a product-grade phishing review experience.
                </h1>
                <p className="text-soft mt-4 max-w-2xl text-sm leading-6 sm:text-base">
                  A focused SaaS interface for triaging risky messages, surfacing social engineering
                  markers, and turning model output into clear operator decisions.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
              <MetricTile label="Mode" value="Live scan" hint="Analyzes subject and body together." />
              <MetricTile
                label="Theme"
                value={theme === "dark" ? "Dark" : "Light"}
                hint="Persistent local preference for analyst comfort."
              />
              <MetricTile
                label="Detection"
                value={result ? result.riskLevel : "Idle"}
                hint={result ? result.summary : "Waiting for an email to inspect."}
                tone={result?.riskLevel === "High" ? "danger" : result?.riskLevel === "Low" ? "safe" : "neutral"}
              />
            </div>
          </div>
        </motion.header>

        <main className="mt-6 grid flex-1 gap-6 lg:grid-cols-[minmax(0,1.02fr)_minmax(420px,0.98fr)]">
          <div className="space-y-6">
            <GlassCard className="p-6 sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-muted text-xs font-medium uppercase tracking-[0.28em]">
                    Email input
                  </p>
                  <h2 className="text-strong mt-2 text-2xl font-semibold tracking-tight">
                    Submit content for phishing analysis
                  </h2>
                  <p className="text-muted mt-2 max-w-xl text-sm leading-6">
                    Paste the full email so PhishGuard can score risk, flag suspicious language, and
                    suggest remediation steps.
                  </p>
                </div>

                <div className="tone-safe inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Secure analysis session
                </div>
              </div>

              <div className="mt-8 space-y-5">
                <div className="space-y-2">
                  <label className="text-muted text-xs font-medium uppercase tracking-[0.24em]">
                    Email subject
                  </label>
                  <input
                    value={subject}
                    onChange={(event) => setSubject(event.target.value)}
                    placeholder="Urgent: Verify your payroll account today"
                    className="input-surface h-13 w-full rounded-2xl px-4 text-sm outline-none transition focus:border-cyan-400/50"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <label className="text-muted text-xs font-medium uppercase tracking-[0.24em]">
                      Email body
                    </label>
                    <span className="text-faint text-xs">{body.length} characters</span>
                  </div>
                  <textarea
                    value={body}
                    onChange={(event) => setBody(event.target.value)}
                    placeholder="Paste the suspicious email body here..."
                    rows={16}
                    className="input-surface min-h-[340px] w-full rounded-[24px] px-4 py-4 text-sm leading-6 outline-none transition focus:border-cyan-400/50"
                  />
                </div>

                <div className="flex flex-wrap gap-3">
                  <AnalyzeButton loading={loading} onClick={() => debouncedAnalyze()} />
                  <button
                    onClick={() => {
                      setSubject("");
                      setBody("");
                      setResult(null);
                      setError(null);
                    }}
                    className="surface-soft surface-soft-hover text-soft inline-flex h-12 items-center justify-center rounded-2xl px-5 text-sm font-medium"
                  >
                    Reset form
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    "Urgency and pressure detection",
                    "Credential and payment request signals",
                    "Readable analyst-ready output",
                  ].map((item) => (
                    <div
                      key={item}
                      className="surface-soft rounded-2xl px-4 py-3 text-sm text-[var(--text-soft)]"
                    >
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            </GlassCard>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="tone-danger rounded-2xl px-4 py-4 text-sm"
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 h-4 w-4" />
                  <span>{error}</span>
                </div>
              </motion.div>
            )}

            <HistoryPanel items={history} onSelect={handleHistorySelect} onClear={clear} />
          </div>

          <div className="space-y-6">
            <AnimatePresence mode="wait">
              {loading ? (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -16 }}
                >
                  <LoadingState />
                </motion.div>
              ) : result ? (
                <motion.div
                  key="results"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -16 }}
                  className="space-y-6"
                >
                  <GlassCard className="p-6 sm:p-7">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="text-muted text-xs font-medium uppercase tracking-[0.28em]">
                          AI analysis results
                        </p>
                        <h2 className="text-strong mt-2 text-2xl font-semibold tracking-tight">
                          {detectionLabel}
                        </h2>
                        <p className="text-soft mt-3 max-w-xl text-sm leading-6">
                          {result.summary}
                        </p>
                      </div>
                      <StatusBadge level={result.riskLevel} />
                    </div>

                    <div className="mt-6 grid gap-4 xl:grid-cols-[1.1fr,0.9fr]">
                      <div className="surface-soft rounded-[28px] p-5">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="text-muted text-xs font-medium uppercase tracking-[0.24em]">
                              Risk score meter
                            </p>
                            <p className="text-strong mt-2 text-4xl font-semibold">{score}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-faint text-xs uppercase tracking-[0.24em]">
                              Probability
                            </p>
                            <p className="mt-2 text-xl font-semibold text-[var(--brand-soft-fg)]">
                              {formatPercent(probability)}
                            </p>
                          </div>
                        </div>

                        <div className="mt-6">
                          <RiskMeter value={probability} />
                        </div>

                        <div className="mt-5 grid gap-3 sm:grid-cols-3">
                          <MetricTile
                            label="Model label"
                            value={result.label}
                            hint="Direct backend classifier output."
                          />
                          <MetricTile
                            label="Threat flags"
                            value={String(result.redFlags.length)}
                            hint="Suspicious indicators extracted."
                            tone={result.redFlags.length > 0 ? "danger" : "safe"}
                          />
                          <MetricTile
                            label="Analyst status"
                            value={result.riskLevel}
                            hint="Recommended triage level."
                            tone={result.riskLevel === "High" ? "danger" : result.riskLevel === "Low" ? "safe" : "neutral"}
                          />
                        </div>
                      </div>

                      <div className="surface-soft rounded-[28px] p-5">
                        <p className="text-muted text-xs font-medium uppercase tracking-[0.24em]">
                          Suspicious terms
                        </p>
                        <div className="mt-4 flex flex-wrap gap-2">
                          {suspiciousTerms.length > 0 ? (
                            suspiciousTerms.map((term) => (
                              <span
                                key={term}
                                className="tone-warn rounded-full px-3 py-1 text-xs font-medium"
                              >
                                {term}
                              </span>
                            ))
                          ) : (
                            <span className="text-faint text-sm">
                              No prominent suspicious terms surfaced.
                            </span>
                          )}
                        </div>

                        <div className="surface-inset mt-6 rounded-2xl p-4">
                          <p className="text-faint text-xs font-medium uppercase tracking-[0.24em]">
                            Inspection notes
                          </p>
                          <div className="mt-4 space-y-3">
                            {[
                              `${result.redFlags.length || 0} explicit phishing indicators detected`,
                              `${contextHints.length || 0} contextual risk hints extracted from the message`,
                              `${result.recommendations.length || 0} remediation steps prepared for the analyst`,
                            ].map((item) => (
                              <div key={item} className="text-soft flex items-start gap-3 text-sm">
                                <div className="tone-brand mt-0.5 rounded-full p-1">
                                  <ArrowRight className="h-3 w-3" />
                                </div>
                                <span>{item}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </GlassCard>

                  <GlassCard className="p-5">
                    <Tabs tabs={tabs} active={activeTab} onChange={setActiveTab} />

                    <AnimatePresence mode="wait">
                      <motion.div
                        key={activeTab}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="mt-5"
                      >
                        {activeTab === "Overview" && (
                          <div className="space-y-5">
                            <div className="surface-soft rounded-[24px] p-5">
                              <p className="text-faint text-xs font-medium uppercase tracking-[0.24em]">
                                Highlighted suspicious words
                              </p>
                              <div className="mt-4">
                                <HighlightedText text={body} terms={suspiciousTerms} />
                              </div>
                            </div>

                            <div className="grid gap-4 md:grid-cols-2">
                              <div className="surface-soft rounded-[24px] p-5">
                                <p className="text-faint text-xs font-medium uppercase tracking-[0.24em]">
                                  Context hints
                                </p>
                                <div className="mt-4 flex flex-wrap gap-2">
                                  {contextHints.length > 0 ? (
                                    contextHints.map((hint) => (
                                      <span
                                        key={hint}
                                        className="tone-brand rounded-full px-3 py-1 text-xs font-medium"
                                      >
                                        {hint}
                                      </span>
                                    ))
                                  ) : (
                                    <span className="text-faint text-sm">
                                      No contextual hints matched the heuristics.
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="surface-soft rounded-[24px] p-5">
                                <p className="text-faint text-xs font-medium uppercase tracking-[0.24em]">
                                  Response actions
                                </p>
                                <div className="mt-4">
                                  <AnalysisActions summary={result.summary} />
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {activeTab === "Threat signals" && (
                          <div className="grid gap-4 lg:grid-cols-[0.9fr,1.1fr]">
                            <div className="surface-soft rounded-[24px] p-5">
                              <p className="text-faint text-xs font-medium uppercase tracking-[0.24em]">
                                Red flags
                              </p>
                              <div className="mt-4 space-y-3">
                                {result.redFlags.length > 0 ? (
                                  result.redFlags.map((flag) => (
                                    <div
                                      key={flag}
                                      className="tone-warn flex items-start gap-3 rounded-2xl px-4 py-3 text-sm"
                                    >
                                      <AlertTriangle className="mt-0.5 h-4 w-4" />
                                      <span>{flag}</span>
                                    </div>
                                  ))
                                ) : (
                                  <p className="text-faint text-sm">
                                    No explicit red flags were emitted by the backend.
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="surface-soft rounded-[24px] p-5">
                              <p className="text-faint text-xs font-medium uppercase tracking-[0.24em]">
                                Detailed analysis
                              </p>
                              <div className="prose-theme prose mt-4 max-w-none text-sm">
                                <Markdown>{result.detailedAnalysis}</Markdown>
                              </div>
                            </div>
                          </div>
                        )}

                        {activeTab === "Recommendations" && (
                          <div className="grid gap-3">
                            {result.recommendations.map((recommendation) => (
                              <div
                                key={recommendation}
                                className="tone-safe flex items-start gap-3 rounded-[24px] px-4 py-4 text-sm"
                              >
                                <CheckCircle2 className="mt-0.5 h-4 w-4" />
                                <span>{recommendation}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {activeTab === "Raw JSON" && (
                          <pre className="surface-inset text-soft overflow-auto rounded-[24px] p-5 text-xs leading-6">
                            {JSON.stringify(result, null, 2)}
                          </pre>
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </GlassCard>
                </motion.div>
              ) : (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -16 }}
                >
                  <EmptyResults />
                </motion.div>
              )}
            </AnimatePresence>

            <GlassCard className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-faint text-xs font-medium uppercase tracking-[0.24em]">
                    Operational guidance
                  </p>
                  <p className="text-soft mt-2 text-sm">
                    Treat High risk results as triage blockers until sender authenticity is verified.
                  </p>
                </div>
                <div className="surface-soft text-soft inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs">
                  <Clock3 className="h-3.5 w-3.5" />
                  Session-ready UI
                </div>
              </div>
            </GlassCard>
          </div>
        </main>
      </div>
    </div>
  );
}
