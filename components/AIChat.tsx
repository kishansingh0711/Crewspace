"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import GenerateButton from "./GenerateButton";
import { subscribe, getState, openFor, send, clearChat } from "@/lib/aichat";
export default function AIChat({ configured, userId }: { configured: boolean; userId: string }) {
  const chat = useSyncExternalStore(subscribe, getState, getState);
  const [text, setText] = useState("");
  useEffect(() => openFor(userId), [userId]);
  const mine = chat.owner === userId;
  const log = mine ? chat.log : [], busy = mine && chat.busy, error = mine ? chat.error : "";
  if (!configured) return <div className="card"><h2>AI is not set up</h2><p className="muted">Add <code>GEMINI_API_KEY</code> (or <code>AI_API_KEY</code>) to your .env file and restart the server.</p></div>;
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = text.trim();
    if (!t || busy) return;
    setText(""); void send(t);
  };
  return (
    <>
      <p className="muted">Only the messages you type here are sent to the AI provider. Your workspace data is not shared. This chat stays until you close the browser tab. {log.length > 0 && <button disabled={busy} onClick={clearChat}>Clear chat</button>}</p>
      <div className="card" style={{ minHeight: 200 }} aria-live="polite">
        {log.map((m, i) => <p key={i} style={{ marginBottom: 10, whiteSpace: "pre-wrap" }}><strong>{m.role === "user" ? "You" : "AI"}:</strong> {m.content}{m.role === "assistant" && <button style={{ marginLeft: 8 }} onClick={() => navigator.clipboard.writeText(m.content)}>Copy</button>}</p>)}
        {busy && <p className="muted">Thinking...</p>}
      </div>
      <form onSubmit={submit} className="row"><input style={{ flex: 1 }} value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask something" aria-label="Message" /><GenerateButton type="submit" hue={38} isGenerating={busy} disabled={busy} /></form>
      <p className="error" role="alert">{error}</p>
    </>
  );
}
