import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";
const key = () => createHash("sha256").update(process.env.ENCRYPTION_KEY!).digest();
export function seal(t: string) {
  if (!process.env.ENCRYPTION_KEY) {
    if (process.env.NODE_ENV === "production") throw new Error("Set ENCRYPTION_KEY in the environment first.");
    return "p:" + t;
  }
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", key(), iv);
  const ct = Buffer.concat([c.update(t, "utf8"), c.final()]);
  return "e:" + Buffer.concat([iv, c.getAuthTag(), ct]).toString("base64");
}
export function unseal(s: string) {
  if (s.startsWith("p:")) return s.slice(2);
  const b = Buffer.from(s.slice(2), "base64"), d = createDecipheriv("aes-256-gcm", key(), b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8");
}
