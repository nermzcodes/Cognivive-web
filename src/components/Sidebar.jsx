import { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  BookOpen,
  CheckCircle2,
  BarChart3,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  Timer,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function getStoredJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function NavItem({ label, icon: Icon, active, collapsed, onClick, isDark }) {
  return (
    <button
      onClick={onClick}
      className={[
        "w-full flex items-center rounded-2xl text-sm transition group select-none",
        collapsed ? "justify-center p-0 bg-transparent" : "gap-3 px-4 py-3",
        collapsed
          ? isDark ? "text-white" : "text-gray-800"
          : active
          ? "bg-primary/20 text-primary"
          : isDark
          ? "text-white hover:bg-white/15 hover:text-white"
          : "text-gray-600 hover:bg-primary/10 hover:text-gray-800",
      ].join(" ")}
    >
      <span
        className={[
          "grid place-items-center transition",
          collapsed ? "h-12 w-12 rounded-2xl bg-transparent" : "h-9 w-9 rounded-xl",
        ].join(" ")}
      >
        <Icon
          className={[
            isDark ? "text-white transition" : "text-gray-700 transition",
            collapsed
              ? "h-6 w-6 group-hover:scale-110 motion-safe:group-hover:animate-[sidebarFidget_520ms_ease-in-out]"
              : "h-5 w-5",
          ].join(" ")}
        />
      </span>
      {!collapsed && <span className="font-medium">{label}</span>}
    </button>
  );
}

export default function Sidebar({ onNavigate }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { logout, user } = useAuth();

  const [isDark, setIsDark] = useState(
    document.documentElement.getAttribute("data-theme") === "dark"
  );

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.getAttribute("data-theme") === "dark");
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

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

  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem("cognivive_sidebar_collapsed") === "1";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    localStorage.setItem("cognivive_sidebar_collapsed", collapsed ? "1" : "0");
  }, [collapsed]);

  const avatarOptions = useMemo(() => [
    { id: "a1",  glyph: "◎", bg: "bg-lilac",   fg: "text-ink" },
    { id: "a2",  glyph: "≋", bg: "bg-lavender", fg: "text-ink" },
    { id: "a3",  glyph: "✦", bg: "bg-blush",    fg: "text-ink" },
    { id: "a4",  glyph: "◈", bg: "bg-lilac",    fg: "text-ink" },
    { id: "a5",  glyph: "❀", bg: "bg-blush",    fg: "text-ink" },
    { id: "a6",  glyph: "◐", bg: "bg-lavender", fg: "text-ink" },
    { id: "a7",  glyph: "∿", bg: "bg-lilac",    fg: "text-ink" },
    { id: "a8",  glyph: "◍", bg: "bg-lavender", fg: "text-ink" },
    { id: "a9",  glyph: "◌", bg: "bg-blush",    fg: "text-ink" },
    { id: "a10", glyph: "⋆", bg: "bg-lilac",    fg: "text-ink" },
    { id: "a11", glyph: "≈", bg: "bg-lavender", fg: "text-ink" },
    { id: "a12", glyph: "◇", bg: "bg-blush",    fg: "text-ink" },
  ], []);

  const [profile, setProfile] = useState(() =>
    getStoredJson("cognivive_profile", {
      name: user?.name || user?.email || "User",
      role: "Student",
      avatarId: "a1",
    })
  );

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === "cognivive_profile") {
        setProfile(getStoredJson("cognivive_profile", profile));
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [profile]);

  useEffect(() => {
    const id = window.setInterval(() => {
      const next = getStoredJson("cognivive_profile", profile);
      if (!next) return;
      if (next.avatarId !== profile.avatarId || next.name !== profile.name || next.role !== profile.role) {
        setProfile(next);
      }
    }, 700);
    return () => window.clearInterval(id);
  }, [profile]);

  const selectedAvatar = avatarOptions.find((a) => a.id === profile.avatarId) || avatarOptions[0];

  const initials = (user?.name || profile.name || "U")
    .split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);

  const items = useMemo(() => [
    { label: "Dashboard", path: "/",         icon: LayoutDashboard },
    { label: "Journal",   path: "/journal",  icon: BookOpen },
    { label: "Habits",    path: "/habits",   icon: CheckCircle2 },
    { label: "Focus",     path: "/focus",    icon: Timer },
    { label: "Games",     path: "/games",    icon: Gamepad2 },
    { label: "Insights",  path: "/insights", icon: BarChart3 },
    { label: "Settings",  path: "/settings", icon: Settings },
  ], []);

  useEffect(() => {
    if (document.getElementById("sidebar-icon-keyframes")) return;
    const style = document.createElement("style");
    style.id = "sidebar-icon-keyframes";
    style.textContent = `
@keyframes sidebarFidget {
  0%   { transform: translate3d(0,0,0)    rotate(0deg)   rotateY(0deg);   }
  12%  { transform: translate3d(-1px,-1px,0) rotate(-10deg) rotateY(18deg);  }
  24%  { transform: translate3d(1px,0px,0)  rotate(12deg)  rotateY(-14deg); }
  36%  { transform: translate3d(-1px,1px,0) rotate(-8deg)  rotateY(12deg);  }
  48%  { transform: translate3d(1px,-1px,0) rotate(10deg)  rotateY(-18deg); }
  60%  { transform: translate3d(-1px,0px,0) rotate(-6deg)  rotateY(10deg);  }
  72%  { transform: translate3d(1px,1px,0)  rotate(8deg)   rotateY(-12deg); }
  84%  { transform: translate3d(0px,-1px,0) rotate(-4deg)  rotateY(8deg);   }
  100% { transform: translate3d(0,0,0)    rotate(0deg)   rotateY(0deg);   }
}`;
    document.head.appendChild(style);
  }, []);

  function handleLogout() {
    logout();
    navigate("/login");
    onNavigate?.();
  }

  return (
    <aside
      className={[
        "rounded-3xl shadow-xl p-6 transition-all duration-300 overflow-hidden relative ring-1",
        isDark
          ? "bg-white/5 backdrop-blur-xl ring-white/10 text-white"
          : "bg-white/70 backdrop-blur-xl ring-black/5 text-gray-800",
        collapsed ? "w-[88px]" : "w-[280px]",
      ].join(" ")}
    >
      <div className="flex items-center justify-between">
        {!collapsed && (
          <div className={["text-lg font-bold tracking-tight", isDark ? "text-white" : "text-gray-800"].join(" ")}>
            Cognivive
          </div>
        )}
        <button
          onClick={() => setCollapsed((p) => !p)}
          className={["h-10 w-10 rounded-2xl transition grid place-items-center",
            isDark ? "bg-white/10 hover:bg-white/20" : "bg-black/5 hover:bg-black/10"].join(" ")}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed
            ? <ChevronRight className={["h-5 w-5", isDark ? "text-white" : "text-gray-700"].join(" ")} />
            : <ChevronLeft className={["h-5 w-5", isDark ? "text-white" : "text-gray-700"].join(" ")} />
          }
        </button>
      </div>

      {collapsed ? (
        <div className="mt-6 flex justify-center">
          <button
            className="group h-12 w-12 rounded-2xl bg-transparent grid place-items-center"
            onClick={() => { navigate("/account"); onNavigate?.(); }}
            aria-label="Account"
          >
            {privacyMode ? (
              <div className="h-12 w-12 rounded-2xl bg-primary/20 grid place-items-center">
                <span className={["text-sm font-extrabold", isDark ? "text-white" : "text-primary"].join(" ")}>
                  {initials}
                </span>
              </div>
            ) : (
              <div className={["h-12 w-12 rounded-2xl grid place-items-center transition overflow-hidden",
                "group-hover:scale-110 motion-safe:group-hover:animate-[sidebarFidget_520ms_ease-in-out]",
                selectedAvatar.bg].join(" ")}
              >
                <span className={["text-2xl font-extrabold", selectedAvatar.fg].join(" ")}>
                  {selectedAvatar.glyph}
                </span>
              </div>
            )}
          </button>
        </div>
      ) : (
        <button
          onClick={() => { navigate("/account"); onNavigate?.(); }}
          className={["mt-6 w-full rounded-3xl p-4 overflow-hidden text-left transition",
            isDark ? "bg-white/10 hover:bg-white/20" : "bg-black/5 hover:bg-black/10"].join(" ")}
        >
          <div className="flex items-center gap-3">
            {privacyMode ? (
              <div className="h-12 w-12 rounded-2xl bg-primary/20 grid place-items-center shrink-0">
                <span className={["text-sm font-extrabold", isDark ? "text-white" : "text-primary"].join(" ")}>
                  {initials}
                </span>
              </div>
            ) : (
              <div className={["h-12 w-12 rounded-2xl grid place-items-center shrink-0 overflow-hidden", selectedAvatar.bg].join(" ")}>
                <span className={["text-2xl font-extrabold", selectedAvatar.fg].join(" ")}>
                  {selectedAvatar.glyph}
                </span>
              </div>
            )}
            <div className="min-w-0">
              <div className={["font-semibold leading-5 truncate", isDark ? "text-white" : "text-gray-800"].join(" ")}>
                {privacyMode ? initials : (user?.name || profile.name || "User")}
              </div>
              <div className={["text-xs truncate", isDark ? "text-white/60" : "text-gray-500"].join(" ")}>
                {privacyMode ? "••••••••" : (user?.email || profile.role || "Member")}
              </div>
            </div>
          </div>
        </button>
      )}

      <div className={["mt-6 space-y-1", collapsed ? "flex flex-col items-center" : ""].join(" ")}>
        {items.map((it) => (
          <NavItem
            key={it.path}
            label={it.label}
            icon={it.icon}
            active={pathname === it.path}
            collapsed={collapsed}
            onClick={() => { navigate(it.path); onNavigate?.(); }}
            isDark={isDark}
          />
        ))}
      </div>

      <div className={["mt-8 pt-6 border-t", isDark ? "border-white/20" : "border-black/10"].join(" ")}>
        <button
          onClick={handleLogout}
          className={["w-full flex items-center rounded-2xl text-sm transition group",
            collapsed
              ? isDark ? "justify-center p-0 bg-transparent text-white" : "justify-center p-0 bg-transparent text-gray-800"
              : isDark ? "gap-3 px-4 py-3 text-white/70 hover:bg-white/15 hover:text-white" : "gap-3 px-4 py-3 text-gray-600 hover:bg-black/5 hover:text-gray-800"].join(" ")}
        >
          <span className={["grid place-items-center transition",
            collapsed ? "h-12 w-12 rounded-2xl bg-transparent" : "h-9 w-9 rounded-xl"].join(" ")}
          >
            <LogOut className={[isDark ? "text-white transition" : "text-gray-700 transition",
              collapsed
                ? "h-6 w-6 group-hover:scale-110 motion-safe:group-hover:animate-[sidebarFidget_520ms_ease-in-out]"
                : "h-5 w-5"].join(" ")}
            />
          </span>
          {!collapsed && <span className="font-medium">Log out</span>}
        </button>
      </div>
    </aside>
  );
}