"use client";
// Day and night over campus. Tap to switch, or drag sideways to move the sun and moon yourself.
import { animate } from "framer-motion";
import { useEffect, useRef, useState } from "react";

const STARS = [[12, 9], [27, 15], [44, 6], [58, 13], [71, 7], [104, 20], [112, 8], [36, 22]];
const WINDOWS = [[14, 41], [19, 41], [14, 47], [38, 36], [43, 36], [38, 43], [43, 43], [66, 33], [66, 40], [90, 42], [96, 42], [90, 48]];

export default function ThemeToggle({ large = false }: { large?: boolean }) {
  const [p, setP] = useState(1); // 0 = day, 1 = night
  const [dark, setDark] = useState(true);
  const value = useRef(1), drag = useRef<{ x: number; start: number; moved: boolean } | null>(null), run = useRef<{ stop: () => void } | null>(null);
  const put = (v: number) => { value.current = v; setP(v); };

  const theme = (night: boolean) => {
    const t = night ? "dark" : "light";
    if (document.documentElement.dataset.theme !== t) document.documentElement.dataset.theme = t;
    try { localStorage.setItem("theme", t); } catch {}
    setDark(night);
  };
  const glide = (night: boolean) => {
    run.current?.stop();
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "off";
    if (still) return put(night ? 1 : 0);
    run.current = animate(value.current, night ? 1 : 0, { duration: 0.7, ease: [0.4, 0, 0.2, 1], onUpdate: put });
  };

  useEffect(() => {
    const sync = () => {
      const night = document.documentElement.dataset.theme !== "light";
      setDark(night);
      if (!drag.current && Math.round(value.current) !== (night ? 1 : 0)) glide(night);
    };
    const night = document.documentElement.dataset.theme !== "light";
    setDark(night); put(night ? 1 : 0);
    const watch = new MutationObserver(sync);
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => { watch.disconnect(); run.current?.stop(); };
  }, []);

  const set = (night: boolean) => { theme(night); glide(night); };
  const down = (e: React.PointerEvent<HTMLButtonElement>) => { if (e.button !== 0) return; run.current?.stop(); drag.current = { x: e.clientX, start: value.current, moved: false }; e.currentTarget.setPointerCapture(e.pointerId); };
  const move = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 4) d.moved = true;
    if (!d.moved) return;
    const v = Math.max(0, Math.min(1, d.start + dx / (e.currentTarget.clientWidth * 0.8)));
    put(v);
    theme(v > 0.5);
  };
  const skip = useRef(false);
  const up = () => {
    const d = drag.current;
    drag.current = null;
    if (d?.moved) { skip.current = true; set(value.current > 0.5); setTimeout(() => (skip.current = false), 50); }
  };

  return (
    <button type="button" role="switch" aria-checked={dark} aria-label="Dark mode" title="Tap or drag to change day and night"
      className={"sky" + (large ? " sky-lg" : "")} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      onClick={() => !skip.current && set(!dark)}
      onKeyDown={(e) => { if (e.key === "ArrowRight") { e.preventDefault(); set(true); } if (e.key === "ArrowLeft") { e.preventDefault(); set(false); } }}>
      <svg viewBox="0 0 120 56" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <rect width="120" height="56" style={{ fill: `color-mix(in srgb, #201d22 ${p * 100}%, #f7d9c2)` }} />
        <g style={{ opacity: Math.max(0, p * 1.6 - 0.6) }} fill="#f3ecdd">
          {STARS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 0.9 : 1.4} />)}
        </g>
        <circle cx={28 + p * 34} cy={19 + p * p * 46} r="11" fill="#e4673b" />
        <g transform={`translate(${92 - (1 - p) * 34} ${18 + (1 - p) * (1 - p) * 48})`}>
          <circle r="11" fill="#f3ecdd" /><circle cx="-3" cy="-3" r="2.6" fill="#d9d0bd" /><circle cx="4" cy="3" r="1.8" fill="#d9d0bd" /><circle cx="-2" cy="5" r="1.2" fill="#d9d0bd" />
        </g>
        <path d="M0 46q28-9 60-3t60-4v17H0z" style={{ fill: `color-mix(in srgb, #2b272c ${p * 100}%, #dcae93)` }} />
        <path d="M10 56V38h14v18zM34 56V32h13v24zM62 56V28l6-7 6 7v28zM86 56V39h16v17z" style={{ fill: `color-mix(in srgb, #141215 ${p * 100}%, #8d5a48)` }} />
        <g fill="#ffc9a0" style={{ opacity: p }}>{WINDOWS.map(([x, y], i) => <rect key={i} x={x} y={y} width="2.6" height="3" rx=".6" />)}</g>
      </svg>
    </button>
  );
}
