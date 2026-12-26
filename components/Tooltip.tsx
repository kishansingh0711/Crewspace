"use client";
import { useId, useState } from "react";
export type TipVariant = "cora" | "smaug" | "dori" | "gram" | "indis" | "malva" | "sadoc";
export default function Tooltip({ label, variant = "cora", children }: { label: string; variant?: TipVariant; children: React.ReactNode }) {
  const id = useId();
  const [show, setShow] = useState(false);
  return (
    <span className="tip-wrap" onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)} onFocus={() => setShow(true)} onBlur={() => setShow(false)} onTouchStart={() => setShow((s) => !s)} onKeyDown={(e) => e.key === "Escape" && setShow(false)}>
      <span aria-describedby={show ? id : undefined}>{children}</span>
      {show && <span role="tooltip" id={id} className={`tip tv-${variant}`}>{label}</span>}
    </span>
  );
}
