import { toList } from "@/lib/list";
import { prisma } from "./prisma";
import { emailConfigured, sendEmail } from "./email";
import { getPrefs, isQuiet } from "./prefs";
export async function notify(ids: string[], category: string, text: string, key?: string) {
  if (!ids.length) return;
  const users = await prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, muted: true, email: true, emailAlerts: true, prefs: true } });
  const ok = users.filter((u) => !toList(u.muted).includes(category));
  let count = 0;
  for (const u of ok) { try { await prisma.notification.create({ data: { userId: u.id, text, category, key: key ?? null } }); count++; } catch { /* duplicate key */ } }
  const r = { count };
  if (r.count && (!key || r.count === ok.length) && emailConfigured())
    for (const u of ok) if (u.emailAlerts && !isQuiet(getPrefs(u))) void sendEmail(u.email, "CREWSPACE: " + text, text);
}
const checked = new Map<string, number>(); // single-server only
export async function dueReminders(u: { id: string; workspaceId: string; prefs: unknown }) {
  if ((checked.get(u.id) ?? 0) > Date.now() - 3e5) return;
  checked.set(u.id, Date.now());
  const p = getPrefs(u);
  const ist = (ms: number) => new Date(ms).toLocaleDateString("en-CA", { timeZone: p.tz });
  const today = new Date(ist(Date.now())), soon = new Date(ist(Date.now() + 864e5));
  const base = { workspaceId: u.workspaceId, assigneeId: u.id, status: { not: "COMPLETED" } };
  const tasks = await prisma.task.findMany({ where: { ...base, dueDate: { not: null, lte: soon } }, take: 20 });
  for (const t of tasks) {
    const over = t.dueDate! < today;
    await notify([u.id], "tasks", over ? `Overdue: ${t.title}` : `Due soon: ${t.title}`, `${over ? "overdue" : "due"}:${t.id}`);
  }
  if (p.digest) {
    const [open, dueToday, overdue] = await Promise.all([prisma.task.count({ where: base }), prisma.task.count({ where: { ...base, dueDate: today } }), prisma.task.count({ where: { ...base, dueDate: { lt: today } } })]);
    await notify([u.id], "tasks", `Daily digest: ${open} open, ${dueToday} due today, ${overdue} overdue`, `digest:${ist(Date.now())}`);
  }
}
