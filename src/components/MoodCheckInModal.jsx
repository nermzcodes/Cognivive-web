import { useEffect, useMemo, useState } from "react";
import { X, Sparkles } from "lucide-react";

const MOODS = [
  { min: 1, max: 2, emoji: "😵", label: "Barely functional" },
  { min: 3, max: 4, emoji: "😕", label: "Not my day" },
  { min: 5, max: 6, emoji: "🙂", label: "Steady" },
  { min: 7, max: 8, emoji: "😄", label: "Pretty good" },
  { min: 9, max: 10, emoji: "✨", label: "Main character energy" },
];

function moodMeta(score) {
  const s = Number(score);
  return (
    MOODS.find((m) => s >= m.min && s <= m.max) || { emoji: "🙂", label: "Steady" }
  );
}

export default function MoodCheckInModal({ open, onClose, onSave }) {
  const [score, setScore] = useState(7);
  const [note, setNote] = useState("");

  const meta = useMemo(() => moodMeta(score), [score]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (open) {
      setScore(7);
      setNote("");
    }
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div
        className="absolute inset-0 bg-black/20 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative w-full max-w-lg rounded-3xl bg-card border border-lavender shadow-lg p-5">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-xl p-2 text-ink/60 hover:text-ink hover:bg-lavender transition"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-start gap-3">
          <div className="rounded-2xl bg-lavender border border-lilac p-3">
            <Sparkles className="h-5 w-5 text-lilac-700" />
          </div>

          <div className="min-w-0">
            <div className="text-lg font-semibold text-ink">
              Mood check-in
            </div>
            <div className="text-sm text-ink/60">
              Quick pulse check. No essays. Your future self says thanks.
            </div>
          </div>
        </div>

        <div className="mt-5 rounded-2xl bg-lavender/60 border border-lilac p-4">
          <div className="flex items-center justify-between">
            <div className="text-sm font-medium text-ink">
              How’s your inner weather?
            </div>
            <div className="text-sm text-ink/70">
              <span className="text-xl">{meta.emoji}</span>{" "}
              <span className="ml-1">{meta.label}</span>
            </div>
          </div>

          <div className="mt-4">
            <input
              type="range"
              min={1}
              max={10}
              value={score}
              onChange={(e) => setScore(Number(e.target.value))}
              className="w-full accent-lilac-700"
            />
            <div className="mt-2 flex justify-between text-xs text-ink/50">
              <span>1</span>
              <span>10</span>
            </div>
          </div>

          <div className="mt-4">
            <label className="text-xs text-ink/60">Tiny note (optional)</label>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. slept 8h, gym done, world = manageable"
              className="mt-1 w-full rounded-2xl bg-white/70 border border-lilac px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-lilac-300"
            />
          </div>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded-2xl px-4 py-2 text-sm text-ink hover:bg-lavender transition"
          >
            Not now
          </button>
          <button
            onClick={() => onSave?.({ score, note })}
            className="rounded-2xl bg-primary text-white hover:bg-primaryDark px-4 py-2 text-sm transition shadow-sm"

          >
            Save mood
          </button>
        </div>
      </div>
    </div>
  );
}
