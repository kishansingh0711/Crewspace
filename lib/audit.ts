import { prisma } from "./prisma";
export async function audit(workspaceId: string, userId: string, text: string) {
  await prisma.auditLog.create({ data: { workspaceId, userId, text } }).catch(() => {});
}
