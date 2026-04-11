import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import {
  Gamepad2, Timer, X, Trophy, Flame, Sparkles, Search,
  Keyboard, Brain, Wind, BarChart3, History,
  Target, SlidersHorizontal, ChevronDown, CheckCircle2,
  Lock,
} from "lucide-react";
import { addNotification } from "../lib/notifications";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";

function pad(n) { return String(n).padStart(2, "0"); }
function ymd(d) { return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; }
function addDays(date, n) { const d = new Date(date); d.setDate(d.getDate()+n); return d; }
function startOfWeekMonday(date) {
  const d = new Date(date); const day = d.getDay();
  const diff = day===0 ? -6 : 1-day; d.setDate(d.getDate()+diff); d.setHours(0,0,0,0); return d;
}
function getStoredJson(key, fallback) {
  try { const raw = localStorage.getItem(key); if (!raw) return fallback; return JSON.parse(raw); } catch { return fallback; }
}
function setStoredJson(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); window.dispatchEvent(new Event("cognivive:changed")); } catch {}
}
function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
function levelFromXp(totalXp) {
  const xp = Math.max(0, Number(totalXp)||0);
  return { level: Math.floor(xp/100)+1, inLevel: xp%100, next: 100 };
}
function cx(...xs) { return xs.filter(Boolean).join(" "); }

const CARD = "bg-white rounded-2xl border border-gray-100 shadow-sm";
const CARD_HOVER = "hover:shadow-md hover:border-gray-200 transition-all duration-200";

const CATEGORY_COLORS = {
  Focus:  { bg: "bg-blue-50",    text: "text-blue-600",   dot: "bg-blue-500",   icon: "bg-blue-100 text-blue-600" },
  Memory: { bg: "bg-purple-50",  text: "text-purple-600", dot: "bg-purple-500", icon: "bg-purple-100 text-purple-600" },
  Logic:  { bg: "bg-emerald-50", text: "text-emerald-600",dot: "bg-emerald-500",icon: "bg-emerald-100 text-emerald-600" },
  Calm:   { bg: "bg-rose-50",    text: "text-rose-500",   dot: "bg-rose-400",   icon: "bg-rose-100 text-rose-500" },
};

function Badge({ children, className="" }) {
  return <span className={cx("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold", className)}>{children}</span>;
}
function CategoryBadge({ category }) {
  const c = CATEGORY_COLORS[category] || { bg:"bg-gray-100", text:"text-gray-500", dot:"bg-gray-400" };
  return <Badge className={cx(c.bg, c.text)}><span className={cx("h-1.5 w-1.5 rounded-full", c.dot)} />{category}</Badge>;
}
function PrimaryButton({ children, onClick, disabled, className="" }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled}
      className={cx("inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-200",
        disabled ? "bg-gray-100 text-gray-400 cursor-not-allowed" : "bg-indigo-600 text-white hover:bg-indigo-700 active:scale-[0.97] shadow-sm shadow-indigo-200", className)}
    >{children}</button>
  );
}
function GhostButton({ children, onClick, className="" }) {
  return (
    <button type="button" onClick={onClick}
      className={cx("inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-200",
        "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50 hover:border-gray-300 active:scale-[0.97]", className)}
    >{children}</button>
  );
}
function ProgressBar({ pct, color="bg-indigo-500", height="h-2" }) {
  return (
    <div className={cx("w-full rounded-full bg-gray-100 overflow-hidden", height)}>
      <div className={cx("h-full rounded-full transition-all duration-700", color)} style={{ width: `${clamp(pct,0,100)}%` }} />
    </div>
  );
}
function MetricCard({ icon: Icon, label, value, sub }) {
  return (
    <div className="rounded-xl bg-gray-50 border border-gray-100 p-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">{label}</p>
          <p className="mt-0.5 text-xl font-bold text-gray-800 tabular-nums">{value}</p>
          {sub && <p className="mt-0.5 text-xs text-gray-400">{sub}</p>}
        </div>
        <span className="h-9 w-9 rounded-xl bg-indigo-50 grid place-items-center shrink-0">
          <Icon className="h-4 w-4 text-indigo-500" />
        </span>
      </div>
    </div>
  );
}

function GameOverBanner({ score, meta, onRestart }) {
  return (
    <div className="rounded-2xl bg-indigo-50 border-2 border-indigo-200 p-6 text-center space-y-3">
      <div className="text-4xl">🎉</div>
      <div className="text-xl font-bold text-indigo-700">Game Over!</div>
      <div className="text-3xl font-extrabold text-indigo-900 tabular-nums">{score} pts</div>
      {meta && (
        <div className="flex flex-wrap justify-center gap-2 mt-2">
          {Object.entries(meta).map(([k, v]) => (
            <span key={k} className="rounded-full bg-white border border-indigo-200 px-3 py-1 text-xs font-semibold text-indigo-600">{k}: {v}</span>
          ))}
        </div>
      )}
      <PrimaryButton onClick={onRestart} className="mt-2 px-8">Play again</PrimaryButton>
    </div>
  );
}

function MiniChart({ days }) {
  const data = useMemo(() => {
    const out = []; const base = new Date();
    for (let i=13; i>=0; i--) { const d = ymd(addDays(base, -i)); const entry = days?.[d] || {}; out.push({ day: d, xp: Number(entry.xp||0) }); }
    return out;
  }, [days]);
  const maxXp = useMemo(() => Math.max(1, ...data.map(r => r.xp)), [data]);
  const todayStr = ymd(new Date());
  return (
    <div className={cx(CARD,"p-5")}>
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm font-semibold text-gray-700">14-day activity</p>
        <span className="text-xs text-gray-400">XP / day</span>
      </div>
      <div className="flex items-end gap-1 h-14">
        {data.map((r) => {
          const h = Math.max(3, Math.round((r.xp / maxXp) * 56));
          const isToday = r.day === todayStr;
          return (
            <div key={r.day} className="flex-1" title={`${r.day} · ${r.xp} XP`}>
              <div className={cx("w-full rounded-sm transition-all", isToday?"bg-indigo-500":r.xp>0?"bg-indigo-200":"bg-gray-100")} style={{height:`${h}px`}} />
            </div>
          );
        })}
      </div>
      <div className="mt-1.5 flex justify-between text-[10px] text-gray-300"><span>14d ago</span><span>today</span></div>
    </div>
  );
}

