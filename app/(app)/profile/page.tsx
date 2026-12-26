import ProfileEditor, { type ProfileData } from "@/components/ProfileEditor";
import CertGallery from "@/components/CertGallery";
import { roleLabel } from "@/lib/roles";
import Icon from "@/components/Icon";
import { prisma } from "@/lib/prisma";
import { saveProfile } from "@/app/actions";
import { requireUser } from "@/lib/auth";
const arr = (v: unknown) => (Array.isArray(v) ? v : []);
export default async function Page() {
  const u = await requireUser();
  const [done, total, notes] = await Promise.all([
    prisma.task.count({ where: { workspaceId: u.workspaceId, status: "COMPLETED" } }),
    prisma.task.count({ where: { workspaceId: u.workspaceId } }),
    prisma.note.count({ where: { userId: u.id } }),
  ]);
  const data: ProfileData = { name: u.name, title: u.title, department: u.department, team: u.team, manager: u.manager, location: u.location, bio: u.bio, phone: u.phone?.slice(3) ?? "", avatar: u.avatar, links: arr(u.links), projects: arr(u.projects), certs: arr(u.certs) };
  const checks: [string, boolean][] = [["Photo", !!u.avatar], ["Job title", !!u.title], ["Bio", !!u.bio], ["Phone", !!u.phone], ["A link", data.links.length > 0], ["A project", data.projects.length > 0]];
  const score = Math.round((checks.filter(([, ok]) => ok).length / checks.length) * 100);
  return (
    <>
      <div className="prof-cover" />
      <div className="prof-head">
        <div className="avatar-xl">{u.avatar ? <img src={u.avatar} alt="" /> : u.name.slice(0, 1).toUpperCase()}</div>
        <div style={{ flex: 1, minWidth: 200, paddingBottom: 4 }}>
          <h1 style={{ marginBottom: 2 }}>{u.name}</h1>
          <p className="muted">{[u.title, u.department, u.team].filter(Boolean).join(" · ") || "Add your title and team below"}{u.location ? ` · ${u.location}` : ""}</p>
          <div className="row" style={{ marginTop: 8, marginBottom: 0 }}><span className="pill">{u.workspace.primary ? roleLabel(u.role) : "Workspace owner"}</span>{u.googleId && <span className="pill ok">Google account</span>}</div>
        </div>
        <div className="muted" style={{ paddingBottom: 6 }}>Joined {u.createdAt.toISOString().slice(0, 10)}</div>
      </div>
      <div className="two">
        <div className="stack"><CertGallery certs={data.certs} projects={data.projects} /><ProfileEditor data={data} action={saveProfile} /></div>
        <div style={{ display: "grid", gap: 16, alignContent: "start" }}>
          <section className="card"><h2>Profile strength</h2><div className="bar-track" style={{ margin: "10px 0" }}><i style={{ width: `${score}%` }} /></div><p className="muted" style={{ marginBottom: 8 }}>{score}% complete</p>
            {checks.map(([l, ok]) => <div className="list-row" key={l} style={{ padding: "6px 0" }}><span className={"pill " + (ok ? "ok" : "")}>{ok ? "Done" : "To do"}</span><span>{l}</span></div>)}</section>
          <section className="card"><h2>Your numbers</h2>
            <div className="list-row"><Icon name="tasks" /><span className="grow">Tasks completed in workspace</span><b>{done}/{total}</b></div>
            <div className="list-row"><Icon name="note" /><span className="grow">Notes written</span><b>{notes}</b></div></section>
          
        </div>
      </div>
    </>
  );
}
