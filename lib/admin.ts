import { randomBytes } from "crypto";
import { prisma } from "./prisma";
import { adminEmail } from "./roles";
/** Adds an entry to the Admin's "User activity" panel. The key remembers which user it is about. */
export async function alertAdmin(userId: string, text: string) {
  try {
    const admin = await prisma.user.findUnique({ where: { email: adminEmail() }, select: { id: true } });
    if (!admin || admin.id === userId) return;
    await prisma.notification.create({ data: { userId: admin.id, category: "admin", key: `admin:${userId}:${randomBytes(6).toString("hex")}`, text: text.slice(0, 200) } });
  } catch (e) { console.error("Admin alert failed", e); }
}
