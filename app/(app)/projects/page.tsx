import { Empty } from "@/components/Figure";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { addProject } from "@/app/actions";
import Delete from "@/components/Delete";
export default async function Page() {
  const u = await requireUser();
  const list = await prisma.project.findMany({ where: { workspaceId: u.workspaceId }, include: { tasks: true } });
  return (
    <>
      <h1>Projects</h1>
      <form action={addProject} className="row"><input name="name" placeholder="Project name" aria-label="Project name" required /><button className="primary">Add</button></form>
      {list.length === 0 && <Empty figure="Branches" label="A branching project graph">No projects yet. Create one above and its progress shows here.</Empty>}
      <div className="grid">
        {list.map((p) => {
          const d = p.tasks.filter((t) => t.status === "COMPLETED").length;
          return (
            <div className="card" key={p.id}>
              <h2>{p.name}</h2><p className="muted">{d}/{p.tasks.length} tasks complete</p>
              <progress value={d} max={p.tasks.length || 1} style={{ width: "100%" }} />
              <Delete kind="project" id={p.id} />
            </div>
          );
        })}
      </div>
    </>
  );
}
