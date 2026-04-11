import { useState, useRef } from "react";
import { Sparkles, RefreshCw, Brain } from "lucide-react";
import { streamCoachMessage } from "./habitCoach";

const SURFACE =
  "relative rounded-3xl border border-white/30 bg-white/55 backdrop-blur-xl shadow-[0_24px_70px_rgba(17,24,39,0.12)]";

export default function CoachPanel({ habits }) {
  const [message, setMessage]   = useState("");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");
  const [mode, setMode]         = useState("daily");
  const [hasLoaded, setHasLoaded] = useState(false);
  const abortRef = useRef(false);

  async function fetchCoachMessage() {
    if (loading) return;

    setLoading(true);
    setMessage("");
    setError("");
    abortRef.current = false;

    await streamCoachMessage({
      habits,
      mode,
      onToken: (token) => {
        if (abortRef.current) return;
        setMessage((prev) => prev + token);
      },
      onDone: () => {
        setLoading(false);
        setHasLoaded(true);
      },
      onError: (msg) => {
        setError(msg);
        setLoading(false);
      },
    });
  }

  return (
    <div className={[SURFACE, "p-5 overflow-hidden"].join(" ")}>

      <div className="pointer-events-none absolute inset-0 rounded-3xl bg-[radial-gradient(600px_circle_at_0%_0%,rgba(167,139,250,0.18),transparent_55%),radial-gradient(500px_circle_at_100%_60%,rgba(99,102,241,0.12),transparent_55%)]" />


      <div className="relative flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-2xl bg-white/70 ring-1 ring-black/10 grid place-items-center shadow-sm">
            <Brain className="h-4 w-4 text-primary" />
          </div>
          <div className="font-semibold text-ink">AI Coach</div>
        </div>


        <div className="flex items-center gap-1 rounded-2xl bg-white/60 ring-1 ring-black/10 p-1">
          {["daily", "weekly"].map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={[
                "rounded-xl px-3 py-1 text-xs font-medium transition",
                mode === m
                  ? "bg-white shadow-sm text-ink ring-1 ring-black/10"
                  : "text-muted hover:text-ink",
              ].join(" ")}
            >
              {m.charAt(0).toUpperCase() + m.slice(1)}
            </button>
          ))}
        </div>
      </div>


      <div className="relative mt-4 min-h-[100px]">
        {!hasLoaded && !loading && !error && (
          <div className="rounded-2xl bg-white/60 ring-1 ring-black/10 p-4">
            <p className="text-sm text-muted leading-relaxed">
              {mode === "daily"
                ? "Get a personalised nudge for today based on your habits."
                : "Get a weekly reflection on your progress and a focus for next week."}
            </p>
          </div>
        )}

        {loading && (
          <div className="rounded-2xl bg-white/60 ring-1 ring-black/10 p-4">
            {message ? (

              <p className="text-sm text-ink leading-relaxed whitespace-pre-wrap">
                {message}
                <span className="inline-block w-1.5 h-3.5 ml-0.5 bg-primary rounded-sm animate-pulse" />
              </p>
            ) : (
              <div className="flex items-center gap-2 text-sm text-muted">
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                Thinking...
              </div>
            )}
          </div>
        )}

        {!loading && message && (
          <div className="rounded-2xl bg-white/60 ring-1 ring-black/10 p-4">
            <p className="text-sm text-ink leading-relaxed whitespace-pre-wrap">
              {message}
            </p>
          </div>
        )}

        {error && (
          <div className="rounded-2xl bg-red-50/80 ring-1 ring-red-200/60 p-4">
            <p className="text-xs text-red-600 leading-relaxed">{error}</p>


          </div>
        )}
      </div>


      <div className="relative mt-4">
        <button
          onClick={fetchCoachMessage}
          disabled={loading || habits.length === 0}
          className={[
            "w-full inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium transition ring-1 ring-black/10 shadow-sm",
            loading || habits.length === 0
              ? "bg-white/50 text-muted cursor-not-allowed"
              : "bg-primary text-white hover:bg-primaryDark shadow-primary/20",
          ].join(" ")}
        >
          <Sparkles className="h-4 w-4" />
          {loading
            ? "Generating..."
            : hasLoaded
            ? "Refresh"
            : mode === "daily" ? "Get today's nudge" : "Get weekly reflection"}
        </button>

        {habits.length === 0 && (
          <p className="mt-2 text-center text-xs text-muted">
            Add some habits first
          </p>
        )}
      </div>
    </div>
  );
}