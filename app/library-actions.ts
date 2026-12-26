"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { isAdmin } from "@/lib/roles";
import { notify } from "@/lib/notify";
import { alertAdmin } from "@/lib/admin";
import { removeFile } from "@/lib/storage";
import { MAX_CR_PER_SECTION, canReview, libraryLog, myCr, readScope, sectionFull } from "@/lib/library";
import { COURSES, UNITS, scopeLabel } from "@/lib/courses";
import { allow } from "@/lib/limit";

const str = (f: FormData, k: string, n = 200) => String(f.get(k) ?? "").trim().slice(0, n);
const done = () => revalidatePath("/", "layout");
const full = `This section already has ${MAX_CR_PER_SECTION} class representatives.`;

export async function saveStudentProfile(_: string, f: FormData) {
  const u = await requireUser(), scope = await readScope(f, true);
  if (typeof scope === "string") return scope;
  await prisma.user.update({ where: { id: u.id }, data: { ...scope, rollNo: str(f, "rollNo", 30) } });
  // A CR who moves to another section has to be approved again.
  const cr = await myCr(u.id);
  let note = "Profile saved.";
  if (cr && (cr.college !== scope.college || cr.course !== scope.course || cr.branch !== scope.branch || cr.sem !== scope.sem || cr.section !== scope.section)) {
    await prisma.crRole.update({ where: { id: cr.id }, data: { ...scope, status: "PENDING" } });
    await alertAdmin(u.id, `${u.name} changed section and needs CR approval again: ${scopeLabel(scope)}.`);
    note = "Profile saved. Your CR role is waiting for approval for the new section.";
  }
  done();
  return note;
}
export async function applyCr(_: string) {
  const u = await requireUser();
  if (!u.course || !u.section) return "Complete your student profile first.";
  if (!u.rollNo) return "Add your roll number to your student profile first.";
  if (await myCr(u.id)) return "You have already applied.";
  const scope = { college: u.college, course: u.course, branch: u.branch, sem: u.sem, section: u.section };
  await prisma.crRole.create({ data: { userId: u.id, ...scope } });
  await alertAdmin(u.id, `${u.name} (${u.rollNo}) applied to be CR: ${scopeLabel(scope)}.`);
  done();
  return "Request sent to the Admin.";
}
/** Admin: approve or remove a CR. */
export async function decideCr(f: FormData) {
  const u = await requireUser();
  if (!isAdmin(u)) return;
  const cr = await prisma.crRole.findUnique({ where: { id: str(f, "id") } });
  if (!cr) return;
  if (str(f, "decision") === "approve") {
    if (await sectionFull(cr, cr.userId)) redirect("/admin/cr?error=full");
    await prisma.crRole.update({ where: { id: cr.id }, data: { status: "ACTIVE" } });
    await notify([cr.userId], "review", `You are now the class representative for ${scopeLabel(cr)}.`);
  } else {
    await prisma.crRole.delete({ where: { id: cr.id } });
    await notify([cr.userId], "library", cr.status === "ACTIVE" ? "Your class representative role was removed." : "Your class representative request was not approved.");
  }
  await libraryLog(u, `${str(f, "decision") === "approve" ? "approved" : "removed"} a CR (${scopeLabel(cr)})`);
  done();
}
/** Admin: make someone a CR directly, or move a CR to another section. */
export async function assignCr(_: string, f: FormData) {
  const u = await requireUser();
  if (!isAdmin(u)) return "Not allowed.";
  const person = await prisma.user.findUnique({ where: { email: str(f, "email").toLowerCase() } });
  if (!person) return "No account uses this email. Ask the student to sign up first.";
  if (!person.emailVerified) return "This student has not verified their email yet.";
  const scope = await readScope(f, true);
  if (typeof scope === "string") return scope;
  if (await sectionFull(scope, person.id)) return full;
  await prisma.crRole.upsert({ where: { userId: person.id }, create: { userId: person.id, ...scope, status: "ACTIVE" }, update: { ...scope, status: "ACTIVE" } });
  await prisma.user.update({ where: { id: person.id }, data: scope });
  await notify([person.id], "review", `You are now the class representative for ${scopeLabel(scope)}.`);
  await libraryLog(u, `made ${person.name} CR (${scopeLabel(scope)})`);
  done();
  return `${person.name} is now CR for ${scopeLabel(scope)}.`;
}
/** CR or Admin: approve a file, or remove it with a reason. */
export async function reviewDoc(f: FormData) {
  const u = await requireUser(), id = str(f, "id"), decision = str(f, "decision"), reason = str(f, "reason", 300);
  const d = await prisma.studyDoc.findUnique({ where: { id } });
  if (!d || !(await canReview(u, d))) return;
  if (decision === "approve" && d.status === "PENDING") {
    await prisma.studyDoc.update({ where: { id }, data: { status: "APPROVED", reason: "" } });
    await notify([d.uploaderId], "library", `"${d.title}" was approved and is now in the library.`);
  } else if (decision === "delete" && d.status !== "REJECTED") {
    if (!reason) return;
    await removeFile(d.path);
    await prisma.studyDoc.update({ where: { id }, data: { status: "REJECTED", reason, path: "" } });
    await prisma.docReport.deleteMany({ where: { docId: id } });
    await notify([d.uploaderId], "library", `"${d.title}" was removed: ${reason}`);
  } else return;
  await libraryLog(u, `${decision === "approve" ? "approved" : "removed"} "${d.title}"`);
  await alertAdmin(u.id, `${u.name} ${decision === "approve" ? "approved" : "removed"} "${d.title}".`);
  done();
}
/** Uploader or Admin: delete a file completely. */
export async function deleteDoc(f: FormData) {
  const u = await requireUser(), d = await prisma.studyDoc.findUnique({ where: { id: str(f, "id") } });
  if (!d || !(d.uploaderId === u.id || isAdmin(u))) return;
  await removeFile(d.path);
  await prisma.studyDoc.delete({ where: { id: d.id } });
  await libraryLog(u, `deleted "${d.title}"`);
  done();
  redirect("/library/mine");
}
export async function editDoc(f: FormData) {
  const u = await requireUser(), id = str(f, "id");
  if (!isAdmin(u)) return;
  const scope = await readScope(f, false), title = str(f, "title", 120), subject = str(f, "subject", 80), unit = Number(str(f, "unit"));
  if (typeof scope === "string" || !title || !subject) redirect(`/library/${id}?error=edit`);
  await prisma.studyDoc.update({ where: { id }, data: { ...scope, title, subject, code: str(f, "code", 20), topics: str(f, "topics", 600), unit: UNITS.includes(unit) ? unit : 0 } });
  done();
  redirect(`/library/${id}`);
}
export async function toggleBookmark(f: FormData) {
  const u = await requireUser(), docId = str(f, "id");
  const has = await prisma.bookmark.findFirst({ where: { userId: u.id, docId } });
  if (has) await prisma.bookmark.delete({ where: { id: has.id } });
  else if (await prisma.studyDoc.findFirst({ where: { id: docId, status: "APPROVED" } })) await prisma.bookmark.create({ data: { userId: u.id, docId } });
  done();
}
export async function reportDoc(_: string, f: FormData) {
  const u = await requireUser(), docId = str(f, "id"), reason = str(f, "reason", 300);
  const d = await prisma.studyDoc.findFirst({ where: { id: docId, status: "APPROVED" } });
  if (!d || !reason) return "Write what is wrong with this file.";
  if (await prisma.docReport.findFirst({ where: { docId, userId: u.id } })) return "You have already reported this file.";
  await prisma.docReport.create({ data: { docId, userId: u.id, reason } });
  await alertAdmin(u.id, `${u.name} reported "${d.title}": ${reason}`);
  done();
  return "Thank you. The class representative will check it.";
}
export async function dismissReports(f: FormData) {
  const u = await requireUser(), d = await prisma.studyDoc.findUnique({ where: { id: str(f, "id") } });
  if (!d || !(await canReview(u, d))) return;
  await prisma.docReport.deleteMany({ where: { docId: d.id } });
  done();
}
export async function saveReview(f: FormData) {
  const u = await requireUser(), docId = str(f, "id"), stars = Number(str(f, "stars")), text = str(f, "text", 400);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5 || !(await allow("review:" + u.id, 30, 3600))) return;
  if (!(await prisma.studyDoc.findFirst({ where: { id: docId, status: "APPROVED", uploaderId: { not: u.id } } }))) return;
  await prisma.docReview.upsert({ where: { docId_userId: { docId, userId: u.id } }, create: { docId, userId: u.id, stars, text }, update: { stars, text } });
  done();
}
export async function deleteReview(f: FormData) {
  const u = await requireUser(), r = await prisma.docReview.findUnique({ where: { id: str(f, "id") }, include: { doc: true } });
  if (!r || !(r.userId === u.id || (await canReview(u, r.doc)))) return;
  await prisma.docReview.delete({ where: { id: r.id } });
  done();
}
/** Moves the student profile to the next semester. */
export async function nextSemester() {
  const u = await requireUser(), c = COURSES[u.course];
  if (!c || u.sem >= c.terms) return;
  await prisma.user.update({ where: { id: u.id }, data: { sem: u.sem + 1 } });
  const cr = await myCr(u.id);
  if (cr) {
    await prisma.crRole.update({ where: { id: cr.id }, data: { sem: u.sem + 1, status: "PENDING" } });
    await alertAdmin(u.id, `${u.name} moved to the next semester and needs CR approval again.`);
  }
  done();
}
