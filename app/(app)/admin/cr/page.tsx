import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { isAdmin } from "@/lib/roles";
import { knownColleges, MAX_CR_PER_SECTION } from "@/lib/library";
import { scopeLabel } from "@/lib/courses";
import { decideCr } from "@/app/library-actions";
import { setBlocked } from "@/app/actions";
import SubmitButton from "@/components/SubmitButton";
import { AssignCr } from "@/components/ProfileForms";
export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const u = await requireUser(), { error } = await searchParams;
  if (!isAdmin(u)) notFound();
  const [roles, students, logs, colleges] = await Promise.all([
    prisma.crRole.findMany({ include: { user: { select: { id: true, name: true, email: true, rollNo: true } } }, orderBy: { createdAt: "desc" } }),
    prisma.user.findMany({ where: { id: { not: u.id } }, orderBy: { createdAt: "desc" } }),
    prisma.auditLog.findMany({ where: { text: { startsWith: "Library:" } }, orderBy: { createdAt: "desc" }, take: 40 }),
    knownColleges(),
  ]);
  const names = new Map([...students, u].map((s) => [s.id, s.name]));
  const list = (title: string, items: typeof roles, pending: boolean) => (
    <section className="card" style={{ marginBottom: 16 }}>
      <h2>{title} ({items.length})</h2>
      {items.length === 0 && <p className="empty">None.</p>}
      {items.map((r) => (
        <div className="list-row" key={r.id} style={{ flexWrap: "wrap" }}>
          <div className="grow" style={{ minWidth: 200 }}><Link href={`/admin/users/${r.user.id}`}><b>{r.user.name}</b></Link><small className="muted" style={{ display: "block" }}>{r.user.email} · Roll {r.user.rollNo || "not given"} · {scopeLabel(r)} · {r.college}</small></div>
          {pending && <form action={decideCr}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="decision" value="approve" /><SubmitButton className="primary" busy="Approving...">Approve</SubmitButton></form>}
          <form action={decideCr}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="decision" value="remove" /><SubmitButton className="danger">{pending ? "Reject" : "Remove CR"}</SubmitButton></form>
        </div>
      ))}
    </section>
  );
  return (
    <>
      <p><Link href="/admin"><u>Back</u></Link></p>
      <div className="page-head"><div><div className="eyebrow">Only you can see this page</div><h1>Class representatives</h1><p>Each section can have up to {MAX_CR_PER_SECTION} CRs.</p></div><Link href="/cr" className="pill">Open review panel</Link></div>
      {error === "full" && <p className="error" role="alert">That section already has {MAX_CR_PER_SECTION} CRs. Remove one first.</p>}
      {list("Requests", roles.filter((r) => r.status === "PENDING"), true)}
      {list("Active CRs", roles.filter((r) => r.status === "ACTIVE"), false)}
      <section className="card" style={{ marginBottom: 16 }}><h2>Assign a CR or change their section</h2><AssignCr colleges={colleges} /></section>
      <section className="card" style={{ marginBottom: 16 }}>
        <h2>Students ({students.length})</h2>
        {students.map((s) => (
          <div className="list-row" key={s.id}>
            <div className="grow"><Link href={`/admin/users/${s.id}`}><b>{s.name}</b></Link><small className="muted" style={{ display: "block" }}>{s.email} · {s.course ? scopeLabel(s) : "Profile not filled"}</small></div>
            <form action={setBlocked}><input type="hidden" name="userId" value={s.id} /><input type="hidden" name="blocked" value={s.blocked ? "0" : "1"} /><SubmitButton className={s.blocked ? "" : "danger"}>{s.blocked ? "Unblock" : "Block"}</SubmitButton></form>
          </div>
        ))}
      </section>
      <section className="card"><h2>Library activity</h2>
        {logs.length === 0 && <p className="empty">No activity yet.</p>}
        {logs.map((l) => <div className="list-row" key={l.id}><span className="grow">{names.get(l.userId) ?? "Deleted user"} {l.text.replace("Library: ", "")}</span><small className="muted">{l.createdAt.toISOString().slice(0, 10)}</small></div>)}
      </section>
    </>
  );
}
