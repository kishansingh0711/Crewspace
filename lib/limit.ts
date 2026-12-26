import { headers } from "next/headers";
import { prisma } from "./prisma";

/** Counts this try and says if it is still within `max` per `seconds`. Stored in the database, so it survives restarts. */
export async function allow(key: string, max: number, seconds: number) {
  const since = new Date(Date.now() - seconds * 1000);
  const hit = await prisma.rateHit.create({ data: { key } });
  const n = await prisma.rateHit.count({ where: { key, createdAt: { gt: since } } });
  if (Math.random() < 0.02) await prisma.rateHit.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 2 * 864e5) } } });
  if (n <= max) return true;
  await prisma.rateHit.delete({ where: { id: hit.id } }).catch(() => {}); // blocked tries do not extend the block
  return false;
}
/** Visitor address as reported by the hosting proxy. */
export async function clientIp() {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "local").trim().slice(0, 60);
}
