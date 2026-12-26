import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { isAdmin } from "@/lib/roles";
import { adminAddTask, setBlocked } from "@/app/actions";
import { scopeLabel } from "@/lib/courses";
import CertGallery from "@/components/CertGallery";
import Delete from "@/components/Delete";
const arr = (v: unknown): Record<string, string>[] => (Array.isArray(v) ? v : []);
const date = (d: Date) => d.toISOString().slice(0, 10);
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser(), { id } = await params;
  if (!isAdmin(u)) notFound();
  const p = await prisma.user.findUnique({ where: { id }, include: { workspace: true, teamRef: true } });
  if (!p) notFound();
  const w = p.workspaceId;
  const [tasks, files, notes, projects, goals, meetings, messages, logs, docs] = await Promise.all([
    prisma.task.findMany({ where: { workspaceId: w, assigneeId: id }, orderBy: { createdAt: "desc" } }),
    prisma.fileAsset.findMany({ where: { userId: id, kind: "FILE" }, orderBy: { createdAt: "desc" } }),
    prisma.note.findMany({ where: { userId: id } }),
    prisma.project.findMany({ where: { workspaceId: w } }),
    prisma.goal.findMany({ where: { userId: id } }),
    prisma.meeting.findMany({ where: { hostId: id } }),
    prisma.message.findMany({ where: { userId: id }, orderBy: { createdAt: "desc" }, take: 30 }),
    prisma.auditLog.findMany({ where: { userId: id }, orderBy: { createdAt: "desc" }, take: 20 }),
    prisma.studyDoc.findMany({ where: { uploaderId: id }, orderBy: { createdAt: "desc" } }),
  ]);
  const section = (title: string, rows: { id: string; text: string; sub?: string; kind?: string; href?: string }[]) => (
    <section className="card" style={{ marginBottom: 16 }}>
      <h2>{title} ({rows.length})</h2>
      {rows.length === 0 && <p className="empty">Nothing yet.</p>}
      {rows.map((r) => (
        <div className="list-row" key={r.id}>
          <div className="grow">{r.href ? <a href={r.href}><u>{r.text}</u></a> : <b>{r.text}</b>}{r.sub && <small className="muted" style={{ display: "block", whiteSpace: "pre-wrap" }}>{r.sub}</small>}</div>
          {r.kind && <Delete kind={r.kind} id={r.id} />}
        </div>
      ))}
    </section>
  );
  return (
    <>
      <p><Link href="/admin"><u>Back</u></Link></p>
      <div className="row" style={{ gap: 16, alignItems: "center" }}>
        <div className="avatar-xl" style={{ width: 64, height: 64, fontSize: 24 }}>{p.avatar ? <img src={p.avatar} alt="" /> : p.name.slice(0, 1).toUpperCase()}</div>
        <div className="grow"><h1 style={{ marginBottom: 2 }}>{p.name}</h1><p className="muted">{[p.title, p.department, p.workspace.name, p.teamRef?.name, p.blocked ? "Blocked" : ""].filter(Boolean).join(" · ")}</p></div>
        {p.id !== u.id && <form action={setBlocked}><input type="hidden" name="userId" value={p.id} /><input type="hidden" name="blocked" value={p.blocked ? "0" : "1"} /><button className={p.blocked ? "" : "danger"}>{p.blocked ? "Unblock account" : "Block account"}</button></form>}
      </div>
      <section className="card" style={{ marginBottom: 16 }}>
        <h2>Profile</h2>
        <p><b>Email:</b> {p.email} ({p.emailVerified ? "verified" : "not verified"}){p.phone ? <> · <b>Phone:</b> {p.phone}</> : null}</p>
        <p><b>Joined:</b> {date(p.createdAt)} · <b>Sign-in:</b> {p.googleId ? "Google" : "Email and password"}</p>
        {p.location && <p><b>Location:</b> {p.location}</p>}{p.manager && <p><b>Manager:</b> {p.manager}</p>}
        {p.course && <p><b>Student:</b> {scopeLabel(p)} · {p.college}{p.rollNo ? " · Roll " + p.rollNo : ""}</p>}
        {p.bio && <p>{p.bio}</p>}
        {arr(p.links).map((l, i) => <p key={i}><a href={l.url} target="_blank" rel="noopener noreferrer"><u>{l.label || l.url}</u></a></p>)}
      </section>
      <CertGallery certs={(Array.isArray(p.certs) ? p.certs : []) as never} projects={(Array.isArray(p.projects) ? p.projects : []) as never} />
      <section className="card" style={{ marginBottom: 16 }}>
        <h2>Give a task</h2>
        <form action={adminAddTask} className="row" style={{ marginBottom: 0 }}>
          <input type="hidden" name="userId" value={p.id} />
          <input name="title" placeholder="Task title" aria-label="Task title" required style={{ flex: 1, minWidth: 200 }} />
          <input name="dueDate" type="date" aria-label="Due date" />
          <button className="primary">Add task</button>
        </form>
      </section>
      {section("Library uploads", docs.map((d) => ({ id: d.id, text: d.title, sub: d.status, href: `/library/${d.id}` })))}
      {section("Tasks", tasks.map((t) => ({ id: t.id, text: t.title, sub: `${t.status.replace("_", " ")} · ${t.priority}${t.dueDate ? " · due " + date(t.dueDate) : ""}`, kind: "task" })))}
      {section("Files", files.map((f) => ({ id: f.id, text: f.name, href: `/api/files/${f.id}`, kind: "file" })))}
      {section("Notes", notes.map((n) => ({ id: n.id, text: n.title, sub: n.body.slice(0, 500), kind: "note" })))}
      {section("Projects in their workspace", projects.map((x) => ({ id: x.id, text: x.name, kind: "project" })))}
      {section("Goals", goals.map((g) => ({ id: g.id, text: g.title, sub: `${g.progress}%`, kind: "goal" })))}
      {section("Meetings they host", meetings.map((m) => ({ id: m.id, text: m.title, kind: "meeting" })))}
      {section("Recent team chat messages", messages.map((m) => ({ id: m.id, text: m.text, sub: date(m.createdAt) })))}
      {section("Account history", logs.map((l) => ({ id: l.id, text: l.text, sub: l.createdAt.toISOString().slice(0, 16).replace("T", " ") + " UTC" })))}
    </>
  );
}
