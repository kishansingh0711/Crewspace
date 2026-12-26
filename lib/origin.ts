// The public address of the app. A real APP_URL always wins. While developing, a localhost APP_URL is
// ignored when the browser is actually using another address (for example a dev tunnel).
export function originFrom(h: Headers, fallback = "http://localhost:3000") {
  const env = process.env.APP_URL?.replace(/\/$/, "") ?? "";
  const host = h.get("x-forwarded-host") || h.get("host") || "";
  const local = (x: string) => /(localhost|127\.0\.0\.1)/.test(x);
  if (env && (!local(env) || process.env.NODE_ENV === "production" || !host || local(host))) return env;
  return host ? `${h.get("x-forwarded-proto") || (local(host) ? "http" : "https")}://${host}` : fallback;
}
export const originOf = (req: Request) => originFrom(req.headers, new URL(req.url).origin);
