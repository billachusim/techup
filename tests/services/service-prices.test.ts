import { describe, expect, it } from "vitest";
import { SERVICES, businessPrice } from "../../src/data/services";
import { SERVICE_PRICES } from "../../supabase/functions/_shared/service-prices";
import { BUNDLES, bundlePrice } from "../../src/data/bundles";

describe("shared service prices", () => {
  it("match the service pages (run scripts/generate-service-prices.ts after a price change)", () => {
    expect(Object.keys(SERVICE_PRICES).sort()).toEqual(
      [...SERVICES.map((s) => s.slug), ...BUNDLES.map((b) => b.slug)].sort(),
    );
    for (const s of SERVICES) {
      expect(SERVICE_PRICES[s.slug], s.slug).toEqual({
        name: s.name,
        price: businessPrice(s),
        unit: s.unit,
      });
    }
    for (const b of BUNDLES) {
      expect(SERVICE_PRICES[b.slug], b.slug).toEqual({ name: b.name, price: bundlePrice(b), unit: "per pack" });
    }
  });
});
