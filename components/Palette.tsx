"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { search } from "@/app/actions";
import SmoothCaretInput from "./SmoothCaretInput";
type Item = { title: string; href: string };
export default function Palette({ pages }: { pages: Item[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [q, setQ] = useState("");
  const [found, setFound] = useState<Item[]>([]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); if (!ref.current?.open) ref.current?.showModal(); } };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    let live = true;
    setFound([]);
    const t = setTimeout(() => search(q).then((r) => live && setFound(r)).catch(() => {}), 250);
    return () => { live = false; clearTimeout(t); };
  }, [q]);
  const items = [...pages.filter((p) => p.title.toLowerCase().includes(q.toLowerCase())), ...found];
  const go = (href: string) => { ref.current?.close(); setQ(""); router.push(href); };
  return (
    <>
      <dialog ref={ref} aria-label="Search" onClick={(e) => { if (e.target === e.currentTarget) ref.current?.close(); }}>
        <form onSubmit={(e) => { e.preventDefault(); if (items[0]) go(items[0].href); }}>
          <SmoothCaretInput autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search pages, tasks, projects, notes" aria-label="Search" />
        </form>
        <div className="results">{items.length ? items.map((i, n) => <button key={n} onClick={() => go(i.href)}>{i.title}</button>) : <p className="muted">No results.</p>}</div>
      </dialog>
    </>
  );
}
