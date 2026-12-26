import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
const cell = (v: unknown) => { let s = String(v ?? ""); if (/^[=+\-@]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
export async function GET() {
  const u = await requireUser();
  const tasks = await prisma.task.findMany({ where: { workspaceId: u.workspaceId }, include: { project: true }, orderBy: { createdAt: "desc" } });
  const rows = [["Title", "Status", "Priority", "Due date", "Project"], ...tasks.map((t) => [t.title, t.status, t.priority, t.dueDate?.toISOString().slice(0, 10) ?? "", t.project?.name ?? ""])];
  return new Response(rows.map((r) => r.map(cell).join(",")).join("\n"), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="tasks.csv"', "cache-control": "no-store" } });
}
