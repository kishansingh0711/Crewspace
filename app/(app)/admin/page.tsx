import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { isAdmin, roleLabel } from "@/lib/roles";
import { createTeam, deleteTeam, setRole, removeMember } from "@/app/actions";
export default async function Page() {
  const u = await requireUser();
  if (!isAdmin(u)) notFound();
  const w = u.workspaceId;
  const [everyone, newCount, people, teams, pending, tasks, files] = await Promise.all([
    prisma.user.findMany({ select: { id: true, name: true, email: true, role: true, blocked: true, createdAt: true, workspaceId: true, workspace: { select: { name: true } } }, orderBy: { createdAt: "desc" } }),
    prisma.notification.count({ where: { userId: u.id, category: "admin", read: false } }),
    prisma.user.findMany({ where: { workspaceId: w }, include: { teamRef: true }, orderBy: { createdAt: "asc" } }),
    prisma.team.findMany({ where: { workspaceId: w }, include: { members: { select: { id: true } }, leader: { select: { name: true } } }, orderBy: { createdAt: "asc" } }),
    prisma.task.count({ where: { workspaceId: w, approval: { in: ["PENDING", "SEEN"] } } }),
    prisma.task.count({ where: { workspaceId: w } }),
    prisma.fileAsset.count({ where: { workspaceId: w } }),
  ]);
  return (
    <>
      <div className="page-head"><div><div className="eyebrow">Only you can see this page</div><h1>Admin console</h1><p>See every account, create teams and choose leaders.</p></div><Link href="/admin/cr" className="lk lk1">Class representatives</Link><Link href="/admin/activity" className="lk lk1">User activity{newCount > 0 ? ` (${newCount} new)` : ""}</Link></div>
      <div className="stat-grid">
        {[["People", people.length], ["Teams", teams.length], ["Tasks", tasks], ["Awaiting approval", pending], ["Files", files]].map(([l, n]) => <div className="card" key={String(l)}><b style={{ fontSize: 26 }}>{n}</b><div className="muted">{l}</div></div>)}
      </div>
      <section className="card" style={{ marginTop: 16 }}>
        <h2>All users ({everyone.length})</h2>
        <p className="muted" style={{ marginBottom: 10 }}>Everyone who has an account, with or without an invite code. Open a person to see and manage their data.</p>
        {everyone.map((p) => (
          <Link className="list-row" key={p.id} href={p.id === u.id ? "/profile" : `/admin/users/${p.id}`}>
            <div className="grow"><b>{p.name}</b><small className="muted" style={{ display: "block" }}>{p.email} · {p.workspaceId === w ? "Your workspace" : p.workspace.name} · joined {p.createdAt.toISOString().slice(0, 10)}</small></div>
            {p.blocked ? <span className="pill high">Blocked</span> : p.id === u.id ? <span className="pill">You</span> : <span className="pill">View</span>}
          </Link>
        ))}
      </section>
      <section className="card" style={{ margin: "16px 0" }}>
        <h2>Teams</h2>
        <form action={createTeam} className="row"><input name="name" placeholder="New team name" aria-label="Team name" required /><button className="primary">Create team</button></form>
        {teams.length === 0 && <p className="empty">No teams yet. Create one, then add people below.</p>}
        {teams.map((t) => (
          <div className="list-row" key={t.id}><div className="grow"><b>{t.name}</b><small className="muted" style={{ display: "block" }}>{t.members.length} member(s) · Leader: {t.leader?.name ?? "not set"}</small></div>
            <form action={deleteTeam}><input type="hidden" name="id" value={t.id} /><button className="danger">Delete team</button></form></div>
        ))}
      </section>
      <section className="card">
        <h2>Roles in your workspace</h2>
        <p className="muted" style={{ marginBottom: 10 }}>Choose a role and a team. A Team leader needs a team. Invite people from the Team page.</p>
        {people.map((p) => (
          <div className="list-row" key={p.id} style={{ flexWrap: "wrap" }}>
            <Link href={p.id === u.id ? "/profile" : `/people/${p.id}`} className="grow" style={{ minWidth: 180 }}><b>{p.name}</b><small className="muted" style={{ display: "block" }}>{p.email}</small></Link>
            {p.role === "OWNER" ? <span className="pill">{roleLabel(p.role)}</span> : (
              <form action={setRole} className="row" style={{ marginBottom: 0 }}>
                <input type="hidden" name="userId" value={p.id} />
                <select name="role" defaultValue={p.role} aria-label={`Role of ${p.name}`}><option value="MEMBER">Member</option><option value="LEADER">Team leader</option></select>
                <select name="teamId" defaultValue={p.teamId ?? ""} aria-label={`Team of ${p.name}`}><option value="">No team</option>{teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
                <button>Save</button>
              </form>
            )}
            {p.role !== "OWNER" && <form action={removeMember}><input type="hidden" name="id" value={p.id} /><button className="danger">Remove</button></form>}
          </div>
        ))}
      </section>
    </>
  );
}
