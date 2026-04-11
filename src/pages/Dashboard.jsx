import { useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, CheckCircle2, Flame, Timer } from "lucide-react";
import HeroCard from "../components/HeroCard";
import StatCard from "../components/StatCard";
import Notifications from "../components/Notifications";
import ProgressCard from "../components/ProgressCard";
import CuteMessageCard from "../components/CuteMessageCard";
import MoodCheckInModal from "../components/MoodCheckInModal";
import SearchPalette from "../components/SearchPalette";
import { useAuth } from "../context/AuthContext";
import { addNotification } from "../lib/notifications";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";

const SURFACE =
  "relative rounded-3xl border border-white/30 bg-white/55 backdrop-blur-xl shadow-[0_24px_70px_rgba(17,24,39,0.12)]";
const PANEL =
  "relative rounded-3xl border border-white/30 bg-white/55 backdrop-blur-xl shadow-[0_24px_70px_rgba(17,24,39,0.12)] overflow-hidden";

function pad(n) { return String(n).padStart(2, "0"); }
function ymd(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }

function entryDate(entry) {
  const ts = Number(entry.createdAt);
  if (!ts) return "";
  return ymd(new Date(ts));
}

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
function getWeeklyFocusGoal() {
  try {
    const raw = localStorage.getItem("cognivive_focus_weekly_goal_v1");
    const value = Number(raw);
    return Number.isFinite(value) && value > 0 ? value : 240;
  } catch {
    return 240;
  }
}
function computeLevelFromXp(xp) {
  const safe = Math.max(0, Number(xp) || 0);
  return { level: Math.floor(safe / 500) + 1, inLevel: safe % 500, toNext: 500 };
}

