import { cookies } from "next/headers";
import { createHash, randomBytes } from "crypto";
import { prisma } from "./prisma";
import { adminEmail, } from "./roles";
import { isProd } from "./env";
const sha = (v: string) => createHash("sha256").update(v).digest("hex");
const DAYS = 30;

/** The Admin and class representatives always need a code. */
export async function mayTrust(u: { id: string; email: string }) {
  return u.email !== adminEmail() && !(await prisma.crRole.findFirst({ where: { userId: u.id, status: "ACTIVE" } }));
}
export async function trustDevice(u: { id: string; email: string }) {
  if (!(await mayTrust(u))) return;
  const token = randomBytes(32).toString("hex");
  await prisma.trustedDevice.create({ data: { tokenHash: sha(token), userId: u.id, expiresAt: new Date(Date.now() + DAYS * 864e5) } });
  (await cookies()).set("device", token, { httpOnly: true, sameSite: "lax", secure: isProd(), maxAge: DAYS * 86400, path: "/" });
}
export async function isTrusted(u: { id: string; email: string }) {
  const t = (await cookies()).get("device")?.value;
  if (!t || !(await mayTrust(u))) return false;
  return !!(await prisma.trustedDevice.findFirst({ where: { tokenHash: sha(t), userId: u.id, expiresAt: { gt: new Date() } } }));
}
export const forgetDevices = (userId: string) => prisma.trustedDevice.deleteMany({ where: { userId } });
