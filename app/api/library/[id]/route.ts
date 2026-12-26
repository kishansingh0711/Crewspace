import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { fetchFile } from "@/lib/storage";
import { canReview } from "@/lib/library";
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser(), { id } = await params;
  const d = await prisma.studyDoc.findUnique({ where: { id } });
  if (!d || !d.path || !(d.status === "APPROVED" || d.uploaderId === u.id || (await canReview(u, d)))) return new Response("Not found", { status: 404 });
  const inline = new URL(req.url).searchParams.get("inline") === "1";
  try {
    const r = await fetchFile(d.path, d.fileName, inline);
    if (!inline && d.status === "APPROVED") await prisma.studyDoc.update({ where: { id }, data: { downloads: { increment: 1 } } });
    if ("url" in r) return Response.redirect(r.url, 302);
    return new Response(new Uint8Array(r.body), { headers: { "content-type": "application/pdf", "content-disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(d.fileName)}`, "x-content-type-options": "nosniff", "cache-control": "private, no-store" } });
  } catch { return new Response("File unavailable", { status: 410 }); }
}
