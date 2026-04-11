import { useEffect, useMemo, useState } from "react";
import { Sparkles } from "lucide-react";

const SURFACE =
  "relative rounded-3xl border border-white/30 bg-white/55 backdrop-blur-xl shadow-[0_24px_70px_rgba(17,24,39,0.12)]";

function MascotBg({ src, className = "" }) {
  return (
    <div className={["pointer-events-none absolute inset-0 overflow-hidden rounded-3xl", className].join(" ")}>
      <img
        src={src}
        alt=""
        className="absolute inset-0 h-full w-full object-cover object-top scale-[1.08]"
        loading="lazy"
        decoding="async"
      />
      <div className="absolute inset-0 bg-white/30" />
      <div className="absolute inset-0 bg-lilac/35 mix-blend-multiply" />
    </div>
  );
}

function useTypewriter(text, speed = 35) {
  const [i, setI] = useState(0);

  useEffect(() => {
    setI(0);
    const id = setInterval(() => {
      setI((prev) => {
        if (prev >= text.length) return prev;
        return prev + 1;
      });
    }, speed);
    return () => clearInterval(id);
  }, [text, speed]);

  return text.slice(0, i);
}

function Dots() {
  const [n, setN] = useState(1);

  useEffect(() => {
    const id = setInterval(() => {
      setN((p) => (p % 3) + 1);
    }, 400);
    return () => clearInterval(id);
  }, []);

  return <span>{Array(n).fill(".").join("")}</span>;
}

export default function CuteMessageCard() {
  const messages = useMemo(
    () => [
      "Remember: small steps still count",
      "We're building consistency",
      "Just do the next tiny thing",
      "Proud of you for showing up today",
    ],
    []
  );

  const [idx, setIdx] = useState(0);
  const full = messages[idx];
  const typed = useTypewriter(full, 30);

  useEffect(() => {
    if (typed.length !== full.length) return;
    const t = setTimeout(() => {
      setIdx((p) => (p + 1) % messages.length);
    }, 2500);
    return () => clearTimeout(t);
  }, [typed, full, messages.length]);

  return (
    <div className={[SURFACE, "p-5 overflow-hidden min-h-[80px]"].join(" ")}>
      <div className="pointer-events-none absolute inset-0 rounded-3xl bg-[radial-gradient(650px_circle_at_20%_0%,rgba(167,139,250,0.18),transparent_55%),radial-gradient(650px_circle_at_90%_60%,rgba(244,114,182,0.12),transparent_55%)]" />

      <MascotBg
        src="/mascots/AI-Generated-Image-CAT-DRAW.png"
        className="absolute inset-0 w-full h-full object-cover"
      />

      <div className="relative z-10 flex items-center gap-2 text-sm font-bold text-ink">

        <span>A little note</span>
      </div>

      <div className="relative z-10 mt-3 text-lg leading-relaxed text-ink whitespace-nowrap">
        {typed}
        {typed.length === full.length ? <Dots /> : null}
      </div>
    </div>
  );
}