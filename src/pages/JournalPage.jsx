import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import {
  CalendarDays, Sparkles, Tag, ChevronDown, ChevronUp, Save,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";

const EMOTION_STYLES = {
  joy:      { cls: "bg-lilac border-lilac text-ink",          label: "Joy" },
  sadness:  { cls: "bg-blush border-lilac text-ink",          label: "Sadness" },
  anger:    { cls: "bg-red-50 border-red-200 text-ink",       label: "Anger" },
  fear:     { cls: "bg-lavender border-lilac text-ink",       label: "Fear" },
  love:     { cls: "bg-pink-50 border-pink-200 text-ink",     label: "Love" },
  surprise: { cls: "bg-yellow-50 border-yellow-200 text-ink", label: "Surprise" },
  neutral:  { cls: "bg-lavender border-lilac text-ink",       label: "Neutral" },
};

function moodMeta(score) {
  if (score <= 2) return { label: "Low",    tone: "bg-blush border-lilac text-ink" };
  if (score <= 4) return { label: "Okay",   tone: "bg-lavender border-lilac text-ink" };
  if (score <= 6) return { label: "Steady", tone: "bg-lilac border-lilac text-ink" };
  if (score <= 8) return { label: "Good",   tone: "bg-lavender border-lilac text-ink" };
  return               { label: "Great",   tone: "bg-lilac border-lilac text-ink" };
}

function EmotionChip({ emotion, emoji, confidence }) {
  const style = EMOTION_STYLES[emotion] || EMOTION_STYLES.neutral;
  return (
    <div className={`inline-flex items-center gap-2 rounded-2xl px-3 py-1.5 text-xs border ${style.cls}`}>
      <span>{emoji || "😐"}</span>
      <span className="font-semibold">{style.label}</span>
      {confidence > 0 && <span className="text-muted">· {Math.round(confidence * 100)}%</span>}
    </div>
  );
}

function EmotionBar({ scores }) {
  if (!scores || Object.keys(scores).length === 0) return null;
  const max = Math.max(...Object.values(scores));
  return (
    <div className="mt-3 space-y-1.5">
      {Object.entries(scores).map(([emotion, score]) => (
        <div key={emotion} className="flex items-center gap-2">
          <div className="w-16 text-xs text-muted capitalize">{emotion}</div>
          <div className="flex-1 h-2 rounded-full bg-black/5 overflow-hidden">
            <div className="h-full rounded-full bg-primary/60 transition-all duration-500"
              style={{ width: `${Math.round((score / max) * 100)}%` }} />
          </div>
          <div className="w-8 text-xs text-muted text-right">{Math.round(score * 100)}%</div>
        </div>
      ))}
    </div>
  );
}

function MoodPill({ score }) {
  const meta = moodMeta(score);
  return (
    <div className={`inline-flex items-center gap-2 rounded-2xl px-3 py-1.5 text-xs border ${meta.tone}`}>
      <span className="h-2 w-2 rounded-full bg-primary" />
      <span className="font-semibold">{meta.label}</span>
      <span className="text-muted">·</span>
      <span className="font-semibold">{score}/10</span>
    </div>
  );
}

function Slider({ value, onChange }) {
  return (
    <div className="mt-3">
      <div className="flex items-center justify-between text-xs text-muted">
        <span>1</span><span>10</span>
      </div>
      <div className="mt-2">
        <input type="range" min={1} max={10} value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-full accent-[color:var(--color-primary)]" />
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-muted">
        <span>Low</span><span>Okay</span><span>Steady</span><span>Good</span><span>Great</span>
      </div>
    </div>
  );
}

function EntryCard({ entry, expanded, onToggle }) {
  const date = new Date(entry.createdAt).toLocaleDateString(undefined, {
    weekday: "short", day: "2-digit", month: "short",
  });
  return (
    <button onClick={onToggle}
      className="w-full text-left rounded-3xl bg-card border border-lavender shadow-sm px-5 py-4 transition hover:shadow-md hover:-translate-y-[1px]"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink">
            <CalendarDays className="h-4 w-4 text-primary" />
            <span>{date}</span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <MoodPill score={entry.mood} />
            <EmotionChip emotion={entry.emotion} emoji={entry.emoji} confidence={entry.confidence} />
          </div>
        </div>
        <div className="mt-1">
          {expanded ? <ChevronUp className="h-4 w-4 text-muted" /> : <ChevronDown className="h-4 w-4 text-muted" />}
        </div>
      </div>
      <div className="mt-3 text-sm text-muted leading-relaxed">
        {expanded ? entry.text : `${entry.text.slice(0, 110)}${entry.text.length > 110 ? "…" : ""}`}
      </div>
      {expanded && (
        <>
          {entry.scores && Object.keys(entry.scores).length > 0 && (
            <div className="mt-4 rounded-2xl bg-lavender/60 border border-lilac p-3">
              <div className="text-xs font-semibold text-ink">Emotion breakdown</div>
              <EmotionBar scores={entry.scores} />
            </div>
          )}
          {entry.tags?.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 rounded-2xl bg-lavender border border-lilac px-3 py-1.5 text-xs text-ink">
                <Tag className="h-3.5 w-3.5 text-primary" />
                <span className="font-semibold">{entry.tags.join(" · ")}</span>
              </div>
            </div>
          )}
        </>
      )}
    </button>
  );
}

