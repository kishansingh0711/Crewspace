import { Empty } from "@/components/Figure";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { addGoal, setProgress } from "@/app/actions";
import Delete from "@/components/Delete";
export default async function Page() {
  const u = await requireUser();
  const goals = await prisma.goal.findMany({ where: { userId: u.id } });
  return (
    <>
      <h1>Goals</h1>
      <form action={addGoal} className="row"><input name="title" placeholder="New goal" aria-label="Goal title" required /><button className="primary">Add</button></form>
      {goals.length === 0 && <Empty figure="Riffle" label="A tray of cards">No goals yet. Add your first one above.</Empty>}
      {goals.map((g) => (
        <div className="card" key={g.id}>
          <h2>{g.title}</h2><meter value={g.progress} max={100} />
          <form action={setProgress} className="row"><input type="hidden" name="id" value={g.id} /><input name="progress" type="number" min={0} max={100} defaultValue={g.progress} key={g.progress} aria-label="Progress percent" /><button>Update %</button></form>
          <Delete kind="goal" id={g.id} />
        </div>
      ))}
    </>
  );
}
