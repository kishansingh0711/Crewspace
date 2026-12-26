"use client";
import { useEffect, useState } from "react";
// Simple rotating word: soft fade and rise. Honours reduced motion (shows the first word only).
export default function WordCycle({ words = ["Loading", "Preparing", "Almost there"], interval = 1800 }: { words?: string[]; interval?: number }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setI((v) => (v + 1) % words.length), interval);
    return () => clearInterval(id);
  }, [words.length, interval]);
  return <span className="wordcycle" role="status" aria-live="polite"><span key={i}>{words[i]}</span></span>;
}
