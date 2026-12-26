"use client";
import { useEffect, useRef, useState } from "react";
import { autosaveNote } from "@/app/actions";
import { renderMarkdown } from "@/lib/markdown";
export default function NoteEditor({ note }: { note: { id: string; title: string; body: string } }) {
  const [title, setTitle] = useState(note.title);
  const [body, setBody] = useState(note.body);
  const [status, setStatus] = useState("Saved");
  const [preview, setPreview] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const idRef = useRef(note.id), t = useRef(title), b = useRef(body), ver = useRef(0), chain = useRef<Promise<void>>(Promise.resolve()), first = useRef(true);
  t.current = title; b.current = body;
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    ver.current++; setStatus("Unsaved changes");
    const timer = setTimeout(() => {
      chain.current = chain.current.then(async () => {
        const v = ver.current;
        try { const r = await autosaveNote(idRef.current, t.current, b.current); if (!r) throw new Error(); idRef.current = r; setStatus(v === ver.current ? "Saved" : "Unsaved changes"); }
        catch { setStatus("Save failed. Will retry on your next edit."); }
      });
    }, 1000);
    return () => clearTimeout(timer);
  }, [title, body]);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (status !== "Saved") e.preventDefault(); };
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [status]);
  const wrap = (a: string, z = a) => {
    const el = area.current!, s = el.selectionStart, e = el.selectionEnd;
    setBody(body.slice(0, s) + a + body.slice(s, e) + z + body.slice(e));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s + a.length, e + a.length); });
  };
  const download = () => { const a = document.createElement("a"), href = URL.createObjectURL(new Blob([`# ${title}\n\n${body}`], { type: "text/markdown" })); a.href = href; a.download = (title || "note").replace(/[^\w\- ]/g, "_") + ".md"; a.click(); URL.revokeObjectURL(href); };
  const words = body.trim() ? body.trim().split(/\s+/).length : 0;
  return (
    <div className="card">
      <div className="row"><input style={{ flex: 1 }} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" aria-label="Title" /><span className="muted" role="status">{status}</span></div>
      <div className="row">
        <button onClick={() => wrap("## ", "")} aria-label="Heading">H</button><button onClick={() => wrap("**")} aria-label="Bold"><b>B</b></button><button onClick={() => wrap("*")} aria-label="Italic"><i>I</i></button>
        <button onClick={() => wrap("- ", "")} aria-label="List">List</button><button onClick={() => wrap("- [ ] ", "")} aria-label="Checklist">Checklist</button><button onClick={() => wrap("`")} aria-label="Code">Code</button><button onClick={() => wrap("[", "](https://)")} aria-label="Link">Link</button>
        <button onClick={() => setPreview(!preview)}>{preview ? "Edit" : "Preview"}</button><button onClick={download}>Export .md</button><span className="muted">{words} words</span>
      </div>
      {preview ? <div className="md" dangerouslySetInnerHTML={{ __html: renderMarkdown(body) }} /> : <textarea ref={area} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write..." aria-label="Body" />}
    </div>
  );
}
