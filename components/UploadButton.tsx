"use client";
// Submit button that folds into a progress ring, fills with the real upload progress and checks off.
// Adapted from "Upload button" by xevrion on 21st.dev (https://21st.dev/@xevrion/components/xevrion-upload-button):
// rewritten with plain CSS and this app's colors, and kept as a real submit button.
import { motion, useSpring, useTransform } from "framer-motion";
import { useEffect } from "react";
import Icon from "./Icon";

export type UploadState = "idle" | "uploading" | "done";
const C = 2 * Math.PI * 20;

export default function UploadButton({ state, progress, label, onCancel }: { state: UploadState; progress: number; label: string; onCancel?: () => void }) {
  const shown = useSpring(0, { visualDuration: 0.4, bounce: 0 });
  useEffect(() => {
    if (state === "idle") return void shown.jump(0);
    const target = state === "done" ? 1 : Math.min(1, Math.max(0, progress));
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) shown.jump(target);
    else shown.set(target);
  }, [state, progress, shown]);
  const offset = useTransform(shown, (v) => C * (1 - v));
  const percent = useTransform(shown, (v) => `${Math.round(v * 100)}%`);

  return (
    <span className={"up up-" + state}>
      <button type={state === "idle" ? "submit" : "button"} className="up-btn" aria-busy={state === "uploading"}
        aria-label={state === "uploading" ? "Cancel upload" : state === "done" ? "Upload complete" : label}
        onClick={(e) => { if (state === "uploading") { e.preventDefault(); onCancel?.(); } }}>
        <span className="up-label" aria-hidden><Icon name="share" size={18} />{label}</span>
        <motion.span className="up-pct" aria-hidden>{percent}</motion.span>
        <svg className="up-check" viewBox="0 0 24 24" aria-hidden><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
      </button>
      <span className="up-ring" role="progressbar" aria-label="Upload progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={state === "uploading" ? Math.round(progress * 100) : undefined} aria-hidden={state !== "uploading"}>
        <svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="20" /><motion.circle cx="22" cy="22" r="20" strokeDasharray={C} style={{ strokeDashoffset: offset }} /></svg>
      </span>
      <span className="sr-only" aria-live="polite">{state === "uploading" ? "Uploading" : state === "done" ? "Upload complete" : ""}</span>
    </span>
  );
}
