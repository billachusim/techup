import { describe, expect, it } from "vitest";
import { summarise, type GadgetRow } from "@/lib/gadgets";

const row = (overrides: Partial<GadgetRow> = {}): GadgetRow => ({
  id: "one",
  category: "phones",
  brand: "Samsung",
  brand_slug: "samsung",
  model: "Galaxy A07",
  slug: "galaxy-a07",
  variant: "4GB/64GB",
  condition: "new",
  price_low: 159997,
  price_high: 163949,
  checked_at: "2026-11-29",
  checked_by: "online-check",
  source: "online:jumia",
  source_url: "https://www.jumia.com.ng/example",
  verification_status: "online_unverified",
  specs: [],
  notes: null,
  ...overrides,
});

describe("gadget price verification summaries", () => {
  it("keeps a model unverified when any active offer is still an unchecked online price", () => {
    const [summary] = summarise([
      row({ id: "runner", source: "computer_village", source_url: null, verification_status: "verified", price_low: 160000, price_high: 165000 }),
      row(),
    ]);

    expect(summary?.verificationStatus).toBe("online_unverified");
    expect(summary?.low).toBe(159997);
    expect(summary?.high).toBe(165000);
    expect(summary?.offers).toBe(2);
  });

  it("marks a model verified only when every active offer is verified", () => {
    const [summary] = summarise([
      row({ verification_status: "verified" }),
      row({ id: "two", variant: "4GB/128GB", verification_status: "verified", price_low: 186969, price_high: 209778 }),
    ]);

    expect(summary?.verificationStatus).toBe("verified");
    expect(summary?.offers).toBe(2);
  });

  it("uses the newest dated offer for the source shown on a model summary", () => {
    const [summary] = summarise([
      row(),
      row({ id: "newer", checked_at: "2026-11-30", source: "computer_village", source_url: null, verification_status: "verified" }),
    ]);

    expect(summary?.checkedAt).toBe("2026-11-30");
    expect(summary?.source).toBe("computer_village");
    expect(summary?.sourceUrl).toBeNull();
    expect(summary?.verificationStatus).toBe("online_unverified");
  });
});
