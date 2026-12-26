"use client";
import { useState } from "react";
import { saveLayout } from "@/app/actions";
type It = { id: string; hidden: boolean };
export default function LayoutEditor({ items, labels }: { items: string[]; labels: Record<string, string> }) {
  const [list, setList] = useState<It[]>(items.map((x) => ({ id: x.replace("-", ""), hidden: x.startsWith("-") })));
  const [drag, setDrag] = useState(-1);
  const [msg, setMsg] = useState("");
  const move = (i: number, j: number) => { if (j < 0 || j >= list.length) return; const n = [...list]; [n[i], n[j]] = [n[j], n[i]]; setList(n); setMsg(""); };
  const save = async () => { try { await saveLayout(list.map((x) => (x.hidden ? "-" : "") + x.id)); setMsg("Layout saved."); } catch { setMsg("Could not save."); } };
  return (
    <details className="card"><summary>Customize dashboard</summary>
      <p className="muted">Drag to reorder, or use the arrows. Hide widgets you do not need.</p>
      {list.map((x, i) => (
        <div key={x.id} className="row card" draggable onDragStart={() => setDrag(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (drag >= 0) { const n = [...list], [m] = n.splice(drag, 1); n.splice(i, 0, m); setList(n); setDrag(-1); setMsg(""); } }}>
          <span style={{ flex: 1, opacity: x.hidden ? 0.5 : 1 }}>{labels[x.id]}</span>
          <button onClick={() => move(i, i - 1)} aria-label={`Move ${labels[x.id]} up`}>↑</button>
          <button onClick={() => move(i, i + 1)} aria-label={`Move ${labels[x.id]} down`}>↓</button>
          <button onClick={() => setList(list.map((y) => (y.id === x.id ? { ...y, hidden: !y.hidden } : y)))}>{x.hidden ? "Show" : "Hide"}</button>
        </div>
      ))}
      <div className="row"><button className="primary" onClick={save}>Save layout</button><button onClick={() => { setList(list.map((x) => ({ ...x, hidden: false })).sort((a, b) => Object.keys(labels).indexOf(a.id) - Object.keys(labels).indexOf(b.id))); setMsg("Default restored. Click Save."); }}>Restore default</button></div>
      <p role="status" className="muted">{msg}</p>
    </details>
  );
}
