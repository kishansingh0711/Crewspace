import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { getPrefs } from "@/lib/prefs";
import { toList } from "@/lib/list";
import { addTask } from "@/app/actions";
import Counter from "@/components/Counter";
import Figure from "@/components/Figure";
import Icon from "@/components/Icon";
import LayoutEditor from "@/components/LayoutEditor";
const LABELS: Record<string, string> = { stats: "Summary", pending: "Pending tasks", agenda: "Today", focus: "Focus this week", meetings: "Upcoming meetings", alerts: "Recent notifications" };
const dayKey = (d: Date, tz: string) => d.toLocaleDateString("en-CA", { timeZone: tz });
export default async function Page() {
  const u = await requireUser(), p = getPrefs(u), now = new Date();
  const todayKey = dayKey(now, p.tz);
  const week = Array.from({ length: 7 }, (_, i) => dayKey(new Date(now.getTime() - (6 - i) * 864e5), p.tz));
  const [tasks, projects, notes, meetings, alerts, events, focus] = await Promise.all([
    prisma.task.findMany({ where: { workspaceId: u.workspaceId }, orderBy: { dueDate: "asc" } }),
    prisma.project.count({ where: { workspaceId: u.workspaceId } }),
    prisma.note.count({ where: { userId: u.id } }),
    prisma.meeting.findMany({ where: { workspaceId: u.workspaceId, startsAt: { gte: now } }, orderBy: { startsAt: "asc" }, take: 5 }),
    prisma.notification.findMany({ where: { userId: u.id }, orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.event.findMany({ where: { workspaceId: u.workspaceId, date: { gte: new Date(now.getTime() - 864e5), lte: new Date(now.getTime() + 864e5) } }, orderBy: { date: "asc" } }),
    prisma.timeEntry.findMany({ where: { userId: u.id, date: { in: week } } }),
  ]);
  const today = new Date(todayKey);
  const open = tasks.filter((t) => t.status !== "COMPLETED");
  const overdue = open.filter((t) => t.dueDate && t.dueDate < today).length;
  const dueToday = open.filter((t) => t.dueDate && dayKey(t.dueDate, "UTC") === todayKey).length;
  const perDay = week.map((d) => focus.filter((f) => f.date === d).reduce((s, f) => s + f.minutes, 0));
  const max = Math.max(30, ...perDay);
  const stat = (href: string, label: string, value: number, warn = false) => <Link href={href} className={"stat" + (warn && value ? " warn" : "")} key={label}><Counter value={value} /><small>{label}</small></Link>;
  const known = Object.keys(LABELS), saved = toList(u.layout).filter((x) => known.includes(x.replace("-", "")));
  const items = [...saved, ...known.filter((k) => !saved.some((s) => s.replace("-", "") === k))];
  const W: Record<string, React.ReactNode> = {
    stats: <div className="stat-grid" key="stats">{stat("/tasks", "Open tasks", open.length)}{stat("/tasks", "Overdue", overdue, true)}{stat("/projects", "Projects", projects)}{stat("/notes", "Notes", notes)}</div>,
    pending: <section className="card" key="pending"><div className="page-head" style={{ marginBottom: 6 }}><h2>Pending tasks</h2><Link href="/tasks" className="pill">View all</Link></div>
      {open.length === 0 && <p className="empty">Nothing pending. Add a task above to get started.</p>}
      {open.slice(0, 6).map((t) => <div className="list-row" key={t.id}><span className={"pill " + (t.priority === "HIGH" ? "high" : "")}>{t.priority.toLowerCase()}</span><div className="grow"><b>{t.title}</b><small className="muted">{t.dueDate ? "Due " + t.dueDate.toISOString().slice(0, 10) : "No due date"}</small></div></div>)}</section>,
    agenda: <section className="card" key="agenda"><h2>Today</h2><p className="muted" style={{ marginBottom: 8 }}>{dueToday} due today · {events.length} events</p>
      {events.length === 0 && <p className="empty">No events around today.</p>}
      {events.map((e) => <div className="list-row" key={e.id}><span className="pill">{e.date.toLocaleTimeString("en-IN", { timeZone: p.tz, hour: "2-digit", minute: "2-digit", hour12: p.hour12 })}</span><b className="grow">{e.title}</b></div>)}</section>,
    focus: <section className="card" key="focus"><div className="page-head" style={{ marginBottom: 6 }}><h2>Focus this week</h2><span className="pill">{perDay.reduce((a, b) => a + b, 0)} min</span></div>
      <div className="week">{perDay.map((m, i) => <div key={i}><i style={{ height: `${Math.max(4, (m / max) * 100)}%` }} title={`${m} min`} /><small>{new Date(week[i] + "T12:00:00").toLocaleDateString("en-US", { weekday: "short" }).slice(0, 2)}</small></div>)}</div>
      <p className="muted" style={{ marginTop: 10 }}>Counted from completed Focus sessions. <Link href="/focus"><u>Start one</u></Link></p></section>,
    meetings: <section className="card" key="meetings"><div className="page-head" style={{ marginBottom: 6 }}><h2>Upcoming meetings</h2><Link href="/meetings" className="pill">Open</Link></div>
      {meetings.length === 0 && <p className="empty">No upcoming meetings.</p>}
      {meetings.map((m) => <div className="list-row" key={m.id}><div className="grow"><b>{m.title}</b><small className="muted">{m.startsAt.toLocaleString("en-IN", { timeZone: p.tz, hour12: p.hour12, dateStyle: "medium", timeStyle: "short" })}</small></div><Link href={`/meetings/${m.id}`} className="pill">Join</Link></div>)}</section>,
    alerts: <section className="card" key="alerts"><div className="page-head" style={{ marginBottom: 6 }}><h2>Recent notifications</h2><Link href="/notifications" className="pill">All</Link></div>
      {alerts.length === 0 && <p className="empty">You are all caught up.</p>}
      {alerts.map((n) => <div className="list-row" key={n.id}>{!n.read && <span className="pill">new</span>}<span className="grow">{n.text}</span></div>)}</section>,
  };
  const order = items.filter((x) => !x.startsWith("-")).map((x) => x);
  const wide = order.filter((x) => ["stats"].includes(x)), left = order.filter((x) => ["pending", "meetings"].includes(x)), right = order.filter((x) => ["agenda", "focus", "alerts"].includes(x));
  return (
    <>
      <section className="hero-card">
        <div className="hero-fig"><Figure name="Riffle" label="A tray of task cards. Move over it to pull one out." /></div>
        <h1>{now.toLocaleDateString("en-IN", { timeZone: p.tz, weekday: "long", day: "numeric", month: "long" })}</h1>
        <p>{open.length === 0 ? `No open tasks, ${u.name.split(" ")[0]}. A clear desk.` : `${u.name.split(" ")[0]}, you have ${open.length} open task${open.length === 1 ? "" : "s"}${overdue ? `, ${overdue} overdue` : ""}${dueToday ? `, ${dueToday} due today` : ""}.`}</p>
        <form action={addTask} className="quick"><input name="title" placeholder="Quick add a task and press Enter" aria-label="Quick add a task" required /><select name="priority" aria-label="Priority" defaultValue="MEDIUM"><option value="HIGH">High</option><option value="MEDIUM">Medium</option><option value="LOW">Low</option></select><button className="primary"><Icon name="plus" size={16} /> Add task</button></form>
      </section>
      {wide.map((k) => W[k])}
      <div className="two"><div>{left.map((k) => <div style={{ marginBottom: 16 }} key={k}>{W[k]}</div>)}</div><div>{right.map((k) => <div style={{ marginBottom: 16 }} key={k}>{W[k]}</div>)}</div></div>
      <LayoutEditor items={items} labels={LABELS} />
    </>
  );
}
