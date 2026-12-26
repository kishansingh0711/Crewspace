import { createHmac, randomBytes } from "crypto";
const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function b32(buf: Buffer) {
  let bits = 0, v = 0, o = "";
  for (const b of buf) { v = ((v << 8) | b) & 0xfffff; bits += 8; while (bits >= 5) { o += A[(v >>> (bits - 5)) & 31]; bits -= 5; } }
  if (bits > 0) o += A[(v << (5 - bits)) & 31];
  return o;
}
export function unb32(s: string) {
  let bits = 0, v = 0;
  const out: number[] = [];
  for (const c of s.replace(/=+$/, "").toUpperCase()) {
    const i = A.indexOf(c);
    if (i < 0) continue;
    v = ((v << 5) | i) & 0xfffff; bits += 5;
    if (bits >= 8) { out.push((v >>> (bits - 8)) & 255); bits -= 8; }
  }
  return Buffer.from(out);
}
export function hotp(secret: Buffer, counter: number) {
  const b = Buffer.alloc(8);
  b.writeBigUInt64BE(BigInt(counter));
  const h = createHmac("sha1", secret).update(b).digest(), o = h[19] & 15;
  const n = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1e6).padStart(6, "0");
}
export const newSecret = () => b32(randomBytes(20));
export function verifyTotp(secretB32: string, code: string, now = Date.now()) {
  const s = unb32(secretB32), c = Math.floor(now / 30000);
  return /^\d{6}$/.test(code.trim()) && [-1, 0, 1].some((d) => hotp(s, c + d) === code.trim());
}
