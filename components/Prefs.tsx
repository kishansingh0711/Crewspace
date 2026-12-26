"use client";
import { useEffect, useState } from "react";
export default function Prefs() {
  const [v, setV] = useState({ theme: "dark", motion: "on", contrast: "normal" });
  useEffect(() => { const d = document.documentElement.dataset; setV({ theme: d.theme || "dark", motion: d.motion || "on", contrast: d.contrast || "normal" }); }, []);
  const set = (key: "theme" | "motion" | "contrast", val: string) => {
    document.documentElement.dataset[key] = val;
    try { localStorage.setItem(key, val); } catch {}
    setV({ ...v, [key]: val });
  };
  return (
    <div className="card stack" id="appearance">
      <h2>Appearance and accessibility</h2>
      <label>Theme<select value={v.theme} onChange={(e) => set("theme", e.target.value)}><option value="dark">Dark</option><option value="light">Light</option></select></label>
      <label>Animations<select value={v.motion} onChange={(e) => set("motion", e.target.value)}><option value="on">On</option><option value="off">Off</option></select></label>
      <label>Contrast<select value={v.contrast} onChange={(e) => set("contrast", e.target.value)}><option value="normal">Normal</option><option value="high">High</option></select></label>
      <p className="muted">Saved in this browser. Animations also turn off automatically if your system asks for reduced motion.</p>
    </div>
  );
}
