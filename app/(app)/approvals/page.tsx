import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { canReview, managedIds, roleLabel } from "@/lib/roles";
import { notify } from "@/lib/notify";
import { APPROVAL_LABEL } from "@/lib/access";
import ReviewActions from "@/components/ReviewActions";
const fmt = (d: Date | null) => d ? d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) : "";
export default async function Page() {
  const u = await requireUser();
  if (!canReview(u)) notFound();
  const ids = await managedIds(u), scope = ids.filter((i) => i !== u.id);
  // Opening this page marks new submissions as "seen" and tells the submitter once.
  const fresh = await prisma.task.findMany({ where: { workspaceId: u.workspaceId, approval: "PENDING", submittedBy: { in: scope } }, select: { id: true, title: true, submittedBy: true } });
  if (fresh.length) {
    await prisma.task.updateMany({ where: { id: { in: fresh.map((t) => t.id) } }, data: { approval: "SEEN" } });
    for (const t of fresh) if (t.submittedBy) await notify([t.submittedBy], "tasks", `${u.name} has seen "${t.title}".`);
  }
  const [queue, recent, people] = await Promise.all([
    prisma.task.findMany({ where: { workspaceId: u.workspaceId, approval: { in: ["PENDING", "SEEN"] }, submittedBy: { in: scope } }, include: { files: { where: { approved: false } } }, orderBy: { submittedAt: "asc" } }),
    prisma.task.findMany({ where: { workspaceId: u.workspaceId, approval: { in: ["APPROVED", "REJECTED"] }, submittedBy: { in: scope } }, orderBy: { submittedAt: "desc" }, take: 8 }),
    prisma.user.findMany({ where: { id: { in: scope } }, include: { teamRef: true }, orderBy: { name: "asc" } }),
  ]);
  const name = new Map(people.map((p) => [p.id, p.name]));
  const open = await prisma.task.groupBy({ by: ["assigneeId"], where: { workspaceId: u.workspaceId, assigneeId: { in: scope }, status: { not: "COMPLETED" } }, _count: true });
  const openBy = new Map(open.map((o) => [o.assigneeId, o._count]));
  return (
    <>
      <div className="page-head"><div><div className="eyebrow">{roleLabel(u.role)}</div><h1>Approvals</h1><p>Review work your team has finished. Approved files become visible to everyone.</p></div></div>
      <section className="card" style={{ marginBottom: 16 }}>
        <h2>Waiting for you ({queue.length})</h2>
        {queue.length === 0 && <p className="empty">Nothing to review right now.</p>}
        {queue.map((t) => (
          <div className="list-row" key={t.id} style={{ alignItems: "flex-start", flexWrap: "wrap" }}>
            <div className="grow" style={{ minWidth: 220 }}>
              <Link href={`/tasks/${t.id}`}><b>{t.title}</b></Link>
              <small className="muted" style={{ display: "block" }}>From {name.get(t.submittedBy ?? "") ?? "a member"} · {fmt(t.submittedAt)} · <span className="pill">{APPROVAL_LABEL[t.approval]}</span></small>
              {t.files.map((f) => <div key={f.id}><a href={`/api/files/${f.id}`}><u>{f.name}</u></a> <small className="muted">{(f.size / 1024).toFixed(1)} KB</small></div>)}
              {t.files.length === 0 && <small className="muted">No files. Check the task note.</small>}
            </div>
            <ReviewActions id={t.id} />
          </div>
        ))}
      </section>
      <section className="card" style={{ marginBottom: 16 }}>
        <h2>{u.role === "OWNER" ? "Everyone" : "My team"} ({people.length})</h2>
        {people.length === 0 && <p className="empty">{u.role === "LEADER" ? "No one is in your team yet. The Admin adds members to your team." : "No members yet. Share the invite code from the Team page."}</p>}
        {people.map((p) => (
          <div className="list-row" key={p.id}>
            <Link href={`/people/${p.id}`} className="grow"><b>{p.name}</b><small className="muted" style={{ display: "block" }}>{[p.title, p.teamRef?.name, roleLabel(p.role)].filter(Boolean).join(" · ")}</small></Link>
            <span className="pill">{openBy.get(p.id) ?? 0} open</span>
            <Link href={`/people/${p.id}`} className="pill">Manage</Link>
          </div>
        ))}
      </section>
      {recent.length > 0 && <section className="card"><h2>Recent decisions</h2>{recent.map((t) => <div className="list-row" key={t.id}><Link href={`/tasks/${t.id}`} className="grow">{t.title}<small className="muted" style={{ display: "block" }}>{name.get(t.submittedBy ?? "") ?? ""}</small></Link><span className={"pill " + (t.approval === "APPROVED" ? "ok" : "high")}>{APPROVAL_LABEL[t.approval]}</span></div>)}</section>}
    </>
  );
}
