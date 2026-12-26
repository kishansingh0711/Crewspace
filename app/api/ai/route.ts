import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getPrefs } from "@/lib/prefs";
import { askProvider } from "@/lib/ai";
import { allow } from "@/lib/limit";
export const dynamic = "force-dynamic";
export const maxDuration = 120;
export async function POST(req: Request) {
  if (!req.headers.get("content-type")?.includes("application/json")) return NextResponse.json({ error: "Invalid request." }, { status: 415 });
  const u = await requireUser();
  if (getPrefs(u).aiEnabled === false) return NextResponse.json({ error: "AI is turned off in Settings." });
  if (!(await allow("ai:" + u.id, 30, 3600))) return NextResponse.json({ error: "Hourly AI limit reached (30 messages)." });
  if (!(await allow("ai-all", Number(process.env.AI_DAILY_LIMIT || 500), 86400))) return NextResponse.json({ error: "The daily AI limit of the site is reached. Try again tomorrow." });
  const body = (await req.json().catch(() => ({}))) as { messages?: { role: string; content: string }[] };
  const messages = (Array.isArray(body.messages) ? body.messages : []).slice(-20).map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content).slice(0, 4000) }));
  if (!messages.length) return NextResponse.json({ error: "Type a message first." });
  return NextResponse.json(await askProvider(messages));
}
