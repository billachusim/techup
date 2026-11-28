import { describe, expect, it } from "vitest";
import { applyWhatsAppMessage, talentWhatsAppUrl } from "@/lib/talent";

describe("applyWhatsAppMessage", () => {
  it("names the side hustle like the Apply on WhatsApp buttons", () => {
    expect(applyWhatsAppMessage({ roleTitle: "Testing & QA Side Hustles (Pay per Task)", slug: "side-hustles-testing-qa", name: "Ada Obi" })).toBe(
      "Hello Tech Faculty, I want to apply for the Freelance QA Tester side hustle (pay per task). My name is Ada.",
    );
  });
  it("names a role with its public title", () => {
    expect(applyWhatsAppMessage({ roleTitle: "Engagement Crew (Pay per Task)", slug: "engagement-crew-pay-per-task-4288" })).toBe(
      "Hello Tech Faculty, I want to apply for the Community Engagement Associate role.",
    );
  });
  it("profile help message names the person, role and email", () => {
    const m = applyWhatsAppMessage({ name: "Chidi Okafor", role: "Design & video", email: "chidi@example.com" });
    expect(m).toContain("my name is Chidi Okafor.");
    expect(m).toContain("(Design & video, chidi@example.com)");
    expect(m).not.toContain("ready for my free entry task");
  });
  it("goes to the official number", () => {
    expect(talentWhatsAppUrl("hi")).toBe("https://wa.me/2348068597140?text=hi");
  });
});

import { talentIdFor } from "@/lib/talent";
import { businessIdFor } from "@/lib/business-match";
it("Talent ID and Business ID come from the record ids", () => {
  expect(talentIdFor("ab12cd34-0000-4000-8000-000000000000")).toBe("TFAB12CD34");
  expect(businessIdFor("ef56aa78-0000-4000-8000-000000000000")).toBe("BZEF56AA78");
});
