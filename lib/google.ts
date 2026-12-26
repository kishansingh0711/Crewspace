import { prisma } from "./prisma";
import { seal, unseal } from "./crypto";
export const googleOn = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.ENCRYPTION_KEY);
export const redirectUri = () => `${process.env.APP_URL || "http://localhost:3000"}/api/google/callback`;
async function access(userId: string) {
  const c = await prisma.integrationConnection.findUnique({ where: { userId_provider: { userId, provider: "google" } } });
  if (!c) return null;
  if (c.expiresAt.getTime() > Date.now() + 60000) return { c, token: unseal(c.accessToken) };
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, refresh_token: unseal(c.refreshToken), grant_type: "refresh_token" }) });
  if (!r.ok) return null;
  const j = await r.json();
  const upd = await prisma.integrationConnection.update({ where: { id: c.id }, data: { accessToken: seal(j.access_token), expiresAt: new Date(Date.now() + j.expires_in * 1000) } });
  return { c: upd, token: j.access_token as string };
}
export async function syncCalendar(userId: string, workspaceId: string) {
  if (!googleOn()) return "Google Calendar is not configured.";
  const a = await access(userId);
  if (!a) return "Not connected, or the connection expired. Reconnect Google Calendar.";
  const h = { authorization: `Bearer ${a.token}`, "content-type": "application/json" };
  let pushed = 0, pulled = 0;
  const mine = await prisma.event.findMany({ where: { creatorId: userId } });
  for (const e of mine.filter((x) => !x.googleId)) {
    const day = e.date.toISOString().slice(0, 10), next = new Date(e.date.getTime() + 864e5).toISOString().slice(0, 10);
    const r = await fetch("https://www.googleapis.com/calendar/v3/calendars/primary/events", { method: "POST", headers: h, body: JSON.stringify({ summary: e.title, start: { date: day }, end: { date: next } }) });
    if (!r.ok) return `Google rejected the request (${r.status}). Sent ${pushed} event(s) before stopping.`;
    await prisma.event.update({ where: { id: e.id }, data: { googleId: (await r.json()).id } });
    pushed++;
  }
  const known = new Set(mine.map((e) => e.googleId).filter(Boolean));
  const url = new URL("https://www.googleapis.com/calendar/v3/calendars/primary/events");
  url.searchParams.set("timeMin", new Date().toISOString()); url.searchParams.set("timeMax", new Date(Date.now() + 60 * 864e5).toISOString());
  url.searchParams.set("singleEvents", "true"); url.searchParams.set("maxResults", "100");
  const r = await fetch(url, { headers: h });
  if (!r.ok) return `Could not read Google events (${r.status}).`;
  for (const g of (await r.json()).items ?? []) {
    if (known.has(g.id)) continue;
    const day = String(g.start?.date ?? g.start?.dateTime ?? "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
    await prisma.event.create({ data: { title: String(g.summary ?? "(no title)").slice(0, 200), date: new Date(day), workspaceId, creatorId: userId, ownerId: userId, googleId: g.id } });
    pulled++;
  }
  await prisma.integrationConnection.update({ where: { id: a.c.id }, data: { lastSync: new Date() } });
  return `Sync complete: ${pushed} sent, ${pulled} imported.`;
}
