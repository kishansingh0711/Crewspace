"use client";
import { useEffect, useRef, useState } from "react";
import { deleteMessage, getMessages, sendMessage, typing } from "@/app/actions";
import KineticLoader from "./KineticLoader";
type Msg = Awaited<ReturnType<typeof getMessages>>[number];
export default function Chat() {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [who, setWho] = useState("");
  const [live, setLive] = useState(false);
  const end = useRef<HTMLDivElement>(null), lastTyped = useRef(0), clear = useRef<ReturnType<typeof setTimeout>>(undefined);
  const load = () => getMessages().then((m) => { setMsgs(m); setLoaded(true); setError(""); }).catch(() => setError("Connection problem. Retrying..."));
  useEffect(() => {
    load();
    const es = new EventSource("/api/chat/stream");
    es.addEventListener("ready", () => setLive(true));
    es.addEventListener("message", () => load());
    es.addEventListener("typing", (e) => { setWho(String((e as MessageEvent).data)); clearTimeout(clear.current); clear.current = setTimeout(() => setWho(""), 3000); });
    es.onerror = () => setLive(false);
    const i = setInterval(() => { if (!document.hidden) load(); }, 20000);
    return () => { es.close(); clearInterval(i); clearTimeout(clear.current); };
  }, []);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs.length]);
  const change = (v: string) => { setText(v); if (Date.now() - lastTyped.current > 2500) { lastTyped.current = Date.now(); typing().catch(() => {}); } };
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    setText("");
    try { await sendMessage(t); await load(); } catch { setText(t); setError("Message not sent. Try again."); }
  };
  return (
    <>
      <p className="muted" role="status">{live ? "Live" : "Reconnecting (messages still refresh every 20 seconds)"}</p>
      <div className="card" style={{ height: "55vh", overflow: "auto" }} role="log" aria-live="polite">
        {!loaded && <KineticLoader text="Loading messages" />}
        {loaded && msgs.length === 0 && <p className="muted">No messages yet. Say hello. Use @firstname to mention someone.</p>}
        {msgs.map((m) => <p key={m.id} style={{ textAlign: m.mine ? "right" : "left", marginBottom: 8 }}><strong>{m.mine ? "You" : m.name}</strong> <span className="muted">{m.time}</span>{m.mine && <button style={{ marginLeft: 6, padding: "0 6px" }} aria-label="Delete message" onClick={() => deleteMessage(m.id).then(load)}>×</button>}<br />{m.text}</p>)}
        <div ref={end} />
      </div>
      <p className="muted" aria-live="polite">{who ? `${who} is typing...` : "\u00a0"}</p>
      <form onSubmit={send} className="row"><input style={{ flex: 1 }} value={text} onChange={(e) => change(e.target.value)} placeholder="Type a message" aria-label="Message" maxLength={2000} /><button className="primary">Send</button></form>
      <p className="error" role="alert">{error}</p>
    </>
  );
}
