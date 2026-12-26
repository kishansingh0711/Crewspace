"use client";
import { useEffect, useState } from "react";
import { logFocus } from "@/app/actions";
export default function FocusTimer({ minutes, breakMin }: { minutes: number; breakMin: number }) {
  const [end, setEnd] = useState(0);
  const [left, setLeft] = useState(minutes * 60);
  const [mode, setMode] = useState<"focus" | "break">("focus");
  const run = (e: number) => { setEnd(e); try { localStorage.setItem("focusEnd", String(e)); } catch {} };
  useEffect(() => { try { const e = Number(localStorage.getItem("focusEnd")); if (e > Date.now()) { setEnd(e); setLeft(Math.ceil((e - Date.now()) / 1000)); } } catch {} }, []);
  useEffect(() => {
    if (!end) return;
    const i = setInterval(() => {
      const s = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(s);
      if (!s) { run(0); if (mode === "focus") logFocus(minutes).catch(() => {}); setLeft((mode === "focus" ? breakMin : minutes) * 60); setMode(mode === "focus" ? "break" : "focus"); }
    }, 500);
    return () => clearInterval(i);
  }, [end, mode, minutes, breakMin]);
  return (
    <div className="card">
      <p className="muted">{mode === "focus" ? "Focus session" : "Break"}</p>
      <p className="big" role="timer">{String(Math.floor(left / 60)).padStart(2, "0")}:{String(left % 60).padStart(2, "0")}</p>
      <div className="row">
        <button className="primary" onClick={() => (end ? run(0) : run(Date.now() + left * 1000))}>{end ? "Pause" : "Start"}</button>
        <button onClick={() => { run(0); setMode("focus"); setLeft(minutes * 60); }}>Reset</button>
      </div>
      <p className="muted">Completed focus sessions are added to Time Tracking.</p>
    </div>
  );
}
