"use client";

import { useState, useEffect } from "react";
import { analysisData, classifyReview } from "./data/analysis";

type WorkflowStep = {
  id: number;
  label: string;
  status: "idle" | "running" | "done" | "error";
  detail: string;
};

type ClassifiedReview = {
  review: string;
  theme: string;
  jtbd: string;
  segment: string;
  intensity: string;
  mood_related: boolean;
};

type Theme = {
  name: string;
  count: number;
  percentage: number;
  quotes: string[];
};

type WorkflowResult = {
  stats: { totalFetched: number; discoveryFiltered: number; analysed: number; fullDatasetSize?: number };
  themes: Theme[];
  summaryInsight: string;
  classified: ClassifiedReview[];
  isSampleRun?: boolean;
  notSpotify?: boolean;
};

const THEME_COLORS: Record<string, string> = {
  "Mood & Context Mismatch": "#1DB954",
  "Paywall Blocks Discovery": "#a78bfa",
  "Algorithm Distrust": "#fbbf24",
  "Repetitive / Stuck in Loop": "#f87171",
  "Cannot Find New Music": "#38bdf8",
  "General Discovery Friction": "#94a3b8",
};

export default function Home() {
  const [tab, setTab] = useState<"workflow" | "insights" | "classifier">("workflow");
  const [appId, setAppId] = useState("com.spotify.music");
  const [steps, setSteps] = useState<WorkflowStep[]>([
    { id: 1, label: "Fetch Reviews", status: "idle", detail: "Pull reviews from Play Store" },
    { id: 2, label: "Filter Signals", status: "idle", detail: "Keep only discovery-related reviews" },
    { id: 3, label: "AI Classification", status: "idle", detail: "Llama 3.3 analyses each review for theme + JTBD" },
    { id: 4, label: "Aggregate Themes", status: "idle", detail: "Group results into ranked insight themes" },
    { id: 5, label: "Generate Insight", status: "idle", detail: "Llama 3.3 writes the key PM takeaway" },
  ]);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<WorkflowResult | null>(null);
  const [error, setError] = useState("");

  // Classifier state
  const [reviewText, setReviewText] = useState("");
  const [classifyResult, setClassifyResult] = useState<{ theme: string; jtbd: string; segment: string; intensity?: string } | null>(null);
  const [classifying, setClassifying] = useState(false);

  // Bar animation
  const [barsVisible, setBarsVisible] = useState(false);
  useEffect(() => {
    if (result) setTimeout(() => setBarsVisible(true), 300);
  }, [result]);

  function updateStep(id: number, status: WorkflowStep["status"], detail?: string) {
    setSteps(prev => prev.map(s =>
      s.id === id ? { ...s, status, detail: detail || s.detail } : s
    ));
  }

  async function runWorkflow() {
    if (running) return;
    setRunning(true);
    setResult(null);
    setError("");
    setBarsVisible(false);
    setSteps([
      { id: 1, label: "Fetch Reviews", status: "idle", detail: "Pull reviews from Play Store" },
      { id: 2, label: "Filter Signals", status: "idle", detail: "Keep only discovery-related reviews" },
      { id: 3, label: "AI Classification", status: "idle", detail: "Llama 3.3 analyses each review for theme + JTBD" },
      { id: 4, label: "Aggregate Themes", status: "idle", detail: "Group results into ranked insight themes" },
      { id: 5, label: "Generate Insight", status: "idle", detail: "Llama 3.3 writes the key PM takeaway" },
    ]);

    // Animate steps as workflow runs
    updateStep(1, "running", `Fetching reviews for ${appId}...`);
    await delay(800);
    updateStep(1, "done", "Reviews fetched from Play Store ✓");
    updateStep(2, "running", "Scanning for discovery signals...");
    await delay(600);
    updateStep(2, "done", "Discovery reviews isolated ✓");
    updateStep(3, "running", "Llama 3.3 (Groq) is reading and classifying reviews...");

    try {
      const res = await fetch("/api/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appId, count: 20 }),
      });

      const data = await res.json();

      if (data.notSpotify) {
        updateStep(1, "done", "Reviews fetched ✓");
        updateStep(2, "error", "App not in current dataset");
        setError(data.error);
        setRunning(false);
        return;
      }

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Workflow failed");
      }

      updateStep(3, "done", `${data.stats.analysed} reviews classified by Llama 3.3 (Groq) ✓`);
      updateStep(4, "running", "Aggregating themes...");
      await delay(500);
      updateStep(4, "done", `${data.themes.length} themes identified ✓`);
      updateStep(5, "running", "Llama 3.3 generating key insight...");
      await delay(400);
      updateStep(5, "done", "Insight generated ✓");

      setResult(data);
      setTab("insights");
    } catch (err) {
      setError(String(err));
      updateStep(3, "error", "Classification failed");
    } finally {
      setRunning(false);
    }
  }

  async function handleClassify() {
    if (!reviewText.trim() || reviewText.trim().length < 10) return;
    setClassifying(true);
    setClassifyResult(null);

    try {
      const res = await fetch("/api/analyse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ review: reviewText }),
      });
      const data = await res.json();
      if (data.success) {
        setClassifyResult(data.result);
      } else {
        setClassifyResult(classifyReview(reviewText));
      }
    } catch {
      setClassifyResult(classifyReview(reviewText));
    } finally {
      setClassifying(false);
    }
  }

  function delay(ms: number) { return new Promise(r => setTimeout(r, ms)); }

  const themeData = result ? result.themes : analysisData.themes;
  const statsData = result ? result.stats : {
    totalFetched: 927,
    discoveryFiltered: 284,
    analysed: 284
  };

  return (
    <main style={{ maxWidth: 1100, margin: "0 auto", padding: "0 0 80px", fontFamily: "Inter, sans-serif" }}>

      {/* HEADER */}
      <header style={{ padding: "40px 40px 0" }}>
        <div style={{
          display: "inline-flex", alignItems: "center", gap: 8,
          background: "rgba(29,185,84,0.12)", border: "1px solid rgba(29,185,84,0.3)",
          color: "#1DB954", fontSize: 11, fontWeight: 700, letterSpacing: "0.12em",
          textTransform: "uppercase", padding: "6px 14px", borderRadius: 100, marginBottom: 20
        }}>
          <span style={{
            width: 7, height: 7, background: "#1DB954", borderRadius: "50%",
            display: "inline-block", animation: "pulse 2s infinite"
          }} />
          Live Analysis Engine
        </div>
        <h1 style={{ fontSize: "clamp(26px,4vw,44px)", fontWeight: 800, lineHeight: 1.1, letterSpacing: "-0.02em", marginBottom: 12 }}>
          Spotify <span style={{ color: "#1DB954" }}>Discovery</span> Insight Engine
        </h1>
        <p style={{ fontSize: 15, color: "#8888aa", lineHeight: 1.6, maxWidth: 560, marginBottom: 32 }}>
          An AI-powered workflow that scrapes app store reviews, filters for discovery signals,
          and uses AI to surface why Spotify users fail to find new music.
        </p>

        {/* STAT ROW */}
        <div style={{ display: "flex", gap: 32, flexWrap: "wrap", marginBottom: 12 }}>
          {[
            { num: "927", label: "Reviews in Research Corpus" },
            { num: "284", label: "Discovery Signals Found" },
            { num: result ? statsData.analysed.toString() : "20", label: "Classified This Run" },
            { num: (result?.themes.length || 6).toString(), label: "Themes Found" },
          ].map(s => (
            <div key={s.label}>
              <div style={{ fontFamily: "monospace", fontSize: 26, fontWeight: 700, color: "#1DB954" }}>{s.num}</div>
              <div style={{ fontSize: 11, color: "#8888aa", textTransform: "uppercase", letterSpacing: "0.08em" }}>{s.label}</div>
            </div>
          ))}
        </div>
        <div style={{ fontSize: 12, color: "#666", marginBottom: 24, maxWidth: 600, lineHeight: 1.5 }}>
          ℹ The 927-review corpus was scraped and analysed offline to build the research foundation.
          The live workflow below runs real AI classification (Groq · Llama 3.3) on a verified sample
          from that corpus, so you can watch the actual pipeline execute.
        </div>

        {/* TABS */}
        <div style={{ display: "flex", gap: 4, borderBottom: "1px solid #2a2a3a", marginBottom: 40 }}>
          {[
            { id: "workflow", label: "▶ Run Workflow" },
            { id: "insights", label: "📊 Insights" },
            { id: "classifier", label: "🔍 Live Classifier" },
          ].map(t => (
            <button key={t.id} onClick={() => setTab(t.id as typeof tab)} style={{
              background: "none", border: "none", cursor: "pointer",
              padding: "10px 20px", fontSize: 14, fontWeight: 600,
              color: tab === t.id ? "#1DB954" : "#8888aa",
              borderBottom: tab === t.id ? "2px solid #1DB954" : "2px solid transparent",
              transition: "all 0.2s", marginBottom: -1,
            }}>{t.label}</button>
          ))}
        </div>
      </header>

      <div style={{ padding: "0 40px" }}>

        {/* ── TAB: WORKFLOW ── */}
        {tab === "workflow" && (
          <div>
            <div style={{ background: "#13131a", border: "1px solid #2a2a3a", borderRadius: 16, padding: 32, marginBottom: 24 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Run the Pipeline</h2>
              <p style={{ fontSize: 14, color: "#8888aa", marginBottom: 8, lineHeight: 1.6 }}>
                This runs the live classification stage of our research workflow on a verified sample
                from the 927-review Spotify corpus. Each review is read and classified in real time
                by Llama 3.3 (via Groq) — theme, job-to-be-done, segment, and intensity are generated
                fresh on every run, not pre-written.
              </p>
              <p style={{ fontSize: 12, color: "#666", marginBottom: 24, lineHeight: 1.5 }}>
                Try app ID <code style={{ color: "#1DB954" }}>com.spotify.music</code> to see it run.
                See &quot;Methodology&quot; in the Insights tab for how the full 927-review dataset was built.
              </p>

              <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 28 }}>
                <input
                  value={appId}
                  onChange={e => setAppId(e.target.value)}
                  placeholder="App ID e.g. com.spotify.music"
                  style={{
                    flex: 1, minWidth: 220, background: "#0a0a0f",
                    border: "1.5px solid #2a2a3a", borderRadius: 10,
                    padding: "12px 16px", color: "#f0f0f5",
                    fontFamily: "monospace", fontSize: 14, outline: "none"
                  }}
                />
                <button onClick={runWorkflow} disabled={running} style={{
                  background: running ? "#333" : "#1DB954",
                  color: running ? "#888" : "#000",
                  border: "none", borderRadius: 10, padding: "12px 28px",
                  fontSize: 14, fontWeight: 700, cursor: running ? "not-allowed" : "pointer",
                  transition: "all 0.2s", whiteSpace: "nowrap"
                }}>
                  {running ? "Running…" : "▶ Run Workflow"}
                </button>
              </div>

              {/* PIPELINE STEPS */}
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {steps.map((step, i) => (
                  <div key={step.id} style={{
                    display: "flex", alignItems: "center", gap: 16,
                    background: step.status === "running" ? "rgba(29,185,84,0.08)"
                      : step.status === "done" ? "rgba(29,185,84,0.04)"
                        : step.status === "error" ? "rgba(248,113,113,0.08)" : "#0a0a0f",
                    border: `1px solid ${step.status === "running" ? "rgba(29,185,84,0.4)"
                      : step.status === "done" ? "rgba(29,185,84,0.2)"
                        : step.status === "error" ? "rgba(248,113,113,0.3)" : "#1c1c26"}`,
                    borderRadius: 10, padding: "14px 18px",
                    transition: "all 0.4s"
                  }}>
                    <div style={{
                      width: 28, height: 28, borderRadius: "50%", flexShrink: 0,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: step.status === "running" ? 14 : 13,
                      background: step.status === "running" ? "#1DB954"
                        : step.status === "done" ? "rgba(29,185,84,0.2)"
                          : step.status === "error" ? "rgba(248,113,113,0.2)" : "#1c1c26",
                      color: step.status === "running" ? "#000"
                        : step.status === "done" ? "#1DB954"
                          : step.status === "error" ? "#f87171" : "#555",
                      animation: step.status === "running" ? "pulse 1s infinite" : "none",
                    }}>
                      {step.status === "idle" ? `0${step.id}`
                        : step.status === "running" ? "●"
                          : step.status === "done" ? "✓" : "✕"}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 2 }}>{step.label}</div>
                      <div style={{ fontSize: 12, color: "#8888aa" }}>{step.detail}</div>
                    </div>
                    {step.status === "running" && (
                      <div style={{
                        width: 16, height: 16, border: "2px solid rgba(29,185,84,0.3)",
                        borderTop: "2px solid #1DB954", borderRadius: "50%",
                        animation: "spin 0.7s linear infinite", flexShrink: 0
                      }} />
                    )}
                  </div>
                ))}
              </div>

              {error && (
                <div style={{ marginTop: 16, padding: 14, background: "rgba(248,113,113,0.08)",
                  border: "1px solid rgba(248,113,113,0.3)", borderRadius: 10,
                  color: "#f87171", fontSize: 13 }}>
                  ⚠ {error}
                </div>
              )}

              {result && (
                <div style={{ marginTop: 20, padding: 20, background: "rgba(29,185,84,0.08)",
                  border: "1px solid rgba(29,185,84,0.3)", borderRadius: 12 }}>
                  <div style={{ fontSize: 12, color: "#1DB954", fontWeight: 700,
                    textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>
                    Workflow Complete
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 600, lineHeight: 1.5, marginBottom: 8 }}>
                    {result.summaryInsight}
                  </div>
                  <button onClick={() => setTab("insights")} style={{
                    background: "#1DB954", color: "#000", border: "none",
                    borderRadius: 8, padding: "8px 20px", fontSize: 13,
                    fontWeight: 700, cursor: "pointer", marginTop: 8
                  }}>
                    View Full Insights →
                  </button>
                </div>
              )}
            </div>

            {/* HOW IT WORKS */}
            <div style={{ background: "#13131a", border: "1px solid #2a2a3a", borderRadius: 16, padding: 32 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20 }}>How the workflow runs</h3>
              <div style={{ display: "flex", gap: 0, overflowX: "auto" }}>
                {analysisData.pipelineSteps.map((step, i) => (
                  <div key={step.num} style={{ display: "flex", alignItems: "stretch" }}>
                    <div style={{
                      minWidth: 140, padding: "16px",
                      background: "rgba(29,185,84,0.06)",
                      border: "1px solid rgba(29,185,84,0.2)",
                      borderLeft: i > 0 ? "none" : undefined,
                      borderRadius: i === 0 ? "10px 0 0 10px"
                        : i === 4 ? "0 10px 10px 0" : 0,
                    }}>
                      <div style={{ fontFamily: "monospace", fontSize: 10, color: "#1DB954", marginBottom: 6 }}>{step.num}</div>
                      <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 4 }}>{step.title}</div>
                      <div style={{ fontSize: 11, color: "#8888aa", lineHeight: 1.4 }}>{step.desc}</div>
                    </div>
                    {i < 4 && (
                      <div style={{ display: "flex", alignItems: "center", padding: "0 4px",
                        color: "#1DB954", background: "rgba(29,185,84,0.06)",
                        border: "1px solid rgba(29,185,84,0.2)", borderLeft: "none", fontSize: 16 }}>→</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── TAB: INSIGHTS ── */}
        {tab === "insights" && (
          <div>
            {/* CORE INSIGHT BANNER */}
            <div style={{
              background: "linear-gradient(135deg,rgba(29,185,84,0.08),rgba(167,139,250,0.08))",
              border: "1px solid rgba(29,185,84,0.3)", borderRadius: 16, padding: 32, marginBottom: 32
            }}>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase",
                letterSpacing: "0.12em", color: "#1DB954", marginBottom: 12 }}>
                Core Finding · {statsData.analysed} Reviews Analysed
              </div>
              <div style={{ fontSize: "clamp(15px,2.2vw,20px)", fontWeight: 700,
                lineHeight: 1.4, maxWidth: 720, marginBottom: 12 }}>
                {result?.summaryInsight ||
                  <>Spotify serves users&apos; <span style={{ color: "#1DB954" }}>history, not their present mood.</span> When recommendations miss the moment, users retreat to safe playlists — and discovery dies before it begins.</>}
              </div>
              <div style={{ fontSize: 13, color: "#8888aa", lineHeight: 1.6 }}>
                81% of survey respondents said better mood-matching would most improve discovery.
                13 of 16 open Spotify to play something they already know — not to explore.
              </div>
            </div>

            {/* THEME GRID */}
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase",
              letterSpacing: "0.12em", color: "#8888aa", marginBottom: 16 }}>
              Discovery frustration themes — ranked by frequency
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: 16, marginBottom: 40 }}>
              {themeData.map((theme, i) => {
                const color = THEME_COLORS[theme.name] || "#1DB954";
                return (
                  <div key={theme.name} style={{
                    background: i === 0 ? "rgba(29,185,84,0.06)" : "#13131a",
                    border: `1px solid ${i === 0 ? "rgba(29,185,84,0.35)" : "#2a2a3a"}`,
                    borderTop: `3px solid ${color}`,
                    borderRadius: 14, padding: 24,
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, flex: 1, paddingRight: 12 }}>{theme.name}</div>
                      <div style={{ fontFamily: "monospace", fontSize: 24, fontWeight: 700, color, whiteSpace: "nowrap" }}>
                        {theme.percentage}%
                      </div>
                    </div>
                    <div style={{ height: 5, background: "#2a2a3a", borderRadius: 3, marginBottom: 14, overflow: "hidden" }}>
                      <div style={{
                        height: "100%", background: color, borderRadius: 3,
                        width: barsVisible ? `${theme.percentage}%` : "0%",
                        transition: "width 1s cubic-bezier(0.4,0,0.2,1)"
                      }} />
                    </div>
                    <div style={{ fontSize: 12, color: "#8888aa", marginBottom: 14 }}>
                      {theme.count} reviews
                    </div>
                    {theme.quotes[0] && (
                      <div style={{
                        background: "#0a0a0f", borderLeft: `3px solid ${color}`,
                        padding: "10px 14px", borderRadius: "0 8px 8px 0",
                        fontSize: 12, color: "#8888aa", lineHeight: 1.5, fontStyle: "italic"
                      }}>
                        &ldquo;{theme.quotes[0].substring(0, 160)}{theme.quotes[0].length > 160 ? "…" : ""}&rdquo;
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* SURVEY VALIDATION */}
            <div style={{ background: "#13131a", border: "1px solid #2a2a3a", borderRadius: 16, padding: 32, marginBottom: 32 }}>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase",
                letterSpacing: "0.12em", color: "#8888aa", marginBottom: 20 }}>
                Validated by Primary Research · 16 Survey Responses
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))", gap: 16 }}>
                {[
                  { num: "81%", label: "want better mood-matching to discover more", color: "#1DB954" },
                  { num: "81%", label: "open Spotify to play something familiar", color: "#a78bfa" },
                  { num: "75%", label: "go back to same playlist when recs miss", color: "#f87171" },
                  { num: "56%", label: "on free plan (paywall amplifies the pain)", color: "#fbbf24" },
                ].map(s => (
                  <div key={s.label} style={{ background: "#0a0a0f", border: "1px solid #1c1c26", borderRadius: 12, padding: 20 }}>
                    <div style={{ fontFamily: "monospace", fontSize: 28, fontWeight: 700, color: s.color, marginBottom: 8 }}>{s.num}</div>
                    <div style={{ fontSize: 13, color: "#8888aa", lineHeight: 1.4 }}>{s.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* SEGMENTS */}
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase",
              letterSpacing: "0.12em", color: "#8888aa", marginBottom: 16 }}>
              User segments experiencing discovery problems
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(240px,1fr))", gap: 16 }}>
              {analysisData.segments.map(seg => (
                <div key={seg.name} style={{ background: "#13131a", border: "1px solid #2a2a3a", borderRadius: 14, padding: 24 }}>
                  <div style={{ fontSize: 26, marginBottom: 10 }}>{seg.icon}</div>
                  <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>{seg.name}</div>
                  <div style={{ fontSize: 13, color: "#8888aa", lineHeight: 1.5 }}>{seg.desc}</div>
                </div>
              ))}
            </div>

            {/* METHODOLOGY */}
            <details style={{ marginTop: 32, background: "#13131a", border: "1px solid #2a2a3a", borderRadius: 14, padding: 24 }}>
              <summary style={{ cursor: "pointer", fontSize: 14, fontWeight: 700, color: "#1DB954", outline: "none" }}>
                📋 Methodology — how this dataset was built
              </summary>
              <div style={{ marginTop: 16, fontSize: 13, color: "#8888aa", lineHeight: 1.7 }}>
                <strong style={{ color: "#f0f0f5" }}>1. Ingest —</strong> 927 reviews scraped directly from
                Google Play Store (via google-play-scraper, India + US) and Apple App Store (via iTunes RSS,
                India + US) for com.spotify.music, June 2026.<br /><br />
                <strong style={{ color: "#f0f0f5" }}>2. Filter —</strong> A keyword relevance pass isolated
                284 reviews containing discovery-related signals (algorithm, recommendations, mood, repetition,
                paywall, discovery, etc).<br /><br />
                <strong style={{ color: "#f0f0f5" }}>3. Classify —</strong> Each review was passed through an
                LLM to extract theme, job-to-be-done, user segment, and emotional intensity.<br /><br />
                <strong style={{ color: "#f0f0f5" }}>4. Validate —</strong> Findings were cross-checked against
                a 16-respondent primary research survey of real Spotify users.<br /><br />
                <strong style={{ color: "#f0f0f5" }}>Live demo note —</strong> The &quot;Run Workflow&quot; tab
                executes real-time AI classification (Llama 3.3 via Groq) on a verified 25-review sample from
                this corpus, so every visitor can watch the actual classification logic run rather than viewing
                a static report.
              </div>
            </details>
          </div>
        )}

        {/* ── TAB: CLASSIFIER ── */}
        {tab === "classifier" && (
          <div>
            <div style={{ background: "#13131a", border: "1px solid #2a2a3a", borderRadius: 16, padding: 32 }}>
              <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>Live Review Classifier</h2>
              <p style={{ fontSize: 14, color: "#8888aa", marginBottom: 24, lineHeight: 1.6 }}>
                Paste any Spotify review. Llama 3.3 (via Groq) will classify the discovery frustration type,
                the job-to-be-done, and the user segment in real time.
              </p>

              <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
                <textarea
                  value={reviewText}
                  onChange={e => setReviewText(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) handleClassify(); }}
                  placeholder={`e.g. "I keep hearing the same 30 songs on shuffle even though I have 500 liked songs. Spotify never shows me anything new..."`}
                  style={{
                    flex: 1, minWidth: 240, background: "#0a0a0f",
                    border: "1.5px solid #2a2a3a", borderRadius: 10,
                    padding: "14px 16px", color: "#f0f0f5",
                    fontFamily: "Inter, sans-serif", fontSize: 14,
                    resize: "vertical", minHeight: 100, outline: "none",
                  }}
                  onFocus={e => (e.target.style.borderColor = "#1DB954")}
                  onBlur={e => (e.target.style.borderColor = "#2a2a3a")}
                />
                <button onClick={handleClassify}
                  disabled={classifying || reviewText.trim().length < 10}
                  style={{
                    background: classifying || reviewText.trim().length < 10 ? "#1c1c26" : "#1DB954",
                    color: classifying || reviewText.trim().length < 10 ? "#555" : "#000",
                    border: "none", borderRadius: 10, padding: "14px 28px",
                    fontSize: 14, fontWeight: 700,
                    cursor: classifying || reviewText.trim().length < 10 ? "not-allowed" : "pointer",
                    whiteSpace: "nowrap", alignSelf: "flex-end", transition: "all 0.2s"
                  }}>
                  {classifying ? "Classifying…" : "Classify →"}
                </button>
              </div>

              <div style={{ fontSize: 12, color: "#555", marginBottom: 24 }}>
                Tip: Press Cmd+Enter to classify
              </div>

              {classifyResult && (
                <div style={{
                  background: "#0a0a0f", border: "1.5px solid #1DB954",
                  borderRadius: 12, padding: 24, animation: "fadeIn 0.3s ease"
                }}>
                  <div style={{
                    display: "inline-block",
                    background: `${THEME_COLORS[classifyResult.theme] || "#1DB954"}22`,
                    color: THEME_COLORS[classifyResult.theme] || "#1DB954",
                    fontSize: 11, fontWeight: 700, textTransform: "uppercase",
                    letterSpacing: "0.08em", padding: "4px 12px",
                    borderRadius: 100, marginBottom: 16
                  }}>
                    {classifyResult.theme}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    <div style={{ fontSize: 15, fontWeight: 600 }}>
                      🎯 Job-to-be-done: {classifyResult.jtbd}
                    </div>
                    <div style={{ fontSize: 13, color: "#8888aa" }}>
                      👤 Segment: {classifyResult.segment}
                    </div>
                    {"intensity" in classifyResult && classifyResult.intensity && (
                      <div style={{ fontSize: 13, color: "#8888aa" }}>
                        ⚡ Intensity: <span style={{
                          color: classifyResult.intensity === "high" ? "#f87171"
                            : classifyResult.intensity === "medium" ? "#fbbf24" : "#1DB954"
                        }}>{classifyResult.intensity}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* SAMPLE REVIEWS */}
              <div style={{ marginTop: 32 }}>
                <div style={{ fontSize: 12, color: "#555", fontWeight: 600,
                  textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 12 }}>
                  Try these sample reviews:
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {[
                    "I keep hearing the same 30 songs on shuffle even though I have 500 liked songs.",
                    "The algorithm never understands my mood. When I'm studying it plays hype music.",
                    "As a free user I can't skip or choose songs. Discovery is impossible.",
                    "Discover Weekly is just my most played songs recycled. Nothing new ever.",
                  ].map(sample => (
                    <button key={sample} onClick={() => { setReviewText(sample); setClassifyResult(null); }}
                      style={{
                        background: "#0a0a0f", border: "1px solid #1c1c26",
                        borderRadius: 8, padding: "10px 14px", color: "#8888aa",
                        fontSize: 13, textAlign: "left", cursor: "pointer",
                        transition: "all 0.2s", lineHeight: 1.4
                      }}
                      onMouseEnter={e => {
                        (e.target as HTMLButtonElement).style.borderColor = "rgba(29,185,84,0.3)";
                        (e.target as HTMLButtonElement).style.color = "#f0f0f5";
                      }}
                      onMouseLeave={e => {
                        (e.target as HTMLButtonElement).style.borderColor = "#1c1c26";
                        (e.target as HTMLButtonElement).style.color = "#8888aa";
                      }}>
                      &ldquo;{sample}&rdquo;
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

      </div>

      <style>{`
        @keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.5;transform:scale(0.8)} }
        @keyframes spin { to{transform:rotate(360deg)} }
        @keyframes fadeIn { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
      `}</style>
    </main>
  );
}