function GameGridCard({ game, onPlay }) {
  const Icon = game.icon;
  const col = CATEGORY_COLORS[game.category] || { icon:"bg-gray-100 text-gray-500" };
  return (
    <div className={cx(CARD, CARD_HOVER, "p-5 flex flex-col gap-4")}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className={cx("h-10 w-10 rounded-xl grid place-items-center shrink-0", col.icon)}><Icon className="h-5 w-5" /></span>
          <div className="min-w-0">
            <p className="font-semibold text-gray-800 text-sm truncate">{game.title}</p>
            <p className="text-xs text-gray-400 truncate">{game.subtitle}</p>
          </div>
        </div>
        <PrimaryButton onClick={onPlay} className="shrink-0 px-4 py-2 text-xs">Play</PrimaryButton>
      </div>
      <p className="text-xs text-gray-400 leading-5 line-clamp-2">{game.description}</p>
      <div className="flex items-center gap-2 mt-auto">
        <CategoryBadge category={game.category} />
        <Badge className="bg-gray-100 text-gray-400">{game.duration}</Badge>
        <Badge className="bg-gray-100 text-gray-400">{game.difficulty}</Badge>
      </div>
    </div>
  );
}

function ModalShell({ title, subtitle, onClose, children, footer }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key==="Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-gray-900/30 backdrop-blur-sm" onClick={onClose} />
      <div className={cx(CARD, "relative w-full max-w-2xl flex flex-col max-h-[90vh] shadow-xl border-gray-200")}>
        <div className="flex items-start justify-between gap-4 p-6 border-b border-gray-100">
          <div>
            <h2 className="text-lg font-bold text-gray-800">{title}</h2>
            {subtitle && <p className="text-sm text-gray-400 mt-0.5">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} className="h-8 w-8 rounded-xl bg-gray-100 hover:bg-gray-200 grid place-items-center transition-colors">
            <X className="h-4 w-4 text-gray-500" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
        {footer && <div className="p-6 border-t border-gray-100">{footer}</div>}
      </div>
    </div>
  );
}

