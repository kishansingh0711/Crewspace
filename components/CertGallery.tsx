"use client";
import { useState } from "react";
import { createPortal } from "react-dom";
import Icon from "./Icon";
type Media = { id: string; name: string; mime: string };
type Cert = { name: string; issuer?: string; year?: string; image?: string; pdf?: Media };
type Proj = { title: string; note?: string; url?: string; media?: Media[] };
const src = (m: Media) => `/api/files/${m.id}?inline=1`;
export default function CertGallery({ certs, projects = [] }: { certs: Cert[]; projects?: Proj[] }) {
  const [open, setOpen] = useState<{ src: string; title: string } | null>(null);
  const tile = (key: string, title: string, sub: string, image: string | undefined, pdf: Media | undefined, link?: string) => (
    <div key={key} className="card hover show-tile">
      {image ? <button type="button" className="show-pic" onClick={() => setOpen({ src: image, title })} aria-label={`Open ${title}`}><img src={image} alt="" /></button> : <span className="show-pic"><Icon name="award" size={26} /></span>}
      <b>{title}</b><small className="muted">{sub}</small>
      <span>{pdf && <a href={src(pdf)} target="_blank" rel="noopener noreferrer" className="pill">Open PDF</a>} {link && <a href={link} target="_blank" rel="noopener noreferrer" className="pill">Visit</a>}</span>
    </div>
  );
  if (!certs.length && !projects.length) return null;
  return (
    <>
      {projects.length > 0 && <section className="card"><h2 style={{ marginBottom: 10 }}>Project showcase</h2><div className="show-grid">{projects.map((p, i) => { const img = p.media?.find((m) => m.mime.startsWith("image/")); return tile("p" + i, p.title, p.note ?? "", img && src(img), p.media?.find((m) => m.mime === "application/pdf"), p.url); })}</div></section>}
      {certs.length > 0 && <section className="card"><h2 style={{ marginBottom: 10 }}>Certificates</h2><div className="show-grid">{certs.map((c, i) => tile("c" + i, c.name, [c.issuer, c.year].filter(Boolean).join(" · "), c.image, c.pdf))}</div></section>}
      {open && createPortal(
        <div role="dialog" aria-modal="true" aria-label={open.title} className="confirm-back" onClick={() => setOpen(null)}>
          <div onClick={(e) => e.stopPropagation()} style={{ maxWidth: "min(900px,95vw)" }}>
            <img src={open.src} alt={open.title} style={{ maxWidth: "100%", maxHeight: "80vh", borderRadius: 12, display: "block" }} />
            <p style={{ color: "#fff", marginTop: 8 }}>{open.title} <button type="button" onClick={() => setOpen(null)} style={{ marginLeft: 10 }}>Close</button></p>
          </div>
        </div>, document.body
      )}
    </>
  );
}
