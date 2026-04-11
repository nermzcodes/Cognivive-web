const SURFACE =
  "relative rounded-3xl border border-white/30 bg-white/55 backdrop-blur-xl shadow-[0_24px_70px_rgba(17,24,39,0.12)]";

export default function StatCard({ title, value }) {
  return (
    <div className={[SURFACE, "px-4 py-3 overflow-hidden"].join(" ")}>
      <div className="pointer-events-none absolute inset-0 rounded-3xl bg-[radial-gradient(650px_circle_at_0%_0%,rgba(167,139,250,0.12),transparent_55%),radial-gradient(650px_circle_at_100%_60%,rgba(244,114,182,0.08),transparent_55%)]" />

      <div className="relative z-10">
        <div className="text-sm text-muted">{title}</div>
        <div className="mt-1 text-lg font-bold text-ink">{value}</div>
      </div>
    </div>
  );
}