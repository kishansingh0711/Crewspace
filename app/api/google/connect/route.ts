import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { requireUser } from "@/lib/auth";
import { googleOn, redirectUri } from "@/lib/google";
export async function GET(req: Request) {
  await requireUser();
  if (!googleOn()) return new NextResponse(null, { status: 303, headers: { location: "/settings?google=off" } });
  const state = randomBytes(16).toString("hex"), url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  for (const [k, v] of Object.entries({ client_id: process.env.GOOGLE_CLIENT_ID!, redirect_uri: redirectUri(), response_type: "code", scope: "https://www.googleapis.com/auth/calendar.events", access_type: "offline", prompt: "consent", state })) url.searchParams.set(k, v);
  const res = NextResponse.redirect(url);
  res.cookies.set("gstate", state, { httpOnly: true, sameSite: "lax", maxAge: 600, path: "/" });
  return res;
}
