import { bus } from "@/lib/bus";
import { requireUser } from "@/lib/auth";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export async function GET(req: Request) {
  const u = await requireUser(), ch = "ws:" + u.workspaceId, enc = new TextEncoder();
  const stream = new ReadableStream({
    start(c) {
      const send = (e: string, d = "") => { try { c.enqueue(enc.encode(`event: ${e}\ndata: ${d}\n\n`)); } catch {} };
      const on = (e: string, d?: string) => {
        if (e === "typing") { try { const x = JSON.parse(d ?? ""); if (x.id !== u.id) send("typing", String(x.name)); } catch {} }
        else send(e, d ?? "");
      };
      bus.on(ch, on);
      const ping = setInterval(() => send("ping"), 25000);
      send("ready");
      req.signal.addEventListener("abort", () => { bus.off(ch, on); clearInterval(ping); try { c.close(); } catch {} });
    },
  });
  return new Response(stream, { headers: { "content-type": "text/event-stream", "cache-control": "no-cache, no-transform", connection: "keep-alive" } });
}
