"use client";
import Link from "next/link";
import { AnimatePresence, motion, MotionValue, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { SmoothScroll } from "./LandingExtra";
import Figure from "./Figure";
const CARDS = [
  { t: "Tasks", d: "A drag-and-drop board with subtasks, comments, priorities and due dates." },
  { t: "Projects", d: "Group tasks into projects and see real progress as work is completed." },
  { t: "Notes", d: "Private Markdown notes that autosave and export." },
  { t: "Team", d: "Invite people with a code, assign tasks, chat and share files." },
];
function StackCard({ i, n, progress }: { i: number; n: number; progress: MotionValue<number> }) {
  const reduce = useReducedMotion();
  const scale = useTransform(progress, [i / n, 1], [1, 1 - (n - i) * 0.05]);
  return (
    <div className="pile-wrap">
      <motion.div className="pile-card" style={{ scale: reduce ? 1 : scale, top: `calc(12vh + ${i * 26}px)` }}>
        <h3>{CARDS[i].t}</h3><p>{CARDS[i].d}</p>
      </motion.div>
    </div>
  );
}
function StickyStack() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  return <div ref={ref}>{CARDS.map((_, i) => <StackCard key={i} i={i} n={CARDS.length} progress={scrollYProgress} />)}</div>;
}
function Char({ c, p, s, v }: { c: string; p: MotionValue<number>; s: number; v: 1 | 2 | 3 }) {
  const opacity = useTransform(p, [s, s + 0.2], [0.15, 1]);
  const y = useTransform(p, [s, s + 0.2], [v === 2 ? 30 : 0, 0]);
  const x = useTransform(p, [s, s + 0.2], [v === 3 ? -24 : 0, 0]);
  return <motion.span style={{ opacity, y, x, display: "inline-block" }}>{c}</motion.span>;
}
function TextScroll({ text, variant = 1 }: { text: string; variant?: 1 | 2 | 3 }) {
  const ref = useRef<HTMLDivElement>(null);
  // the server can't know the motion setting, so switch only after mounting (both renders must match)
  const prefers = useReducedMotion();
  const [reduce, setReduce] = useState(false);
  useEffect(() => setReduce(!!prefers), [prefers]);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.9", "start 0.3"] });
  let n = 0;
  const total = text.replace(/ /g, "").length;
  return (
    <div ref={ref}>
      <p className="ts" aria-label={text}>
        {reduce ? text : text.split(" ").map((w, wi) => (
          <span key={wi} style={{ display: "inline-block", whiteSpace: "nowrap", marginRight: "0.3em" }} aria-hidden>
            {[...w].map((c, ci) => <Char key={ci} c={c} v={variant} p={scrollYProgress} s={(n++ / total) * 0.8} />)}
          </span>
        ))}
      </p>
    </div>
  );
}
const BENTO = [
  { id: "tasks", t: "Tasks", d: "Create, assign and move tasks across a board. Open any task for subtasks and comments.", href: "/tasks", wide: true },
  { id: "notes", t: "Notes", d: "Markdown notes with autosave and export.", href: "/notes" },
  { id: "focus", t: "Focus", d: "A simple focus timer that survives page refreshes.", href: "/focus" },
  { id: "library", t: "Study Library", d: "Notes and previous year papers, checked by class representatives.", href: "/library", wide: true },
];
function Bento() {
  const [sel, setSel] = useState<string | null>(null);
  const last = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!sel) { last.current?.focus(); return; }
    const key = (e: KeyboardEvent) => e.key === "Escape" && setSel(null);
    addEventListener("keydown", key);
    document.body.style.overflow = "hidden";
    return () => { removeEventListener("keydown", key); document.body.style.overflow = ""; };
  }, [sel]);
  const item = BENTO.find((b) => b.id === sel);
  return (
    <>
      <div className="bento">
        {BENTO.map((b) => (
          <motion.button layoutId={b.id} key={b.id} className={"card" + (b.wide ? " wide" : "")} onClick={(e) => { last.current = e.currentTarget; setSel(b.id); }}>
            <h3>{b.t}</h3><p className="muted">{b.d}</p>
          </motion.button>
        ))}
      </div>
      <AnimatePresence>
        {item && (
          <div className="overlay" onClick={() => setSel(null)}>
            <motion.div layoutId={item.id} className="card detail" role="dialog" aria-modal="true" aria-label={item.t} onClick={(e) => e.stopPropagation()}>
              <h3>{item.t}</h3><p>{item.d}</p>
              <div className="row"><Link href={item.href} className="pop">Open {item.t}</Link><button autoFocus onClick={() => setSel(null)}>Close</button></div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
const FAQ = [
  ["Is my data private?", "Your private notes and goals are not shared with other users; the Admin can see account data. Tasks, projects, files and chat are shared inside your workspace."],
  ["How do I add teammates?", "Open Team, generate an invite code and share it. They enter it when signing up."],
  ["Can I hold video meetings?", "Not inside CREWSPACE yet. Schedule a meeting and attach a Meet, Zoom or Teams link."],
];
function Faq() {
  const [open, setOpen] = useState(-1);
  return (
    <div>
      {FAQ.map(([q, a], i) => (
        <div className="card" key={q}>
          <button aria-expanded={open === i} aria-controls={`faq${i}`} onClick={() => setOpen(open === i ? -1 : i)} style={{ width: "100%", textAlign: "left" }}>{q}</button>
          <AnimatePresence initial={false}>
            {open === i && <motion.p id={`faq${i}`} className="muted" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: "hidden" }}>{a}</motion.p>}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}
export default function Landing() {
  return (
    <>
      <section className="hero">
        <h1>One space. Infinite possibilities.</h1>
        <p className="muted">Tasks, projects, notes, team chat and files in one workspace.</p>
        <div className="row" style={{ justifyContent: "center" }}><Link href="/signup" className="pop">Get started</Link><Link href="/login" className="lk lk1">Log in</Link></div>
      </section>
      <div className="showcase"><Figure name="Exploded" label="The app window in layers. Move across it to open them." play /></div>
      <SmoothScroll />
      <TextScroll text="Plan the work. Do the work." variant={1} />
      <TextScroll text="See how it went." variant={2} />
      <TextScroll text="Everything connected in one calm place." variant={3} />
      <StickyStack />
      <h2 style={{ marginTop: 40 }}>Explore</h2>
      <Bento />
      <h2 style={{ marginTop: 40 }}>Questions</h2>
      <Faq />
    </>
  );
}
