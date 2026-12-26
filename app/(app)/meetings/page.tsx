import { Empty } from "@/components/Figure";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { addMeeting, startInstantMeeting } from "@/app/actions";
import Delete from "@/components/Delete";
import JoinBox from "@/components/JoinBox";
import CopyLink from "@/components/CopyLink";
import Icon from "@/components/Icon";
const fmt = (d: Date) => d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
export default async function Page() {
  const u = await requireUser(), now = new Date();
  const list = await prisma.meeting.findMany({ where: { workspaceId: u.workspaceId }, orderBy: { startsAt: "asc" } });
  const upcoming = list.filter((m) => m.startsAt.getTime() >= now.getTime() - 36e5), past = list.filter((m) => m.startsAt.getTime() < now.getTime() - 36e5).reverse();
  const row = (m: (typeof list)[number]) => (
    <div className="list-row" key={m.id}>
      <span className="ico pill"><Icon name="video" size={15} /></span>
      <div className="grow"><b>{m.title}</b><small className="muted">{fmt(m.startsAt)} · hosted by {m.hostName}</small></div>
      <Link href={`/meetings/${m.id}`} className="pill">Video room</Link>
      <CopyLink compact path={`/meetings/${m.id}`} />
      {m.link && <a href={m.link} target="_blank" rel="noopener noreferrer" className="pill">External link</a>}
      {(m.hostId === u.id || u.role === "OWNER") && <Delete kind="meeting" id={m.id} />}
    </div>
  );
  return (
    <>
      <div className="page-head"><div><div className="eyebrow">Connect and decide</div><h1>Meetings</h1><p>Every meeting gets its own room link automatically. Copy it and send it to anyone. Times are shown in IST.</p></div></div>
      <div className="meet-hero">
        <section className="card">
          <div className="orb-live"><Icon name="video" size={30} /></div>
          <h2>Start a meeting now</h2>
          <p className="muted" style={{ marginBottom: 14 }}>Creates a room and takes you straight in. Video needs LiveKit keys in <code>.env</code>; until then the room shows a clear setup message.</p>
          <form action={startInstantMeeting}><button className="primary"><Icon name="plus" size={16} /> Instant meeting</button></form>
        </section>
        <section className="card">
          <h2>Join with a code</h2>
          <p className="muted" style={{ marginBottom: 14 }}>The code is the last part of the room link.</p>
          <JoinBox />
          <h2 style={{ marginTop: 22 }}>Schedule for later</h2>
          <form action={addMeeting} className="stack" style={{ marginTop: 8 }}>
            <input name="title" placeholder="Meeting title" aria-label="Title" required />
            <div className="row" style={{ marginBottom: 0 }}><input name="when" type="datetime-local" aria-label="Date and time" required style={{ flex: 1 }} /><input name="link" placeholder="Zoom/Meet link (optional)" aria-label="Link" style={{ flex: 1 }} /></div>
            <button className="primary" style={{ justifySelf: "start" }}>Schedule meeting</button>
          </form>
        </section>
      </div>
      <section className="card" style={{ marginBottom: 16 }}><h2>Upcoming</h2>{upcoming.length === 0 ? <Empty figure="Router" label="A router with antennas">Nothing scheduled. Plan your first meeting above.</Empty> : upcoming.map(row)}</section>
      {past.length > 0 && <section className="card"><h2>Earlier</h2>{past.slice(0, 8).map(row)}</section>}
    </>
  );
}
