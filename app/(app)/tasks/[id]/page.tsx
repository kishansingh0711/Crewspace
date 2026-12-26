import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import SubmitTask from "@/components/SubmitTask";
import { canSeeFile, APPROVAL_LABEL } from "@/lib/access";
import { addSubtask, toggleSubtask, addComment, saveDescription } from "@/app/actions";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser(), { id } = await params;
  const t = await prisma.task.findFirst({ where: { id, workspaceId: u.workspaceId }, include: { subtasks: { orderBy: { id: "asc" } }, comments: { orderBy: { createdAt: "asc" } }, project: true, files: { include: { user: { select: { teamId: true, name: true } } }, orderBy: { createdAt: "asc" } } } });
  if (!t) notFound();
  const files = t.files.filter((f) => canSeeFile(u, f)), mineTask = u.workspace.primary && (t.assigneeId === u.id || u.role === "OWNER"), waiting = t.approval === "PENDING" || t.approval === "SEEN";
  const done = t.subtasks.filter((s) => s.done).length;
  return (
    <>
      <p><Link href="/tasks"><u>Back to tasks</u></Link></p>
      <h1>{t.title}</h1>
      <p className="muted">{t.status.replace("_", " ")} · {t.priority}{t.dueDate ? " · due " + t.dueDate.toISOString().slice(0, 10) : ""}{t.project ? " · " + t.project.name : ""}</p>
      {(t.approval !== "NONE" || mineTask) && (
        <div className="card">
          <h2>Approval</h2>
          {t.approval !== "NONE" && <p><span className={"pill " + (t.approval === "APPROVED" ? "ok" : t.approval === "REJECTED" ? "high" : "")}>{APPROVAL_LABEL[t.approval]}</span>{t.reviewNote && <span className="muted"> · {t.reviewNote}</span>}</p>}
          {files.length > 0 && <div style={{ margin: "8px 0" }}>{files.map((f) => <div className="list-row" key={f.id}><a href={`/api/files/${f.id}`}><u>{f.name}</u></a><small className="muted">{(f.size / 1024).toFixed(1)} KB · {f.approved ? "Visible to everyone" : "Private until approved"}</small></div>)}</div>}
          {waiting ? <p className="muted">Waiting for your leader. You will get a notification.</p> : t.approval === "APPROVED" ? <p className="muted">Approved and complete.</p> : mineTask ? <><p className="muted" style={{ marginBottom: 8 }}>Finished? Send it to your leader. Files stay private until they approve.</p><SubmitTask taskId={t.id} again={t.approval === "REJECTED"} /></> : null}
        </div>
      )}
      <div className="card"><h2>Description</h2>
        <form action={saveDescription} className="stack"><input type="hidden" name="taskId" value={t.id} /><textarea name="description" defaultValue={t.description} aria-label="Description" /><button className="primary">Save description</button></form></div>
      <div className="card"><h2>Subtasks ({done}/{t.subtasks.length})</h2>
        {t.subtasks.map((s) => <form action={toggleSubtask} key={s.id}><input type="hidden" name="id" value={s.id} /><button>{s.done ? "☑" : "☐"} {s.title}</button></form>)}
        <form action={addSubtask} className="row"><input type="hidden" name="taskId" value={t.id} /><input name="title" placeholder="New subtask" aria-label="Subtask" required /><button className="primary">Add</button></form></div>
      <div className="card"><h2>Comments</h2>
        {t.comments.length === 0 && <p className="muted">No comments yet.</p>}
        {t.comments.map((c) => <p key={c.id}><strong>{c.userName}</strong> <span className="muted">{c.createdAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</span><br />{c.text}</p>)}
        <form action={addComment} className="row"><input type="hidden" name="taskId" value={t.id} /><input name="text" placeholder="Write a comment" aria-label="Comment" required /><button className="primary">Post</button></form></div>
    </>
  );
}
