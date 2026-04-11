import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import {
  Timer,
  Pause,
  Play,
  RotateCcw,
  CheckCircle2,
  Flame,
  Pencil,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { addNotification } from "../lib/notifications";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";

function pad(n) {
  return String(n).padStart(2, "0");
}

function ymd(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const SURFACE =
  "relative rounded-3xl border border-white/30 bg-white/55 backdrop-blur-xl shadow-[0_24px_100px_rgba(17,24,39,0.12)]";
const PANEL =
  "relative rounded-3xl border border-white/30 bg-white/55 backdrop-blur-xl shadow-[0_24px_100px_rgba(17,24,39,0.12)] overflow-hidden";

const REASON_SUGGESTIONS = [
  "Exam revision",
  "Coursework",
  "Interview prep",
  "Reading",
  "Admin",
  "Deep work",
];

const WEEKLY_GOAL_KEY = "cognivive_focus_weekly_goal_v1";

function computeStreak(sessions) {
  if (!sessions.length) return 0;
  const days = new Set(sessions.map((s) => s.date));
  let streak = 0;
  const today = new Date();

  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    if (days.has(ymd(d))) streak++;
    else if (i > 0) break;
  }

  return streak;
}

function sumMinutesLast7(sessions) {
  const today = new Date();
  const days = new Set();

  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    days.add(ymd(d));
  }

  return sessions.reduce(
    (acc, s) => (days.has(s.date) ? acc + (Number(s.minutes) || 0) : acc),
    0
  );
}

function getTipsFor(reason) {
  const r = (reason || "").toLowerCase();
  if (r.includes("exam")) {
    return [
      "Pick one topic and one question type for this block.",
      "End by writing 3 mistakes you keep repeating.",
    ];
  }
  if (r.includes("course")) {
    return [
      "Define the smallest deliverable you can finish.",
      "If stuck, write the next question you need to answer.",
    ];
  }
  if (r.includes("interview")) {
    return [
      "Aim for clarity over speed: explain your approach out loud.",
      "Finish with a quick review: what would you refactor?",
    ];
  }
  if (r.includes("read")) {
    return [
      "Read with a purpose: write 3 bullets after the session.",
      "If you drift, reread the last paragraph slowly.",
    ];
  }
  if (r.includes("deep")) {
    return [
      "Single target: one file, one outcome, no multitasking.",
      "If interrupted, jot one line and return immediately.",
    ];
  }
  return [
    "Set one clear goal before you start.",
    "Stop when the timer ends — rest is part of the work.",
  ];
}

function getStoredWeeklyGoal() {
  try {
    const raw = localStorage.getItem(WEEKLY_GOAL_KEY);
    const value = Number(raw);
    return Number.isFinite(value) && value > 0 ? value : 240;
  } catch {
    return 240;
  }
}

function getTimerPalette(progress) {
  if (progress < 35) {
    return {
      start: "#ddd6fe",
      mid: "#c084fc",
      end: "#f9a8d4",
      glow: "radial-gradient(circle, rgba(192,132,252,0.24), transparent 70%)",
    };
  }

  if (progress < 75) {
    return {
      start: "#c084fc",
      mid: "#a855f7",
      end: "#f472b6",
      glow: "radial-gradient(circle, rgba(168,85,247,0.28), transparent 70%)",
    };
  }

  return {
    start: "#f5d0fe",
    mid: "#f472b6",
    end: "#fb7185",
    glow: "radial-gradient(circle, rgba(244,114,182,0.30), transparent 70%)",
  };
}

