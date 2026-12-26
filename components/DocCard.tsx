import Link from "next/link";
import SubmitButton from "./SubmitButton";
import { toggleBookmark } from "@/app/library-actions";
import { scopeLabel, type Scope } from "@/lib/courses";
type Doc = Scope & { id: string; title: string; subject: string; code: string; kind: string; examYear: string; unit: number; size: number; downloads: number; status: string; reason: string; uploader?: { name: string }; reviews?: { stars: number }[] };
const rating = (r: { stars: number }[]) => "★ " + (r.reduce((n, x) => n + x.stars, 0) / r.length).toFixed(1) + " (" + r.length + ")";
export const kb = (n: number) => (n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB");
export const STATUS: Record<string, string> = { PENDING: "Pending review", APPROVED: "Approved", REJECTED: "Removed" };
export default function DocCard({ d, saved, showStatus, children }: { d: Doc; saved?: boolean; showStatus?: boolean; children?: React.ReactNode }) {
  return (
    <article className="card doc">
      <div className="doc-top"><small className="muted">{[d.code, scopeLabel(d), d.unit ? "Unit " + d.unit : ""].filter(Boolean).join(" · ")}</small>
        <span className={"pill " + (d.kind === "PYQ" ? "high" : "")}>{d.kind === "PYQ" ? "PYQ " + d.examYear : "Notes"}</span></div>
      <h3><Link href={`/library/${d.id}`}>{d.title}</Link></h3>
      <p className="muted">{d.subject} · {d.college}</p>
      {showStatus && <p><span className={"pill " + (d.status === "APPROVED" ? "ok" : d.status === "REJECTED" ? "high" : "")}>{STATUS[d.status]}</span>{d.reason && <span className="muted"> {d.reason}</span>}</p>}
      <p className="muted doc-meta">{d.uploader ? d.uploader.name + " · " : ""}{kb(d.size)} · {d.downloads} downloads{d.reviews?.length ? " · " + rating(d.reviews) : ""}</p>
      <div className="doc-actions">
        {d.status !== "REJECTED" && <a className="btn-dl" href={`/api/library/${d.id}`}>Download</a>}
        {d.status !== "REJECTED" && <a className="btn-view" href={`/api/library/${d.id}?inline=1`} target="_blank" rel="noopener noreferrer">View</a>}
        {d.status === "APPROVED" && saved !== undefined && <form action={toggleBookmark}><input type="hidden" name="id" value={d.id} /><SubmitButton pressed={saved} busy="Saving...">{saved ? "Saved" : "Save"}</SubmitButton></form>}
      </div>
      {children}
    </article>
  );
}
export function LibraryTabs({ at }: { at: "browse" | "upload" | "mine" | "profile" }) {
  const tabs = [["browse", "/library", "Browse"], ["upload", "/library/upload", "Upload"], ["mine", "/library/mine", "My library"], ["profile", "/library/profile", "Student profile"]];
  return <nav className="row lib-tabs" aria-label="Study Library">{tabs.map(([k, h, t]) => <Link key={k} href={h} className={at === k ? "on" : ""} aria-current={at === k ? "page" : undefined}>{t}</Link>)}</nav>;
}
