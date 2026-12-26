import { createHash, randomBytes, randomInt } from "crypto";
import { cookies } from "next/headers";
import { prisma } from "./prisma";
import { createSession } from "./auth";
import { sendEmail } from "./email";
import { otpEmail } from "./otpmail";
import { alertAdmin } from "./admin";
import { audit } from "./audit";
import { adminEmail } from "./roles";
import { allow } from "./limit";
import { isProd, otpOff } from "./env";
import { isTrusted } from "./device";
export const sha = (v: string) => createHash("sha256").update(v).digest("hex");
type U = { id: string; email: string; name: string; workspaceId: string; totpEnabled: boolean };
const opts = (maxAge: number) => ({ httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", maxAge, path: "/" });

/** Remembers that this sign-in started on the CR / Admin page. */
export async function setPortal(cr: boolean) {
  const jar = await cookies();
  if (cr) jar.set("portal", "cr", opts(900)); else jar.delete("portal");
}
export async function landing(email: string) {
  const jar = await cookies(), cr = jar.get("portal")?.value === "cr";
  jar.delete("portal");
  return !cr ? "/" : email === adminEmail() ? "/admin" : "/cr";
}

export async function finishLogin(u: U, remember: boolean) {
  await createSession(u.id, remember);
  await audit(u.workspaceId, u.id, "Logged in");
  await alertAdmin(u.id, `${u.name} (${u.email}) logged in.`);
}

export async function sendLoginCode(u: { id: string; email: string; name: string }, token: string, remember: boolean) {
  if (!(await allow("otp:" + u.id, 6, 900))) return false;
  const code = String(randomInt(100000, 1000000));
  await prisma.otp.deleteMany({ where: { userId: u.id, kind: "login" } });
  await prisma.otp.create({ data: { userId: u.id, kind: "login", target: `${sha(token)}:${remember ? 1 : 0}`, codeHash: sha(code + token), expiresAt: new Date(Date.now() + 6e5) } });
  const mail = otpEmail(u.name, u.email, code);
  const sent = await sendEmail(u.email, "Your CREWSPACE login code", mail.text, mail.html);
  // While developing, the code is always shown in the server terminal too.
  if (!isProd()) console.log(`\n[CREWSPACE] Email sent: ${sent}. Login code for ${u.email}: ${code}\n`);
  return true;
}

/** Call after the password or Google check succeeded. Returns where to go next. */
export async function startLogin(u: U, remember: boolean) {
  const token = randomBytes(24).toString("hex"), jar = await cookies();
  if (u.totpEnabled) {
    await prisma.otp.create({ data: { userId: u.id, kind: "2fa", target: "", codeHash: sha(token), expiresAt: new Date(Date.now() + 3e5) } });
    jar.set("pre2fa", token, opts(300));
    return "/login/2fa";
  }
  if (otpOff() || (await isTrusted(u))) { await finishLogin(u, remember); return "/"; }
  if (!(await sendLoginCode(u, token, remember))) return "/login?error=too_many";
  jar.set("prelogin", token, opts(900));
  return "/login/verify";
}