function AchievementsPanel({ achievements, pinnedId, onPin }) {
  const unlocked = achievements.filter(a => a.unlockedAt).length;
  return (
    <div className={cx(CARD,"p-5")}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-indigo-500" />
          <span className="font-semibold text-gray-700 text-sm">Achievements</span>
        </div>
        <Badge className="bg-indigo-50 text-indigo-600">{unlocked}/{achievements.length}</Badge>
      </div>
      <div className="space-y-2">
        {achievements.map((a) => {
          const on = Boolean(a.unlockedAt); const pinned = pinnedId === a.id;
          return (
            <button key={a.id} type="button" onClick={() => onPin?.(a.id)}
              className={cx("w-full text-left rounded-xl border p-3 transition-all duration-200",
                on?"bg-emerald-50 border-emerald-100 hover:border-emerald-200":"bg-gray-50 border-gray-100 hover:border-gray-200",
                pinned&&"ring-2 ring-indigo-300")}
            >
              <div className="flex items-center gap-3">
                <span className={cx("h-7 w-7 rounded-lg grid place-items-center shrink-0",on?"bg-emerald-100":"bg-gray-200")}>
                  {on?<CheckCircle2 className="h-4 w-4 text-emerald-600"/>:<Lock className="h-4 w-4 text-gray-400"/>}
                </span>
                <div className="min-w-0 flex-1">
                  <p className={cx("text-xs font-semibold truncate",on?"text-gray-700":"text-gray-400")}>{a.title}</p>
                  <p className={cx("text-[10px] truncate mt-0.5",on?"text-gray-400":"text-gray-300")}>{a.detail}</p>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function GamesCoachPanel({ store }) {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState("nudge");

  const gameLabel = (id) => ({ wordSprint:"Word Sprint", breathTimer:"Breath Timer", sequenceLogic:"Sequence Logic", memoryClick:"Memory Click" }[id] || id);

  const getCoachMessage = useCallback(async () => {
    setLoading(true); setMessage("");
    const recentHistory = (store.history || []).slice(0, 5);
    const bests = store.best || {};
    const streak = store.streak || 0;
    const xpInfo = levelFromXp(store.totalXp || 0);
    const habitsSummary = recentHistory.map(h => `- ${h.gameId} on ${h.day}: ${h.score} pts (+${h.xp} XP)`).join("\n") || "No recent sessions yet.";
    const bestsSummary = Object.entries(bests).map(([k, v]) => `${k}: ${v}`).join(", ") || "No bests recorded yet.";
    const prompt = mode === "weekly"
      ? `Write a short weekly reflection for a user based on their game sessions:\n${habitsSummary}\nPersonal bests: ${bestsSummary}\nStreak: ${streak} days. Level: ${xpInfo.level}.\nAcknowledge what went well, suggest one game to focus on next week, and end with encouragement. Keep it under 80 words.`
      : `Give a short motivational nudge to a user based on their recent game sessions:\n${habitsSummary}\nPersonal bests: ${bestsSummary}\nStreak: ${streak} days. Level: ${xpInfo.level}.\nBe specific, warm and under 50 words. Recommend one game to play next.`;
    try {
      const res = await fetch(`${API}/api/coach/reflect`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ habits: recentHistory.map(h => ({ title: gameLabel(h.gameId), schedule: "Daily", streak: 0, completions: { [h.day]: true } })), mode: mode === "nudge" ? "daily" : "weekly", user_name: "the user" }),
      });
      const reader = res.body.getReader(); const decoder = new TextDecoder(); let full = "";
      while (true) {
        const { done, value } = await reader.read(); if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n").filter(l => l.startsWith("data:"));
        for (const line of lines) { try { const json = JSON.parse(line.replace("data:", "").trim()); if (json.token) { full += json.token; setMessage(full); } if (json.done) break; } catch {} }
      }
    } catch { setMessage("Could not reach the coach right now. Try again in a moment."); }
    finally { setLoading(false); }
  }, [store, mode]);

  return (
    <div className={cx(CARD, "p-5")}>
      <div className="flex items-start gap-3 mb-4">
        <span className="h-9 w-9 rounded-xl bg-amber-50 grid place-items-center shrink-0"><Trophy className="h-4 w-4 text-amber-500" /></span>
        <div className="min-w-0 flex-1"><p className="text-xs font-semibold text-amber-600 uppercase tracking-wider">Games Coach</p></div>
        <div className="flex gap-1 shrink-0">
          {["nudge", "weekly"].map(m => (
            <button key={m} type="button" onClick={() => setMode(m)} className={cx("rounded-lg px-2.5 py-1 text-xs font-semibold transition-all", mode === m ? "bg-amber-100 text-amber-700" : "text-gray-400 hover:bg-gray-100")}>{m === "nudge" ? "Today" : "Weekly"}</button>
          ))}
        </div>
      </div>
      {message ? (
        <div className="rounded-xl bg-amber-50 border border-amber-100 px-4 py-3 text-sm text-amber-900 leading-relaxed min-h-[60px]">
          {message}{loading && <span className="inline-block w-1.5 h-3.5 bg-amber-400 rounded-sm ml-1 animate-pulse" />}
        </div>
      ) : (
        <div className="rounded-xl bg-gray-50 border border-gray-100 px-4 py-3 text-sm text-gray-400 min-h-[60px] flex items-center">
          {loading ? <span className="flex items-center gap-2"><span className="inline-block w-1.5 h-3.5 bg-indigo-400 rounded-sm animate-pulse" />Thinking...</span> : "Tap below to get your personalised games feedback."}
        </div>
      )}
      <button type="button" onClick={getCoachMessage} disabled={loading}
        className={cx("mt-3 w-full rounded-xl py-2.5 text-sm font-semibold transition-all", loading ? "bg-gray-100 text-gray-400 cursor-not-allowed" : "bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100")}
      >{loading ? "Generating..." : message ? "Refresh" : "Get feedback"}</button>
    </div>
  );
}

function WordSprint({ onFinish }) {
  const DURATION = 30;
  const prompts = useMemo(() => ["focus","calm","clarity","balance","energy","habits","journal","breathe","steady","mindful","present","progress","routine","gratitude","patience","practice","resilient","gentle","strength","purpose","reflect","commit","learn","create","improve","build","thrive","clarify","simplify","restore","grounded","optimise","discipline","moment"], []);
  const [phase, setPhase] = useState("ready");
  const [targetWords, setTargetWords] = useState([]);
  const [typed, setTyped] = useState("");
  const [timeLeft, setTimeLeft] = useState(DURATION);
  const [correct, setCorrect] = useState(0);
  const [finalResult, setFinalResult] = useState(null);
  const tickRef = useRef(null);
  const inputRef = useRef(null);
  const targetString = useMemo(() => targetWords.join(" "), [targetWords]);

  const buildRound = useCallback(() => {
    const pool = [...prompts];
    for (let i = pool.length-1; i > 0; i--) { const j = Math.floor(Math.random()*(i+1)); [pool[i],pool[j]]=[pool[j],pool[i]]; }
    return pool.slice(0, 18);
  }, [prompts]);

  const computeCorrect = useCallback((text, target) => {
    const a = String(text||"").trim().split(/\s+/).filter(Boolean);
    const b = String(target||"").trim().split(/\s+/).filter(Boolean);
    let c = 0;
    for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] === b[i]) c++;
    return c;
  }, []);

  const finish = useCallback((currentTyped, currentCorrect) => {
    clearInterval(tickRef.current);
    const wordsTyped = String(currentTyped||"").trim().split(/\s+/).filter(Boolean).length;
    const wpm = Math.round((wordsTyped / DURATION) * 60);
    const accuracy = wordsTyped > 0 ? Math.round((currentCorrect / wordsTyped) * 100) : 0;
    const result = { score: currentCorrect, meta: { wpm: `${wpm} WPM`, accuracy: `${accuracy}%`, words: currentCorrect } };
    setFinalResult(result); setPhase("done"); onFinish(result);
  }, [onFinish]);

  const start = useCallback(() => {
    clearInterval(tickRef.current);
    setTargetWords(buildRound()); setTyped(""); setCorrect(0); setTimeLeft(DURATION); setPhase("playing"); setFinalResult(null);
    setTimeout(() => inputRef.current?.focus(), 0);
  }, [buildRound]);

  useEffect(() => {
    if (phase !== "playing") return;
    tickRef.current = setInterval(() => { setTimeLeft(t => { if (t <= 1) { clearInterval(tickRef.current); return 0; } return t - 1; }); }, 1000);
    return () => clearInterval(tickRef.current);
  }, [phase]);

  useEffect(() => {
    if (phase === "playing" && timeLeft === 0) { setTyped(prev => { const c = computeCorrect(prev, targetString); finish(prev, c); return prev; }); }
  }, [timeLeft, phase, targetString, computeCorrect, finish]);

  const handleChange = useCallback((e) => { const val = e.target.value; setTyped(val); setCorrect(computeCorrect(val, targetString)); }, [computeCorrect, targetString]);

  const typedTokens = typed.split(/\s+/);
  const hasTrailingSpace = typed.endsWith(" ");
  const getWordState = (word, index) => {
    const typedWord = typedTokens[index];
    if (typedWord === undefined) return "pending";
    const isCurrentWord = index === typedTokens.length - 1 && !hasTrailingSpace;
    if (isCurrentWord) return word.startsWith(typedWord) ? "inprogress" : "wrong";
    return typedWord === word ? "correct" : "wrong";
  };

  if (phase === "done" && finalResult) return <GameOverBanner score={finalResult.score} meta={finalResult.meta} onRestart={start} />;
  const progress = Math.round(((DURATION - timeLeft) / DURATION) * 100);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <Badge className={phase==="playing" ? "bg-indigo-50 text-indigo-600" : "bg-gray-100 text-gray-500"}>{phase==="playing" ? "● Live" : "Ready"}</Badge>
          <Badge className="bg-gray-100 text-gray-500">{DURATION}s</Badge>
        </div>
        <span className="text-xl font-bold text-gray-700 tabular-nums">{timeLeft}s</span>
      </div>
      <ProgressBar pct={progress} color="bg-indigo-500" />
      <div className="rounded-xl bg-gray-50 border border-gray-100 p-4">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Type these words</p>
        <div className="flex flex-wrap gap-x-2 gap-y-1.5 leading-relaxed">
          {targetWords.map((w, i) => {
            const state = getWordState(w, i);
            return (
              <span key={i} className={cx("text-sm font-medium rounded px-0.5 transition-colors duration-100",
                state === "correct" && "text-emerald-600 bg-emerald-50",
                state === "wrong" && "text-red-500 bg-red-50",
                state === "inprogress" && "text-indigo-600 bg-indigo-50 underline underline-offset-2",
                state === "pending" && "text-gray-400",
              )}>{w}</span>
            );
          })}
        </div>
        <input ref={inputRef} value={typed} onChange={handleChange} disabled={phase !== "playing"}
          placeholder={phase === "playing" ? "Start typing..." : "Press Start"}
          className="mt-4 w-full rounded-xl px-4 py-3 text-sm bg-white border border-gray-200 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition-all text-gray-800 placeholder-gray-300"
        />
      </div>
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <Badge className="bg-emerald-50 text-emerald-600">✓ {correct} correct</Badge>
          <Badge className="bg-gray-100 text-gray-500">{String(typed||"").trim().split(/\s+/).filter(Boolean).length} typed</Badge>
        </div>
        {phase !== "playing" ? <PrimaryButton onClick={start}>Start</PrimaryButton> : <GhostButton onClick={() => setTimeLeft(1)}>Finish early</GhostButton>}
      </div>
    </div>
  );
}

