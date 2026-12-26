export const dynamic = "force-dynamic";
import { after } from "next/server";
import Shell from "@/components/Shell";
import StudentPrompt from "@/components/StudentPrompt";
import { myCr, knownColleges } from "@/lib/library";
import { requireUser, loginRequired } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { managedIds, canReview, isAdmin } from "@/lib/roles";
import { dueReminders } from "@/lib/notify";
export default async function Layout({ children }: { children: React.ReactNode }) {
  const u = await requireUser();
  after(() => dueReminders(u).catch(() => {}));
  const pending = canReview(u) ? await prisma.task.count({ where: { workspaceId: u.workspaceId, approval: { in: ["PENDING", "SEEN"] }, ...(u.role === "LEADER" ? { submittedBy: { in: await managedIds(u) } } : {}) } }) : 0;
  const unread = await prisma.notification.count({ where: { userId: u.id, read: false, category: { not: "admin" } } });
  const admin = isAdmin(u);
  const alerts = admin ? await prisma.notification.count({ where: { userId: u.id, read: false, category: "admin" } }) : 0;
  const role = admin ? "OWNER" : !u.workspace.primary ? "SOLO" : u.role === "OWNER" ? "MEMBER" : u.role;
  const cr = (await myCr(u.id))?.status === "ACTIVE";
  const colleges = u.course ? [] : await knownColleges();
  return <Shell cr={cr} workspace={u.workspace.name} unread={unread} pending={pending} alerts={alerts} user={{ name: u.name, role, avatar: u.avatar }} canLogout={loginRequired()}>{children}{!u.course && !admin && <StudentPrompt userId={u.id} colleges={colleges} />}</Shell>;
}
