"use client";
import { useActionState, useRef, useState } from "react";
import Icon from "./Icon";
type Link = { label: string; url: string }; type Media = { id: string; name: string; mime: string }; type Proj = { title: string; url: string; note: string; media?: Media[] }; type Cert = { name: string; issuer: string; year: string; image?: string; pdf?: Media };
export type ProfileData = { name: string; title: string; department: string; team: string; manager: string; location: string; bio: string; phone: string; avatar: string | null; links: Link[]; projects: Proj[]; certs: Cert[] };
const uploadMedia = async (file: File): Promise<Media> => {
  const f = new FormData(); f.append("file", file);
  const r = await fetch("/api/profile-media", { method: "POST", body: f });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Upload failed.");
  return j as Media;
};
const toImage = (file: File, max = 900): Promise<string> => new Promise((ok, bad) => {
  if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) return bad(new Error("Use a JPG, PNG or WEBP image."));
  if (file.size > 8 * 1048576) return bad(new Error("Image must be 8 MB or smaller."));
  const img = new Image(), url = URL.createObjectURL(file);
  img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); const x = c.getContext("2d")!; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL("image/jpeg", 0.8)); };
  img.onerror = () => bad(new Error("Could not read that image."));
  img.src = url;
});
const toSquare = (file: File): Promise<string> => new Promise((ok, bad) => {
  if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) return bad(new Error("Use a JPG, PNG or WEBP image."));
  if (file.size > 5 * 1048576) return bad(new Error("Image must be 5 MB or smaller."));
  const img = new Image(), url = URL.createObjectURL(file);
  img.onload = () => { const s = Math.min(img.width, img.height), c = document.createElement("canvas"); c.width = c.height = 256; c.getContext("2d")!.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 256, 256); URL.revokeObjectURL(url); ok(c.toDataURL("image/jpeg", 0.85)); };
  img.onerror = () => bad(new Error("Could not read that image."));
  img.src = url;
});
export default function ProfileEditor({ data, action }: { data: ProfileData; action: (s: string, f: FormData) => Promise<string> }) {
  const [msg, run, busy] = useActionState(action, "");
  const [links, setLinks] = useState<Link[]>(data.links), [projects, setProjects] = useState<Proj[]>(data.projects), [certs, setCerts] = useState<Cert[]>(data.certs);
  const [avatar, setAvatar] = useState<string | null>(data.avatar), [changed, setChanged] = useState(""), [err, setErr] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const send = async (f: File | undefined, done: (m: Media) => void) => { if (!f) return; setUploading(true); setErr(""); try { done(await uploadMedia(f)); } catch (x) { setErr((x as Error).message); } setUploading(false); };
  const pick = async (f?: File) => { if (!f) return; try { setAvatar(await toSquare(f)); setChanged("new"); setErr(""); } catch (e) { setErr((e as Error).message); } };
  const upd = <T,>(l: T[], set: (v: T[]) => void, i: number, patch: Partial<T>) => set(l.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  return (
    <form action={run} className="stack">
      <input type="hidden" name="avatar" value={changed === "new" ? avatar ?? "" : changed === "remove" ? "remove" : ""} />
      <input type="hidden" name="links" value={JSON.stringify(links)} /><input type="hidden" name="projects" value={JSON.stringify(projects)} /><input type="hidden" name="certs" value={JSON.stringify(certs)} />
      <section className="card">
        <div className="row" style={{ gap: 18 }}>
          <div className="avatar-xl" style={{ width: 84, height: 84, fontSize: 30 }}>{avatar ? <img src={avatar} alt="Your photo" /> : data.name.slice(0, 1).toUpperCase()}</div>
          <div><div className="row" style={{ marginBottom: 6 }}><button type="button" onClick={() => file.current?.click()}>Upload photo</button>{avatar && <button type="button" className="ghost" onClick={() => { setAvatar(null); setChanged("remove"); }}>Remove</button>}</div><small className="muted">JPG, PNG or WEBP. It is cropped to a square and shrunk before saving.</small>{err && <p className="error" role="alert">{err}</p>}</div>
          <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => pick(e.target.files?.[0])} />
        </div>
      </section>
      <section className="card"><h2>About you</h2>
        <div className="field-grid">
          <label>Full name<input name="name" defaultValue={data.name} required /></label>
          <label>Job title<input name="title" defaultValue={data.title} placeholder="e.g. Product designer" /></label>
          <label>Department<input name="department" defaultValue={data.department} /></label>
          <label>Team<input name="team" defaultValue={data.team} /></label>
          <label>Manager<input name="manager" defaultValue={data.manager} placeholder="Optional" /></label>
          <label>Location<input name="location" defaultValue={data.location} placeholder="City, country" /></label>
          <label className="full">Phone (India)<span className="row" style={{ marginBottom: 0 }}><select aria-label="Country code" defaultValue="+91"><option value="+91">+91 India</option></select><input name="phone" inputMode="tel" defaultValue={data.phone} placeholder="10-digit mobile number" aria-label="Phone number" style={{ flex: 1 }} /></span></label>
          <label className="full">Bio<textarea name="bio" defaultValue={data.bio} maxLength={500} placeholder="A line or two about what you do." /></label>
        </div>
      </section>
      <section className="card"><div className="page-head" style={{ marginBottom: 10 }}><h2>Links</h2><button type="button" onClick={() => links.length < 10 && setLinks([...links, { label: "", url: "" }])}><Icon name="plus" size={14} /> Add link</button></div>
        {links.length === 0 && <p className="muted">LinkedIn, GitHub, LeetCode, portfolio or any website.</p>}
        {links.map((l, i) => <div className="link-row" key={i}><Icon name="link" size={16} /><input value={l.label} onChange={(e) => upd(links, setLinks, i, { label: e.target.value })} placeholder="Label" aria-label="Link label" style={{ width: 130 }} /><input value={l.url} onChange={(e) => upd(links, setLinks, i, { url: e.target.value })} placeholder="https://..." aria-label="Link URL" style={{ flex: 1 }} /><button type="button" className="icon" aria-label="Remove link" onClick={() => setLinks(links.filter((_, k) => k !== i))}><Icon name="trash" size={15} /></button></div>)}
      </section>
      <section className="card"><div className="page-head" style={{ marginBottom: 10 }}><h2>Featured projects</h2><button type="button" onClick={() => projects.length < 8 && setProjects([...projects, { title: "", url: "", note: "" }])}><Icon name="plus" size={14} /> Add project</button></div>
        {projects.length === 0 && <p className="muted">Show the work you are proud of.</p>}
        {projects.map((p, i) => <div className="link-row" key={i} style={{ flexWrap: "wrap" }}><input value={p.title} onChange={(e) => upd(projects, setProjects, i, { title: e.target.value })} placeholder="Project name" aria-label="Project name" style={{ flex: 1, minWidth: 140 }} /><input value={p.url} onChange={(e) => upd(projects, setProjects, i, { url: e.target.value })} placeholder="Link (optional)" aria-label="Project link" style={{ flex: 1, minWidth: 140 }} /><input value={p.note} onChange={(e) => upd(projects, setProjects, i, { note: e.target.value })} placeholder="One-line description" aria-label="Project description" style={{ flex: "1 1 100%" }} />
          <div className="row" style={{ flex: "1 1 100%", marginBottom: 0, alignItems: "center" }}>
            {(p.media ?? []).map((m) => <span key={m.id} className="media-chip">{m.mime.startsWith("image/") ? <img src={`/api/files/${m.id}?inline=1`} alt={m.name} /> : <b>PDF</b>}<a href={`/api/files/${m.id}?inline=1`} target="_blank" rel="noopener noreferrer">{m.name}</a><button type="button" className="ghost" aria-label={`Remove ${m.name}`} onClick={() => upd(projects, setProjects, i, { media: (p.media ?? []).filter((x) => x.id !== m.id) })}>×</button></span>)}
            {(p.media?.length ?? 0) < 4 && <label className="pill" style={{ cursor: "pointer" }}>Add cover image or PDF<input type="file" accept="image/png,image/jpeg,image/webp,application/pdf" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; send(f, (m) => setProjects((l) => l.map((x, k) => (k === i ? { ...x, media: [...(x.media ?? []), m] } : x)))); }} /></label>}
          </div>
          <button type="button" className="ghost" onClick={() => setProjects(projects.filter((_, k) => k !== i))}>Remove</button></div>)}
      </section>
      <section className="card"><div className="page-head" style={{ marginBottom: 10 }}><h2>Certificates</h2><button type="button" onClick={() => certs.length < 8 && setCerts([...certs, { name: "", issuer: "", year: "" }])}><Icon name="plus" size={14} /> Add certificate</button></div>
        {certs.length === 0 && <p className="muted">Courses, awards and certifications. You can attach a photo of each certificate.</p>}
        {certs.map((c, i) => <div className="link-row" key={i} style={{ flexWrap: "wrap" }}><Icon name="award" size={16} /><input value={c.name} onChange={(e) => upd(certs, setCerts, i, { name: e.target.value })} placeholder="Certificate" aria-label="Certificate name" style={{ flex: 2, minWidth: 140 }} /><input value={c.issuer} onChange={(e) => upd(certs, setCerts, i, { issuer: e.target.value })} placeholder="Issuer" aria-label="Issuer" style={{ flex: 1, minWidth: 110 }} /><input value={c.year} onChange={(e) => upd(certs, setCerts, i, { year: e.target.value })} placeholder="Year" aria-label="Year" style={{ width: 70 }} maxLength={4} /><button type="button" className="icon" aria-label="Remove certificate" onClick={() => setCerts(certs.filter((_, k) => k !== i))}><Icon name="trash" size={15} /></button>
          <div className="row" style={{ flex: "1 1 100%", marginBottom: 0, alignItems: "center" }}>
            {c.image ? <img src={c.image} alt="Certificate preview" style={{ height: 54, borderRadius: 8, border: "1px solid var(--line)" }} /> : <span className="muted">No image yet</span>}
            <label className="pill" style={{ cursor: "pointer" }}>{c.image ? "Replace image" : "Upload certificate image"}<input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; try { const image = await toImage(f); upd(certs, setCerts, i, { image }); setErr(""); } catch (x) { setErr((x as Error).message); } }} /></label>
            {c.pdf ? <span className="media-chip"><b>PDF</b><a href={`/api/files/${c.pdf.id}?inline=1`} target="_blank" rel="noopener noreferrer">{c.pdf.name}</a><button type="button" className="ghost" aria-label="Remove PDF" onClick={() => upd(certs, setCerts, i, { pdf: undefined })}>×</button></span> : <label className="pill" style={{ cursor: "pointer" }}>Upload PDF<input type="file" accept="application/pdf" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; send(f, (m) => setCerts((l) => l.map((x, k) => (k === i ? { ...x, pdf: m } : x)))); }} /></label>}
            {c.image && <button type="button" className="ghost" onClick={() => upd(certs, setCerts, i, { image: undefined })}>Remove image</button>}
          </div>
        </div>)}
      </section>
      {err && <p className="error" role="alert">{err}</p>}
      <div className="row"><button className="primary" disabled={busy || uploading}>{uploading ? "Uploading..." : busy ? "Saving..." : "Save profile"}</button><span role="status" className="muted">{msg}</span></div>
    </form>
  );
}
