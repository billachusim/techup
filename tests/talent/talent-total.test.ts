import { describe, expect, it } from "vitest";
import { BUSINESSES_SUPPORTED, countTalents, countBusinesses } from "@/lib/talent-total.server";

describe("businesses supported", () => {
  it("counts each business once across the client list and the database", () => {
    expect(countBusinesses(["Tech Faculty", "NetBeauty Africa"], ["netbeauty africa", "Pure Aura"])).toBe(3);
  });
  it("has no duplicate names in the client list", () => {
    expect(countBusinesses(BUSINESSES_SUPPORTED, [])).toBe(BUSINESSES_SUPPORTED.length);
  });
});

describe("countTalents", () => {
  it("counts each email once, case-insensitive, and rows without email by id", () => {
    expect(countTalents([
      { id: "1", email: "Ada@x.com" }, { id: "2", email: "ada@x.com " }, { id: "3", email: null }, { id: "4", email: "b@x.com" },
    ])).toBe(3);
  });
});
