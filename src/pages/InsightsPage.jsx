import { useEffect, useMemo, useState, useCallback } from "react";
import { Activity, BarChart3, Sparkles, TrendingUp, Brain, Tag, Lock } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";

const EMOTION_META = {
  joy:      { emoji: "😊", color: "bg-lilac",    border: "border-lilac",   bar: "#a78bfa" },
  sadness:  { emoji: "😔", color: "bg-blush",    border: "border-lilac",   bar: "#f9a8d4" },
  anger:    { emoji: "😠", color: "bg-red-50",   border: "border-red-200", bar: "#fca5a5" },
  fear:     { emoji: "😰", color: "bg-lavender", border: "border-lilac",   bar: "#c4b5fd" },
  love:     { emoji: "🥰", color: "bg-pink-50",  border: "border-pink-200",bar: "#f472b6" },
  surprise: { emoji: "😲", color: "bg-yellow-50",border: "border-yellow-200", bar: "#fbbf24" },
  neutral:  { emoji: "😐", color: "bg-lavender", border: "border-lilac",   bar: "#94a3b8" },
};

function pad(n) { return String(n).padStart(2, "0"); }
function ymd(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function startOfWeekMonday(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}
function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}
function weekKeys(date = new Date()) {
  const start = startOfWeekMonday(date);
  return Array.from({ length: 7 }, (_, i) => ymd(addDays(start, i)));
}

function Chip({ label, value, Icon }) {
  return (
    <div className="rounded-3xl bg-card border border-lavender shadow-sm px-5 py-4">
      <div className="flex items-center justify-between">
        <div className="text-xs text-muted">{label}</div>
        <Icon className="h-4 w-4 text-primary" />
      </div>
      <div className="mt-2 text-xl font-bold tracking-tight text-ink">{value}</div>
    </div>
  );
}