function MemoryClick({ onFinish }) {
  const SIZE = 4;
  const [pattern, setPattern] = useState([]);
  const [userInput, setUserInput] = useState([]);
  const [level, setLevel] = useState(1);
  const [showing, setShowing] = useState(false);
  const [active, setActive] = useState(-1);
  const [status, setStatus] = useState("ready");
  const [finalResult, setFinalResult] = useState(null);
  const [inputLocked, setInputLocked] = useState(false);
  const timeoutsRef = useRef([]);
  const patternRef = useRef([]);

  const clearAllTimeouts = () => { timeoutsRef.current.forEach(clearTimeout); timeoutsRef.current = []; };
  useEffect(() => () => clearAllTimeouts(), []);

  const flashPattern = useCallback((seq) => {
    clearAllTimeouts();
    setShowing(true); setInputLocked(true); setActive(-1);
    seq.forEach((cell, i) => {
      const showAt = i * 800;
      const t1 = setTimeout(() => setActive(cell), showAt);
      const t2 = setTimeout(() => setActive(-1), showAt + 500);
      timeoutsRef.current.push(t1, t2);
    });
    const t3 = setTimeout(() => { setShowing(false); setInputLocked(false); setUserInput([]); }, seq.length * 800 + 300);
    timeoutsRef.current.push(t3);
  }, []);

  const nextRound = useCallback((currentPattern) => {
    const next = [...currentPattern, Math.floor(Math.random() * SIZE * SIZE)];
    patternRef.current = next;
    setPattern(next);
    setTimeout(() => flashPattern(next), 600);
  }, [flashPattern]);

  const start = useCallback(() => {
    clearAllTimeouts();
    patternRef.current = [];
    setPattern([]); setUserInput([]); setLevel(1);
    setActive(-1); setShowing(false); setInputLocked(false);
    setStatus("playing"); setFinalResult(null);
    const first = [Math.floor(Math.random() * SIZE * SIZE)];
    patternRef.current = first;
    setPattern(first);
    setTimeout(() => flashPattern(first), 500);
  }, [flashPattern]);

  const fail = useCallback((patternLength) => {
    clearAllTimeouts();
    setShowing(false); setInputLocked(true); setActive(-1);
    const score = Math.max(0, patternLength - 1);
    setStatus("lost");
    const result = { score, meta: { "levels reached": patternLength, "rounds completed": score } };
    setFinalResult(result); onFinish(result);
  }, [onFinish]);

  const handleClick = useCallback((i) => {
    if (status !== "playing" || showing || inputLocked) return;
    const currentPattern = patternRef.current;
    setUserInput(prev => {
      const next = [...prev, i];
      const idx = next.length - 1;
      if (currentPattern[idx] !== i) { fail(currentPattern.length); return prev; }
      if (next.length === currentPattern.length) {
        setLevel(currentPattern.length + 1);
        nextRound(currentPattern);
        return [];
      }
      return next;
    });
  }, [status, showing, inputLocked, fail, nextRound]);

  if (status === "lost" && finalResult) return <GameOverBanner score={finalResult.score} meta={finalResult.meta} onRestart={start} />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <Badge className={cx(showing ? "bg-purple-50 text-purple-600" : status === "playing" ? "bg-indigo-50 text-indigo-600" : "bg-gray-100 text-gray-500")}>
            {status === "playing" ? (showing ? "👁 Watch carefully" : "👆 Your turn") : "Ready"}
          </Badge>
          <Badge className="bg-gray-100 text-gray-500">Level {level}</Badge>
        </div>
        {status !== "playing" && <PrimaryButton onClick={start}>Start</PrimaryButton>}
      </div>
      <div className="rounded-xl bg-gray-50 border border-gray-100 p-5">
        <p className="text-xs text-center text-gray-400 mb-4">
          {showing ? "Watch the pattern..." : status === "playing" ? `Repeat the sequence (${userInput.length}/${pattern.length})` : "Press Start to begin"}
        </p>
        <div className="grid grid-cols-4 gap-2.5 max-w-xs mx-auto">
          {Array.from({ length: SIZE * SIZE }).map((_, i) => (
            <button key={i} type="button" onClick={() => handleClick(i)}
              disabled={showing || inputLocked || status !== "playing"}
              className={cx("h-14 rounded-xl border-2 transition-all duration-150",
                showing || inputLocked ? "cursor-not-allowed" : "cursor-pointer",
                active === i ? "bg-indigo-500 border-indigo-400 shadow-lg shadow-indigo-200 scale-105"
                  : userInput.includes(i) && !showing ? "bg-indigo-100 border-indigo-300"
                  : "bg-white border-gray-200 hover:border-indigo-300 hover:scale-[1.02]"
              )}
            />
          ))}
        </div>
      </div>
      <p className="text-xs text-center text-gray-400">Score = levels completed correctly</p>
    </div>
  );
}

