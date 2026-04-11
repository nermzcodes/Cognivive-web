import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const SURFACE =
  "relative rounded-3xl border border-white/30 bg-white/55 backdrop-blur-xl shadow-[0_24px_70px_rgba(17,24,39,0.12)]";

export default function HeroCard({ onOpenMood, onOpenSearch }) {
  const navigate = useNavigate();
  const { user } = useAuth();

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

  const initials = (user?.name || "U")
    .split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);

  return (
    <div className={[SURFACE, "p-6 overflow-hidden"].join(" ")}>
      <div className="pointer-events-none absolute inset-0 rounded-3xl bg-[radial-gradient(800px_circle_at_0%_0%,rgba(167,139,250,0.18),transparent_55%),radial-gradient(800px_circle_at_100%_50%,rgba(244,114,182,0.10),transparent_55%)]" />

      <div className="relative z-10 flex items-start justify-between gap-6">
        <div className="min-w-0">
          <div className="text-sm text-muted">Dashboard</div>
          <h1 className="mt-1 text-2xl font-bold text-ink">
            Hello, {privacyMode ? initials : user?.name}
          </h1>
          <p className="mt-2 text-muted text-sm">
            Track your mood, habits and focus in one place.
          </p>

          <div className="mt-4 flex items-center gap-3">
            <button
              onClick={() => navigate("/journal")}
              className="rounded-2xl bg-primary text-white hover:bg-primaryDark px-4 py-2 text-sm transition shadow-sm shadow-black/5 ring-1 ring-black/10"
            >
              New journal entry
            </button>

            <button
              onClick={() => navigate("/habits")}
              className="rounded-2xl bg-white/60 ring-1 ring-black/10 px-4 py-2 text-sm text-ink hover:bg-white/75 transition shadow-sm shadow-black/5"
            >
              Log habit
            </button>
          </div>
        </div>

        <div className="w-[340px] hidden md:block">
          <div
            onClick={onOpenSearch}
            className="rounded-3xl bg-white/55 ring-1 ring-black/10 px-4 py-3 cursor-pointer hover:bg-white/70 hover:shadow-sm transition"
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") onOpenSearch?.();
            }}
          >
            <div className="flex items-center gap-3">
              <div className="text-sm font-semibold text-ink">Search</div>
            </div>

            <input
              placeholder="Search the app…"
              readOnly
              onFocus={(e) => e.target.blur()}
              className="mt-2 w-full rounded-2xl bg-white/70 ring-1 ring-black/10 px-3 py-2 text-sm text-ink placeholder:text-muted cursor-pointer focus:outline-none focus:ring-2 focus:ring-[color:var(--color-primary)]"
            />
          </div>

          <div
            onClick={onOpenMood}
            className="mt-3 rounded-3xl bg-white/55 ring-1 ring-black/10 px-4 py-3 cursor-pointer hover:bg-white/70 hover:shadow-sm transition"
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") onOpenMood?.();
            }}
          >
            <div className="text-sm font-semibold text-ink">Mood check-in</div>
            <div className="mt-1 text-sm text-muted">
              How are you feeling today?
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}