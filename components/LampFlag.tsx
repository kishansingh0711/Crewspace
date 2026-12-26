"use client";
import { useEffect } from "react";

/** Notes that a sign-in was started here, so the app can switch the owl's lamp on once it succeeds. */
export default function LampFlag() {
  useEffect(() => {
    const mark = () => { try { sessionStorage.setItem("cs-lamp", String(Date.now())); } catch {} };
    const google = (e: Event) => { if ((e.target as Element).closest?.(".g-btn")) mark(); };
    document.addEventListener("submit", mark);
    document.addEventListener("click", google);
    return () => { document.removeEventListener("submit", mark); document.removeEventListener("click", google); };
  }, []);
  return null;
}
