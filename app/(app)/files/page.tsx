import { Empty } from "@/components/Figure";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { canSeeFile } from "@/lib/access";
import Delete from "@/components/Delete";
import FilesUpload from "@/components/FilesUpload";
export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const u = await requireUser(), { error } = await searchParams;
  const files = await prisma.fileAsset.findMany({ where: { workspaceId: u.workspaceId, kind: "FILE" }, include: { user: { select: { name: true, teamId: true } } }, orderBy: { createdAt: "desc" } });
  const visible = files.filter((f) => canSeeFile(u, f));
  return (
    <>
      <h1>Files</h1>
      <FilesUpload />
      {error && <p className="error" role="alert">{error === "big" ? "File is larger than 10 MB." : error === "quota" ? "Storage quota reached." : error === "store" ? "Upload failed: the file could not be stored. Check the storage settings (bucket name and keys) in .env." : error === "slow" ? "Too many uploads. Try again in an hour." : "Choose a file first."}</p>}
      {visible.length === 0 && <Empty figure="Drawer" label="A cabinet of drawers">No files yet. Upload one above.</Empty>}
      {visible.map((f) => (
        <div className="card row" key={f.id}>
          <a href={`/api/files/${f.id}`}><u>{f.name}</u></a><span className="muted">{(f.size / 1024).toFixed(1)} KB · {f.user.name} · {f.createdAt.toISOString().slice(0, 10)}{f.approved ? "" : " · pending approval"}</span>
          {(f.userId === u.id || u.role === "OWNER" || (u.role === "LEADER" && !!u.teamId && f.user.teamId === u.teamId)) && <Delete kind="file" id={f.id} />}
        </div>
      ))}
    </>
  );
}
