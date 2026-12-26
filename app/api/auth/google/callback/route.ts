import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { claimDemo, isFirstAccount } from "@/lib/auth";
import { alertAdmin } from "@/lib/admin";
import { startLogin, setPortal } from "@/lib/loginflow";
import { isReviewer } from "@/lib/library";
import { adminEmail } from "@/lib/roles";
import { notify } from "@/lib/notify";
import { originOf } from "@/lib/origin";
export const dynamic = "force-dynamic";
const TOKEN = process.env.GOOGLE_OAUTH_TOKEN_URL || "https://oauth2.googleapis.com/token";
const INFO = process.env.GOOGLE_USERINFO_URL || "https://openidconnect.googleapis.com/v1/userinfo";
export async function GET(req: Request) {
  const go = (to: string) => { const r = new NextResponse(null, { status: 303, headers: { location: to } }); r.cookies.delete("g_state"); r.cookies.delete("g_invite"); return r; };
  const url = new URL(req.url), code = url.searchParams.get("code"), state = url.searchParams.get("state");
  const cookie = (n: string) => req.headers.get("cookie")?.split(/;\s*/).find((c) => c.startsWith(n + "="))?.slice(n.length + 1) ?? "";
  if (url.searchParams.get("error")) return go("/login?error=google_denied");
  if (!code || !state || state !== cookie("g_state")) return go("/login?error=google_state");
  try {
    const tr = await fetch(TOKEN, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ code, client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, redirect_uri: `${originOf(req)}/api/auth/google/callback`, grant_type: "authorization_code" }) });
    if (!tr.ok) { console.error("Google token exchange failed", tr.status, await tr.text().catch(() => "")); return go("/login?error=google_failed"); }
    const { access_token } = (await tr.json()) as { access_token: string };
    const ir = await fetch(INFO, { headers: { authorization: `Bearer ${access_token}` } });
    if (!ir.ok) return go("/login?error=google_failed");
    const g = (await ir.json()) as { sub: string; email?: string; email_verified?: boolean; name?: string; picture?: string };
    if (!g.sub || !g.email || g.email_verified === false) return go("/login?error=google_email");
    const email = g.email.toLowerCase();
    let user = (await prisma.user.findFirst({ where: { googleId: g.sub } })) ?? (await prisma.user.findUnique({ where: { email } }));
    const portal = cookie("g_portal") === "cr";
    if (portal && email !== adminEmail() && !(user && (await isReviewer(user)))) return go("/cr-login?error=cr_denied");
    await setPortal(portal);
    if (user) {
      // An unverified account may have been made by someone else with this email: drop its password.
      if (!user.googleId) user = await prisma.user.update({ where: { id: user.id }, data: { googleId: g.sub, ...(user.emailVerified ? {} : { passwordHash: await bcrypt.hash(randomBytes(24).toString("hex"), 8) }) } });
      if (user.blocked) return go("/login?error=blocked");
    } else {
      const name = (g.name || email.split("@")[0]).slice(0, 80), passwordHash = await bcrypt.hash(randomBytes(24).toString("hex"), 8);
      const inv = cookie("g_invite"), team = inv ? await prisma.workspace.findFirst({ where: { inviteCode: inv }, include: { users: true } }) : null;
      if (inv && !team) return go("/signup?error=invite");
      const base = { name, email, passwordHash, googleId: g.sub };
      if (!team && (await isFirstAccount(email))) {
        const demo = await claimDemo();
        if (demo) await prisma.workspace.update({ where: { id: demo.workspaceId }, data: { primary: true } });
        user = demo ? await prisma.user.update({ where: { id: demo.id }, data: { ...base, role: "OWNER" } }) : await prisma.user.create({ data: { ...base, role: "OWNER", title: "Admin", workspace: { create: { primary: true, name: `${name}'s Workspace`, inviteCode: randomBytes(4).toString("hex") } } } });
      } else {
        user = await prisma.user.create({ data: { ...base, ...(team ? { role: "MEMBER", workspace: { connect: { id: team.id } } } : { role: "OWNER", workspace: { create: { name: `${name}'s Space` } } }) } });
        if (team) await notify(team.users.map((m) => m.id), "team", `${name} joined your workspace.`);
      }
      await alertAdmin(user.id, `New account with Google: ${name} (${email}).`);
    }
    return go(await startLogin(user, true));
  } catch (e) { console.error("Google sign-in error", e); return go("/login?error=google_failed"); }
}
