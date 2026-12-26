import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { putFile } from "@/lib/storage";
import { notify } from "@/lib/notify";
import { alertAdmin } from "@/lib/admin";
import { isAdmin } from "@/lib/roles";
import { MAX_PDF, canReview, libraryLog, readScope, reviewersOf } from "@/lib/library";
import { UNITS, scopeLabel } from "@/lib/courses";
import { allow } from "@/lib/limit";
import { riskyPdf } from "@/lib/pdf";
export const dynamic = "force-dynamic";
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });
export async function POST(req: Request) {
  const origin = req.headers.get("sec-fetch-site");
  if (origin && origin !== "same-origin") return fail("Invalid request.", 403);
  const u = await requireUser(), f = await req.formData();
  const get = (k: string, n = 200) => String(f.get(k) ?? "").trim().slice(0, n);
  const kind = get("kind") === "PYQ" ? "PYQ" : "NOTES";
  const scope = await readScope(f, kind === "NOTES");
  if (typeof scope === "string") return fail(scope);
  const title = get("title", 120), subject = get("subject", 80), examYear = kind === "PYQ" ? get("examYear", 4) : "";
  if (!title || !subject) return fail("Enter the title and the subject name.");
  if (kind === "PYQ" && !/^(19|20)\d\d$/.test(examYear)) return fail("Enter the exam year, for example 2025.");
  const file = f.get("file");
  if (!(file instanceof File) || !file.size) return fail("Choose a PDF file.");
  if (file.size > MAX_PDF) return fail("The PDF must be 10 MB or smaller.");
  const buf = Buffer.from(await file.arrayBuffer());
  if (buf.subarray(0, 5).toString() !== "%PDF-") return fail("Only real PDF files are accepted.");
  if (riskyPdf(buf)) return fail("This PDF contains scripts or attached files, so it cannot be uploaded. Print it to a new PDF and try again.");
  if (!isAdmin(u)) {
    if (!(await allow("lib:" + u.id, 20, 86400))) return fail("You can upload 20 files a day. Try again tomorrow.", 429);
    const own = (await prisma.studyDoc.aggregate({ _sum: { size: true }, where: { uploaderId: u.id, status: { not: "REJECTED" } } }))._sum.size ?? 0;
    if (own + file.size > 100 * 1024 * 1024) return fail("Your library uploads are limited to 100 MB.", 507);
  }
  const sha = createHash("sha256").update(buf).digest("hex");
  if (await prisma.studyDoc.findFirst({ where: { sha, status: { not: "REJECTED" } } })) return fail("This file is already in the library or waiting for review.", 409);
  const used = (await prisma.studyDoc.aggregate({ _sum: { size: true }, where: { status: { not: "REJECTED" } } }))._sum.size ?? 0;
  if (used + file.size > Number(process.env.LIBRARY_QUOTA_MB || 800) * 1024 * 1024) return fail("The library storage is full. Please tell the Admin.", 507);
  const direct = isAdmin(u) || (await canReview(u, scope));
  const unit = Number(get("unit"));
  const doc = await prisma.studyDoc.create({ data: { ...scope, title, subject, kind, examYear, code: get("code", 20), unit: UNITS.includes(unit) ? unit : 0, topics: get("topics", 600), fileName: file.name.replace(/[^\w.\- ]/g, "_").slice(0, 120) || "file.pdf", size: file.size, sha, status: direct ? "APPROVED" : "PENDING", uploaderId: u.id } });
  try {
    await prisma.studyDoc.update({ where: { id: doc.id }, data: { path: await putFile("library", doc.id, buf, "application/pdf") } });
  } catch (e) {
    console.error("Library upload failed", e);
    await prisma.studyDoc.delete({ where: { id: doc.id } });
    return fail("Could not save the file. Check the storage settings in .env.", 500);
  }
  if (!direct) await notify((await reviewersOf(scope)).filter((id) => id !== u.id), "review", `New upload to review: "${title}" (${scopeLabel(scope)}).`);
  await libraryLog(u, `uploaded "${title}"`);
  await alertAdmin(u.id, `${u.name} uploaded "${title}" to the library.`);
  return NextResponse.json({ ok: true, status: direct ? "APPROVED" : "PENDING" });
}
