// Saves all table data to backups/<date>.json. Uploaded files are not included.
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "fs";
if (existsSync(".env")) for (const l of readFileSync(".env", "utf8").split("\n")) { const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*"?(.*?)"?\s*$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2]; }
const { PrismaClient, Prisma } = await import("./app/generated/prisma/index.js");
const db = new PrismaClient(), skip = new Set(["Session", "Otp", "PasswordReset", "TrustedDevice", "RateHit"]), out = {};
for (const m of Prisma.dmmf.datamodel.models) if (!skip.has(m.name)) out[m.name] = await db[m.name[0].toLowerCase() + m.name.slice(1)].findMany();
mkdirSync("backups", { recursive: true });
const file = `backups/${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
writeFileSync(file, JSON.stringify(out, (_, v) => (typeof v === "bigint" ? String(v) : v)));
await db.$disconnect();
console.log(`Saved ${file}. It contains personal data: keep it private.`);