function MiniTrend({ entries }) {
  const points = entries.slice(0, 7).reverse().map((e) => e.mood);
  const max = 10;
  return (
    <div className="rounded-3xl bg-card border border-lavender shadow-sm p-5">
      <div className="flex items-center justify-between">
        <div className="font-semibold text-ink">Mood trend</div>
        <div className="text-xs text-muted">Last 7 entries</div>
      </div>
      <div className="mt-4 flex items-end gap-2 h-20">
        {points.map((v, i) => (
          <div key={i} className="flex-1">
            <div className="w-full rounded-2xl bg-lilac border border-lavender"
              style={{ height: `${Math.max(8, (v / max) * 80)}px` }} />
          </div>
        ))}
      </div>
      <div className="mt-3 text-xs text-muted">
        {points.length
          ? `Average: ${(points.reduce((a, b) => a + b, 0) / points.length).toFixed(1)}/10`
          : "No data yet"}
      </div>
    </div>
  );
}

export default function JournalPage() {
  const { token } = useAuth();
  const textareaRef = useRef(null);
  const debounceRef = useRef(null);

  const [mood, setMood]           = useState(7);
  const [text, setText]           = useState("");
  const [tags, setTags]           = useState("");
  const [saving, setSaving]       = useState(false);
  const [loading, setLoading]     = useState(true);
  const [entries, setEntries]     = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [liveEmotion, setLiveEmotion] = useState({ emotion: "neutral", emoji: "😐", confidence: 0, scores: {} });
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

  const fetchEntries = useCallback(async () => {
    try {
      const res = await fetch(`${API}/api/journal`, { headers: authHeaders() });
      const data = await res.json();
      setEntries(data);
      if (data.length > 0) setExpandedId(data[0].id);
    } catch (e) {
      console.error("Failed to fetch journal entries", e);
    } finally {
      setLoading(false);
    }
  }, [authHeaders]);

  useEffect(() => { fetchEntries(); }, [fetchEntries]);

  useEffect(() => {
    if (text.trim().length < 10) {
      setLiveEmotion({ emotion: "neutral", emoji: "😐", confidence: 0, scores: {} });
      return;
    }
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`${API}/api/emotion/analyse`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        });
        const result = await res.json();
        setLiveEmotion(result);
      } catch {
        setLiveEmotion({ emotion: "neutral", emoji: "😐", confidence: 0, scores: {} });
      }
    }, 800);
    return () => clearTimeout(debounceRef.current);
  }, [text]);

  const today = new Date().toLocaleDateString(undefined, { weekday: "long", day: "2-digit", month: "long" });
  const canSave = text.trim().length >= 10 && !saving;

  function insertPrompt(prompt) {
    const formatted = text.trim().length ? `${text}\n\n${prompt}\n` : `${prompt}\n`;
    setText(formatted);
    setTimeout(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(formatted.length, formatted.length);
    }, 0);
  }

  async function save() {
    const cleanText = text.trim();
    if (cleanText.length < 10) return;
    setSaving(true);

    try {
      const emotionRes = await fetch(`${API}/api/emotion/analyse`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: cleanText }),
      });
      const emotion = await emotionRes.json();

      const tagList = tags.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 4);

      const res = await fetch(`${API}/api/journal`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          text:       cleanText,
          mood,
          emotion:    emotion.emotion,
          emoji:      emotion.emoji,
          confidence: emotion.confidence,
          scores:     emotion.scores,
          tags:       tagList,
        }),
      });

      const newEntry = await res.json();
      setEntries((p) => [newEntry, ...p]);
      setExpandedId(newEntry.id);
      setText("");
      setTags("");
      setLiveEmotion({ emotion: "neutral", emoji: "😐", confidence: 0, scores: {} });
      window.dispatchEvent(new Event("cognivive:changed"));
    } catch (e) {
      console.error("Failed to save entry", e);
    } finally {
      setSaving(false);
    }
  }

  const [coachMessage, setCoachMessage] = useState("");
  const [coachLoading, setCoachLoading] = useState(false);
  const fetchCoachMessage = useCallback(async () => {
    if (coachLoading) return;
    setCoachLoading(true);
    setCoachMessage("");
    try {
      const res = await fetch(API + "/api/journal/coach", { method: "POST", headers: authHeaders() });
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const rd = await reader.read();
        if (rd.done) break;
        const lines = decoder.decode(rd.value, { stream: true }).split("\n").filter(l => l.startsWith("data:"));
        for (const line of lines) {
          try { const p = JSON.parse(line.slice(5).trim()); if (p.token) setCoachMessage(prev => prev + p.token); } catch {}
        }
      }
    } catch { setCoachMessage("Could not reach the coach right now."); }
    finally { setCoachLoading(false); }
  }, [coachLoading, authHeaders]);
  const prompts = [
    "What's one thing you did well today?",
    "What drained your energy, and what restored it?",
    "What's one small step for tomorrow?",
  ];

  return (
    <>
      <div className="space-y-6 min-w-0">
        <div className="flex items-start justify-between gap-6">
          <div>
            <div className="text-sm text-muted">Journal</div>
            <div className="mt-1 text-2xl font-bold tracking-tight text-ink">Reflect for today</div>
            <div className="mt-2 text-sm text-muted">{today}</div>
          </div>
          <div className="flex items-center gap-2">
            <EmotionChip emotion={liveEmotion.emotion} emoji={liveEmotion.emoji} confidence={liveEmotion.confidence} />
            <MoodPill score={mood} />
          </div>
        </div>

        <div className="rounded-3xl bg-card border border-lavender shadow-sm p-6">
          <div className="flex items-center justify-between gap-4">
            <div className="font-semibold text-ink">New entry</div>
            <div className="text-xs text-muted">{text.trim().length}/400</div>
          </div>

          <div className="mt-4 rounded-3xl bg-lavender border border-lilac p-4">
            <div className="text-xs font-semibold text-ink">Mood</div>
            <Slider value={mood} onChange={setMood} />
          </div>

          <div className="mt-4">
            <div className="text-xs font-semibold text-ink">Reflection</div>
            <textarea ref={textareaRef} value={text}
              onChange={(e) => { const v = e.target.value; setText(v.length > 400 ? v.slice(0, 400) : v); }}
              placeholder="What happened today, and how did it make you feel?"
              className="mt-2 w-full min-h-[140px] rounded-3xl bg-card border border-lavender px-4 py-3 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-[color:var(--color-primary)]"
            />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-3xl bg-lavender border border-lilac px-4 py-3">
              <div className="text-xs font-semibold text-ink">Detected emotion</div>
              <div className="mt-2">
                <EmotionChip emotion={liveEmotion.emotion} emoji={liveEmotion.emoji} confidence={liveEmotion.confidence} />
              </div>
              {liveEmotion.scores && Object.keys(liveEmotion.scores).length > 0 && (
                <EmotionBar scores={liveEmotion.scores} />
              )}
            </div>
            <div className="rounded-3xl bg-blush border border-lilac px-4 py-3">
              <div className="text-xs font-semibold text-ink">Tags</div>
              <input value={tags} onChange={(e) => setTags(e.target.value)}
                placeholder="e.g. Focus, Stress, Wins"
                className="mt-2 w-full rounded-2xl bg-card border border-lavender px-3 py-2 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-[color:var(--color-primary)]"
              />
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between">
            <div className="text-xs text-muted">Emotion is detected by a ML model with 87% accuracy</div>
            <button onClick={save} disabled={!canSave}
              className={["inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-sm transition",
                canSave ? "bg-primary hover:bg-primaryDark text-white" : "bg-lavender text-muted border border-lilac cursor-not-allowed"].join(" ")}
            >
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Analyse & Save"}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="font-semibold text-ink">History</div>
          <div className="text-xs text-muted">{entries.length} entries</div>
        </div>

        {privacyMode ? (
          <div className="rounded-3xl bg-card border border-lavender shadow-sm p-6 text-center text-sm text-muted">
            🔒 History hidden in privacy mode
          </div>
        ) : loading ? (
          <div className="text-sm text-muted text-center py-6">Loading entries...</div>
        ) : (
          <div className="space-y-4">
            {entries.length === 0 && (
              <div className="text-sm text-muted text-center py-6">No entries yet. Write your first one above!</div>
            )}
            {entries.map((e) => (
              <EntryCard key={e.id} entry={e} expanded={expandedId === e.id}
                onToggle={() => setExpandedId((p) => (p === e.id ? null : e.id))} />
            ))}
          </div>
        )}
      </div>

      <div className="space-y-6">
        <MiniTrend entries={entries} />

        <div className="rounded-3xl bg-card border border-lavender shadow-sm p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <div className="font-semibold text-ink">Journal Coach</div>
            </div>
            <button onClick={fetchCoachMessage} disabled={coachLoading} className="text-xs font-semibold text-primary hover:underline disabled:opacity-40">
              {coachLoading ? "Thinking..." : coachMessage ? "Refresh" : "Reflect on my entries"}
            </button>
          </div>
          <div className="mt-3 min-h-[80px]">
            {!coachMessage && !coachLoading && (<p className="text-sm text-muted leading-relaxed">Get a personalised reflection on your recent journal entries from your AI coach.</p>)}
            {coachLoading && !coachMessage && (<div className="flex items-center gap-2 text-sm text-muted"><span className="inline-block w-1.5 h-3.5 bg-primary rounded-sm animate-pulse" />Reading your entries...</div>)}
            {coachMessage && (<p className="text-sm text-ink leading-relaxed whitespace-pre-wrap">{coachMessage}{coachLoading && <span className="inline-block w-1.5 h-3.5 ml-0.5 bg-primary rounded-sm animate-pulse" />}</p>)}
          </div>
        </div>

        <div className="rounded-3xl bg-card border border-lavender shadow-sm p-5">
          <div className="font-semibold text-ink">Quick stats</div>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-2xl bg-lavender border border-lilac p-3">
              <div className="text-xs text-muted">This week</div>
              <div className="mt-1 font-semibold text-ink">
                {entries.slice(0, 7).length
                  ? `${(entries.slice(0, 7).reduce((a, b) => a + b.mood, 0) / entries.slice(0, 7).length).toFixed(1)}/10`
                  : "—"}
              </div>
            </div>
            <div className="rounded-2xl bg-blush border border-lilac p-3">
              <div className="text-xs text-muted">Longest note</div>
              <div className="mt-1 font-semibold text-ink">
                {entries.length ? Math.max(...entries.map((e) => e.text.length)) : 0} chars
              </div>
            </div>
            <div className="rounded-2xl bg-lilac border border-lilac p-3 col-span-2">
              <div className="text-xs text-muted">Most recent emotion</div>
              <div className="mt-1 font-semibold text-ink">
                {entries[0]?.emoji} {entries[0]?.emotion ?? "—"}
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-card border border-lavender shadow-sm p-5">
          <div className="font-semibold text-ink">How your emotions are detected</div>
          <div className="mt-2 text-sm text-muted leading-relaxed">
            As you write, Cognivive reads your words and picks up on how you're feeling in real time. It recognises six emotions: joy, sadness, anger, fear, love, and surprise. The confidence percentage shows how strongly your writing points to that emotion.
          </div>
        </div>
      </div>
    </>
  );
}