import { describe, expect, it } from "vitest";
import { looksLikeId, normaliseId } from "@/lib/id-sign-in.server";
import { talentIdFor } from "@/lib/talent";
import { businessIdFor } from "@/lib/business-match";

describe("sign in with ID", () => {
  it("accepts Talent, Business and Faculty IDs in any case and spacing", () => {
    expect(
      looksLikeId(
        normaliseId(talentIdFor("1a2b3c4d-0000-4000-8000-000000000000")),
      ),
    ).toBe(true);
    expect(
      looksLikeId(
        normaliseId(businessIdFor("9f8e7d6c-0000-4000-8000-000000000000")),
      ),
    ).toBe(true);
    expect(looksLikeId(normaliseId(" tf1a2b3c4d "))).toBe(true);
    expect(looksLikeId(normaliseId("TF-AI-ONL-0926-0001"))).toBe(true);
  });
  it("rejects emails and junk before any lookup", () => {
    expect(looksLikeId(normaliseId("bill@example.com"))).toBe(false);
    expect(looksLikeId(normaliseId("TF123"))).toBe(false);
    expect(looksLikeId(normaliseId("' or 1=1 --"))).toBe(false);
  });
});
