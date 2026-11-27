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
  it("falls back to the profile message", () => {
    expect(applyWhatsAppMessage({ name: "Chidi" })).toContain("ready for my free entry task. My name is Chidi.");
  });
  it("goes to the official number", () => {
    expect(talentWhatsAppUrl("hi")).toBe("https://wa.me/2348068597140?text=hi");
  });
});
