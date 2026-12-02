import { describe, expect, it } from "vitest";
import { BUSINESSES_SUPPORTED, countBusinesses } from "@/lib/talent-total.server";

describe("businesses supported", () => {
  it("counts each business once across the client list and the database", () => {
    expect(countBusinesses(["Tech Faculty", "NetBeauty Africa"], ["netbeauty africa", "Pure Aura"])).toBe(3);
  });
  it("has no duplicate names in the client list", () => {
    expect(countBusinesses(BUSINESSES_SUPPORTED, [])).toBe(BUSINESSES_SUPPORTED.length);
  });
});
