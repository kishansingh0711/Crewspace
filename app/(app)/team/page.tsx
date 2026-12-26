import CopyLink from "@/components/CopyLink";
import { roleLabel } from "@/lib/roles";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { newInvite, removeMember, renameWorkspace } from "@/app/actions";
export default async function Page() {
  const u = await requireUser();
  const members = await prisma.user.findMany({ where: { workspaceId: u.workspaceId }, select: { id: true, name: true, email: true, role: true, bio: true, prefs: true }, orderBy: { createdAt: "asc" } });
  const owner = u.role === "OWNER";
  return (
    <>
      <h1>Team</h1>
      {owner && <form action={renameWorkspace} className="row"><input name="name" defaultValue={u.workspace.name} aria-label="Workspace name" /><button>Rename workspace</button></form>}
      {owner && (
        <div className="card">
          <h2>Invite members</h2>
          <p className="muted">Share this code. New users enter it on the signup page.</p>
          <p><code>{u.workspace.inviteCode ?? "No active code"}</code></p>
          {u.workspace.inviteCode && <p><CopyLink compact path={`/signup?invite=${u.workspace.inviteCode}`} /></p>}
          <form action={newInvite}><button className="primary">Generate new code</button></form>
        </div>
      )}
      {members.map((m) => (
        <div className="card row" key={m.id}>
          <strong>{m.name}</strong><span className="muted">{(m.prefs as Record<string, unknown> | null)?.showEmail === false && m.id !== u.id ? "" : m.email} · {(u.workspace.primary || m.role !== "OWNER" ? roleLabel(m.role) : "Owner")} {m.bio}</span>
          {owner && m.role !== "OWNER" && <form action={removeMember}><input type="hidden" name="id" value={m.id} /><button>Remove</button></form>}
        </div>
      ))}
    </>
  );
}
