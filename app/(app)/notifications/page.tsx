import { Empty } from "@/components/Figure";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { readAll, markRead } from "@/app/actions";
import Delete from "@/components/Delete";
import { getPrefs } from "@/lib/prefs";
const WHERE: Record<string, string> = { tasks: "/tasks", chat: "/team-chat", meetings: "/meetings", team: "/team", library: "/library/mine", review: "/cr" };
export default async function Page({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const u = await requireUser(), { f } = await searchParams;
  const list = await prisma.notification.findMany({ where: { userId: u.id, category: { not: "admin" }, ...(f === "unread" ? { read: false } : {}) }, orderBy: { createdAt: "desc" }, take: 50 });
  return (
    <>
      <h1>Notifications</h1>
      <div className="row">
        <Link href="/notifications" className={"lk " + (f ? "lk0" : "lk1")} aria-current={f ? undefined : "page"}>All</Link>
        <Link href="/notifications?f=unread" className="lk lk1" aria-current={f ? "page" : undefined}>Unread</Link>
        <form action={readAll}><button>Mark all as read</button></form>
        <Link href="/settings" className="lk lk1">Preferences</Link>
      </div>
      {list.length === 0 && <Empty figure="Dish" label="A listening dish">{f ? "No unread notifications." : "No notifications yet."}</Empty>}
      {list.map((n) => (
        <div className="card row" key={n.id}>
          <span>{n.read ? n.text : <strong>● {n.text}</strong>}</span>
          <span className="muted">{n.category} · {n.createdAt.toLocaleString("en-IN", { timeZone: getPrefs(u).tz })}</span>
          {WHERE[n.category] && <Link href={WHERE[n.category]}><u>Open</u></Link>}
          {!n.read && <form action={markRead}><input type="hidden" name="id" value={n.id} /><button>Mark read</button></form>}
          <Delete kind="notification" id={n.id} />
        </div>
      ))}
    </>
  );
}
