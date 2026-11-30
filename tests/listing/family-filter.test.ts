import { describe, expect, it } from "vitest";
import { activeFamily, familyCounts, itemMatches } from "@/lib/family-filter";

const items = [
  { category: "content-creative", name: "AI video", keywords: ["reels"] },
  { category: "testing-qa", name: "App testing" },
];

describe("family chip filter", () => {
  it("treats a missing or unknown family as All", () => {
    expect(activeFamily(undefined, ["testing-qa"])).toBeNull();
    expect(activeFamily("nope", ["testing-qa"])).toBeNull();
    expect(activeFamily("testing-qa", ["testing-qa"])).toBe("testing-qa");
  });
  it("filters by family and search text together", () => {
    expect(items.filter((i) => itemMatches(i, "testing-qa", ""))).toHaveLength(1);
    expect(items.filter((i) => itemMatches(i, null, "reels"))).toHaveLength(1);
    expect(items.filter((i) => itemMatches(i, "testing-qa", "reels"))).toHaveLength(0);
  });
  it("counts items per family", () => {
    expect(familyCounts(items)).toEqual({ "content-creative": 1, "testing-qa": 1 });
  });
});

describe("family chip labels", () => {
  it("uses short labels and falls back to the full name", async () => {
    const { familyShortLabel } = await import("@/lib/family-filter");
    expect(familyShortLabel("testing-qa", "Testing & QA")).toBe("Testing");
    expect(familyShortLabel("new-family", "New Family")).toBe("New Family");
  });
});
