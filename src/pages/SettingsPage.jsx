import { useEffect, useState } from "react";
import { Palette, Database, Download, Trash2, LogOut, User, Type } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

function getStoredJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function setStoredJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

function cn(...xs) {
  return xs.filter(Boolean).join(" ");
}

function Card({ title, icon: Icon, children }) {
  return (
    <div className="rounded-3xl bg-card border border-lavender shadow-sm p-6">
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4 text-primary" />
        <div className="font-semibold text-ink">{title}</div>
      </div>
      <div className="mt-4">{children}</div>
    </div>
  );
}

function Row({ label, hint, right }) {
  return (
    <div className="flex items-center justify-between gap-6 py-3">
      <div className="min-w-0">
        <div className="font-medium text-ink">{label}</div>
        {hint ? <div className="text-sm text-muted">{hint}</div> : null}
      </div>
      <div className="shrink-0">{right}</div>
    </div>
  );
}

function Toggle({ checked, onChange }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={cn(
        "h-10 w-16 rounded-full p-1 transition ring-1",
        checked ? "bg-primary/80 ring-primary/30" : "bg-black/5 ring-black/10"
      )}
      aria-pressed={checked}
    >
      <div className={cn(
        "h-8 w-8 rounded-full bg-card transition",
        checked ? "translate-x-6" : "translate-x-0"
      )} />
    </button>
  );
}

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [prefs, setPrefs] = useState(() =>
    getStoredJson("cognivive_account_prefs", {
      fontSize: "medium",
      privacyMode: false,
      theme: "default",
    })
  );

  useEffect(() => {
    setStoredJson("cognivive_account_prefs", prefs);
    window.dispatchEvent(new Event("cognivive_prefs_changed"));
  }, [prefs]);

  useEffect(() => {
    const t = prefs.theme;
    if (!t || t === "default" || t === "rose") {
      document.documentElement.removeAttribute("data-theme");
      return;
    }
    document.documentElement.setAttribute("data-theme", t);
  }, [prefs.theme]);

  useEffect(() => {
    const sizes = { small: "13px", medium: "15px", large: "17px" };
    document.documentElement.style.setProperty(
      "--font-size-base",
      sizes[prefs.fontSize || "medium"]
    );
  }, [prefs.fontSize]);

  const resetPrefsOnly = () => {
    const next = {
      fontSize: "medium",
      privacyMode: false,
      theme: "default",
    };
    setStoredJson("cognivive_account_prefs", next);
    setPrefs(next);
  };

  const clearLocalData = () => {
    try {
      localStorage.removeItem("cognivive_games_v1");
      localStorage.removeItem("cognivive_achievements_v1");
      localStorage.removeItem("cognivive_focus_sessions_v1");
      localStorage.removeItem("cognivive_moods_v1");
    } catch {}
  };

  const exportData = async () => {
    try {
      const token = localStorage.getItem("cognivive_token");
      const API = import.meta.env.VITE_API_URL || "http://localhost:8000";
      const res = await fetch(`${API}/api/analytics/export`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "cognivive-export.csv";
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      alert("Export failed. Please try again.");
    }
  };

  function handleLogout() {
    logout();
    navigate("/login");
  }

  const initials = user?.name
    ? user.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : "??";

  return (
    <div className="space-y-6 min-w-0">
      <div>
        <div className="text-sm text-muted">Settings</div>
        <div className="mt-1 text-2xl font-bold tracking-tight text-ink">Appearance & data</div>
        <div className="mt-2 text-sm text-muted">Personalise the UI and manage your account.</div>
      </div>

      <Card title="Account" icon={User}>
        <div className="rounded-2xl bg-lavender/60 border border-lilac p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {prefs.privacyMode ? (
              <div className="h-10 w-10 rounded-2xl bg-primary/20 flex items-center justify-center text-primary font-bold text-sm">
                {initials}
              </div>
            ) : null}
            <div>
              <div className="font-semibold text-ink">
                {prefs.privacyMode ? initials : user?.name || "User"}
              </div>
              <div className="text-sm text-muted mt-0.5">
                {prefs.privacyMode ? "••••••••@••••.com" : user?.email}
              </div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold bg-white/70 ring-1 ring-black/10 text-ink hover:bg-white transition"
          >
            <LogOut className="h-4 w-4" />
            Log out
          </button>
        </div>
        <div className="mt-3 text-xs text-muted">
          Your habits and journal entries are saved to your account in Supabase.
        </div>
      </Card>

      <Card title="Appearance" icon={Palette}>
        <div className="divide-y divide-black/5">
          <Row
            label="Font size"
            hint="Adjust text size across the app."
            right={
              <select
                value={prefs.fontSize || "medium"}
                onChange={(e) => setPrefs((p) => ({ ...p, fontSize: e.target.value }))}
                className="rounded-2xl bg-card ring-1 ring-black/10 px-4 py-2 text-sm text-ink outline-none focus:ring-black/20"
              >
                <option value="small">Small</option>
                <option value="medium">Medium</option>
                <option value="large">Large</option>
              </select>
            }
          />
          <Row
            label="Privacy mode"
            hint="Hide your name and journal/habit history."
            right={<Toggle checked={prefs.privacyMode} onChange={(v) => setPrefs((p) => ({ ...p, privacyMode: v }))} />}
          />
          <Row
            label="Theme"
            hint="Switch your colour scheme."
            right={
              <select
                value={prefs.theme}
                onChange={(e) => setPrefs((p) => ({ ...p, theme: e.target.value }))}
                className="rounded-2xl bg-card ring-1 ring-black/10 px-4 py-2 text-sm text-ink outline-none focus:ring-black/20"
              >
                <option value="default">Rose</option>
                <option value="emerald">Emerald</option>
                <option value="dark">Dark</option>
              </select>
            }
          />
        </div>
        <button
          type="button"
          onClick={resetPrefsOnly}
          className="mt-4 inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm bg-lavender border border-lilac text-ink hover:bg-lilac transition"
        >
          Reset to defaults
        </button>
      </Card>

      <Card title="Data" icon={Database}>
        <div className="text-sm text-muted leading-relaxed">
          Journal and habit data lives in Supabase and is tied to your account. Games and focus sessions are stored locally.
        </div>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={exportData}
            className="inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm bg-black/5 hover:bg-black/10 transition ring-1 ring-black/5 text-ink"
          >
            <Download className="h-4 w-4" />
            Export local data
          </button>
          <button
            type="button"
            onClick={clearLocalData}
            className="inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm bg-blush border border-lilac text-ink hover:bg-lilac transition"
          >
            <Trash2 className="h-4 w-4 text-primary" />
            Clear games + focus
          </button>
        </div>
      </Card>
    </div>
  );
}