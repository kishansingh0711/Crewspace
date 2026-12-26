import { AccessToken } from "livekit-server-sdk";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser(), { id } = await params;
  const { LIVEKIT_URL: url, LIVEKIT_API_KEY: key, LIVEKIT_API_SECRET: secret } = process.env;
  if (!url || !key || !secret) return Response.json({ error: "Video is not configured." }, { status: 503 });
  const m = await prisma.meeting.findFirst({ where: { id, workspaceId: u.workspaceId } });
  if (!m) return Response.json({ error: "Meeting not found." }, { status: 404 });
  const at = new AccessToken(key, secret, { identity: u.id, name: u.name, ttl: "2h" });
  at.addGrant({ room: m.id, roomJoin: true, canPublish: true, canSubscribe: true, roomAdmin: m.hostId === u.id || u.role === "OWNER" });
  return Response.json({ token: await at.toJwt(), url });
}
