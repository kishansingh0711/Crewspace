import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { manages, APPROVAL_LABEL } from "@/lib/access";
import { roleLabel } from "@/lib/roles";
import { addTask } from "@/app/actions";
import CertGallery from "@/components/CertGallery";
import Delete from "@/components/Delete";
const arr = (v: unknown): Record<string, string>[] => (Array.isArray(v) ? v : []);
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser(), { id } = await params;
  if (!(await manages(u, id))) notFound();
  const p = await prisma.user.findUnique({ where: { id }, include: { teamRef: true } });
  if (!p) notFound();
  const admin = u.role === "OWNER";
  const [tasks, files] = await Promise.all([
    prisma.task.findMany({ where: { workspaceId: u.workspaceId, assigneeId: id }, orderBy: { createdAt: "desc" } }),
    prisma.fileAsset.findMany({ where: { userId: id, workspaceId: u.workspaceId, kind: "FILE" }, orderBy: { createdAt: "desc" }, take: 20 }),
  ]);
  return (
    <>
      <p><Link href={admin ? "/admin" : "/approvals"}><u>Back</u></Link></p>
      <div className="row" style={{ gap: 16, alignItems: "center" }}>
        <div className="avatar-xl" style={{ width: 64, height: 64, fontSize: 24 }}>{p.avatar ? <img src={p.avatar} alt="" /> : p.name.slice(0, 1).toUpperCase()}</div>
        <div><h1 style={{ marginBottom: 2 }}>{p.name}</h1><p className="muted">{[p.title, p.department, p.teamRef?.name, roleLabel(p.role)].filter(Boolean).join(" · ")}</p></div>
      </div>
      {admin ? (
        <>
        <section className="card" style={{ marginBottom: 16 }}>
          <h2>Profile</h2>
          <p><b>Email:</b> {p.email}{p.phone ? <> · <b>Phone:</b> {p.phone}</> : null}</p>
          {p.location && <p><b>Location:</b> {p.location}</p>}{p.manager && <p><b>Manager:</b> {p.manager}</p>}
          {p.bio && <p>{p.bio}</p>}
          {arr(p.links).map((l, i) => <p key={i}><a href={l.url} target="_blank" rel="noopener noreferrer"><u>{l.label || l.url}</u></a></p>)}
          </section>
        <CertGallery certs={(Array.isArray(p.certs) ? p.certs : []) as never} projects={(Array.isArray(p.projects) ? p.projects : []) as never} />
        </>
      ) : <p className="muted" style={{ marginBottom: 12 }}>You can see this person's work. Their personal profile stays private.</p>}
      <section className="card" style={{ marginBottom: 16 }}>
        <h2>Give {p.name.split(" ")[0]} a task</h2>
        <form action={addTask} className="row" style={{ marginBottom: 0 }}>
          <input type="hidden" name="assigneeId" value={p.id} />
          <input name="title" placeholder="Task title" aria-label="Task title" required style={{ flex: 1, minWidth: 200 }} />
          <select name="priority" defaultValue="MEDIUM" aria-label="Priority">{["LOW", "MEDIUM", "HIGH", "URGENT"].map((x) => <option key={x}>{x}</option>)}</select>
          <input name="dueDate" type="date" aria-label="Due date" />
          <button className="primary">Add task</button>
        </form>
      </section>
      <section className="card" style={{ marginBottom: 16 }}>
        <h2>Tasks ({tasks.length})</h2>
        {tasks.length === 0 && <p className="empty">No tasks yet.</p>}
        {tasks.map((t) => <div className="list-row" key={t.id}><Link href={`/tasks/${t.id}`} className="grow"><b>{t.title}</b><small className="muted" style={{ display: "block" }}>{t.status.replace("_", " ")} · {t.priority}{t.dueDate ? " · due " + t.dueDate.toISOString().slice(0, 10) : ""}</small></Link>{t.approval !== "NONE" && <span className={"pill " + (t.approval === "APPROVED" ? "ok" : t.approval === "REJECTED" ? "high" : "")}>{APPROVAL_LABEL[t.approval]}</span>}<Delete kind="task" id={t.id} /></div>)}
      </section>
      <section className="card">
        <h2>Files ({files.length})</h2>
        {files.length === 0 && <p className="empty">No files.</p>}
        {files.map((f) => <div className="list-row" key={f.id}><a href={`/api/files/${f.id}`} className="grow"><u>{f.name}</u></a><small className="muted">{f.approved ? "Approved / shared" : "Pending approval"}</small><Delete kind="file" id={f.id} /></div>)}
      </section>
    </>
  );
}