function MoodTrend({ entries }) {
  const points = useMemo(() => entries.slice(0, 14).reverse(), [entries]);
  const max = 10;

  if (!points.length) {
    return (
      <div className="rounded-3xl bg-card border border-lavender shadow-sm p-6">
        <div className="font-semibold text-ink">Mood trend</div>
        <div className="mt-3 text-sm text-muted">No journal data yet.</div>
      </div>
    );
  }

  return (
    <div className="rounded-3xl bg-card border border-lavender shadow-sm p-6">
      <div className="flex items-center justify-between">
        <div className="font-semibold text-ink">Mood trend</div>
        <div className="text-xs text-muted">Last {points.length} entries</div>
      </div>
      <div className="mt-4 flex items-end gap-1.5 h-28">
        {points.map((e, i) => (
          <div key={i} className="flex-1 group relative">
            <div
              className="w-full rounded-xl bg-lilac border border-lavender transition-all duration-300 group-hover:bg-primary/30"
              style={{ height: `${Math.max(8, (e.mood / max) * 112)}px` }}
            />
            <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 hidden group-hover:flex flex-col items-center z-10">
              <div className="bg-ink text-white text-[10px] rounded-lg px-2 py-1 whitespace-nowrap">
                {e.emoji} {e.mood}/10
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 text-xs text-muted">
        Avg: {(points.reduce((a, b) => a + b.mood, 0) / points.length).toFixed(1)}/10
        · High: {Math.max(...points.map(e => e.mood))}
        · Low: {Math.min(...points.map(e => e.mood))}
      </div>
    </div>
  );
}

function EmotionDistribution({ entries }) {
  const counts = useMemo(() => {
    const c = {};
    entries.forEach(e => {
      const em = e.emotion || "neutral";
      c[em] = (c[em] || 0) + 1;
    });
    return c;
  }, [entries]);

  const total = entries.length || 1;
  const sorted = Object.entries(EMOTION_META)
    .map(([key, meta]) => ({ key, meta, n: counts[key] || 0 }))
    .filter(x => x.n > 0)
    .sort((a, b) => b.n - a.n);

  if (!sorted.length) {
    return (
      <div className="rounded-3xl bg-card border border-lavender shadow-sm p-5">
        <div className="font-semibold text-ink">Emotion distribution</div>
        <div className="mt-3 text-sm text-muted">No entries yet.</div>
      </div>
    );
  }

  return (
    <div className="rounded-3xl bg-card border border-lavender shadow-sm p-5">
      <div className="flex items-center justify-between">
        <div className="font-semibold text-ink">Emotion distribution</div>
        <div className="text-xs text-muted">{entries.length} entries · ML model</div>
      </div>
      <div className="mt-4 space-y-3">
        {sorted.map(({ key, meta, n }) => (
          <div key={key} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-ink">
                <span>{meta.emoji}</span>
                <span className="capitalize font-medium">{key}</span>
              </span>
              <span className="text-muted">{n} · {Math.round((n / total) * 100)}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-lavender border border-lilac overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: `${Math.round((n / total) * 100)}%`, backgroundColor: meta.bar }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function AvgScores({ entries }) {
  const avgScores = useMemo(() => {
    const sums = {};
    let count = 0;
    entries.forEach(e => {
      if (!e.scores || Object.keys(e.scores).length === 0) return;
      count++;
      Object.entries(e.scores).forEach(([k, v]) => {
        sums[k] = (sums[k] || 0) + v;
      });
    });
    if (!count) return null;
    return Object.fromEntries(Object.entries(sums).map(([k, v]) => [k, v / count]));
  }, [entries]);

  if (!avgScores) return null;

  const max = Math.max(...Object.values(avgScores));

  return (
    <div className="rounded-3xl bg-card border border-lavender shadow-sm p-5">
      <div className="flex items-center justify-between">
        <div className="font-semibold text-ink">Average emotion scores</div>
        <div className="flex items-center gap-1 text-xs text-muted">
          <Brain className="h-3.5 w-3.5" /> ML model output
        </div>
      </div>
      <div className="mt-4 space-y-2">
        {Object.entries(avgScores)
          .sort((a, b) => b[1] - a[1])
          .map(([emotion, score]) => {
            const meta = EMOTION_META[emotion] || EMOTION_META.neutral;
            return (
              <div key={emotion} className="flex items-center gap-3">
                <span className="text-sm w-4">{meta.emoji}</span>
                <div className="w-16 text-xs text-muted capitalize">{emotion}</div>
                <div className="flex-1 h-2 rounded-full bg-lavender overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${Math.round((score / max) * 100)}%`, backgroundColor: meta.bar }}
                  />
                </div>
                <div className="text-xs text-muted w-8 text-right">
                  {Math.round(score * 100)}%
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}

function HabitWeek({ habits }) {
  const keys = useMemo(() => weekKeys(new Date()), []);
  const totals = keys.map(k =>
    habits.reduce((acc, h) => acc + (h?.completions?.[k] ? 1 : 0), 0)
  );
  const max = Math.max(1, ...totals);
  const dayLabels = ["M", "T", "W", "T", "F", "S", "S"];

  return (
    <div className="rounded-3xl bg-card border border-lavender shadow-sm p-5">
      <div className="flex items-center justify-between">
        <div className="font-semibold text-ink">Habits this week</div>
        <div className="text-xs text-muted">{habits.length} habits</div>
      </div>
      <div className="mt-4 flex items-end gap-2 h-24">
        {totals.map((v, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-1">
            <div
              className="w-full rounded-xl bg-lavender border border-lilac"
              style={{ height: `${Math.max(8, (v / max) * 96)}px` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-7 gap-2 text-[11px] text-muted text-center">
        {dayLabels.map((d, i) => <div key={i}>{d}</div>)}
      </div>
    </div>
  );
}

function TopTags({ entries }) {
  const tagCounts = useMemo(() => {
    const c = {};
    entries.forEach(e => {
      (e.tags || []).forEach(t => { c[t] = (c[t] || 0) + 1; });
    });
    return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [entries]);

  if (!tagCounts.length) return null;

  return (
    <div className="rounded-3xl bg-card border border-lavender shadow-sm p-5">
      <div className="flex items-center gap-2 font-semibold text-ink">
        <Tag className="h-4 w-4 text-primary" />
        Top tags
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {tagCounts.map(([tag, n]) => (
          <div key={tag} className="inline-flex items-center gap-1.5 rounded-2xl bg-lavender border border-lilac px-3 py-1.5 text-xs text-ink">
            <span className="font-medium">{tag}</span>
            <span className="text-muted">×{n}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function RecentHighlights({ entries }) {
  const recent = entries.slice(0, 5);

  return (
    <div className="rounded-3xl bg-card border border-lavender shadow-sm p-6">
      <div className="flex items-center justify-between">
        <div className="font-semibold text-ink">Recent highlights</div>
        <div className="text-xs text-muted">{entries.length} total entries</div>
      </div>
      <div className="mt-4 space-y-3">
        {recent.length ? recent.map(e => {
          const meta = EMOTION_META[e.emotion] || EMOTION_META.neutral;
          return (
            <div key={e.id} className="rounded-2xl bg-lavender border border-lilac p-3 text-sm text-ink">
              <div className="flex items-center justify-between">
                <div className="text-xs text-muted">
                  {new Date(e.createdAt).toLocaleDateString(undefined, {
                    weekday: "short", day: "2-digit", month: "short",
                  })}
                </div>
                <div className={`inline-flex items-center gap-1.5 rounded-2xl px-3 py-1 text-xs border ${meta.color} ${meta.border}`}>
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  <span>{meta.emoji}</span>
                  <span className="font-semibold capitalize">{e.emotion}</span>
                  {e.confidence > 0 && (
                    <span className="text-muted">· {Math.round(e.confidence * 100)}%</span>
                  )}
                </div>
              </div>
              <div className="mt-2 text-sm text-muted">
                {(e.text || "").slice(0, 120)}{(e.text || "").length > 120 ? "…" : ""}
              </div>
            </div>
          );
        }) : (
          <div className="text-sm text-muted">No entries yet.</div>
        )}
      </div>
    </div>
  );
}


function EmotionTrend({ entries }) {
  const data = useMemo(() => {
    return entries.slice(0, 20).reverse().map((e, i) => ({
      i: i + 1,
      emotion: e.emotion || "neutral",
      mood: e.mood || 5,
      emoji: (EMOTION_META[e.emotion] || EMOTION_META.neutral).emoji,
      date: e.createdAt ? new Date(e.createdAt).toLocaleDateString(undefined, { day: "2-digit", month: "short" }) : "",
    }));
  }, [entries]);

  if (data.length < 2) return null;

  const emotions = ["joy","love","surprise","neutral","fear","sadness","anger"];
  const yPos = (emotion) => {
    const idx = emotions.indexOf(emotion);
    return idx === -1 ? 3 : idx;
  };

  const W = 100, H = 80;
  const xStep = data.length > 1 ? W / (data.length - 1) : W;
  const yStep = H / (emotions.length - 1);

  const points = data.map((d, i) => ({
    x: i * xStep,
    y: yPos(d.emotion) * yStep,
    ...d,
  }));

  const pathD = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");

  return (
    <div className="rounded-3xl bg-card border border-lavender shadow-sm p-6">
      <div className="flex items-center justify-between">
        <div className="font-semibold text-ink">Emotion over time</div>
        <div className="flex items-center gap-1 text-xs text-muted">
          <Brain className="h-3.5 w-3.5" /> Last {data.length} entries
        </div>
      </div>
      <div className="mt-4 relative">
        <svg viewBox={`-8 -8 ${W + 16} ${H + 16}`} className="w-full h-40">
          {emotions.map((em, i) => {
            const meta = EMOTION_META[em];
            const y = i * yStep;
            return (
              <g key={em}>
                <line x1={0} y1={y} x2={W} y2={y} stroke="rgba(0,0,0,0.06)" strokeWidth="0.5" strokeDasharray="2,2" />
                <text x={-2} y={y + 1} textAnchor="end" fontSize="4" fill="rgba(0,0,0,0.35)" className="capitalize">{em}</text>
              </g>
            );
          })}
          <path d={pathD} fill="none" stroke="#a78bfa" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          {points.map((p, i) => (
            <g key={i}>
              <circle cx={p.x} cy={p.y} r="2.5" fill={(EMOTION_META[p.emotion] || EMOTION_META.neutral).bar} stroke="white" strokeWidth="1" />
            </g>
          ))}
        </svg>
        <div className="flex justify-between text-[10px] text-muted mt-1">
          <span>{data[0]?.date}</span>
          <span>{data[data.length - 1]?.date}</span>

        </div>
      </div>
    </div>
  );
}

export default function InsightsPage() {
  const { token } = useAuth();
  const [journal, setJournal] = useState([]);
  const [habits,  setHabits]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [privacyMode, setPrivacyMode] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("cognivive_account_prefs") || "{}").privacyMode || false;
    } catch { return false; }
  });

  useEffect(() => {
    const handler = () => {
      try {
        const prefs = JSON.parse(localStorage.getItem("cognivive_account_prefs") || "{}");
        setPrivacyMode(prefs.privacyMode || false);
      } catch {}
    };
    window.addEventListener("cognivive_prefs_changed", handler);
    return () => window.removeEventListener("cognivive_prefs_changed", handler);
  }, []);

  const authHeaders = useCallback(() => ({
    "Content-Type": "application/json",
    "Authorization": `Bearer ${token}`,
  }), [token]);

  useEffect(() => {
    async function load() {
      try {
        const [jRes, hRes] = await Promise.all([
          fetch(`${API}/api/journal`,  { headers: authHeaders() }),
          fetch(`${API}/api/habits/`,  { headers: authHeaders() }),
        ]);
        const [jData, hData] = await Promise.all([jRes.json(), hRes.json()]);
        setJournal(Array.isArray(jData) ? jData : []);
        setHabits(Array.isArray(hData) ? hData : []);
      } catch (e) {
        console.error("InsightsPage load error", e);
      } finally {
        setLoading(false);
      }
    }

    load();
    window.addEventListener("cognivive:changed", load);
    return () => window.removeEventListener("cognivive:changed", load);
  }, [authHeaders]);

  const moodValues = useMemo(() =>
    journal.slice(0, 7).map(e => e.mood).filter(n => !Number.isNaN(Number(n))),
  [journal]);

  const avgMood = moodValues.length
    ? (moodValues.reduce((a, b) => a + b, 0) / moodValues.length).toFixed(1)
    : "—";

  const todayKey = ymd(new Date());
  const habitToday = habits.filter(h => Boolean(h?.completions?.[todayKey])).length;

  const weekKeysNow = useMemo(() => weekKeys(new Date()), []);
  const habitWeekDone = habits.reduce((acc, h) => {
    const c = h.completions || {};
    return acc + weekKeysNow.reduce((a, k) => a + (c[k] ? 1 : 0), 0);
  }, 0);
  const habitWeekTotal = habits.length * 7;
  const habitPct = habitWeekTotal ? `${Math.round((habitWeekDone / habitWeekTotal) * 100)}%` : "—";

  const dominantEmotion = useMemo(() => {
    if (!journal.length) return null;
    const counts = {};
    journal.slice(0, 14).forEach(e => {
      const em = e.emotion || "neutral";
      counts[em] = (counts[em] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0];
  }, [journal]);

  const dominantMeta = dominantEmotion ? EMOTION_META[dominantEmotion] : null;

  if (loading) {
    return (
      <div className="col-span-2 flex items-center justify-center py-20 text-sm text-muted">
        Loading insights…
      </div>
    );
  }

  if (privacyMode) {
    return (
      <div className="col-span-2 flex items-center justify-center py-20">
        <div className="rounded-3xl bg-card border border-lavender shadow-sm p-10 flex flex-col items-center gap-4 max-w-sm text-center">
          <div className="h-14 w-14 rounded-2xl bg-lavender border border-lilac flex items-center justify-center">
            <Lock className="h-6 w-6 text-primary" />
          </div>
          <div className="font-bold text-lg text-ink">Insights unavailable</div>
          <div className="text-sm text-muted leading-relaxed">
            Your insights are hidden while privacy mode is enabled. Turn it off in Settings to view your data.
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-6 min-w-0">
        <div>
          <div className="text-sm text-muted">Insights</div>
          <div className="mt-1 text-2xl font-bold tracking-tight text-ink">Patterns over time</div>
          <div className="mt-2 text-sm text-muted">Based on your journal and habits data.</div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <Chip label="Avg mood (last 7)" value={avgMood}    Icon={TrendingUp} />
          <Chip label="Habits today"      value={habits.length ? `${habitToday}/${habits.length}` : "—"} Icon={Activity} />
          <Chip label="Habits this week"  value={habitPct}   Icon={BarChart3} />
        </div>

        {dominantMeta && (
          <div className={`rounded-3xl border shadow-sm p-5 ${dominantMeta.color} ${dominantMeta.border}`}>
            <div className="flex items-center gap-2">
              <Brain className="h-4 w-4 text-primary" />
              <div className="font-semibold text-ink">Dominant emotion (last 14 entries)</div>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <span className="text-4xl">{dominantMeta.emoji}</span>
              <div>
                <div className="text-lg font-bold capitalize text-ink">{dominantEmotion}</div>
                <div className="text-xs text-muted">Detected by ML classifier with 87% accuracy</div>
              </div>
            </div>
          </div>
        )}

        <MoodTrend entries={journal} />
        <EmotionTrend entries={journal} />
        <RecentHighlights entries={journal} />
      </div>

      <div className="space-y-6">
        <EmotionDistribution entries={journal} />
        <AvgScores entries={journal} />
        <TopTags entries={journal} />
        <HabitWeek habits={habits} />

        <div className="rounded-3xl bg-card border border-lavender shadow-sm p-5">
          <div className="font-semibold text-ink">About the model</div>
          <div className="mt-2 text-sm text-muted leading-relaxed">
            When you write a journal entry, Cognivive analyses your words and detects how you're feeling whether that's joy, sadness, anger, fear, love, or surprise. It's been trained on thousands of real sentences so it can pick up on subtle emotional cues in your writing. The percentage shown tells you how confident it is in its read of your mood.
          </div>
        </div>
      </div>
    </>
  );
}