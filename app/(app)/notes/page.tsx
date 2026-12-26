import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import NoteEditor from "@/components/NoteEditor";
import Delete from "@/components/Delete";
export default async function Page() {
  const u = await requireUser();
  const notes = await prisma.note.findMany({ where: { userId: u.id }, orderBy: { updatedAt: "desc" } });
  return (
    <>
      <h1>Notes</h1><p className="muted">Private to you. Changes save automatically. Supports Markdown.</p>
      <NoteEditor key="new" note={{ id: "", title: "", body: "" }} />
      {notes.map((n) => <div key={n.id}><NoteEditor note={{ id: n.id, title: n.title, body: n.body }} /><Delete kind="note" id={n.id} /></div>)}
    </>
  );
}
