import { prisma } from "./prisma";
import { otpOff } from "./env";
// Roles: OWNER = Admin (full control), LEADER = team leader, MEMBER = normal member.
type W = { primary: boolean };
// Only this email is the Admin. ADMIN_EMAIL in .env overrides it.
export const adminEmail = () => (process.env.ADMIN_EMAIL || "kishansingh70111@gmail.com").trim().toLowerCase();
type U = { id: string; role: string; workspaceId: string; teamId: string | null; workspace: W };
// Admin, leader and approval features exist only in the primary workspace (the one of the very first account).
// Everyone who signs up without an invite code gets the plain app.
// The Admin can see and control every account, so the email must be verified (login code or Google).
export const isAdmin = (u: { role: string; email: string; emailVerified: boolean; workspace: W }) => u.workspace.primary && u.role === "OWNER" && u.email === adminEmail() && (u.emailVerified || otpOff());
export const isLeader = (u: { role: string }) => u.role === "LEADER";
export const canReview = (u: { role: string; workspace: W }) => u.workspace.primary && (u.role === "OWNER" || u.role === "LEADER");
export const needsApproval = (u: { role: string; workspace: W }) => u.workspace.primary && u.role === "MEMBER";
export const roleLabel = (r: string) => (r === "OWNER" ? "Admin" : r === "LEADER" ? "Team leader" : "Member");
/** Ids of the people this user manages: everyone (Admin), own team (Leader), nobody (Member). */
export async function managedIds(u: U): Promise<string[]> {
  if (!u.workspace.primary) return [];
  if (u.role === "OWNER") return (await prisma.user.findMany({ where: { workspaceId: u.workspaceId }, select: { id: true } })).map((x) => x.id);
  if (u.role === "LEADER" && u.teamId) return (await prisma.user.findMany({ where: { teamId: u.teamId, workspaceId: u.workspaceId }, select: { id: true } })).map((x) => x.id);
  return [];
}
/** Who gets notified when this member submits work: their team leader(s) and the Admin(s). */
export async function reviewersFor(member: U): Promise<string[]> {
  const admins = await prisma.user.findMany({ where: { workspaceId: member.workspaceId, role: "OWNER" }, select: { id: true } });
  const leaders = member.teamId ? await prisma.user.findMany({ where: { workspaceId: member.workspaceId, teamId: member.teamId, role: "LEADER" }, select: { id: true } }) : [];
  return [...new Set([...admins, ...leaders].map((x) => x.id).filter((id) => id !== member.id))];
}
