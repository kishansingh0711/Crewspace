import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import CopyLink from "@/components/CopyLink";
import RoomLoader from "@/components/RoomLoader";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser(), { id } = await params;
  const m = await prisma.meeting.findFirst({ where: { id, workspaceId: u.workspaceId } });
  if (!m) notFound();
  const on = !!(process.env.LIVEKIT_URL && process.env.LIVEKIT_API_KEY && process.env.LIVEKIT_API_SECRET);
  return (
    <>
      <p><Link href="/meetings"><u>Back to meetings</u></Link></p>
      <h1>{m.title}</h1>
      <CopyLink path={`/meetings/${m.id}`} title={m.title} />
      {on ? <RoomLoader meetingId={m.id} name={u.name} /> : <div className="card"><h2>Video is not set up</h2><p className="muted">Add LIVEKIT_URL, LIVEKIT_API_KEY and LIVEKIT_API_SECRET to .env and restart the server. Until then, use the meeting link on the meetings page.</p></div>}
    </>
  );
}
