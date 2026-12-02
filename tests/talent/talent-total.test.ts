import { describe, expect, it } from "vitest";
import { BUSINESSES_SUPPORTED, countTalents, countBusinesses, supportedFromSheet } from "@/lib/talent-total.server";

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

describe("supportedFromSheet", () => {
  it("keeps counted rows once and drops rows marked no", () => {
    expect(supportedFromSheet([
      { name: "Dear Claire", kind: "own brand", count: "yes" }, { name: " dear claire ", count: "yes" }, { name: "Blank", count: "" },
      { name: "Old Lead", count: "no" }, { name: "" },
    ])).toEqual([{ name: "Dear Claire", kind: "own brand" }]);
  });
});
