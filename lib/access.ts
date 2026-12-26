import { prisma } from "./prisma";
type Viewer = { id: string; role: string; workspaceId: string; teamId: string | null; workspace: { primary: boolean } };
/** Files tied to a task are private until a leader approves them: uploader, their team leader and the Admin can see them. */
export function canSeeFile(v: Viewer, f: { approved: boolean; kind: string; userId: string; user: { teamId: string | null } }) {
  if (f.kind === "PROFILE") return f.userId === v.id || v.role === "OWNER"; // personal profile media stays private
  if (f.approved || f.userId === v.id || v.role === "OWNER") return true;
  return v.role === "LEADER" && !!v.teamId && v.teamId === f.user.teamId;
}
/** Can this viewer review and manage this person's work? */
export async function manages(v: Viewer, personId: string) {
  if (!v.workspace.primary) return false;
  if (v.role === "OWNER") return !!(await prisma.user.findFirst({ where: { id: personId, workspaceId: v.workspaceId }, select: { id: true } }));
  if (v.role === "LEADER" && v.teamId) return !!(await prisma.user.findFirst({ where: { id: personId, teamId: v.teamId, workspaceId: v.workspaceId }, select: { id: true } }));
  return false;
}
export const APPROVAL_LABEL: Record<string, string> = { NONE: "", PENDING: "Pending approval", SEEN: "Seen by leader", APPROVED: "Approved", REJECTED: "Changes needed" };
