import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, ArrowRight, X, Sparkles } from "lucide-react";

const ROUTES = [
  { label: "Dashboard", hint: "Home base", path: "/" },
  { label: "Journal", hint: "Write it out", path: "/journal" },
  { label: "Habits", hint: "Small wins", path: "/habits" },
  { label: "Insights", hint: "Patterns & progress", path: "/insights" },
  { label: "Settings", hint: "Tweak the vibes", path: "/settings" },
];

function scoreMatch(q, text) {
  const query = q.trim().toLowerCase();
  const t = text.toLowerCase();
  if (!query) return 1;
  if (t === query) return 100;
  if (t.startsWith(query)) return 50;
  if (t.includes(query)) return 20;
  return 0;
}

export default function SearchPalette({ open, onClose }) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");

  useEffect(() => {
    const onKey = (e) => {
      const isCmdK = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k";
      if (isCmdK) {
        e.preventDefault();

        if (open) onClose?.();
      }
      if (open && e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (open) setQ("");
  }, [open]);

  const results = useMemo(() => {
    const ranked = ROUTES.map((r) => ({
      ...r,
      _score: Math.max(scoreMatch(q, r.label), scoreMatch(q, r.hint)),
    }))
      .filter((r) => r._score > 0)
      .sort((a, b) => b._score - a._score);


    const query = q.trim().toLowerCase();
    const extras = [];
    if (query.includes("mood")) {
      extras.push({
        label: "Mood check-in",
        hint: "Log your inner weather",
        path: "/",
        action: "MOOD",
        _score: 80,
      });
    }
    if (query.includes("focus")) {
      extras.push({
        label: "Start a focus session",
        hint: "Lock in for 25 minutes",
        path: "/focus",
        _score: 60,
      });
    }

    return [...extras, ...ranked].slice(0, 6);
  }, [q]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-20">
      <div
        className="absolute inset-0 bg-black/20 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative w-full max-w-xl rounded-3xl bg-card border border-lavender shadow-lg overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-4 border-b border-lavender">
          <div className="rounded-2xl bg-lavender border border-lilac p-2">
            <Search className="h-5 w-5 text-lilac-700" />
          </div>

          <div className="flex-1">
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search the app…"
              className="w-full bg-transparent outline-none text-ink placeholder:text-ink/50"
            />
          </div>

          <div className="text-xs text-ink/50 hidden sm:block">Esc</div>

          <button
            onClick={onClose}
            className="rounded-xl p-2 text-ink/60 hover:text-ink hover:bg-lavender transition"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-2">
          {!results.length ? (
            <div className="p-4 text-sm text-ink/60 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-lilac-700" />
              No matches. Try “journal”, “habits”, or “mood”.
            </div>
          ) : (
            <div className="space-y-1">
              {results.map((r) => (
                <button
                  key={r.label + r.path}
                  onClick={() => {
                    onClose?.();
                    navigate(r.path);

                  }}
                  className="w-full text-left rounded-2xl px-4 py-3 hover:bg-lavender transition flex items-center justify-between"
                >
                  <div>
                    <div className="text-sm font-medium text-ink">{r.label}</div>
                    <div className="text-xs text-ink/60">{r.hint}</div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-ink/50" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
