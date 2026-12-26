// Usage: node scripts-db.mjs postgres | sqlite
import { readFileSync, writeFileSync } from "fs";
const mode = process.argv[2], f = "prisma/schema.prisma";
let s = readFileSync(f, "utf8").replace(/\n\s*directUrl\s*=\s*env\("DIRECT_URL"\)/, "");
if (mode === "postgres") s = s.replace(/provider = "sqlite"/, 'provider = "postgresql"').replace(/url\s*=\s*"file:[^"]*"/, 'url       = env("DATABASE_URL")\n  directUrl = env("DIRECT_URL")');
else if (mode === "sqlite") s = s.replace(/provider = "postgresql"/, 'provider = "sqlite"').replace(/url\s*=\s*env\("DATABASE_URL"\)/, 'url = "file:./dev.db"');
else { console.log("Use: postgres or sqlite"); process.exit(1); }
writeFileSync(f, s); console.log("Schema now uses " + mode);
