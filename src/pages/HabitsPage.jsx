import { useEffect, useMemo, useState, useCallback } from "react";
import { Plus, CheckCircle2, Flame, CalendarDays, Target, Trash2, Minus } from "lucide-react";
import { ChevronDown } from "lucide-react";
import CoachPanel from '../components/CoachPanel';
import { useAuth } from '../context/AuthContext';

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";

const SURFACE =
  "relative rounded-3xl border border-white/30 bg-white/55 backdrop-blur-xl shadow-[0_24px_70px_rgba(17,24,39,0.12)]";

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

function getWeeklyTarget(schedule) {
  if (!schedule) return 7;
  const s = schedule.toLowerCase();
  if (s.includes("daily"))   return 7;
  if (s.includes("weekday")) return 5;
  if (s.includes("3x"))      return 3;
  if (s.includes("2x"))      return 2;
  if (s.includes("weekly"))  return 1;
  const match = s.match(/(\d+)x/);
  if (match) return parseInt(match[1]);
  return 7;
}

function getWeeklyCount(habit) {
  const keys = weekKeys(new Date());
  const comps = habit.completions || {};
  return keys.reduce((acc, k) => acc + (Number(comps[k]) || 0), 0);
}

function getTodayCount(habit) {
  const today = ymd(new Date());
  return Number(habit.completions?.[today]) || 0;
}

function computeStreak(habit) {
  const comps = habit.completions || {};
  const target = getWeeklyTarget(habit.schedule);
  let streak = 0;
  const today = new Date();
  for (let w = 0; w < 52; w++) {
    const weekStart = startOfWeekMonday(addDays(today, -w * 7));
    const keys = Array.from({ length: 7 }, (_, i) => ymd(addDays(weekStart, i)));
    const weekCount = keys.reduce((acc, k) => acc + (Number(comps[k]) || 0), 0);
    if (weekCount >= target) streak++;
    else if (w > 0) break;
  }
  return streak;
}

function getTrackingStatus(weeklyCount, target) {
  if (weeklyCount >= target) return "complete";
  const today = new Date();
  const dayOfWeek = today.getDay() === 0 ? 6 : today.getDay() - 1;
  const daysLeft = 6 - dayOfWeek;
  const needed = target - weeklyCount;
  if (needed <= daysLeft) return "ontrack";
  if (needed === daysLeft + 1) return "atrisk";
  return "missed";
}

function StatusDots({ weeklyCount, target }) {
  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: target }).map((_, i) => (
        <div key={i} className={[
          "rounded-full transition-all",
          target <= 7 ? "h-2.5 w-2.5" : "h-2 w-2",
          i < weeklyCount ? "bg-primary" : "bg-black/10",
        ].join(" ")} />
      ))}
    </div>
  );
}

function prettyDay(k) {
  const [yy, mm, dd] = k.split("-").map(Number);
  const d = new Date(yy, mm - 1, dd);
  return d.toLocaleDateString(undefined, { weekday: "short" });
}

function prettyDate(k) {
  const [yy, mm, dd] = k.split("-").map(Number);
  const d = new Date(yy, mm - 1, dd);
  return d.toLocaleDateString(undefined, { day: "2-digit", month: "short" });
}

function Pill({ children, cls }) {
  return (
    <span className={["inline-flex items-center gap-2 rounded-2xl px-3 py-1.5 text-xs border", cls].join(" ")}>
      {children}
    </span>
  );
}

function MascotBg({ src, className = "" }) {
  return (
    <div className={["pointer-events-none absolute inset-0 overflow-hidden rounded-3xl", className].join(" ")}>
      <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover object-right-top" loading="lazy" decoding="async" />
      <div className="absolute inset-0 bg-white/55" />
      <div className="absolute inset-0 bg-lilac/25 mix-blend-multiply" />
    </div>
  );
}

