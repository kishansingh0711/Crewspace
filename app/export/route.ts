import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
export async function GET() {
  const u = await requireUser();
  const where = { workspaceId: u.workspaceId };
  const goals = await prisma.goal.findMany({ where: { userId: u.id } });
  const [tasks, projects, events, notes] = await Promise.all([prisma.task.findMany({ where }), prisma.project.findMany({ where }), prisma.event.findMany({ where }), prisma.note.findMany({ where: { userId: u.id } })]);
  return new Response(JSON.stringify({ name: u.name, email: u.email, tasks, projects, events, notes, goals }, null, 2), { headers: { "content-type": "application/json", "content-disposition": 'attachment; filename="crewspace-data.json"', "cache-control": "no-store" } });
}
