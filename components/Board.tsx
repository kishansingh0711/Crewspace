"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { moveTask } from "@/app/actions";
import Delete from "./Delete";
type T = { id: string; title: string; status: string; priority: string; due: string; project: string; assignee: string };
export default function Board({ tasks, cols }: { tasks: T[]; cols: string[][] }) {
  const [items, setItems] = useState(tasks);
  const [over, setOver] = useState("");
  const [error, setError] = useState("");
  useEffect(() => setItems(tasks), [tasks]);
  const move = async (id: string, status: string) => {
    const prev = items;
    if (!prev.find((t) => t.id === id) || prev.find((t) => t.id === id)!.status === status) return;
    setItems(prev.map((t) => (t.id === id ? { ...t, status } : t))); setError("");
    const ok = await moveTask(id, status).catch(() => false);
    if (!ok) { setItems(prev); setError("Could not move the task. Team members finish a task with Submit for approval (open the task)."); }
  };
  return (
    <>
      <p className="error" role="alert">{error}</p>
      <div className="grid">
        {cols.map(([key, label]) => (
          <section key={key} className={"col" + (over === key ? " over" : "")} aria-label={label}
            onDragOver={(e) => { e.preventDefault(); setOver(key); }} onDragLeave={() => setOver("")}
            onDrop={(e) => { e.preventDefault(); setOver(""); move(e.dataTransfer.getData("text/plain"), key); }}>
            <h2>{label} ({items.filter((t) => t.status === key).length})</h2>
            {items.filter((t) => t.status === key).map((t) => (
              <div className="card" key={t.id} draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", t.id)}>
                <Link href={`/tasks/${t.id}`}><strong>{t.title}</strong></Link>
                <p className="muted">{t.priority} {t.due} {t.project} {t.assignee}</p>
                <select value={t.status} onChange={(e) => move(t.id, e.target.value)} aria-label={`Status of ${t.title}`}>{cols.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
                <Delete kind="task" id={t.id} />
              </div>
            ))}
          </section>
        ))}
      </div>
    </>
  );
}
