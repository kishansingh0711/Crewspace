import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createHash, randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";
import { adminEmail } from "./roles";
export const hash = (t: string) => createHash("sha256").update(t).digest("hex");

// Login is on by default. Only for quick local testing, DISABLE_LOGIN=true skips the login screen.
export const loginRequired = () => process.env.DISABLE_LOGIN !== "true" || process.env.NODE_ENV === "production";

export async function createSession(userId: string, remember = true) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + (remember ? 30 : 1) * 864e5);
  const device = ((await headers()).get("user-agent") ?? "").slice(0, 120);
  // If the Admin's account already existed as a plain account, turn its workspace into the main one.
  await prisma.workspace.updateMany({ where: { primary: false, users: { some: { id: userId, role: "OWNER", email: adminEmail() } } }, data: { primary: true } });
  await prisma.user.updateMany({ where: { id: userId, email: adminEmail(), title: "Founder" }, data: { title: "Admin" } });
  await prisma.session.create({ data: { tokenHash: hash(token), userId, expiresAt, device } });
  (await cookies()).set("session", token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", expires: expiresAt, path: "/" });
}
export async function destroySession() {
  const jar = await cookies();
  const t = jar.get("session")?.value;
  if (t) await prisma.session.deleteMany({ where: { tokenHash: hash(t) } });
  jar.delete("session");
}

async function demoUser() {
  const include = { workspace: true } as const;
  const first = await prisma.user.findFirst({ orderBy: { createdAt: "asc" }, include });
  if (first) {
    if (first.email === "jay@crewspace.local" && first.name === "Jay Kishan") return prisma.user.update({ where: { id: first.id }, data: { name: "Jay Kishan Singh", emailVerified: false }, include });
    return first;
  }
  const day = (n: number) => new Date(Date.now() + n * 864e5);
  const u = await prisma.user.create({
    data: {
      name: "Jay Kishan Singh", email: "jay@crewspace.local", passwordHash: await bcrypt.hash(randomBytes(12).toString("hex"), 8), emailVerified: false,
      title: "Admin", bio: "Building CREWSPACE, one calm workspace for tasks, people and focus.", team: "Core team",
      workspace: { create: { primary: true, name: "My Workspace", inviteCode: randomBytes(4).toString("hex") } },
    },
    include,
  });
  const w = u.workspaceId;
  const proj = await prisma.project.create({ data: { name: "Launch CREWSPACE", workspaceId: w } });
  await prisma.task.createMany({
    data: [
      { title: "Review the project brief", status: "IN_PROGRESS", priority: "HIGH", dueDate: day(1), assigneeId: u.id, workspaceId: w, projectId: proj.id },
      { title: "Design the final poster", status: "TODO", priority: "MEDIUM", dueDate: day(3), assigneeId: u.id, workspaceId: w, projectId: proj.id },
      { title: "Prepare demo slides", status: "TODO", priority: "LOW", dueDate: day(6), assigneeId: u.id, workspaceId: w },
    ],
  });
  await prisma.note.create({ data: { title: "Welcome", body: "## Welcome\nThis is a starter note. Edit or delete it any time.", userId: u.id } });
  await prisma.goal.create({ data: { title: "Ship the first version", progress: 20, userId: u.id } });
  await prisma.meeting.create({ data: { title: "Weekly sync", startsAt: day(2), hostId: u.id, hostName: u.name, workspaceId: w } });
  return { ...u, workspace: (await prisma.workspace.findUnique({ where: { id: w } }))! };
}

// cache(): the layout and the page share one lookup per request instead of hitting the database twice.
export const requireUser = cache(async () => {
  if (!loginRequired()) return demoUser();
  const t = (await cookies()).get("session")?.value;
  const s = t ? await prisma.session.findUnique({ where: { tokenHash: hash(t) }, include: { user: { include: { workspace: true } } } }) : null;
  if (!s || s.expiresAt < new Date() || s.user.blocked) redirect("/login");
  return s.user;
});

// The very first real account takes over the sample "demo" account (and its sample data) and becomes the Admin.
export async function claimDemo() {
  const all = await prisma.user.findMany({ take: 2, orderBy: { createdAt: "asc" } });
  return all.length === 1 && all[0].email.endsWith("@crewspace.local") ? all[0] : null;
}
export async function isFirstAccount(email: string) {
  return email === adminEmail();
}
