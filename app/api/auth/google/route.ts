import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { originOf } from "@/lib/origin";
export const dynamic = "force-dynamic";
const AUTH = process.env.GOOGLE_OAUTH_AUTH_URL || "https://accounts.google.com/o/oauth2/v2/auth";
export async function GET(req: Request) {
  const go = (to: string) => new NextResponse(null, { status: 303, headers: { location: to } });
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) return go("/login?error=google_off");
  const origin = originOf(req), state = randomBytes(16).toString("hex"), invite = new URL(req.url).searchParams.get("invite") ?? "";
  const u = new URL(AUTH);
  u.search = new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID, redirect_uri: `${origin}/api/auth/google/callback`, response_type: "code", scope: "openid email profile", state, prompt: "select_account" }).toString();
  const res = go(u.toString()), opt = { httpOnly: true, sameSite: "lax" as const, secure: origin.startsWith("https"), maxAge: 600, path: "/" };
  res.cookies.set("g_state", state, opt);
  if (new URL(req.url).searchParams.get("portal") === "cr") res.cookies.set("g_portal", "cr", opt);
  else res.cookies.delete("g_portal");
  if (/^[\w-]{1,40}$/.test(invite)) res.cookies.set("g_invite", invite, opt);
  return res;
}
