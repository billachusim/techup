import { describe, expect, it } from "vitest";
import { PLAN_NAMES, instalmentSplit, priceSelection } from "../../supabase/functions/_shared/pricing.ts";
import { findProgram } from "../../src/data/coursePrograms.ts";

// Bill, 2 Dec 2026: AI Data Training is NGN 50,000 for 4 weeks online, with Learn & Pay 50%.
describe("AI Data Training plan", () => {
  it("charges ₦50,000 for online classes", () => {
    const priced = priceSelection("ai-data-training", [], [], "online-only");
    expect(priced.ok && priced.total).toBe(50000);
  });

  it("allows Learn & Pay: 50% to start", () => {
    expect(instalmentSplit(50000)).toEqual({ deposit: 25000, balance: 25000 });
  });

  it("enrols into the course-ai-data-training Slack channel", () => {
    expect(PLAN_NAMES["ai-data-training"]).toBe("AI Data Training");
    expect(findProgram("AI Data Training").channel).toBe("course-ai-data-training");
  });
});
