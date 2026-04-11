import { useState } from "react";

const SURFACE =
  "relative rounded-3xl border border-white/30 bg-white/55 backdrop-blur-xl shadow-[0_24px_70px_rgba(17,24,39,0.12)]";

const DESCRIPTIONS = {
  "Weekly consistency": {
    text: "Journal entries + habit completions this week, out of a possible 14. Measures how consistently you're showing up across your two core daily practices.",
    color: { start: "#a78bfa", end: "#f472b6" },
  },
  "Focus goal (7d)": {
    text: "Minutes focused this week vs your weekly goal set on the Focus page. Click to go there and start a session.",
    color: { start: "#818cf8", end: "#c084fc" },
    link: "/focus",
  },
  "Cognitive score": {
    text: "A composite score across 4 signals: mood average (35pts), journal frequency (25pts), habit adherence (20pts), and focus minutes (20pts).",
    color: { start: "#f472b6", end: "#fb923c" },
  },
};

function Ring({ value, colors }) {
  const pct = Math.max(0, Math.min(100, value));
  const r = 22;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;
  const gradId = `ring-grad-${colors.start.replace("#", "")}`;

  return (
    <svg width="64" height="64" viewBox="0 0 64 64">
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={colors.start} />
          <stop offset="100%" stopColor={colors.end} />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r={r} strokeWidth="6" fill="none" className="stroke-black/10" />
      <circle
        cx="32" cy="32" r={r} strokeWidth="6" fill="none"
        strokeLinecap="round"
        stroke={`url(#${gradId})`}
        strokeDasharray={c}
        strokeDashoffset={offset}
        transform="rotate(-90 32 32)"
      />
      <text x="32" y="37" textAnchor="middle" className="fill-ink font-semibold" fontSize="12">
        {pct}%
      </text>
    </svg>
  );
}

export default function ProgressCard({ title, value, onNavigate }) {
  const [flipped, setFlipped] = useState(false);
  const meta = DESCRIPTIONS[title] || { text: "", color: { start: "#a78bfa", end: "#f472b6" } };

  function handleClick() {
    if (meta.link && onNavigate) {
      onNavigate(meta.link);
    } else {
      setFlipped(f => !f);
    }
  }

  return (
    <div
      onClick={handleClick}
      className={[SURFACE, "px-4 py-2 overflow-hidden cursor-pointer select-none transition hover:shadow-[0_30px_80px_rgba(17,24,39,0.14)] hover:-translate-y-[1px]"].join(" ")}
      style={{ perspective: "600px" }}
    >
      <div className="pointer-events-none absolute inset-0 rounded-3xl bg-[radial-gradient(650px_circle_at_0%_0%,rgba(167,139,250,0.12),transparent_55%),radial-gradient(650px_circle_at_100%_60%,rgba(99,102,241,0.08),transparent_55%)]" />

      <div
        className="relative z-10 w-full transition-all duration-500"
        style={{
          transformStyle: "preserve-3d",
          transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
          minHeight: "40px",
        }}
      >

        <div className="flex items-center justify-between" style={{ backfaceVisibility: "hidden" }}>
          <div>
            <div className="text-xs text-muted">{title}</div>
            <div className="mt-1 text-base font-semibold text-ink">{value}%</div>
          </div>
          <Ring value={value} colors={meta.color} />
        </div>


        <div
          className="absolute inset-0 flex items-center"
          style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
        >
          <p className="text-xs text-muted leading-relaxed">{meta.text}</p>
        </div>
      </div>
    </div>
  );
}