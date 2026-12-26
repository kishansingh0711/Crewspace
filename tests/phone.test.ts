import { describe, expect, it } from "vitest";
import { normalizeIN } from "../lib/phone";
describe("normalizeIN", () => {
  it("accepts 10 digits and common prefixes", () => {
    expect(normalizeIN("9876543210")).toBe("+919876543210");
    expect(normalizeIN("+91 98765-43210")).toBe("+919876543210");
    expect(normalizeIN("919876543210")).toBe("+919876543210");
  });
  it("rejects invalid numbers", () => {
    for (const bad of ["12345", "5876543210", "98765432100", "abcdefghij", ""]) expect(normalizeIN(bad)).toBeNull();
  });
});
