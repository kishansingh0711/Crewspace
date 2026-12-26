"use server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { syncCalendar } from "@/lib/google";
import { revalidatePath } from "next/cache";
export async function syncGoogle() {
  const u = await requireUser();
  const msg = await syncCalendar(u.id, u.workspaceId);
  revalidatePath("/", "layout");
  return msg;
}
export async function disconnectGoogle() {
  const u = await requireUser();
  await prisma.integrationConnection.deleteMany({ where: { userId: u.id, provider: "google" } });
  revalidatePath("/", "layout");
  return "Disconnected. Events already imported stay in your calendar.";
}
