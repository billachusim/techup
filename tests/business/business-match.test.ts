import { describe, expect, it } from "vitest";
import { matchServices, phoneKey, BUSINESS_NEEDS, BUSINESS_SECTORS } from "@/lib/business-match";
import { getService } from "@/data/services";

describe("business matching", () => {
  it("normalises Nigerian numbers the same way", () => {
    expect(phoneKey("0803 123 4567")).toBe("2348031234567");
    expect(phoneKey("+234 803 123 4567")).toBe("2348031234567");
    expect(phoneKey("8031234567")).toBe("2348031234567");
  });
  it("every pack and need points at a real service", () => {
    for (const slug of [...BUSINESS_SECTORS.flatMap((s) => s.pack), ...BUSINESS_NEEDS.flatMap((n) => n.services)]) {
      expect(getService(slug), slug).toBeTruthy();
    }
  });
  it("puts ticked needs first, then the sector pack, without repeats", () => {
    const m = matchServices("beauty", ["website"]);
    expect(m[0].slug).toBe("business-website-build");
    expect(new Set(m.map((x) => x.slug)).size).toBe(m.length);
    expect(m.length).toBe(6);
  });
});
