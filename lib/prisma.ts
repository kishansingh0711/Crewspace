import { PrismaClient } from "@/app/generated/prisma";

// Supabase's transaction pooler (port 6543) can lose Prisma's prepared statements
// ("prepared statement s28 does not exist"). The app uses session mode (5432) instead.
function databaseUrl() {
  const raw = process.env.DATABASE_URL;
  if (!raw) return raw;
  const url = raw.replace(/(\.pooler\.supabase\.com):6543\//, "$1:5432/");
  if (url === raw || /[?&]connection_limit=/.test(url)) return url;
  return url + (url.includes("?") ? "&" : "?") + "connection_limit=5";
}

const g = globalThis as unknown as { prisma?: PrismaClient };
function createClient() {
  const url = databaseUrl();
  // Shows only host and port, never the password.
  console.log("[db] connecting to", url?.split("@").pop()?.split("/")[0]);
  return new PrismaClient({ datasourceUrl: url });
}
export const prisma = g.prisma ?? createClient();
if (process.env.NODE_ENV !== "production") g.prisma = prisma;