function BreathTimer({ onFinish }) {
  const [phase, setPhase] = useState("ready");
  const [elapsed, setElapsed] = useState(0);
  const [finalResult, setFinalResult] = useState(null);
  const inhale=4, hold=2, exhale=6, cycles=6;
  const cycleLen = inhale + hold + exhale;
  const total = cycleLen * cycles;
  const tickRef = useRef(null);

  const start = useCallback(() => { clearInterval(tickRef.current); setElapsed(0); setPhase("playing"); setFinalResult(null); }, []);
  const stop = useCallback(() => { clearInterval(tickRef.current); tickRef.current = null; setPhase("ready"); setElapsed(0); }, []);

  useEffect(() => {
    if (phase !== "playing") return;
    tickRef.current = setInterval(() => { setElapsed(t => { if (t + 1 >= total) { clearInterval(tickRef.current); return total; } return t + 1; }); }, 1000);
    return () => clearInterval(tickRef.current);
  }, [phase, total]);

  useEffect(() => {
    if (phase !== "playing" || elapsed < total) return;
    setPhase("done");
    const result = { score: total, meta: { cycles, "total time": `${total}s`, inhale: `${inhale}s`, exhale: `${exhale}s` } };
    setFinalResult(result); onFinish(result);
  }, [elapsed, total, phase, onFinish]);

  const cyclePos = elapsed % cycleLen;
  const stage = cyclePos < inhale
    ? { name: "Inhale", t: cyclePos+1, len: inhale, color: "text-blue-600" }
    : cyclePos < inhale + hold
    ? { name: "Hold", t: cyclePos-inhale+1, len: hold, color: "text-purple-600" }
    : { name: "Exhale", t: cyclePos-inhale-hold+1, len: exhale, color: "text-rose-500" };
  const progress = Math.round((elapsed / total) * 100);
  const scale = stage.name === "Inhale" ? 0.85 + (stage.t / stage.len) * 0.35 : stage.name === "Hold" ? 1.2 : 1.2 - (stage.t / stage.len) * 0.35;

  if (phase === "done" && finalResult) return <GameOverBanner score={finalResult.score} meta={finalResult.meta} onRestart={start} />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <Badge className={phase === "playing" ? "bg-rose-50 text-rose-500" : "bg-gray-100 text-gray-500"}>{phase === "playing" ? "● Live" : "Ready"}</Badge>
          <Badge className="bg-gray-100 text-gray-500">{cycles} cycles</Badge>
        </div>
        <span className="text-xl font-bold text-gray-700 tabular-nums">{Math.max(0, total - elapsed)}s</span>
      </div>
      <ProgressBar pct={progress} color="bg-rose-400" />
      <div className="flex flex-col items-center py-6">
        <div className="relative h-44 w-44 flex items-center justify-center">
          <div className="absolute h-44 w-44 rounded-full bg-blue-50" style={{ transform: `scale(${scale})`, transition: "transform 1s ease-in-out" }} />
          <div className="absolute h-28 w-28 rounded-full bg-blue-100/60" style={{ transform: `scale(${scale * 0.85})`, transition: "transform 1s ease-in-out" }} />
          <div className="relative z-10 text-center">
            <p className={cx("text-xl font-bold", stage.color)}>{stage.name}</p>
            <p className="text-sm text-gray-400 tabular-nums">{stage.t}/{stage.len}s</p>
          </div>
        </div>
        <p className="mt-4 text-xs text-gray-400">Inhale {inhale}s · Hold {hold}s · Exhale {exhale}s</p>
        <div className="mt-5">
          {phase !== "playing" ? <PrimaryButton onClick={start} className="px-8">Start session</PrimaryButton> : <GhostButton onClick={stop} className="px-8">Stop</GhostButton>}
        </div>
      </div>
    </div>
  );
}

