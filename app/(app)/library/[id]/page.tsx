import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { isAdmin } from "@/lib/roles";
import { canReview, knownColleges } from "@/lib/library";
import { deleteDoc, deleteReview, editDoc, saveReview } from "@/app/library-actions";
import SubmitButton from "@/components/SubmitButton";
import DocCard from "@/components/DocCard";
import ScopeFields, { UnitSelect } from "@/components/ScopeFields";
import { ReportForm } from "@/components/ProfileForms";
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const u = await requireUser(), { id } = await params, { error } = await searchParams;
  const d = await prisma.studyDoc.findUnique({ where: { id }, include: { uploader: { select: { name: true } }, reviews: { include: { user: { select: { name: true } } }, orderBy: { createdAt: "desc" } } } });
  if (!d || !(d.status === "APPROVED" || d.uploaderId === u.id || (await canReview(u, d)))) notFound();
  const saved = !!(await prisma.bookmark.findFirst({ where: { userId: u.id, docId: id } })), admin = isAdmin(u), reviewer = await canReview(u, d);
  return (
    <>
      <p><Link href="/library"><u>Back to library</u></Link></p>
      <DocCard d={d} saved={saved} showStatus={d.status !== "APPROVED"} />
      {d.topics && <section className="card" style={{ marginTop: 16 }}><h2>Topics covered</h2><p style={{ whiteSpace: "pre-wrap" }}>{d.topics}</p></section>}
      {d.status === "APPROVED" && (
        <section className="card" style={{ marginTop: 16 }}><h2>Ratings and comments</h2>
          {d.uploaderId !== u.id && (
            <form action={saveReview} className="lib-form">
              <input type="hidden" name="id" value={id} />
              <label>Your rating<select name="stars" defaultValue={d.reviews.find((r) => r.userId === u.id)?.stars ?? ""} required><option value="">Choose</option>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)}</option>)}</select></label>
              <label>Comment <span className="muted">(optional)</span><textarea name="text" rows={2} maxLength={400} defaultValue={d.reviews.find((r) => r.userId === u.id)?.text ?? ""} /></label>
              <SubmitButton className="primary" busy="Saving...">Save rating</SubmitButton>
            </form>
          )}
          {d.reviews.length === 0 && <p className="empty">No ratings yet.</p>}
          {d.reviews.map((r) => (
            <div className="list-row" key={r.id}>
              <div className="grow"><b>{r.user.name}</b> <span>{"★".repeat(r.stars)}</span><p className="muted">{r.text}</p></div>
              {(r.userId === u.id || reviewer) && <form action={deleteReview}><input type="hidden" name="id" value={r.id} /><SubmitButton>Remove</SubmitButton></form>}
            </div>
          ))}
        </section>
      )}
      {d.status === "APPROVED" && d.uploaderId !== u.id && <section className="card" style={{ marginTop: 16 }}><h2>Report a problem</h2><ReportForm id={id} /></section>}
      {admin && (
        <details className="card" style={{ marginTop: 16 }}><summary>Edit details (Admin)</summary>
          {error && <p className="error">Fill in the title, subject and course details.</p>}
          <form action={editDoc} className="lib-form">
            <input type="hidden" name="id" value={id} />
            <label>Title<input name="title" defaultValue={d.title} required /></label>
            <label>Subject name<input name="subject" defaultValue={d.subject} required /></label>
            <label>Course code<input name="code" defaultValue={d.code} /></label>
            <ScopeFields init={d} colleges={await knownColleges()} sectionOptional />
            <label>Syllabus unit<UnitSelect value={d.unit} /></label>
            <label>Topics covered<textarea name="topics" defaultValue={d.topics} rows={3} /></label>
            <button className="primary">Save changes</button>
          </form>
        </details>
      )}
      {(d.uploaderId === u.id || admin) && <details style={{ marginTop: 16 }}><summary>Delete this file</summary><form action={deleteDoc}><input type="hidden" name="id" value={id} /><p className="muted">This cannot be undone.</p><button className="danger">Delete permanently</button></form></details>}
    </>
  );
}
