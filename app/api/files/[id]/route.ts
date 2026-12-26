import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { canSeeFile } from "@/lib/access";
import { fetchFile } from "@/lib/storage";
import { isAdmin } from "@/lib/roles";
// Only these open inside the browser. Anything else (SVG, HTML...) is always downloaded.
const SAFE = ["image/png", "image/jpeg", "image/webp", "image/gif", "application/pdf"];
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser(), { id } = await params;
  const f = await prisma.fileAsset.findFirst({ where: isAdmin(u) ? { id } : { id, workspaceId: u.workspaceId }, include: { user: { select: { teamId: true } } } });
  if (!f || !canSeeFile(u, f)) return new Response("Not found", { status: 404 });
  try {
    const inline = new URL(req.url).searchParams.get("inline") === "1" && SAFE.includes(f.mime), r = await fetchFile(f.path, f.name, inline);
    if ("url" in r) return Response.redirect(r.url, 302);
    return new Response(new Uint8Array(r.body), { headers: { "content-type": SAFE.includes(f.mime) ? f.mime : "application/octet-stream", "content-disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(f.name)}`, "x-content-type-options": "nosniff", "cache-control": "private, no-store" } });
  } catch { return new Response("File unavailable", { status: 410 }); }
}
