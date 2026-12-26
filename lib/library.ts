import { prisma } from "./prisma";
import { adminEmail, isAdmin } from "./roles";
import { COURSES, SECTIONS, branchesOf, type Scope } from "./courses";
import { audit } from "./audit";

export const MAX_PDF = 10 * 1024 * 1024;
export const MAX_CR_PER_SECTION = 2;
type Viewer = Parameters<typeof isAdmin>[0] & { id: string };

export async function collegeName(raw: string) {
  const name = raw.replace(/\s+/g, " ").trim().slice(0, 80);
  if (!name) return "";
  const known = await knownColleges();
  return known.find((c) => c.toLowerCase() === name.toLowerCase()) ?? name;
}
export async function knownColleges() {
  const [a, b, c] = await Promise.all([
    prisma.studyDoc.findMany({ select: { college: true }, distinct: ["college"] }),
    prisma.user.findMany({ where: { college: { not: "" } }, select: { college: true }, distinct: ["college"] }),
    prisma.crRole.findMany({ select: { college: true }, distinct: ["college"] }),
  ]);
  return [...new Set(["GLA University", ...[...a, ...b, ...c].map((x) => x.college)])];
}
/** Reads and checks course, branch, semester and section from a form. Returns an error text or the scope. */
export async function readScope(f: FormData, needSection: boolean): Promise<Scope | string> {
  const get = (k: string) => String(f.get(k) ?? "").trim();
  const college = await collegeName(get("college")), course = get("course"), c = COURSES[course];
  if (!college) return "Enter your college name.";
  if (!c) return "Choose a course.";
  const branches = branchesOf(course), branch = branches.length ? get("branch") : "";
  if (branches.length && !branches.includes(branch)) return "Choose a branch.";
  const sem = Number(get("sem"));
  if (!Number.isInteger(sem) || sem < 1 || sem > c.terms) return `Choose a ${c.term.toLowerCase()}.`;
  const section = get("section");
  if (section ? !SECTIONS.includes(section) : needSection) return "Choose a section.";
  return { college, course, branch, sem, section };
}
export const myCr = (userId: string) => prisma.crRole.findUnique({ where: { userId } });
const same = (a: Scope, b: Scope) => a.college === b.college && a.course === b.course && a.branch === b.branch && a.sem === b.sem && (b.section === "" || a.section === b.section);
/** The Admin reviews everything; a CR only their own section. */
export async function canReview(u: Viewer, doc: Scope) {
  if (isAdmin(u)) return true;
  const cr = await myCr(u.id);
  return !!cr && cr.status === "ACTIVE" && same(cr, doc);
}
export const isReviewer = async (u: { id: string; email: string }) => u.email === adminEmail() || (await myCr(u.id))?.status === "ACTIVE";
export async function reviewersOf(doc: Scope) {
  const crs = await prisma.crRole.findMany({ where: { status: "ACTIVE", college: doc.college, course: doc.course, branch: doc.branch, sem: doc.sem, ...(doc.section ? { section: doc.section } : {}) } });
  if (crs.length) return crs.map((c) => c.userId);
  const admin = await prisma.user.findUnique({ where: { email: adminEmail() }, select: { id: true } });
  return admin ? [admin.id] : [];
}
export async function sectionFull(s: Scope, exceptUser: string) {
  return (await prisma.crRole.count({ where: { status: "ACTIVE", userId: { not: exceptUser }, college: s.college, course: s.course, branch: s.branch, sem: s.sem, section: s.section } })) >= MAX_CR_PER_SECTION;
}
export const libraryLog = (u: { id: string; workspaceId: string }, text: string) => audit(u.workspaceId, u.id, "Library: " + text);
