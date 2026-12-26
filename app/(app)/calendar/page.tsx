import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { addEvent } from "@/app/actions";
import { getPrefs } from "@/lib/prefs";
import Delete from "@/components/Delete";
const VIEWS = ["month", "week", "day", "agenda"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const key = (d: Date) => d.toISOString().slice(0, 10);
const add = (d: Date, n: number) => new Date(d.getTime() + n * 864e5);
type Item = { id: string; title: string; day: string; event: boolean };
export default async function Page({ searchParams }: { searchParams: Promise<{ view?: string; date?: string }> }) {
  const u = await requireUser(), sp = await searchParams, p = getPrefs(u);
  const view = VIEWS.includes(sp.view ?? "") ? sp.view! : "month";
  const todayKey = new Date().toLocaleDateString("en-CA", { timeZone: p.tz });
  const anchor = /^\d{4}-\d{2}-\d{2}$/.test(sp.date ?? "") && !isNaN(Date.parse(sp.date!)) ? new Date(sp.date!) : new Date(todayKey);
  const [events, tasks, meetings] = await Promise.all([
    prisma.event.findMany({ where: { workspaceId: u.workspaceId, OR: [{ ownerId: null }, { ownerId: u.id }] } }),
    prisma.task.findMany({ where: { workspaceId: u.workspaceId, dueDate: { not: null } } }),
    prisma.meeting.findMany({ where: { workspaceId: u.workspaceId } }),
  ]);
  const items: Item[] = [
    ...events.map((e) => ({ id: e.id, title: e.title, day: key(e.date), event: true })),
    ...meetings.map((m) => ({ id: m.id, title: `Meeting ${m.startsAt.toLocaleTimeString("en-IN", { timeZone: p.tz, hour: "2-digit", minute: "2-digit", hour12: p.hour12 })}: ${m.title}`, day: m.startsAt.toLocaleDateString("en-CA", { timeZone: p.tz }), event: false })),
    ...tasks.map((t) => ({ id: t.id, title: "Task due: " + t.title, day: key(t.dueDate!), event: false })),
  ];
  const on = (d: string) => items.filter((i) => i.day === d);
  const weekStart = (d: Date) => add(d, -((d.getUTCDay() - p.weekStart + 7) % 7));
  const step = (n: number) => view === "month" ? key(new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() + n, 1))) : view === "week" ? key(add(anchor, 7 * n)) : key(add(anchor, n));
  const href = (v: string, d: string) => `/calendar?view=${v}&date=${d}`;
  const heads = [...DAYS.slice(p.weekStart), ...DAYS.slice(0, p.weekStart)];
  const first = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth(), 1));
  const cells = view === "month" ? Array.from({ length: 42 }, (_, i) => add(weekStart(first), i)) : view === "week" ? Array.from({ length: 7 }, (_, i) => add(weekStart(anchor), i)) : [];
  const title = view === "month" ? anchor.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }) : view === "agenda" ? "Agenda" : view === "week" ? `Week of ${key(weekStart(anchor))}` : key(anchor);
  const agenda = [...items].sort((a, b) => a.day.localeCompare(b.day));
  return (
    <>
      <h1>Calendar</h1>
      <div className="row">
        {VIEWS.map((v) => <Link key={v} href={href(v, key(anchor))} className={"lk " + (v === view ? "lk3" : "lk1")} aria-current={v === view ? "page" : undefined} style={{ textTransform: "capitalize" }}>{v}</Link>)}
        {view !== "agenda" && <><Link href={href(view, step(-1))}>← Prev</Link><Link href={href(view, todayKey)}>Today</Link><Link href={href(view, step(1))}>Next →</Link></>}
        <strong>{title}</strong>
      </div>
      <form action={addEvent} className="row"><input name="title" placeholder="Event" aria-label="Title" required /><input name="date" type="date" defaultValue={view === "day" ? key(anchor) : todayKey} aria-label="Date" required /><button className="primary">Add event</button></form>
      {(view === "month" || view === "week") && (
        <div className="cal" role="grid">
          {heads.map((h) => <strong key={h} className="muted">{h}</strong>)}
          {cells.map((d) => (
            <div key={key(d)} className={"cal-cell" + (view === "month" && d.getUTCMonth() !== anchor.getUTCMonth() ? " out" : "") + (key(d) === todayKey ? " today" : "")}>
              <Link href={href("day", key(d))}>{d.getUTCDate()}</Link>
              {on(key(d)).slice(0, view === "week" ? 20 : 3).map((i) => <div className="cal-item" key={i.id} title={i.title}>{i.title}</div>)}
              {view === "month" && on(key(d)).length > 3 && <div className="muted">+{on(key(d)).length - 3} more</div>}
            </div>
          ))}
        </div>
      )}
      {(view === "day" || view === "agenda") && (() => {
        const list = view === "day" ? on(key(anchor)) : agenda;
        return <>{list.length === 0 && <p className="muted">Nothing scheduled.</p>}{list.map((i) => <div className="card row" key={i.id}><strong>{i.day}</strong><span>{i.title}</span>{i.event && <Delete kind="event" id={i.id} />}</div>)}</>;
      })()}
    </>
  );
}
