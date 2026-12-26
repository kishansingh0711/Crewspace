import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { putFile } from "@/lib/storage";
import { alertAdmin } from "@/lib/admin";
import { allow } from "@/lib/limit";
export async function POST(req: Request) {
  const u = await requireUser();
  const file = (await req.formData()).get("file");
  // Relative redirect: works behind tunnels/proxies where req.url shows the wrong host.
  const back = (q = "") => new NextResponse(null, { status: 303, headers: { location: "/files" + q } });
  if (!(file instanceof File) || file.size === 0) return back("?error=none");
  if (file.size > 10 * 1024 * 1024) return back("?error=big");
  if (!(await allow("files:" + u.id, 30, 3600))) return back("?error=slow");
  const used = (await prisma.fileAsset.aggregate({ where: { workspaceId: u.workspaceId }, _sum: { size: true } }))._sum.size ?? 0;
  if (used + file.size > Number(process.env.STORAGE_QUOTA_MB || 500) * 1024 * 1024) return back("?error=quota");
  const name = file.name.replace(/[^\w.\- ]/g, "_").slice(0, 120) || "file";
  const mime = file.type || "application/octet-stream";
  const rec = await prisma.fileAsset.create({ data: { name, size: file.size, mime, path: "", userId: u.id, workspaceId: u.workspaceId } });
  try {
    const ref = await putFile(u.workspaceId, rec.id, Buffer.from(await file.arrayBuffer()), mime);
    await prisma.fileAsset.update({ where: { id: rec.id }, data: { path: ref } });
  } catch (e) {
    console.error("File upload failed:", e);
    await prisma.fileAsset.delete({ where: { id: rec.id } });
    return back("?error=store");
  }
  await alertAdmin(u.id, `${u.name} uploaded a file: ${name}`);
  return back();
}