function Donut({ value, label, sublabel }) {
  const v = Math.max(0, Math.min(100, value));
  const ring = `conic-gradient(var(--color-primary) ${v}%, rgba(17,24,39,0.10) 0)`;
  return (
    <div className={[SURFACE, "p-5 overflow-hidden"].join(" ")}>
      <MascotBg src="/mascots/AI-Generated-Image-CAT-Computer.png" />
      <div className="relative z-10">
        <div className="flex items-center justify-between gap-3">
          <div className="font-semibold text-ink">{label}</div>
          <div className="text-xs text-muted">{sublabel}</div>
        </div>
        <div className="mt-5 flex items-center justify-between gap-5">
          <div className="relative grid place-items-center">
            <div className="h-[140px] w-[140px] rounded-full p-[10px] shadow-[0_18px_60px_rgba(17,24,39,0.14)]" style={{ background: ring }}>
              <div className="h-full w-full rounded-full bg-white/70 backdrop-blur-xl ring-1 ring-black/5 grid place-items-center">
                <div className="text-center">
                  <div className="text-3xl font-bold tracking-tight text-ink">{v}%</div>
                  <div className="mt-1 text-xs text-muted">this week</div>
                </div>
              </div>
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <div className="rounded-2xl bg-white/70 ring-1 ring-black/5 p-4">
              <div className="text-sm font-semibold text-ink">Weekly focus</div>
              <div className="mt-1 text-sm text-muted leading-relaxed">Keep it small. One clean win at a time.</div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white/70 ring-1 ring-black/5 p-3">
                <div className="text-xs text-muted">Streak</div>
                <div className="mt-1 font-semibold text-ink">{Math.max(0, Math.round(v / 10))} wks</div>
              </div>
              <div className="rounded-2xl bg-white/70 ring-1 ring-black/5 p-3">
                <div className="text-xs text-muted">Progress</div>
                <div className="mt-1 font-semibold text-ink">{v >= 70 ? "Strong" : v >= 40 ? "Building" : "Starting"}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function HabitRow({ habit, todayKey, onIncrement, onDecrement, onDelete }) {
  const target      = getWeeklyTarget(habit.schedule);
  const weeklyCount = getWeeklyCount(habit);
  const todayCount  = getTodayCount(habit);
  const streak      = computeStreak(habit);
  const status      = getTrackingStatus(weeklyCount, target);

  const statusConfig = {
    complete: { label: "Target hit! 🎉", cls: "bg-emerald-50 text-emerald-600 border-emerald-200" },
    ontrack:  { label: "On track",        cls: "bg-blue-50 text-blue-600 border-blue-200" },
    atrisk:   { label: "At risk ⚠️",      cls: "bg-amber-50 text-amber-600 border-amber-200" },
    missed:   { label: "Target missed",   cls: "bg-red-50 text-red-500 border-red-200" },
  };

  const sc = statusConfig[status];

  return (
    <div className={[SURFACE, "px-5 py-4 transition hover:shadow-[0_30px_80px_rgba(17,24,39,0.14)] hover:-translate-y-[1px]"].join(" ")}>
      <div className="pointer-events-none absolute inset-0 rounded-3xl bg-[radial-gradient(600px_circle_at_0%_0%,rgba(167,139,250,0.14),transparent_55%),radial-gradient(500px_circle_at_100%_60%,rgba(244,114,182,0.10),transparent_55%)]" />
      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="font-semibold text-ink truncate">{habit.title}</div>
            <Pill cls="border-white/60 bg-white/55 text-ink shadow-sm shadow-black/5">
              <span className="h-5 w-5 rounded-xl bg-white/70 ring-1 ring-black/5 grid place-items-center">
                <Target className="h-3.5 w-3.5 text-primary" />
              </span>
              <span className="font-semibold">{habit.schedule}</span>
            </Pill>
            <Pill cls="border-white/60 bg-white/55 text-ink shadow-sm shadow-black/5">
              <Flame className="h-3.5 w-3.5 text-primary" />
              <span className="font-semibold">{streak}wk</span>
            </Pill>
          </div>
          <div className="mt-3 flex items-center gap-3 flex-wrap">
            <StatusDots weeklyCount={weeklyCount} target={target} />
            <span className="text-xs font-semibold text-ink">{weeklyCount}/{target} this week</span>
            <span className={["inline-flex items-center rounded-xl px-2.5 py-0.5 text-xs font-semibold border", sc.cls].join(" ")}>
              {sc.label}
            </span>
          </div>
          {todayCount > 0 && (
            <div className="mt-1.5 text-xs text-muted">
              Logged <span className="font-semibold text-ink">{todayCount}×</span> today
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0 mt-1">
          {todayCount > 0 && (
            <button onClick={onDecrement}
              className="h-9 w-9 rounded-2xl grid place-items-center ring-1 ring-black/10 bg-white/70 text-muted hover:bg-white hover:text-red-400 transition shadow-sm shadow-black/5"
              aria-label="Remove completion"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
          )}
          <button onClick={onIncrement}
            className={["h-10 w-10 rounded-2xl grid place-items-center ring-1 ring-black/10 transition shadow-sm shadow-black/5",
              todayCount > 0 ? "bg-primary text-white hover:bg-primaryDark" : "bg-white/70 text-primary hover:bg-white"].join(" ")}
            aria-label="Log completion"
          >
            <CheckCircle2 className="h-4 w-4" />
          </button>
          <button onClick={onDelete}
            className="h-10 w-10 rounded-2xl grid place-items-center ring-1 ring-black/10 bg-white/70 text-muted hover:bg-white transition shadow-sm shadow-black/5"
            aria-label="Delete habit"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

function WeeklyGrid({ habits, selectedId, setSelectedId }) {
  const keys = useMemo(() => weekKeys(new Date()), []);
  const selected = habits.find((h) => h.id === selectedId) || habits[0];
  const target = selected ? getWeeklyTarget(selected.schedule) : 1;

  return (
    <div className={[SURFACE, "p-5 overflow-hidden"].join(" ")}>
      <div className="pointer-events-none absolute inset-0 rounded-3xl bg-[radial-gradient(650px_circle_at_10%_0%,rgba(167,139,250,0.18),transparent_55%),radial-gradient(650px_circle_at_90%_60%,rgba(99,102,241,0.10),transparent_55%)]" />
      <div className="relative flex items-center justify-between gap-3">
        <div className="font-semibold text-ink">This week</div>
        <div className="text-xs text-muted">{prettyDate(keys[0])} – {prettyDate(keys[6])}</div>
      </div>
      <div className="relative mt-4 flex flex-wrap gap-2">
        {habits.map((h) => (
          <button key={h.id} onClick={() => setSelectedId(h.id)}
            className={["rounded-2xl px-3 py-1.5 text-xs ring-1 ring-black/10 transition shadow-sm shadow-black/5",
              h.id === selected?.id ? "bg-white/75 text-ink" : "bg-white/55 text-muted hover:text-ink hover:bg-white/70"].join(" ")}
          >
            {h.title}
          </button>
        ))}
      </div>
      <div className="relative mt-4 grid grid-cols-7 gap-2">
        {keys.map((k) => {
          const count = selected ? (Number(selected.completions?.[k]) || 0) : 0;
          const filled = count > 0;
          return (
            <div key={k} className={["rounded-2xl p-3 text-center ring-1 ring-black/10 shadow-sm shadow-black/5",
              filled ? "bg-white/75" : "bg-white/55"].join(" ")}
            >
              <div className="text-[11px] text-muted">{prettyDay(k)}</div>
              <div className="mt-1 text-xs font-semibold text-ink">{k.split("-")[2]}</div>
              {count > 1 ? (
                <div className="mt-2 text-[10px] font-bold text-primary">{count}×</div>
              ) : (
                <div className={["mt-2 h-2.5 w-2.5 rounded-full mx-auto",
                  filled ? "bg-primary" : "bg-white/70 ring-1 ring-black/10"].join(" ")} />
              )}
            </div>
          );
        })}
      </div>
      {selected && (
        <div className="relative mt-3 flex items-center gap-2">
          <StatusDots weeklyCount={getWeeklyCount(selected)} target={target} />
          <span className="text-xs text-muted font-medium">
            {getWeeklyCount(selected)}/{target} completed this week
          </span>
        </div>
      )}
    </div>
  );
}

function OverviewMini({ habits }) {
  const totalHabits = habits.length;
  const totalWeeklyTarget = habits.reduce((acc, h) => acc + getWeeklyTarget(h.schedule), 0);
  const totalWeeklyDone   = habits.reduce((acc, h) => acc + getWeeklyCount(h), 0);
  const pct = totalWeeklyTarget ? Math.round((totalWeeklyDone / totalWeeklyTarget) * 100) : 0;
  const onTrack = habits.filter(h => {
    const status = getTrackingStatus(getWeeklyCount(h), getWeeklyTarget(h.schedule));
    return status === "complete" || status === "ontrack";
  }).length;

  return (
    <div className={[SURFACE, "p-5 overflow-hidden"].join(" ")}>
      <div className="pointer-events-none absolute inset-0 rounded-3xl bg-[radial-gradient(650px_circle_at_0%_0%,rgba(244,114,182,0.14),transparent_55%),radial-gradient(650px_circle_at_100%_50%,rgba(167,139,250,0.16),transparent_55%)]" />
      <div className="relative">
        <div className="font-semibold text-ink">Overview</div>
        <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-2xl bg-white/60 ring-1 ring-black/10 p-3 shadow-sm shadow-black/5">
            <div className="text-xs text-muted">On track</div>
            <div className="mt-1 font-semibold text-ink">{onTrack}/{totalHabits}</div>
          </div>
          <div className="rounded-2xl bg-white/60 ring-1 ring-black/10 p-3 shadow-sm shadow-black/5">
            <div className="text-xs text-muted">This week</div>
            <div className="mt-1 font-semibold text-ink">{pct}%</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HabitsPage() {
  const { token } = useAuth();
  const [habits, setHabits]         = useState([]);
  const [loading, setLoading]       = useState(true);
  const [title, setTitle]           = useState("");
  const [schedule, setSchedule]     = useState("Daily");
  const [selectedId, setSelectedId] = useState(null);
  const [privacyMode, setPrivacyMode] = useState(() => {
    const prefs = JSON.parse(localStorage.getItem("cognivive_account_prefs") || "{}");
    return prefs.privacyMode || false;
  });

  useEffect(() => {
    const handler = () => {
      const prefs = JSON.parse(localStorage.getItem("cognivive_account_prefs") || "{}");
      setPrivacyMode(prefs.privacyMode || false);
    };
    window.addEventListener("cognivive_prefs_changed", handler);
    return () => window.removeEventListener("cognivive_prefs_changed", handler);
  }, []);

  const authHeaders = useCallback(() => ({
    "Content-Type": "application/json",
    "Authorization": `Bearer ${token}`,
  }), [token]);

  const fetchHabits = useCallback(async () => {
    try {
      const res = await fetch(`${API}/api/habits/`, { headers: authHeaders() });
      const data = await res.json();
      setHabits(data);
      if (data.length > 0) setSelectedId((prev) => prev || data[0].id);
    } catch (e) {
      console.error("Failed to fetch habits", e);
    } finally {
      setLoading(false);
    }
  }, [authHeaders]);

  useEffect(() => { fetchHabits(); }, [fetchHabits]);

  const todayKey    = ymd(new Date());
  const todayPretty = new Date().toLocaleDateString(undefined, { weekday: "long", day: "2-digit", month: "long" });
  const canAdd      = title.trim().length >= 2;

  async function addHabit() {
    const t = title.trim();
    if (t.length < 2) return;
    const res = await fetch(`${API}/api/habits/`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ title: t, schedule }),
    });
    const newHabit = await res.json();
    setHabits((p) => [newHabit, ...p]);
    setTitle("");
    setSelectedId(newHabit.id);
    window.dispatchEvent(new Event("cognivive:changed"));
  }

  async function logCompletion(id, action = "increment") {
    await fetch(`${API}/api/habits/${id}/complete`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ date: todayKey, action }),
    });
    setHabits((p) => p.map((h) => {
      if (h.id !== id) return h;
      const comps = { ...(h.completions || {}) };
      const current = Number(comps[todayKey]) || 0;
      if (action === "increment") comps[todayKey] = current + 1;
      else { if (current <= 1) delete comps[todayKey]; else comps[todayKey] = current - 1; }
      return { ...h, completions: comps };
    }));
    window.dispatchEvent(new Event("cognivive:changed"));
  }

  async function removeHabit(id) {
    await fetch(`${API}/api/habits/${id}`, { method: "DELETE", headers: authHeaders() });
    setHabits((p) => p.filter((h) => h.id !== id));
    window.dispatchEvent(new Event("cognivive:changed"));
  }

  const totalWeeklyTarget = habits.reduce((acc, h) => acc + getWeeklyTarget(h.schedule), 0);
  const totalWeeklyDone   = habits.reduce((acc, h) => acc + getWeeklyCount(h), 0);
  const weekPct = totalWeeklyTarget ? Math.round((totalWeeklyDone / totalWeeklyTarget) * 100) : 0;

  if (loading) {
    return <div className="flex items-center justify-center h-40 text-muted text-sm">Loading habits...</div>;
  }

  return (
    <>
      <div className="space-y-6 min-w-0">
        <div className="flex items-start justify-between gap-6">
          <div>
            <div className="text-sm text-muted">Habits</div>
            <div className="mt-1 text-2xl font-bold tracking-tight text-ink">Build consistency</div>
            <div className="mt-2 text-sm text-muted">{todayPretty}</div>
          </div>
          <Pill cls="border-white/40 bg-white/55 text-ink shadow-sm shadow-black/5">
            <CalendarDays className="h-3.5 w-3.5 text-primary" />
            <span className="font-semibold">{todayKey}</span>
          </Pill>
        </div>

        <div className={[SURFACE, "p-6 overflow-hidden"].join(" ")}>
          <div className="pointer-events-none absolute inset-0 rounded-3xl bg-[radial-gradient(700px_circle_at_0%_0%,rgba(167,139,250,0.20),transparent_55%),radial-gradient(700px_circle_at_100%_50%,rgba(244,114,182,0.12),transparent_55%)]" />
          <div className="relative flex items-center justify-between gap-4">
            <div className="font-semibold text-ink">New habit</div>
            <div className="text-xs text-muted">Saved to your account</div>
          </div>
          <div className="relative mt-4 grid grid-cols-1 md:grid-cols-[1fr_160px_140px] gap-3">
            <input value={title} onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addHabit()}
              placeholder="e.g. Stretch, Read, Walk"
              className="w-full rounded-2xl bg-white/60 ring-1 ring-black/10 px-4 py-3 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-[color:var(--color-primary)] shadow-sm shadow-black/5"
            />
            <div className="relative">
              <select value={schedule} onChange={(e) => setSchedule(e.target.value)}
                className="w-full appearance-none rounded-2xl bg-white/60 ring-1 ring-black/10 px-4 py-3 pr-10 text-sm text-ink shadow-sm shadow-black/5 transition hover:bg-white/75 focus:outline-none focus:ring-2 focus:ring-[color:var(--color-primary)]"
              >
                <option>Daily</option>
                <option>Weekdays</option>
                <option>3x/week</option>
                <option>2x/week</option>
                <option>Weekly</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
            </div>
            <button onClick={addHabit} disabled={!canAdd}
              className={["inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm transition shadow-sm shadow-black/5 ring-1 ring-black/10",
                canAdd ? "bg-primary hover:bg-primaryDark text-white" : "bg-white/50 text-muted cursor-not-allowed"].join(" ")}
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </div>
        </div>

        <WeeklyGrid habits={habits} selectedId={selectedId} setSelectedId={setSelectedId} />

        <div className={[SURFACE, "p-5 overflow-hidden"].join(" ")}>
          <div className="pointer-events-none absolute inset-0 rounded-3xl bg-[radial-gradient(650px_circle_at_0%_0%,rgba(244,114,182,0.14),transparent_55%),radial-gradient(650px_circle_at_100%_60%,rgba(99,102,241,0.10),transparent_55%)]" />
          <MascotBg src="/mascots/AI-Generated-Image-CAT-DRAW.png" />
          <div className="relative font-semibold text-ink">Tip</div>
          <div className="relative mt-2 text-sm text-ink/100 leading-relaxed">
            Keep habits small and specific. Consistency beats intensity.
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="font-semibold text-ink">This week</div>
          <div className="text-xs text-muted">{habits.length} habits</div>
        </div>

        {privacyMode ? (
          <div className="rounded-3xl bg-card border border-lavender shadow-sm p-6 text-center text-sm text-muted">
            🔒 Habit history hidden in privacy mode
          </div>
        ) : (
          <div className="space-y-4">
            {habits.length === 0 && (
              <div className="text-sm text-muted text-center py-6">No habits yet. Add one above!</div>
            )}
            {habits.map((h) => (
              <HabitRow key={h.id} habit={h} todayKey={todayKey}
                onIncrement={() => logCompletion(h.id, "increment")}
                onDecrement={() => logCompletion(h.id, "decrement")}
                onDelete={() => removeHabit(h.id)}
              />
            ))}
          </div>
        )}
      </div>

      <div className="space-y-6">
        <Donut value={weekPct} label="Consistency" sublabel="This week" />
        <CoachPanel habits={habits} />
        <OverviewMini habits={habits} />
      </div>
    </>
  );
}