import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { putFile } from "@/lib/storage";
import { allow } from "@/lib/limit";
// Images and PDFs attached to a profile (project media, certificate PDFs).
const OK = ["image/png", "image/jpeg", "image/webp", "application/pdf"];
export async function POST(req: Request) {
  const u = await requireUser(), file = (await req.formData()).get("file");
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "Choose a file first." }, { status: 400 });
  if (!OK.includes(file.type)) return NextResponse.json({ error: "Use a JPG, PNG, WEBP or PDF file." }, { status: 400 });
  if (file.size > 10 * 1024 * 1024) return NextResponse.json({ error: "File must be 10 MB or smaller." }, { status: 400 });
  const used = (await prisma.fileAsset.aggregate({ where: { userId: u.id, kind: "PROFILE" }, _sum: { size: true } }))._sum.size ?? 0;
  if (used + file.size > 50 * 1024 * 1024) return NextResponse.json({ error: "Your profile files are limited to 50 MB." }, { status: 400 });
  if (!(await allow("media:" + u.id, 20, 3600))) return NextResponse.json({ error: "Too many uploads. Try again later." }, { status: 429 });
  const rec = await prisma.fileAsset.create({ data: { name: file.name.replace(/[^\w.\- ]/g, "_").slice(0, 120) || "file", size: file.size, mime: file.type, path: "", kind: "PROFILE", userId: u.id, workspaceId: u.workspaceId } });
  try { await prisma.fileAsset.update({ where: { id: rec.id }, data: { path: await putFile(u.workspaceId, rec.id, Buffer.from(await file.arrayBuffer()), file.type) } }); }
  catch (e) { console.error("Profile media upload failed", e); await prisma.fileAsset.delete({ where: { id: rec.id } }); return NextResponse.json({ error: "Could not store the file. Check the storage settings in .env." }, { status: 500 }); }
  return NextResponse.json({ id: rec.id, name: rec.name, mime: rec.mime });
}
