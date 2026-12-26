"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { useEffect, useRef } from "react";
import Tooltip, { TipVariant } from "./Tooltip";
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export function SmoothScroll() {
  useEffect(() => {
    if (reduced()) return;
    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis();
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
    return () => { gsap.ticker.remove(tick); lenis.destroy(); };
  }, []);
  return null;
}
const G = [
  { t: "Plan", d: "Capture tasks and projects in one place." },
  { t: "Do", d: "Move work across the board and track your time." },
  { t: "Review", d: "See what is done, what is late and what is next." },
];
export function GsapStack() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (reduced()) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>(".g-card"), last = cards.length - 1;
      cards.forEach((c, i) => {
        if (i === last) return;
        ScrollTrigger.create({ trigger: c, start: "top top", endTrigger: cards[last], end: "top top", pin: true, pinSpacing: false });
        gsap.to(c.querySelector(".g-in"), { scale: 0.9, rotate: -3, ease: "none", scrollTrigger: { trigger: cards[i + 1], start: "top bottom", end: "top top", scrub: true } });
      });
    }, ref);
    return () => ctx.revert();
  }, []);
  return <div ref={ref}>{G.map((g) => <div className="g-card" key={g.t}><div className="g-in"><h3>{g.t}</h3><p>{g.d}</p></div></div>)}</div>;
}
const TIPS: TipVariant[] = ["cora", "smaug", "dori", "gram", "indis", "malva", "sadoc"];
export function TooltipDemo() {
  return <div className="row" style={{ paddingTop: 40 }}>{TIPS.map((v) => <Tooltip key={v} variant={v} label={`${v} style tooltip`}><button style={{ textTransform: "capitalize" }}>{v}</button></Tooltip>)}</div>;
}
