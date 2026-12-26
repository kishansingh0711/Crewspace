"use client";
import { useMemo, useState } from "react";
import qrcode from "qrcode-generator";
const valid = (u: string) => { try { const x = new URL(u); return x.protocol === "http:" || x.protocol === "https:"; } catch { return false; } };
export default function ShareSheet() {
  const [url, setUrl] = useState("");
  const [msg, setMsg] = useState("");
  const [status, setStatus] = useState("");
  const link = url.trim(), ok = valid(link), text = msg.trim();
  const both = encodeURIComponent(text ? `${text} ${link}` : link), enc = encodeURIComponent(link);
  const qr = useMemo(() => { if (!ok) return ""; try { const q = qrcode(0, "M"); q.addData(link); q.make(); return q.createSvgTag(4); } catch { return ""; } }, [link, ok]);
  const open = (href: string) => window.open(href, "_blank", "noopener,noreferrer");
  const copy = async () => { try { await navigator.clipboard.writeText(link); setStatus("Link copied."); } catch { setStatus("Copy failed. Select the link and copy it manually."); } };
  const native = async () => { if (!navigator.share) return setStatus("Native sharing is not supported in this browser."); try { await navigator.share({ url: link, text }); } catch {} };
  const download = () => { const a = document.createElement("a"), href = URL.createObjectURL(new Blob([qr], { type: "image/svg+xml" })); a.href = href; a.download = "qr.svg"; a.click(); URL.revokeObjectURL(href); };
  return (
    <div className="card stack">
      <h2>Share Sheet</h2>
      <input value={url} onChange={(e) => { setUrl(e.target.value); setStatus(""); }} placeholder="https://..." aria-label="URL to share" />
      {link && !ok && <p className="error" role="alert">Enter a valid http or https URL.</p>}
      <input value={msg} onChange={(e) => setMsg(e.target.value.slice(0, 206))} placeholder="Optional message" aria-label="Message" />
      <p className="muted">{msg.length}/206</p>
      <div className="row">
        <button disabled={!ok} onClick={copy}>Copy link</button>
        <button disabled={!ok} onClick={() => open(`https://wa.me/?text=${both}`)}>WhatsApp</button>
        <button disabled={!ok} onClick={() => open(`https://t.me/share/url?url=${enc}&text=${encodeURIComponent(text)}`)}>Telegram</button>
        <button disabled={!ok} onClick={() => open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${enc}`)}>X</button>
        <button disabled={!ok} onClick={() => (location.href = `mailto:?subject=${encodeURIComponent(text || "Link")}&body=${both}`)}>Email</button>
        <button disabled={!ok} onClick={() => (location.href = `sms:?&body=${both}`)}>SMS</button>
        <button disabled={!ok} onClick={native}>More...</button>
      </div>
      {ok && !qr && <p className="error">This URL is too long for a QR code.</p>}
      {qr && <><div style={{ width: 160 }} aria-label="QR code" dangerouslySetInnerHTML={{ __html: qr }} /><button onClick={download}>Download QR (SVG)</button></>}
      <p role="status" className="muted">{status}</p>
    </div>
  );
}
