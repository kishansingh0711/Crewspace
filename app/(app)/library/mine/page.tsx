import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import DocCard, { LibraryTabs } from "@/components/DocCard";
export default async function Page({ searchParams }: { searchParams: Promise<{ done?: string }> }) {
  const u = await requireUser(), { done } = await searchParams;
  const [mine, saved] = await Promise.all([
    prisma.studyDoc.findMany({ where: { uploaderId: u.id }, orderBy: { createdAt: "desc" } }),
    prisma.bookmark.findMany({ where: { userId: u.id, doc: { status: "APPROVED" } }, include: { doc: { include: { uploader: { select: { name: true } } } } } }),
  ]);
  return (
    <>
      <h1>My library</h1>
      <LibraryTabs at="mine" />
      {done && <p className="card" role="status">{done === "APPROVED" ? "Published. Everyone can see it now." : "Sent for review. You will be notified."}</p>}
      <h2>My uploads ({mine.length})</h2>
      {mine.length === 0 && <p className="empty">You have not uploaded anything yet.</p>}
      <div className="doc-grid">{mine.map((d) => <DocCard key={d.id} d={d} showStatus />)}</div>
      <h2 style={{ marginTop: 24 }}>Saved ({saved.length})</h2>
      {saved.length === 0 && <p className="empty">Press Save on any file to keep it here.</p>}
      <div className="doc-grid">{saved.map((b) => <DocCard key={b.id} d={b.doc} saved />)}</div>
    </>
  );
}
