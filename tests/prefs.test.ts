import { describe, expect, it } from "vitest";
import { getPrefs, isQuiet } from "../lib/prefs";
describe("prefs", () => {
  it("falls back to defaults", () => { expect(getPrefs({ prefs: {} }).focusMin).toBe(25); expect(getPrefs({ prefs: null }).tz).toBe("Asia/Kolkata"); });
  it("detects quiet hours, including ones that span midnight", () => {
    const p = { ...getPrefs({ prefs: {} }), tz: "UTC", quietStart: 22, quietEnd: 7 };
    expect(isQuiet(p, new Date("2026-01-01T23:00:00Z"))).toBe(true);
    expect(isQuiet(p, new Date("2026-01-01T03:00:00Z"))).toBe(true);
    expect(isQuiet(p, new Date("2026-01-01T12:00:00Z"))).toBe(false);
    expect(isQuiet({ ...p, quietStart: null }, new Date())).toBe(false);
  });
});
