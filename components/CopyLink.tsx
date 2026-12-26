"use client";
import { useEffect, useState } from "react";
import Icon from "./Icon";
// Builds the full invite link from the address the page is opened on (works with localhost, tunnels and hosting).
export default function CopyLink({ path, title, compact }: { path: string; title?: string; compact?: boolean }) {
  const [url, setUrl] = useState(""), [done, setDone] = useState(false), [canShare, setCanShare] = useState(false);
  useEffect(() => { setUrl(location.origin + path); setCanShare(typeof navigator.share === "function"); }, [path]);
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); }
    catch { const t = document.createElement("textarea"); t.value = url; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove(); }
    setDone(true); setTimeout(() => setDone(false), 1800);
  };
  const share = () => navigator.share({ title: title || "Meeting", text: `Join: ${title || "meeting"}`, url }).catch(() => {});
  if (compact) return <button type="button" className="pill" onClick={copy} aria-label="Copy invite link">{done ? "Copied" : "Copy invite link"}</button>;
  return (
    <section className="card" style={{ marginBottom: 16 }}>
      <h2>Invite people</h2>
      <p className="muted" style={{ marginBottom: 10 }}>Send this link. Anyone who opens it can join this room.</p>
      <div className="row" style={{ marginBottom: 8 }}>
        <input readOnly value={url} aria-label="Invite link" style={{ flex: 1, minWidth: 220 }} onFocus={(e) => e.currentTarget.select()} />
        <button type="button" className="primary" onClick={copy}><Icon name="link" size={15} /> {done ? "Copied" : "Copy link"}</button>
        {canShare && <button type="button" onClick={share}><Icon name="share" size={15} /> Share</button>}
        <a className="pill" href={`https://wa.me/?text=${encodeURIComponent((title || "Meeting") + ": " + url)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
      </div>
      {url.startsWith("http://localhost") && <small className="muted">This address only works on your computer. Open the app through your tunnel or hosted address to get a link others can use.</small>}
    </section>
  );
}
