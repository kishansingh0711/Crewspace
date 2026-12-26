import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { isAdmin } from "@/lib/roles";
import { getPrefs } from "@/lib/prefs";
import { readActivity } from "@/app/actions";
export default async function Page() {
  const u = await requireUser();
  if (!isAdmin(u)) notFound();
  const list = await prisma.notification.findMany({ where: { userId: u.id, category: "admin" }, orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <>
      <p><Link href="/admin"><u>Back</u></Link></p>
      <div className="page-head"><div><div className="eyebrow">Only you can see this page</div><h1>User activity</h1><p>New accounts, logins, uploads and submissions from all users.</p></div></div>
      <form action={readActivity} className="row"><button>Mark all as read</button></form>
      {list.length === 0 && <p className="muted">No activity yet.</p>}
      {list.map((n) => (
        <Link className="card row" key={n.id} href={`/admin/users/${n.key?.split(":")[1] ?? ""}`}>
          <span className="grow">{n.read ? n.text : <strong>● {n.text}</strong>}</span>
          <span className="muted">{n.createdAt.toLocaleString("en-IN", { timeZone: getPrefs(u).tz })}</span>
        </Link>
      ))}
    </>
  );
}