function SequenceLogic({ onFinish }) {
  const DURATION = 90;

  const makeQuestion = useCallback(() => {
    const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
    const shuffle = arr => { const a = [...arr]; for (let i = a.length-1; i > 0; i--) { const j = Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
    const makeChoices = (answer, wrong) => {
      const pool = [...new Set([answer, ...wrong])];
      const picked = shuffle(pool).slice(0, 4);
      if (!picked.includes(answer)) picked[0] = answer;
      return shuffle(picked);
    };

    const kind = Math.floor(Math.random() * 6);

    if (kind === 0) {
      const start = rand(1, 10), diff = rand(2, 8);
      const seq = [start, start+diff, start+2*diff, start+3*diff];
      const ans = start + 4*diff;
      return { type: "Arithmetic", seq, answer: ans, choices: makeChoices(ans, [ans+diff, ans-diff, ans+2*diff]), hint: "Add the same number each time" };
    }
    if (kind === 1) {
      const start = rand(1, 4), ratio = rand(2, 3);
      const seq = [start, start*ratio, start*ratio**2, start*ratio**3];
      const ans = start * ratio**4;
      return { type: "Geometric", seq, answer: ans, choices: makeChoices(ans, [ans*ratio, Math.round(ans/ratio), ans+ratio]), hint: "Multiply by the same number each time" };
    }
    if (kind === 2) {
      const fibs = [1,1,2,3,5,8,13,21,34,55];
      const startIdx = rand(0, 4);
      const seq = fibs.slice(startIdx, startIdx + 4);
      const ans = fibs[startIdx + 4];
      return { type: "Fibonacci", seq, answer: ans, choices: makeChoices(ans, [ans+1, ans-1, seq[3]+seq[2]+1]), hint: "Each number is the sum of the two before it" };
    }
    if (kind === 3) {
      const n = rand(2, 8);
      const seq = [n*n, (n+1)*(n+1), (n+2)*(n+2), (n+3)*(n+3)];
      const ans = (n+4)*(n+4);
      return { type: "Square numbers", seq, answer: ans, choices: makeChoices(ans, [ans+1, (n+5)*(n+5), ans-1]), hint: "These are perfect square numbers" };
    }
    if (kind === 4) {
      const start = rand(20, 50), diff = rand(3, 9);
      const seq = [start, start-diff, start-2*diff, start-3*diff];
      const ans = start - 4*diff;
      return { type: "Descending", seq, answer: ans, choices: makeChoices(ans, [ans-diff, ans+diff, ans-2*diff]), hint: "Subtract the same number each time" };
    }
    const start = rand(5, 15), d1 = rand(2, 5), d2 = rand(1, 3);
    const seq = [start, start+d1, start+d1+d2, start+2*d1+d2, start+2*d1+2*d2, start+3*d1+2*d2];
    const ans = start + 3*d1 + 3*d2;
    return { type: "Alternating step", seq, answer: ans, choices: makeChoices(ans, [ans+d1, ans-d2, ans+d1+d2]), hint: `The sequence alternates between adding ${d1} and ${d2}` };
  }, []);

  const [phase, setPhase] = useState("ready");
  const [timeLeft, setTimeLeft] = useState(DURATION);
  const [q, setQ] = useState(() => makeQuestion());
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [picked, setPicked] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [showHint, setShowHint] = useState(false);
  const [finalResult, setFinalResult] = useState(null);
  const tickRef = useRef(null);
  const nextRef = useRef(null);

  const start = useCallback(() => {
    clearInterval(tickRef.current); clearTimeout(nextRef.current);
    setPhase("playing"); setTimeLeft(DURATION); setScore(0); setStreak(0);
    setAnswered(false); setPicked(null); setFeedback(null); setShowHint(false); setFinalResult(null); setQ(makeQuestion());
  }, [makeQuestion]);

  useEffect(() => {
    if (phase !== "playing") return;
    tickRef.current = setInterval(() => { setTimeLeft(t => { if (t <= 1) { clearInterval(tickRef.current); return 0; } return t - 1; }); }, 1000);
    return () => clearInterval(tickRef.current);
  }, [phase]);

  useEffect(() => {
    if (phase !== "playing" || timeLeft !== 0) return;
    clearInterval(tickRef.current); setPhase("done"); setAnswered(true);
    const result = { score, meta: { correct: score, streak: `${streak} best`, time: `${DURATION}s` } };
    setFinalResult(result); onFinish(result);
  }, [timeLeft, phase, score, streak, onFinish]);

  const answer = useCallback((choice) => {
    if (phase !== "playing" || answered) return;
    const ok = choice === q.answer;
    setAnswered(true); setPicked(choice); setFeedback(ok ? "correct" : "wrong");
    if (ok) { setScore(s => s + 1); setStreak(st => st + 1); } else { setStreak(0); }
    nextRef.current = setTimeout(() => { setAnswered(false); setPicked(null); setFeedback(null); setShowHint(false); setQ(makeQuestion()); }, 1000);
  }, [phase, answered, q, makeQuestion]);

  useEffect(() => () => { clearInterval(tickRef.current); clearTimeout(nextRef.current); }, []);

  if (phase === "done" && finalResult) return <GameOverBanner score={finalResult.score} meta={finalResult.meta} onRestart={start} />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-2 flex-wrap">
          <Badge className={phase === "playing" ? "bg-emerald-50 text-emerald-600" : "bg-gray-100 text-gray-500"}>{phase === "playing" ? "● Live" : "Ready"}</Badge>
          <Badge className="bg-gray-100 text-gray-500">Score {score}</Badge>
          <Badge className="bg-amber-50 text-amber-600">🔥 {streak}</Badge>
          {phase === "playing" && <Badge className="bg-emerald-50 text-emerald-600">{q.type}</Badge>}
        </div>
        <span className="text-xl font-bold text-gray-700 tabular-nums">{timeLeft}s</span>
      </div>
      <ProgressBar pct={Math.round(((DURATION - timeLeft) / DURATION) * 100)} color="bg-emerald-500" />
      {feedback && (
        <div className={cx("rounded-xl px-4 py-2.5 text-center text-sm font-bold",
          feedback === "correct" ? "bg-emerald-50 text-emerald-600 border border-emerald-200" : "bg-red-50 text-red-500 border border-red-200")}>
          {feedback === "correct" ? "✓ Correct!" : `✗ The answer was ${q.answer}`}
        </div>
      )}
      <div className="rounded-xl bg-gray-50 border border-gray-100 p-5">
        <p className="text-sm font-semibold text-gray-700 mb-4">What comes next in the sequence?</p>
        <div className="flex flex-wrap gap-2 mb-5 items-center">
          {q.seq.map((n, i) => (
            <span key={i} className="rounded-lg px-3 py-1.5 text-sm font-bold text-gray-700 bg-white border border-gray-200 tabular-nums">{n}</span>
          ))}
          <span className="text-gray-400 font-bold mx-1">→</span>
          <span className="rounded-lg px-3 py-1.5 text-sm font-bold text-indigo-400 bg-indigo-50 border border-dashed border-indigo-200">?</span>
        </div>
        {showHint && (
          <div className="mb-4 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-700 font-medium">
            💡 {q.hint}
          </div>
        )}
        <div className="grid grid-cols-2 gap-2.5">
          {q.choices.map((c) => {
            const isCorrect = answered && c === q.answer;
            const isWrong = answered && picked === c && c !== q.answer;
            return (
              <button key={c} type="button" onClick={() => answer(c)}
                disabled={phase !== "playing" || answered}
                className={cx("rounded-xl px-4 py-3 text-left border-2 transition-all duration-150 font-bold text-gray-800 tabular-nums",
                  isCorrect && "bg-emerald-50 border-emerald-400 text-emerald-700",
                  isWrong && "bg-red-50 border-red-300 text-red-600",
                  !isCorrect && !isWrong && "bg-white border-gray-200 hover:border-indigo-300 hover:bg-indigo-50",
                  (phase !== "playing" || answered) ? "cursor-default" : "cursor-pointer active:scale-[0.98]"
                )}
              >{c}</button>
            );
          })}
        </div>
      </div>
      <div className="flex items-center justify-between">
        {phase === "playing" && !answered && (
          <button type="button" onClick={() => setShowHint(true)} disabled={showHint} className="text-xs text-gray-400 hover:text-indigo-500 transition disabled:opacity-40">Show hint</button>
        )}
        <div className="ml-auto">
          {phase !== "playing" ? <PrimaryButton onClick={start}>Start</PrimaryButton> : <GhostButton onClick={() => setTimeLeft(1)}>Finish early</GhostButton>}
        </div>
      </div>
    </div>
  );
}

function SortMenu({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  useEffect(() => {
    const onDoc = e => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);
  const options = [{id:"recommended",label:"Recommended"},{id:"title",label:"A–Z"},{id:"duration",label:"Duration"},{id:"difficulty",label:"Difficulty"}];
  const current = options.find(o => o.id === value) || options[0];
  return (
    <div className="relative shrink-0" ref={wrapRef}>
      <button type="button" onClick={() => setOpen(s => !s)} className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 hover:border-gray-300 transition-all">
        <SlidersHorizontal className="h-4 w-4 text-gray-400" />{current.label}
        <ChevronDown className={cx("h-4 w-4 text-gray-400 transition-transform duration-200", open && "rotate-180")} />
      </button>
      {open && (
        <div className="absolute right-0 mt-1.5 w-44 rounded-xl border border-gray-100 bg-white shadow-lg overflow-hidden z-30">
          {options.map(o => (
            <button key={o.id} type="button" onClick={() => { onChange(o.id); setOpen(false); }} className={cx("w-full text-left px-4 py-2.5 text-sm font-semibold transition", o.id === value ? "bg-indigo-50 text-indigo-600" : "text-gray-600 hover:bg-gray-50")}>{o.label}</button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function GamesPage() {
  const STORAGE = "cognivive_games_v1";
  const today = useMemo(() => ymd(new Date()), []);
  const yesterday = useMemo(() => ymd(addDays(new Date(), -1)), []);

  const [store, setStore] = useState(() => getStoredJson(STORAGE, {
    totalXp: 0, streak: 0, lastPlayedDay: null, days: {},
    best: { wordSprint:0, breathTimer:0, memoryClick:0, sequenceLogic:0 },
    history: [],
  }));

  useEffect(() => setStoredJson(STORAGE, store), [store]);

  const [ach, setAch] = useState(() => {
    const base = [
      {id:"a1",title:"First session",detail:"Complete any game once."},
      {id:"a2",title:"Focus builder",detail:"Score 12+ in Word Sprint."},
      {id:"a3",title:"Memory streak",detail:"Reach level 6 in Memory Click."},
      {id:"a4",title:"Pattern spotter",detail:"Score 8+ in Sequence Logic."},
      {id:"a5",title:"Consistency",detail:"Maintain a 3-day streak."},
      {id:"a6",title:"Calm mind",detail:"Complete a full Breath Timer session."},
    ];
    const stored = getStoredJson("cognivive_achievements_v1", null);
    if (!stored || !Array.isArray(stored)) return base;
    const map = new Map(stored.map(x => [x.id, x]));
    return base.map(b => map.get(b.id) || b);
  });

  const [pinnedAch, setPinnedAch] = useState(() => { try { return localStorage.getItem("cognivive_achievements_pinned_v1") || ""; } catch { return ""; } });

  useEffect(() => setStoredJson("cognivive_achievements_v1", ach), [ach]);
  useEffect(() => { try { localStorage.setItem("cognivive_achievements_pinned_v1", pinnedAch||""); window.dispatchEvent(new Event("cognivive:changed")); } catch {} }, [pinnedAch]);

  const xpInfo = useMemo(() => levelFromXp(store.totalXp), [store.totalXp]);
  const gamesToday = store.days?.[today]?.count || 0;
  const progressPct = Math.round((xpInfo.inLevel / xpInfo.next) * 100);
  const categories = useMemo(() => ["All","Focus","Memory","Logic","Calm"], []);

  const games = useMemo(() => [
    {id:"wordSprint",    title:"Word Sprint",    subtitle:"Speed + accuracy",  description:"Type the prompt words as fast as you can in 30 seconds. Build focus without pressure.",                                                        category:"Focus",  difficulty:"Medium", duration:"30s",     icon:Keyboard},
    {id:"memoryClick",   title:"Memory Click",   subtitle:"Short-term memory", description:"Watch the grid light up in a sequence, then tap the same cells in order. Each round adds one more cell.",                                          category:"Memory", difficulty:"Medium", duration:"1–2 min", icon:Brain},
    {id:"sequenceLogic", title:"Sequence Logic", subtitle:"Number patterns",   description:"Find the next number in a sequence. Covers arithmetic, geometric, Fibonacci, squares, and more. A hint is available if you get stuck.",            category:"Logic",  difficulty:"Medium", duration:"90s",     icon:BarChart3},
    {id:"breathTimer",   title:"Breath Timer",   subtitle:"Nervous system reset",description:"Guided 4-2-6 breathing cycles to slow down, settle, and return to clarity.",                                                                      category:"Calm",   difficulty:"Easy",   duration:"2–3 min", icon:Wind},
  ], []);

  const [tab, setTab] = useState("All");
  const [query, setQuery] = useState("");
  const [activeGame, setActiveGame] = useState(null);
  const [sortBy, setSortBy] = useState("recommended");

  const filtered = useMemo(() => {
    const q = String(query||"").trim().toLowerCase();
    const base = games.filter(g => {
      const okTab = tab === "All" || g.category === tab;
      const okQ = !q || `${g.title} ${g.subtitle} ${g.description}`.toLowerCase().includes(q);
      return okTab && okQ;
    });
    const durN = s => { const t=String(s||"").toLowerCase(); if(t.includes("30s"))return 30; if(t.includes("90s"))return 90; if(t.includes("1"))return 90; return 150; };
    const diffR = d => { const x=String(d||"").toLowerCase(); if(x.includes("easy"))return 1; if(x.includes("medium"))return 2; return 3; };
    return [...base].sort((a, b) => {
      if (sortBy==="title") return a.title.localeCompare(b.title);
      if (sortBy==="duration") return durN(a.duration) - durN(b.duration);
      if (sortBy==="difficulty") return diffR(a.difficulty) - diffR(b.difficulty);
      return 0;
    });
  }, [games, tab, query, sortBy]);

  const gameLabel = (id) => ({ wordSprint:"Word Sprint", breathTimer:"Breath Timer", sequenceLogic:"Sequence Logic", memoryClick:"Memory Click" }[id] || id);

  const award = useCallback((gameId, score, meta) => {
    const baseXp = 10;
    const extraXp = gameId==="wordSprint"?clamp(Math.floor(score/3),0,18):gameId==="memoryClick"?clamp(score*2,0,30):gameId==="sequenceLogic"?clamp(score*3,0,30):gameId==="breathTimer"?8:0;
    const xpEarned = baseXp + extraXp;
    setStore(prev => {
      const nowDay = today;
      let streak = Number(prev.streak||0);
      const last = prev.lastPlayedDay;
      if (!last) streak = 1;
      else if (last === nowDay) streak = streak || 1;
      else if (last === yesterday) streak = (streak||0) + 1;
      else streak = 1;
      const days = {...(prev.days||{})};
      const dayEntry = {...(days[nowDay]||{count:0,xp:0})};
      dayEntry.count += 1; dayEntry.xp += xpEarned; days[nowDay] = dayEntry;
      const best = {...(prev.best||{})};
      best[gameId] = Math.max(Number(best[gameId]||0), Number(score)||0);
      const history = [...(prev.history||[])];
      history.unshift({ id:`${Date.now()}_${Math.random().toString(16).slice(2)}`, day:nowDay, gameId, score:Number(score)||0, xp:xpEarned, meta:meta||{} });
      return {...prev, totalXp:(prev.totalXp||0)+xpEarned, streak, lastPlayedDay:nowDay, days, best, history:history.slice(0,40)};
    });
    addNotification({ text: `${gameLabel(gameId)} complete — ${xpEarned} XP earned!`, time: "Just now" });
    setActiveGame(null);
  }, [today, yesterday]);

  const recent = useMemo(() => (store.history||[]).slice(0, 8), [store.history]);

  const thisWeekTotals = useMemo(() => {
    const start = startOfWeekMonday(new Date()); let xp=0, count=0;
    for (let i=0; i<7; i++) { const d = ymd(addDays(start, i)); const e = store.days?.[d] || {}; xp += Number(e.xp||0); count += Number(e.count||0); }
    return {xp, count};
  }, [store.days]);

  const last14Totals = useMemo(() => {
    let xp=0, count=0; const base = new Date();
    for (let i=13; i>=0; i--) { const d = ymd(addDays(base, -i)); const e = store.days?.[d] || {}; xp += Number(e.xp||0); count += Number(e.count||0); }
    return {xp, count};
  }, [store.days]);

  const weeklyGoal = 10;
  const weeklyPct = Math.round((clamp(thisWeekTotals.count, 0, weeklyGoal) / weeklyGoal) * 100);
  const bestBreath = Number(store.best?.breathTimer||0);
  const bestMemory = Number(store.best?.memoryClick||0);
  const bestWord = Number(store.best?.wordSprint||0);
  const bestLogic = Number(store.best?.sequenceLogic||0);

  useEffect(() => {
    const conditions = { a1: (store.history||[]).length >= 1, a2: bestWord >= 12, a3: bestMemory >= 6, a4: bestLogic >= 8, a5: Number(store.streak||0) >= 3, a6: bestBreath >= 72 };
    setAch(prev => {
      let changed = false;
      const next = prev.map(a => { if (a.unlockedAt) return a; if (conditions[a.id]) { changed = true; return {...a, unlockedAt: Date.now()}; } return a; });
      if (!changed) return prev;
      return next;
    });
  }, [store.history, store.streak, bestWord, bestMemory, bestLogic, bestBreath]);

  useEffect(() => {
    if (pinnedAch) return;
    const first = ach.find(a => a.unlockedAt);
    if (first) setPinnedAch(first.id);
  }, [ach, pinnedAch]);

  const openGame = useCallback((g) => setActiveGame(g), []);

  return (
    <div className="col-span-full w-full space-y-5 p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-3">
            <span className="h-9 w-9 rounded-xl bg-indigo-100 grid place-items-center"><Gamepad2 className="h-5 w-5 text-indigo-600" /></span>
            Games
          </h1>
          <p className="text-sm text-gray-400 mt-1 ml-12">Mindful play over mindless scrolling</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {[{icon:Sparkles,color:"text-indigo-500",label:`Level ${xpInfo.level}`},{icon:Flame,color:"text-orange-500",label:`${store.streak||0} day streak`},{icon:Target,color:"text-violet-500",label:`${gamesToday} today`}].map(({icon:Icon,color,label}) => (
            <div key={label} className="flex items-center gap-1.5 rounded-xl bg-white border border-gray-100 px-3 py-2 shadow-sm">
              <Icon className={cx("h-4 w-4", color)} /><span className="text-sm font-semibold text-gray-700">{label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className={cx(CARD, "px-5 py-3.5 flex items-center gap-4")}>
        <span className="text-xs font-semibold text-gray-400 shrink-0">Lv {xpInfo.level}</span>
        <ProgressBar pct={progressPct} color="bg-indigo-500" height="h-2" />
        <span className="text-xs font-semibold text-gray-400 shrink-0">{xpInfo.inLevel}/{xpInfo.next} XP → Lv {xpInfo.level+1}</span>
      </div>

      <div className={cx(CARD, "p-6")}>
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-5">
          <h2 className="text-base font-bold text-gray-800 shrink-0">Game Library</h2>
          <div className="flex gap-1 flex-wrap">
            {categories.map(c => (
              <button key={c} type="button" onClick={() => setTab(c)} className={cx("rounded-lg px-3 py-1.5 text-sm font-semibold transition-all duration-200", tab===c ? "bg-indigo-600 text-white shadow-sm" : "text-gray-500 hover:bg-gray-100 hover:text-gray-700")}>{c}</button>
            ))}
          </div>
          <div className="flex gap-2 sm:ml-auto w-full sm:w-auto">
            <div className="relative flex-1 sm:w-52">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-300" />
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search games…"
                className="w-full rounded-xl pl-9 pr-4 py-2.5 text-sm bg-gray-50 border border-gray-200 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition-all text-gray-700 placeholder-gray-300" />
            </div>
            <SortMenu value={sortBy} onChange={setSortBy} />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(g => <GameGridCard key={g.id} game={g} onPlay={() => openGame(g)} />)}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_272px] gap-5">
        <div className={cx(CARD, "p-6")}>
          <div className="flex items-center gap-2 mb-4">
            <History className="h-4 w-4 text-gray-400" />
            <h2 className="text-base font-bold text-gray-800">Recent sessions</h2>
            <span className="text-xs text-gray-300 ml-auto">Saved locally</span>
          </div>
          {recent.length ? (
            <div className="space-y-2">
              {recent.map(h => (
                <div key={h.id} className="flex items-center justify-between gap-4 rounded-xl bg-gray-50 border border-gray-100 px-4 py-3 hover:bg-white hover:border-gray-200 hover:shadow-sm transition-all group">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-gray-700 truncate">{gameLabel(h.gameId)}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{h.day} · +{h.xp} XP</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge className="bg-white border border-gray-200 text-gray-500">{h.score} pts</Badge>
                    <button type="button" onClick={() => { const g=games.find(x=>x.id===h.gameId); if(g)openGame(g); }} className="opacity-0 group-hover:opacity-100 transition-opacity text-xs font-semibold text-indigo-600 hover:text-indigo-700">Play →</button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-10 text-center">
              <Gamepad2 className="h-8 w-8 text-gray-200 mx-auto mb-3" />
              <p className="text-sm text-gray-400">Play a session to start building your history.</p>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <GamesCoachPanel store={store} />
          <div className={cx(CARD, "p-5")}>
            <p className="text-sm font-bold text-gray-700 mb-3">Progress</p>
            <div className="space-y-2.5">
              <MetricCard icon={Sparkles} label="Level"      value={xpInfo.level}          sub={`${progressPct}% to next`} />
              <MetricCard icon={Flame}    label="Streak"     value={`${store.streak||0}d`} sub="consecutive days" />
              <MetricCard icon={Target}   label="This week"  value={`${thisWeekTotals.count}/${weeklyGoal}`} sub={`${weeklyPct}% of goal`} />
              <MetricCard icon={Timer}    label="Best Breath" value={`${bestBreath}s`}     sub="longest session" />
            </div>
          </div>
          <MiniChart days={store.days} />
          <div className={cx(CARD, "p-5")}>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-semibold text-gray-700">Weekly goal</p>
              <span className="text-xs font-bold text-indigo-600">{thisWeekTotals.count}/{weeklyGoal} sessions</span>
            </div>
            <ProgressBar pct={weeklyPct} color="bg-indigo-400" height="h-2" />
            <p className="mt-1.5 text-[10px] text-gray-300">Last 14d: {last14Totals.count} sessions · {last14Totals.xp} XP</p>
          </div>
          <AchievementsPanel achievements={ach} pinnedId={pinnedAch} onPin={id => setPinnedAch(p => p===id?"":id)} />
        </div>
      </div>

      {activeGame && (
        <ModalShell title={activeGame.title} subtitle={activeGame.subtitle} onClose={() => setActiveGame(null)}
          footer={<div className="flex items-center justify-between gap-4"><p className="text-xs text-gray-400">Progress saved locally</p><GhostButton onClick={() => setActiveGame(null)}>Close</GhostButton></div>}
        >
          {activeGame.id==="wordSprint"    && <WordSprint    onFinish={({score,meta}) => award("wordSprint",score,meta)} />}
          {activeGame.id==="memoryClick"   && <MemoryClick   onFinish={({score,meta}) => award("memoryClick",score,meta)} />}
          {activeGame.id==="sequenceLogic" && <SequenceLogic onFinish={({score,meta}) => award("sequenceLogic",score,meta)} />}
          {activeGame.id==="breathTimer"   && <BreathTimer   onFinish={({score,meta}) => award("breathTimer",score,meta)} />}
        </ModalShell>
      )}
    </div>
  );
}