export default function FocusPage() {
  const { token } = useAuth();

  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reason, setReason] = useState("");
  const [customMinutes, setCustomMinutes] = useState(25);
  const [customBreak, setCustomBreak] = useState(5);
  const [sessionGoal, setSessionGoal] = useState("");
  const [weeklyGoal, setWeeklyGoal] = useState(getStoredWeeklyGoal);
  const [editingGoal, setEditingGoal] = useState(false);

  const [running, setRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [phase, setPhase] = useState("focus");
  const [justCompleted, setJustCompleted] = useState(false);

  const startRef = useRef(null);
  const tickRef = useRef(null);

  const authHeaders = useCallback(
    () => ({
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    }),
    [token]
  );

  const fetchSessions = useCallback(async () => {
    try {
      const res = await fetch(`${API}/api/focus`, { headers: authHeaders() });
      if (res.ok) setSessions(await res.json());
    } catch (e) {
      console.error("Failed to fetch sessions", e);
    } finally {
      setLoading(false);
    }
  }, [authHeaders]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  useEffect(() => {
    try {
      localStorage.setItem(
        WEEKLY_GOAL_KEY,
        String(Math.max(30, Number(weeklyGoal) || 240))
      );
    } catch {}
  }, [weeklyGoal]);

  const focusMinutes = Math.max(1, Number(customMinutes) || 25);
  const breakMinutes = Math.max(0, Number(customBreak) || 0);

  useEffect(() => {
    if (!running) return;

    tickRef.current = window.setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);

    return () => {
      if (tickRef.current) window.clearInterval(tickRef.current);
      tickRef.current = null;
    };
  }, [running]);

  useEffect(() => {
    if (!running || secondsLeft !== 0) return;

    if (phase === "focus") {
      setRunning(false);
      setJustCompleted(true);

      const entry = {
        date: ymd(new Date()),
        minutes: focusMinutes,
        reason: reason || "Focus",
        goal: sessionGoal,
      };

      setSessions((prev) => [{ ...entry, id: Date.now().toString() }, ...prev]);

      fetch(`${API}/api/focus`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(entry),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((saved) => {
          if (saved) setSessions((prev) => [saved, ...prev.slice(1)]);
        })
        .catch(() => {});

      window.dispatchEvent(new Event("cognivive:changed"));

      // Fire a real notification now that the session actually completed
      addNotification({
        text: `Focus session complete — ${focusMinutes}m${reason ? ` (${reason})` : ""} logged!`,
        time: "Just now",
      });

      if (breakMinutes > 0) {
        setPhase("break");
        setSecondsLeft(breakMinutes * 60);
      }

      return;
    }

    if (phase === "break") {
      setRunning(false);
      setPhase("focus");
      setSecondsLeft(focusMinutes * 60);
    }
  }, [
    running,
    secondsLeft,
    phase,
    focusMinutes,
    breakMinutes,
    reason,
    sessionGoal,
    authHeaders,
  ]);

  useEffect(() => {
    if (!running) {
      setPhase("focus");
      setSecondsLeft(focusMinutes * 60);
      setJustCompleted(false);
      startRef.current = null;
    }
  }, [focusMinutes]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const totalSeconds = phase === "focus" ? focusMinutes * 60 : breakMinutes * 60;
  const progress =
    totalSeconds > 0 ? ((totalSeconds - secondsLeft) / totalSeconds) * 100 : 0;
  const circumference = 2 * Math.PI * 120;
  const dashOffset = circumference - (progress / 100) * circumference;

  const minutes7d = useMemo(() => sumMinutesLast7(sessions), [sessions]);
  const streak = useMemo(() => computeStreak(sessions), [sessions]);
  const goalPct = Math.max(
    0,
    Math.min(100, Math.round((minutes7d / Math.max(1, weeklyGoal)) * 100))
  );
  const tips = useMemo(() => getTipsFor(reason), [reason]);
  const timerPalette = useMemo(() => getTimerPalette(progress), [progress]);

  const start = () => {
    setJustCompleted(false);
    if (!running) {
      startRef.current = Date.now();
      setRunning(true);
    }
  };

  const pause = () => setRunning(false);

  const reset = () => {
    setRunning(false);
    setJustCompleted(false);
    startRef.current = null;
    setPhase("focus");
    setSecondsLeft(focusMinutes * 60);
  };

  return (
    <div className="col-span-full space-y-6 w-full">
      <div className={[SURFACE, "p-6 overflow-hidden"].join(" ")}>
        <div className="pointer-events-none absolute inset-0 rounded-3xl bg-[radial-gradient(700px_circle_at_0%_0%,rgba(167,139,250,0.16),transparent_55%),radial-gradient(700px_circle_at_100%_50%,rgba(244,114,182,0.10),transparent_55%)]" />
        <div className="relative z-10 flex items-center justify-between gap-6 flex-wrap">
          <div>
            <div className="text-sm text-muted">Focus</div>
            <div className="mt-1 text-2xl font-bold text-ink">Pomodoro Timer</div>
            <div className="mt-1 text-sm text-muted">
              Set your time, pick a reason, build momentum.
            </div>
          </div>

          <div className="flex gap-3 flex-wrap">
            <div className="rounded-2xl bg-white/60 ring-1 ring-black/10 px-5 py-3 text-center shadow-sm">
              <div className="flex items-center justify-center gap-2 text-xs text-muted">
                <span>Weekly focus</span>
                <button
                  type="button"
                  onClick={() => setEditingGoal((v) => !v)}
                  className="rounded-lg p-1 hover:bg-white/70 transition"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-1 text-xl font-bold text-ink">{minutes7d}m</div>

              <div className="mt-2 h-1.5 w-32 rounded-full bg-black/5 overflow-hidden mx-auto">
                <div
                  className="h-full rounded-full bg-primary/60 transition-all"
                  style={{ width: `${goalPct}%` }}
                />
              </div>

              {editingGoal ? (
                <div className="mt-2 flex items-center justify-center gap-2">
                  <input
                    autoFocus
                    type="number"
                    min={30}
                    max={2000}
                    value={weeklyGoal}
                    onChange={(e) =>
                      setWeeklyGoal(Math.max(30, Number(e.target.value) || 240))
                    }
                    onBlur={() => setEditingGoal(false)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") setEditingGoal(false);
                    }}
                    className="w-20 rounded-xl bg-white/80 ring-1 ring-black/10 px-2 py-1 text-center text-xs font-semibold text-ink outline-none"
                  />
                  <span className="text-xs text-muted">mins</span>
                </div>
              ) : (
                <div className="mt-1 text-xs text-muted">
                  {goalPct}% of {weeklyGoal}m goal
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-white/60 ring-1 ring-black/10 px-5 py-3 text-center shadow-sm">
              <div className="text-xs text-muted">Streak</div>
              <div className="mt-1 text-xl font-bold text-ink flex items-center justify-center gap-1">
                <Flame className="h-5 w-5 text-primary" />
                {streak}
              </div>
              <div className="mt-1 text-xs text-muted">days in a row</div>
            </div>

            <div className="rounded-2xl bg-white/60 ring-1 ring-black/10 px-5 py-3 text-center shadow-sm">
              <div className="text-xs text-muted">Total sessions</div>
              <div className="mt-1 text-xl font-bold text-ink">{sessions.length}</div>
              <div className="mt-1 text-xs text-muted">all time</div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full items-start">
        <div className={[PANEL, "p-5 h-[520px]"].join(" ")}>
          <div className="pointer-events-none absolute inset-0 rounded-3xl bg-[radial-gradient(700px_circle_at_0%_0%,rgba(167,139,250,0.12),transparent_55%)]" />
          <div className="relative z-10 space-y-4 overflow-y-auto h-full pr-1">
            <div className="text-sm font-semibold text-ink">Session setup</div>

            <div className="rounded-2xl bg-white/55 ring-1 ring-black/10 p-3">
              <div className="text-xs text-muted mb-2">Focus duration (minutes)</div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() =>
                    setCustomMinutes((m) => Math.max(1, Number(m) - 5))
                  }
                  className="h-8 w-8 rounded-xl bg-white/70 ring-1 ring-black/10 text-ink font-bold hover:bg-white transition"
                >
                  −
                </button>
                <input
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(e.target.value)}
                  type="number"
                  min={1}
                  max={180}
                  className="flex-1 text-center rounded-xl bg-white/70 ring-1 ring-black/10 px-3 py-1.5 text-sm font-semibold text-ink outline-none"
                />
                <button
                  onClick={() =>
                    setCustomMinutes((m) => Math.min(180, Number(m) + 5))
                  }
                  className="h-8 w-8 rounded-xl bg-white/70 ring-1 ring-black/10 text-ink font-bold hover:bg-white transition"
                >
                  +
                </button>
              </div>

              <div className="mt-2 flex gap-1.5 flex-wrap">
                {[15, 25, 30, 45, 50, 60].map((m) => (
                  <button
                    key={m}
                    onClick={() => setCustomMinutes(m)}
                    className={[
                      "rounded-xl px-2.5 py-1 text-xs font-semibold ring-1 ring-black/10 transition",
                      Number(customMinutes) === m
                        ? "bg-primary text-white"
                        : "bg-white/55 text-ink hover:bg-white/70",
                    ].join(" ")}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-white/55 ring-1 ring-black/10 p-3">
              <div className="text-xs text-muted mb-2">Break duration (minutes)</div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() =>
                    setCustomBreak((m) => Math.max(0, Number(m) - 1))
                  }
                  className="h-8 w-8 rounded-xl bg-white/70 ring-1 ring-black/10 text-ink font-bold hover:bg-white transition"
                >
                  −
                </button>
                <input
                  value={customBreak}
                  onChange={(e) => setCustomBreak(e.target.value)}
                  type="number"
                  min={0}
                  max={60}
                  className="flex-1 text-center rounded-xl bg-white/70 ring-1 ring-black/10 px-3 py-1.5 text-sm font-semibold text-ink outline-none"
                />
                <button
                  onClick={() =>
                    setCustomBreak((m) => Math.min(60, Number(m) + 1))
                  }
                  className="h-8 w-8 rounded-xl bg-white/70 ring-1 ring-black/10 text-ink font-bold hover:bg-white transition"
                >
                  +
                </button>
              </div>

              <div className="mt-2 flex gap-1.5 flex-wrap">
                {[0, 5, 10, 15].map((m) => (
                  <button
                    key={m}
                    onClick={() => setCustomBreak(m)}
                    className={[
                      "rounded-xl px-2.5 py-1 text-xs font-semibold ring-1 ring-black/10 transition",
                      Number(customBreak) === m
                        ? "bg-primary text-white"
                        : "bg-white/55 text-ink hover:bg-white/70",
                    ].join(" ")}
                  >
                    {m === 0 ? "None" : `${m}m`}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-white/55 ring-1 ring-black/10 p-3">
              <div className="text-xs text-muted mb-2">Session goal (optional)</div>
              <input
                value={sessionGoal}
                onChange={(e) => setSessionGoal(e.target.value)}
                placeholder="e.g. Finish intro section"
                className="w-full rounded-xl bg-white/70 ring-1 ring-black/10 px-3 py-2 text-sm text-ink placeholder:text-muted outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>

            <div className="rounded-2xl bg-white/55 ring-1 ring-black/10 p-3">
              <div className="text-xs text-muted mb-2">
                Reason (optional — type your own or pick one)
              </div>
              <input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Coursework, Reading, Deep work..."
                className="w-full rounded-xl bg-white/70 ring-1 ring-black/10 px-3 py-2 text-sm text-ink placeholder:text-muted outline-none focus:ring-2 focus:ring-primary/40 mb-2"
              />
              <div className="flex gap-1.5 flex-wrap">
                {REASON_SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => setReason(s)}
                    className={[
                      "rounded-xl px-2.5 py-1 text-xs font-semibold ring-1 ring-black/10 transition",
                      reason === s
                        ? "bg-primary text-white"
                        : "bg-white/55 text-ink hover:bg-white/70",
                    ].join(" ")}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {(reason || sessionGoal) && (
              <div className="rounded-2xl bg-white/55 ring-1 ring-black/10 p-3">
                <div className="text-xs text-muted">Tips</div>
                <div className="mt-2 text-sm text-ink">{tips[0]}</div>
                <div className="mt-1 text-xs text-muted">{tips[1]}</div>
              </div>
            )}
          </div>
        </div>

        <div
          className={[PANEL, "p-5 flex flex-col items-center justify-center h-[520px]"].join(
            " "
          )}
        >
          <div className="pointer-events-none absolute inset-0 rounded-3xl bg-[radial-gradient(700px_circle_at_50%_50%,rgba(167,139,250,0.14),transparent_65%)]" />
          <div
            className="pointer-events-none absolute inset-0 opacity-90 blur-3xl"
            style={{ background: timerPalette.glow }}
          />

          <div className="relative z-10 flex flex-col items-center w-full">
            <div className="flex items-center gap-2 text-xs text-muted mb-6">
              <Timer className="h-4 w-4" />
              <span className="capitalize font-medium">{phase} phase</span>
              {sessionGoal && (
                <span className="text-primary font-medium truncate max-w-[140px]">
                  · {sessionGoal}
                </span>
              )}
            </div>

            <div className="relative flex items-center justify-center scale-[0.88]">
              <svg width="280" height="280" className="-rotate-90">
                <defs>
                  <linearGradient id="focusTimerGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={timerPalette.start} />
                    <stop offset="50%" stopColor={timerPalette.mid} />
                    <stop offset="100%" stopColor={timerPalette.end} />
                  </linearGradient>
                </defs>

                <circle
                  cx="140"
                  cy="140"
                  r="120"
                  fill="none"
                  stroke="rgba(255,255,255,0.28)"
                  strokeWidth="16"
                />

                <circle
                  cx="140"
                  cy="140"
                  r="120"
                  fill="none"
                  stroke="url(#focusTimerGradient)"
                  strokeWidth="16"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  style={{
                    transition: "stroke-dashoffset 1s linear",
                    filter: "drop-shadow(0 0 10px rgba(255,255,255,0.22))",
                  }}
                />
              </svg>

              <div className="absolute inset-[42px] rounded-full bg-white/30 backdrop-blur-xl ring-1 ring-white/30 shadow-[inset_0_1px_24px_rgba(255,255,255,0.22)]" />

              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className="text-6xl font-bold tracking-tight text-ink tabular-nums">
                  {pad(mins)}:{pad(secs)}
                </div>
                <div className="mt-2 text-sm text-muted">
                  {phase === "focus"
                    ? `${focusMinutes}m focus`
                    : `${breakMinutes}m break`}
                </div>
              </div>
            </div>

            {justCompleted && (
              <div className="mt-2 flex items-center gap-2 rounded-2xl bg-white/60 ring-1 ring-black/10 px-4 py-2 text-sm font-semibold text-ink">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                Session logged ✓
              </div>
            )}

            <div className="mt-4 flex gap-3">
              {!running ? (
                <button
                  onClick={start}
                  className="inline-flex items-center gap-2 rounded-2xl bg-primary text-white px-8 py-3 text-sm font-semibold shadow-sm hover:bg-primaryDark transition active:scale-[0.98]"
                >
                  <Play className="h-4 w-4" />
                  Start
                </button>
              ) : (
                <button
                  onClick={pause}
                  className="inline-flex items-center gap-2 rounded-2xl bg-white/80 ring-1 ring-black/10 px-8 py-3 text-sm font-semibold text-ink shadow-sm hover:bg-white transition active:scale-[0.98]"
                >
                  <Pause className="h-4 w-4" />
                  Pause
                </button>
              )}

              <button
                onClick={reset}
                className="inline-flex items-center gap-2 rounded-2xl bg-white/60 ring-1 ring-black/10 px-5 py-3 text-sm font-semibold text-ink shadow-sm hover:bg-white/75 transition active:scale-[0.98]"
              >
                <RotateCcw className="h-4 w-4" />
                Reset
              </button>
            </div>

            <div className="mt-3 text-xs text-muted">
              {focusMinutes}m focus {breakMinutes > 0 ? `+ ${breakMinutes}m break` : "· no break"}
            </div>
          </div>
        </div>

        <div className={[PANEL, "p-5 h-[520px]"].join(" ")}>
          <div className="pointer-events-none absolute inset-0 rounded-3xl bg-[radial-gradient(700px_circle_at_100%_0%,rgba(99,102,241,0.10),transparent_55%)]" />
          <div className="relative z-10 flex flex-col h-full">
            <div className="text-sm font-semibold text-ink mb-4">Recent sessions</div>

            {loading ? (
              <div className="text-sm text-muted">Loading...</div>
            ) : sessions.length === 0 ? (
              <div className="rounded-2xl bg-white/55 ring-1 ring-black/10 px-3 py-4 text-sm text-muted text-center">
                No sessions yet. Start your first one!
              </div>
            ) : (
              <div className="space-y-2 overflow-y-auto pr-1 flex-1">
                {sessions.slice(0, 12).map((s) => (
                  <div
                    key={s.id}
                    className="rounded-2xl bg-white/55 ring-1 ring-black/10 px-3 py-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-semibold text-sm text-ink">{s.minutes}m</div>
                      <div className="text-xs text-muted">{s.date}</div>
                    </div>
                    {s.reason && <div className="mt-0.5 text-xs text-muted">{s.reason}</div>}
                    {s.goal && <div className="mt-1 text-xs text-primary truncate">→ {s.goal}</div>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}