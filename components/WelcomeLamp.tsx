"use client";
import { useEffect, useState } from "react";
import OwlStage from "./OwlStage";

/** Shown once, right after signing in: the owl's lamp switches on, then the app appears. */
export default function WelcomeLamp() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try {
      const at = Number(sessionStorage.getItem("cs-lamp"));
      sessionStorage.removeItem("cs-lamp");
      if (at && Date.now() - at < 10 * 60_000) setShow(true);
    } catch {}
  }, []);
  useEffect(() => {
    if (!show) return;
    // never keep anyone waiting, even if the scene fails to load
    const limit = setTimeout(() => setShow(false), 4500);
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setShow(false); };
    addEventListener("keydown", key);
    return () => { clearTimeout(limit); removeEventListener("keydown", key); };
  }, [show]);
  if (!show) return null;
  return (
    <div className="welcome-lamp" onClick={() => setShow(false)}>
      <OwlStage lit onLit={() => setShow(false)} />
      <button type="button" onClick={() => setShow(false)}>Skip</button>
    </div>
  );
}