function scoreFromSignals({ moodAvg7d, journal7d, habits7d, focusMinutes7d }) {
  const mood    = moodAvg7d == null ? 0 : clamp((Number(moodAvg7d) / 10) * 35, 0, 35);
  const journal = clamp((Number(journal7d) / 7) * 25, 0, 25);
  const habits  = clamp((Number(habits7d) / 10) * 20, 0, 20);
  const focus   = clamp((Number(focusMinutes7d) / getWeeklyFocusGoal()) * 20, 0, 20);
  return Math.round(mood + journal + habits + focus);
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { token } = useAuth();

  const [isMoodOpen,   setIsMoodOpen]   = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [journal,      setJournal]      = useState([]);
  const [habits,       setHabits]       = useState([]);
  const [sessions,     setSessions]     = useState([]);

  const authHeaders = useCallback(() => ({
    "Content-Type": "application/json",
    "Authorization": `Bearer ${token}`,
  }), [token]);

  const loadAll = useCallback(async () => {
    try {
      const [jRes, hRes, fRes] = await Promise.all([
        fetch(`${API}/api/journal`,  { headers: authHeaders() }),
        fetch(`${API}/api/habits/`,  { headers: authHeaders() }),
        fetch(`${API}/api/focus`,    { headers: authHeaders() }),
      ]);
      const [jData, hData, fData] = await Promise.all([
        jRes.json(), hRes.json(), fRes.json(),
      ]);
      if (Array.isArray(jData)) setJournal(jData);
      if (Array.isArray(hData)) setHabits(hData);
      if (Array.isArray(fData)) setSessions(fData);
    } catch (e) {
      console.error("Dashboard load error", e);
    }
  }, [authHeaders]);

  useEffect(() => {
    loadAll();
    window.addEventListener("cognivive:changed", loadAll);
    return () => window.removeEventListener("cognivive:changed", loadAll);
  }, [loadAll]);

  const today = useMemo(() => ymd(new Date()), []);

  const last7dates = useMemo(() => {
    const s = new Set();
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      s.add(ymd(d));
    }
    return s;
  }, []);

  const journalDoneToday = useMemo(() =>
    journal.some(e => entryDate(e) === today),
  [journal, today]);

  const journal7d = useMemo(() =>
    journal.filter(e => last7dates.has(entryDate(e))).length,
  [journal, last7dates]);

  const moodAvg7d = useMemo(() => {
    const recent = journal.filter(e => last7dates.has(entryDate(e)));
    if (!recent.length) return null;
    const sum = recent.reduce((a, b) => a + (Number(b.mood) || 0), 0);
    return Math.round((sum / recent.length) * 10) / 10;
  }, [journal, last7dates]);

  const habitsDoneToday = useMemo(() =>
    habits.some(h => Boolean(h?.completions?.[today])),
  [habits, today]);

  const weekKeysNow = useMemo(() => weekKeys(new Date()), []);
  const habits7d = useMemo(() =>
    habits.reduce((acc, h) => {
      const c = h.completions || {};
      return acc + weekKeysNow.reduce((a, k) => a + (c[k] ? 1 : 0), 0);
    }, 0),
  [habits, weekKeysNow]);

  const focusMinutes7d = useMemo(() =>
    sessions
      .filter(s => last7dates.has(s.date))
      .reduce((acc, s) => acc + (Number(s.minutes) || 0), 0),
  [sessions, last7dates]);

  const derivedLevel = useMemo(() => {
    const approxXp = journal.length * 15 + habits7d * 8 + focusMinutes7d;
    return computeLevelFromXp(approxXp);
  }, [journal.length, habits7d, focusMinutes7d]);

  const cognitiveScore = useMemo(() =>
    scoreFromSignals({ moodAvg7d, journal7d, habits7d, focusMinutes7d }),
  [moodAvg7d, journal7d, habits7d, focusMinutes7d]);

  // Fire real notifications once per day, only when the action is actually done
  useEffect(() => {
    if (!journalDoneToday) return;
    const key = `cognivive_notif_journal_${today}`;
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, "1");
    addNotification({ text: "Journal entry saved — streak updated!", time: "Just now" });
  }, [journalDoneToday, today]);

  useEffect(() => {
    if (!habitsDoneToday) return;
    const key = `cognivive_notif_habit_${today}`;
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, "1");
    addNotification({ text: "Habit logged today — nice consistency!", time: "Just now" });
  }, [habitsDoneToday, today]);

  const actionItems = useMemo(() => {
    const items = [];

    items.push(journalDoneToday ? {
      key: "journal_done", title: "Journal done today", meta: "Keep the streak",
      action: () => navigate("/journal"), icon: <CheckCircle2 className="h-3.5 w-3.5" />, done: true,
    } : {
      key: "journal", title: "Write a journal entry", meta: "+15 XP",
      action: () => navigate("/journal"), icon: <ArrowRight className="h-3.5 w-3.5" />,
    });

    items.push(habitsDoneToday ? {
      key: "habit_done", title: "Habits logged today", meta: "Nice consistency",
      action: () => navigate("/habits"), icon: <CheckCircle2 className="h-3.5 w-3.5" />, done: true,
    } : {
      key: "habit", title: "Complete one habit", meta: "+8 XP",
      action: () => navigate("/habits"), icon: <ArrowRight className="h-3.5 w-3.5" />,
    });

    items.push({
      key: "mood", title: "Mood check-in", meta: "+10 XP",
      action: () => setIsMoodOpen(true), icon: <ArrowRight className="h-3.5 w-3.5" />,
    });

    items.push({
      key: "game", title: "Play a quick game", meta: "Reset your brain",
      action: () => navigate("/games"), icon: <ArrowRight className="h-3.5 w-3.5" />,
    });

    const focusNow = focusMinutes7d < 60;
    items.push({
      key: "focus",
      title: focusNow ? "Start a focus session" : "Do another focus block",
      meta: focusNow ? "Build momentum" : "Keep the streak going",
      action: () => navigate("/focus"),
      icon: <Timer className="h-3.5 w-3.5" />,
      done: !focusNow,
    });

    return items.slice(0, 5);
  }, [journalDoneToday, habitsDoneToday, focusMinutes7d, navigate]);

  return (
    <>
      <div className="space-y-6 min-w-0">
        <HeroCard
          onOpenMood={() => setIsMoodOpen(true)}
          onOpenSearch={() => setIsSearchOpen(true)}
        />

        <div className="grid grid-cols-3 gap-4">
          <StatCard title="Level" value={String(derivedLevel.level)} />
          <StatCard
            title="Mood Average (7d)"
            value={moodAvg7d == null ? "—" : String(moodAvg7d)}
          />
          <StatCard title="Cognitive Score" value={`${cognitiveScore}/100`} />
        </div>

        <div className={[SURFACE, "p-5 overflow-hidden"].join(" ")}>
          <div className="pointer-events-none absolute inset-0 rounded-3xl bg-[radial-gradient(700px_circle_at_0%_0%,rgba(167,139,250,0.16),transparent_55%),radial-gradient(700px_circle_at_100%_50%,rgba(244,114,182,0.10),transparent_55%)]" />

          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="font-semibold text-ink text-sm">Action Center</div>
            <button type="button" onClick={() => setIsSearchOpen(true)}
              className="rounded-2xl bg-white/60 ring-1 ring-black/10 px-3 py-1.5 text-xs font-semibold text-ink shadow-sm shadow-black/5 hover:bg-white/70 active:scale-[0.99]"
            >
              Quick actions
            </button>
          </div>

          <div className="relative z-10 mt-3 grid grid-cols-2 gap-3">

            <div className="space-y-2">
              {actionItems.map((it) => (
                <button key={it.key} type="button" onClick={it.action}
                  className="w-full text-left rounded-2xl bg-white/60 ring-1 ring-black/10 px-3 py-2.5 shadow-sm shadow-black/5 hover:bg-white/70 active:scale-[0.995] transition"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-ink truncate">{it.title}</div>
                      <div className="text-[10px] text-muted truncate">{it.meta}</div>
                    </div>
                    <div className={["shrink-0 rounded-xl ring-1 ring-black/10 p-1.5",
                      it.done ? "bg-emerald-50/70" : "bg-white/60"].join(" ")}>
                      {it.icon}
                    </div>
                  </div>
                </button>
              ))}
            </div>

            <div className="rounded-2xl bg-white/60 ring-1 ring-black/10 p-3.5 shadow-sm shadow-black/5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div className="text-xs font-semibold text-ink">Level progress</div>
                  <div className="text-[10px] text-muted">{derivedLevel.inLevel}/{derivedLevel.toNext}</div>
                </div>

                <div className="mt-2 h-1.5 rounded-full bg-black/5 overflow-hidden">
                  <div className="h-full rounded-full bg-black/20"
                    style={{ width: `${clamp((derivedLevel.inLevel / derivedLevel.toNext) * 100, 0, 100)}%` }}
                  />
                </div>

                <div className="mt-3 grid grid-cols-2 gap-1.5">
                  <div className="rounded-xl bg-white/55 ring-1 ring-black/10 px-2.5 py-2.5">
                    <div className="text-[10px] text-muted">Journal (7d)</div>
                    <div className="mt-0.5 text-base font-semibold text-ink">{journal7d}</div>
                  </div>
                  <div className="rounded-xl bg-white/55 ring-1 ring-black/10 px-2.5 py-2.5">
                    <div className="text-[10px] text-muted">Habits (7d)</div>
                    <div className="mt-0.5 text-base font-semibold text-ink">{habits7d}</div>
                  </div>
                  <div className="rounded-xl bg-white/55 ring-1 ring-black/10 px-2.5 py-2.5">
                    <div className="text-[10px] text-muted">Focus (7d)</div>
                    <div className="mt-0.5 text-base font-semibold text-ink">{focusMinutes7d}m</div>
                  </div>
                  <div className="rounded-xl bg-white/55 ring-1 ring-black/10 px-2.5 py-2.5">
                    <div className="text-[10px] text-muted">Streak</div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-base font-semibold text-ink">
                      <Flame className="h-3.5 w-3.5" />
                      <span>{journalDoneToday ? "Active" : "At risk"}</span>
                    </div>
                  </div>
                </div>
              </div>

              <button type="button" onClick={() => navigate("/insights")}
                className="mt-2 w-full rounded-2xl bg-white/65 ring-1 ring-black/10 px-3 py-1.5 text-xs font-semibold text-ink shadow-sm shadow-black/5 hover:bg-white/75 active:scale-[0.99]"
              >
                View insights
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className={PANEL}>
          <div className="pointer-events-none absolute inset-0 rounded-3xl bg-[radial-gradient(700px_circle_at_0%_0%,rgba(167,139,250,0.14),transparent_55%),radial-gradient(700px_circle_at_100%_50%,rgba(244,114,182,0.10),transparent_55%)]" />
          <div className="relative z-10"><Notifications /></div>
        </div>

        <div className="space-y-2">
          <div className={PANEL}>
            <div className="pointer-events-none absolute inset-0 rounded-3xl bg-[radial-gradient(700px_circle_at_0%_0%,rgba(167,139,250,0.12),transparent_55%),radial-gradient(700px_circle_at_100%_50%,rgba(99,102,241,0.10),transparent_55%)]" />
            <div className="relative z-10">
              <ProgressCard title="Weekly consistency"
                value={clamp(Math.round(((journal7d + Math.min(habits7d, 7)) / 14) * 100), 0, 100)}
              />
            </div>
          </div>
          <div className={PANEL}>
            <div className="pointer-events-none absolute inset-0 rounded-3xl bg-[radial-gradient(700px_circle_at_0%_0%,rgba(244,114,182,0.12),transparent_55%),radial-gradient(700px_circle_at_100%_50%,rgba(167,139,250,0.10),transparent_55%)]" />
            <div className="relative z-10">
              <ProgressCard title="Focus goal (7d)"
                value={clamp(Math.round((focusMinutes7d / getWeeklyFocusGoal()) * 100), 0, 100)}
              />
            </div>
          </div>
          <div className={PANEL}>
            <div className="pointer-events-none absolute inset-0 rounded-3xl bg-[radial-gradient(700px_circle_at_0%_0%,rgba(99,102,241,0.10),transparent_55%),radial-gradient(700px_circle_at_100%_50%,rgba(167,139,250,0.10),transparent_55%)]" />
            <div className="relative z-10">
              <ProgressCard title="Cognitive score" value={clamp(cognitiveScore, 0, 100)} />
            </div>
          </div>
        </div>

        <CuteMessageCard />
      </div>

      <MoodCheckInModal open={isMoodOpen} onClose={() => setIsMoodOpen(false)}
        onSave={() => setIsMoodOpen(false)}
      />
      <SearchPalette open={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </>
  );
}