import { expect, it } from "vitest";
import { isSideHustleRole } from "@/lib/talent";

it("treats pay-per-task, commission and side-hustle family roles as side hustles", () => {
  expect(isSideHustleRole("side-hustles-web-development")).toBe(true);
  expect(isSideHustleRole("location-scout-pay-per-task-1409")).toBe(true);
  expect(isSideHustleRole("deal-finder-bring-clients-earn-10-commission-9735")).toBe(true);
  expect(isSideHustleRole("lead-caller-close-enrolments-and-deals-commission-1707")).toBe(true);
  expect(isSideHustleRole("field-sales-rep-aboutbot-nnewi-onitsha")).toBe(true);
  expect(isSideHustleRole("marketing-sales-representative")).toBe(true);
});

it("keeps real Tech Faculty jobs", () => {
  expect(isSideHustleRole("cyber-security-tutor")).toBe(false);
  expect(isSideHustleRole("personal-assistant-nnewi")).toBe(false);
  expect(isSideHustleRole("video-editor-physical-anambra-nnewi-preferred-1503")).toBe(false);
  expect(isSideHustleRole(null)).toBe(false);
});
