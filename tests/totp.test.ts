import { describe, expect, it } from "vitest";
import { b32, hotp, unb32, verifyTotp } from "../lib/totp";
describe("totp", () => {
  const secret = Buffer.from("12345678901234567890");
  it("matches RFC 4226 test vectors", () => {
    expect(hotp(secret, 0)).toBe("755224");
    expect(hotp(secret, 1)).toBe("287082");
    expect(hotp(secret, 9)).toBe("520489");
  });
  it("base32 round trips", () => {
    expect(unb32(b32(secret)).equals(secret)).toBe(true);
    expect(b32(Buffer.from("foobar"))).toBe("MZXW6YTBOI");
  });
  it("verifies current code and rejects wrong ones", () => {
    const t = 59_000, s = b32(secret);
    expect(verifyTotp(s, "287082", t)).toBe(true);
    expect(verifyTotp(s, "000000", t)).toBe(false);
    expect(verifyTotp(s, "abc", t)).toBe(false);
  });
});
