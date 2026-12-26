"use client";
import { useEffect, useRef, useState } from "react";
export default function Counter({ value }: { value: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [n, setN] = useState(value);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || value === 0) { setN(value); return; }
    setN(0);
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = (t: number) => { const p = Math.min(1, (t - start) / 1400); setN(Math.round(value * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    });
    io.observe(ref.current!);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [value]);
  return <div ref={ref} className="big" style={{ fontVariantNumeric: "tabular-nums" }}>{n}</div>;
}
