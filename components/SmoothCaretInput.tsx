"use client";
import { motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
export default function SmoothCaretInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const { onFocus, onBlur, onChange, onScroll, style, ...rest } = props;
  const input = useRef<HTMLInputElement>(null), meas = useRef<HTMLSpanElement>(null);
  const [pos, setPos] = useState({ x: 0, show: true });
  const [focus, setFocus] = useState(false);
  const reduce = useReducedMotion();
  const update = useCallback(() => {
    const el = input.current, m = meas.current;
    if (!el || !m) return;
    const cs = getComputedStyle(el);
    m.style.font = cs.font; m.style.letterSpacing = cs.letterSpacing;
    const s = el.selectionStart ?? el.value.length, e = el.selectionEnd ?? s;
    m.textContent = el.value.slice(0, s).replace(/ /g, "\u00a0");
    setPos({ x: parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth) + m.offsetWidth - el.scrollLeft, show: s === e });
  }, []);
  useEffect(() => { if (document.activeElement === input.current) setFocus(true); }, []);
  useEffect(() => {
    update();
    const ro = new ResizeObserver(update);
    if (input.current) ro.observe(input.current);
    return () => ro.disconnect();
  }, [update, props.value]);
  useEffect(() => {
    if (!focus) return;
    document.addEventListener("selectionchange", update);
    return () => document.removeEventListener("selectionchange", update);
  }, [focus, update]);
  return (
    <div style={{ position: "relative" }}>
      <input ref={input} {...rest} style={{ ...style, width: "100%", caretColor: focus ? "transparent" : undefined }}
        onFocus={(e) => { setFocus(true); onFocus?.(e); update(); }} onBlur={(e) => { setFocus(false); onBlur?.(e); }}
        onChange={(e) => { onChange?.(e); update(); }} onScroll={(e) => { onScroll?.(e); update(); }} />
      <span ref={meas} aria-hidden style={{ position: "absolute", visibility: "hidden", whiteSpace: "pre", pointerEvents: "none", top: 0, left: 0 }} />
      {focus && pos.show && <motion.span aria-hidden className="caret" initial={false} animate={{ x: pos.x }} transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 35 }} />}
    </div>
  );
}
