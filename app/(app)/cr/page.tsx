import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { isAdmin } from "@/lib/roles";
import { myCr } from "@/lib/library";
import { scopeLabel } from "@/lib/courses";
import { dismissReports, reviewDoc } from "@/app/library-actions";
import SubmitButton from "@/components/SubmitButton";
import DocCard from "@/components/DocCard";
function Remove({ id }: { id: string }) {
  return (
    <details><summary>Delete</summary>
      <form action={reviewDoc} className="row"><input type="hidden" name="id" value={id} /><input type="hidden" name="decision" value="delete" /><input name="reason" placeholder="Reason" aria-label="Reason" required /><SubmitButton className="danger" busy="Deleting...">Confirm delete</SubmitButton></form>
    </details>
  );
}
export default async function Page() {
  const u = await requireUser(), admin = isAdmin(u), cr = await myCr(u.id);
  if (!admin && cr?.status !== "ACTIVE") notFound();
  // A CR sees only their own section. Only the uploader's name is shown, never their profile.
  const scope = admin ? {} : { college: cr!.college, course: cr!.course, branch: cr!.branch, sem: cr!.sem, section: { in: [cr!.section, ""] } };
  const include = { uploader: { select: { name: true } }, reports: true };
  const [pending, approved] = await Promise.all([
    prisma.studyDoc.findMany({ where: { ...scope, status: "PENDING" }, include, orderBy: { createdAt: "asc" } }),
    prisma.studyDoc.findMany({ where: { ...scope, status: "APPROVED" }, include, orderBy: { createdAt: "desc" }, take: 60 }),
  ]);
  const reported = approved.filter((d) => d.reports.length);
  return (
    <>
      <div className="page-head"><div><div className="eyebrow">{admin ? "Admin view: all sections" : scopeLabel(cr!) + " · " + cr!.college}</div><h1>CR Panel</h1><p>Check uploads before everyone can see them.</p></div></div>
      <h2>Waiting for review ({pending.length})</h2>
      {pending.length === 0 && <p className="empty">Nothing is waiting.</p>}
      <div className="doc-grid">{pending.map((d) => (
        <DocCard key={d.id} d={d} showStatus>
          <form action={reviewDoc}><input type="hidden" name="id" value={d.id} /><input type="hidden" name="decision" value="approve" /><SubmitButton className="primary" busy="Approving...">Approve</SubmitButton></form>
          <Remove id={d.id} />
        </DocCard>
      ))}</div>
      {reported.length > 0 && <><h2 style={{ marginTop: 24 }}>Reported ({reported.length})</h2>
        <div className="doc-grid">{reported.map((d) => (
          <DocCard key={d.id} d={d}>
            {d.reports.map((r) => <p key={r.id} className="error">{r.reason}</p>)}
            <form action={dismissReports}><input type="hidden" name="id" value={d.id} /><SubmitButton>Keep file</SubmitButton></form>
            <Remove id={d.id} />
          </DocCard>
        ))}</div></>}
      <h2 style={{ marginTop: 24 }}>Published ({approved.length})</h2>
      <div className="doc-grid">{approved.map((d) => <DocCard key={d.id} d={d}><Remove id={d.id} /></DocCard>)}</div>
    </>
  );
}
