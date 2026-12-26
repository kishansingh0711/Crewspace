import { Empty } from "@/components/Figure";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ci } from "@/lib/search";
import { knownColleges } from "@/lib/library";
import Filters from "@/components/Filters";
import DocCard, { LibraryTabs } from "@/components/DocCard";
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const u = await requireUser(), sp = await searchParams;
  // Without any filter, show the student's own course first.
  const mine = Object.keys(sp).length === 0 && !!u.course;
  const s = mine ? { college: "", course: u.course, branch: u.branch, sem: u.sem, section: "" } : { college: sp.college?.trim() ?? "", course: sp.course ?? "", branch: sp.branch ?? "", sem: Number(sp.sem) || 0, section: sp.section ?? "" };
  const q = (sp.q ?? "").trim().slice(0, 80), kind = sp.kind ?? "", unit = Number(sp.unit) || 0, sort = sp.sort ?? "", subject = (sp.subject ?? "").slice(0, 80);
  const [docs, colleges, saved] = await Promise.all([
    prisma.studyDoc.findMany({
      where: {
        status: "APPROVED", ...(s.college ? { college: { contains: s.college, ...ci } } : {}), ...(s.course ? { course: s.course } : {}), ...(s.branch ? { branch: s.branch } : {}), ...(s.sem ? { sem: s.sem } : {}),
        ...(s.section ? { section: { in: [s.section, ""] } } : {}), ...(kind ? { kind } : {}), ...(unit ? { unit } : {}), ...(subject ? { subject } : {}),
        ...(q ? { AND: q.split(/\s+/).slice(0, 5).map((w) => ({ OR: ["title", "subject", "code", "topics"].map((k) => ({ [k]: { contains: w, ...ci } })) })) } : {}),
      },
      orderBy: sort === "new" ? { createdAt: "desc" } : [{ downloads: "desc" }, { createdAt: "desc" }], take: 60, include: { uploader: { select: { name: true } }, reviews: { select: { stars: true } } },
    }),
    knownColleges(),
    prisma.bookmark.findMany({ where: { userId: u.id }, select: { docId: true } }),
  ]);
  const subjects = (await prisma.studyDoc.findMany({ where: { status: "APPROVED", ...(s.course ? { course: s.course } : {}), ...(s.branch ? { branch: s.branch } : {}), ...(s.sem ? { sem: s.sem } : {}) }, select: { subject: true }, distinct: ["subject"], orderBy: { subject: "asc" }, take: 100 })).map((x) => x.subject);
  const has = new Set(saved.map((x) => x.docId));
  return (
    <>
      <div className="page-head"><div><div className="eyebrow">Open to every student</div><h1>Study Library</h1><p>Notes and previous year papers, checked by class representatives.</p></div></div>
      <LibraryTabs at="browse" />
      <Filters key={JSON.stringify([s, q, kind, sort, unit, subject])} init={s} colleges={colleges} q={q} kind={kind} sort={sort} unit={unit} subject={subject} subjects={subjects} />
      <p className="muted" style={{ margin: "14px 0" }}>{docs.length} file{docs.length === 1 ? "" : "s"}{mine ? " for your course and semester" : ""}</p>
      {docs.length === 0 && <Empty figure="Lockers" label="A bank of lockers">Nothing found. Change the filters, choose Show everything, or upload the first file.</Empty>}
      <div className="doc-grid">{docs.map((d) => <DocCard key={d.id} d={d} saved={has.has(d.id)} />)}</div>
    </>
  );
}
