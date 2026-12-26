import Link from "next/link";
import { ci } from "@/lib/search";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { addTask, saveView } from "@/app/actions";
import Board from "@/components/Board";
import Delete from "@/components/Delete";
const COLS = [["TODO", "To Do"], ["IN_PROGRESS", "In Progress"], ["IN_REVIEW", "In Review"], ["BLOCKED", "Blocked"], ["COMPLETED", "Completed"]];
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; priority?: string; mine?: string }> }) {
  const u = await requireUser(), sp = await searchParams;
  const q = (sp.q ?? "").slice(0, 100), priority = ["LOW", "MEDIUM", "HIGH", "URGENT"].includes(sp.priority ?? "") ? sp.priority : "", mine = sp.mine === "1";
  const [tasks, projects, members, views] = await Promise.all([
    prisma.task.findMany({ where: { workspaceId: u.workspaceId, ...(q ? { title: { contains: q, ...ci } } : {}), ...(priority ? { priority } : {}), ...(mine ? { assigneeId: u.id } : {}) }, include: { project: true }, orderBy: { createdAt: "desc" } }),
    prisma.project.findMany({ where: { workspaceId: u.workspaceId } }),
    prisma.user.findMany({ where: { workspaceId: u.workspaceId }, select: { id: true, name: true } }),
    prisma.savedView.findMany({ where: { userId: u.id } }),
  ]);
  const cards = tasks.map((t) => ({ id: t.id, title: t.title, status: t.status, priority: t.priority, due: t.dueDate?.toISOString().slice(0, 10) ?? "", project: t.project?.name ?? "", assignee: members.find((m) => m.id === t.assigneeId)?.name ?? "" }));
  return (
    <>
      <h1>Tasks</h1>
      <form action={addTask} className="row">
        <input name="title" placeholder="New task" aria-label="Title" required />
        <select name="priority" defaultValue="MEDIUM" aria-label="Priority">{["LOW", "MEDIUM", "HIGH", "URGENT"].map((p) => <option key={p}>{p}</option>)}</select>
        <input name="dueDate" type="date" aria-label="Due date" />
        <select name="projectId" aria-label="Project"><option value="">No project</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        <select name="assigneeId" aria-label="Assignee"><option value="">Unassigned</option>{members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
        <button className="primary">Add</button>
      </form>
      <form className="row" method="get">
        <input name="q" defaultValue={q} placeholder="Search tasks" aria-label="Search tasks" />
        <select name="priority" defaultValue={priority} aria-label="Filter priority"><option value="">Any priority</option>{["LOW", "MEDIUM", "HIGH", "URGENT"].map((p) => <option key={p}>{p}</option>)}</select>
        <label><input type="checkbox" name="mine" value="1" defaultChecked={mine} /> Assigned to me</label>
        <button>Filter</button><Link href="/tasks" className="lk lk1">Clear</Link>
      </form>
      <form action={saveView} className="row">
        <input type="hidden" name="q" value={q} /><input type="hidden" name="priority" value={priority} /><input type="hidden" name="mine" value={mine ? "1" : ""} />
        <input name="name" placeholder="Save current filter as..." aria-label="View name" required /><button>Save view</button>
      </form>
      {views.length > 0 && <div className="row"><strong>Saved views:</strong>{views.map((v) => <span className="row" key={v.id}><Link href={`/tasks?${v.query}`} className="lk lk1">{v.name}</Link><Delete kind="view" id={v.id} /></span>)}</div>}
      <p className="muted">Drag cards between columns, or use the status menu on each card (works on touch screens too).</p>
      <Board tasks={cards} cols={COLS} />
    </>
  );
}
