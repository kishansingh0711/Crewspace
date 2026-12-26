import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { googleOn, redirectUri } from "@/lib/google";
import { seal } from "@/lib/crypto";
import { audit } from "@/lib/audit";
export async function GET(req: Request) {
  const u = await requireUser(), sp = new URL(req.url).searchParams, jar = await cookies();
  const back = (s: string) => new NextResponse(null, { status: 303, headers: { location: "/settings?google=" + s } });
  const code = sp.get("code");
  if (!googleOn() || sp.get("error") || !code || sp.get("state") !== jar.get("gstate")?.value) return back("error");
  jar.delete("gstate");
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ code, client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, redirect_uri: redirectUri(), grant_type: "authorization_code" }) });
  if (!r.ok) return back("error");
  const j = await r.json();
  if (!j.access_token || !j.refresh_token) return back("error");
  const data = { accessToken: seal(j.access_token), refreshToken: seal(j.refresh_token), expiresAt: new Date(Date.now() + j.expires_in * 1000) };
  await prisma.integrationConnection.upsert({ where: { userId_provider: { userId: u.id, provider: "google" } }, create: { userId: u.id, provider: "google", ...data }, update: data });
  await audit(u.workspaceId, u.id, "Connected Google Calendar");
  return back("ok");
}
