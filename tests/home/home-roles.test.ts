import { describe, expect, it } from "vitest";
import { isTopTechTitle, pickMarketplaceRoles, pickGlobalJobs } from "@/lib/home-roles";
import type { Job } from "@/lib/jobs";

describe("homepage open roles", () => {
  it("hides non-tech and intern roles", () => {
    expect(isTopTechTitle("Personal Assistant (On-site, Nnewi)")).toBe(false);
    expect(isTopTechTitle("Social Faculty Platform Intern")).toBe(false);
    expect(isTopTechTitle("AI & Automation Specialist")).toBe(true);
  });
  it("only shows marketplace roles that show pay", () => {
    const r = pickMarketplaceRoles([{ title: "Web Developer" }, { title: "Data Analyst", pay_text: "₦5,000/task" }]);
    expect(r.map((x) => x.title)).toEqual(["Data Analyst"]);
  });
  it("ranks global remote jobs by highest pay and needs a salary", () => {
    const base = { is_remote: true, salary_currency: "USD" } as Job;
    const jobs = [
      { ...base, title: "Python Engineer", salary_max: 60 },
      { ...base, title: "AI Trainer (LLM)", salary_max: 120 },
      { ...base, title: "Software Engineer", salary_max: null, salary_min: null },
    ] as Job[];
    expect(pickGlobalJobs(jobs).map((j) => j.title)).toEqual(["AI Trainer (LLM)", "Python Engineer"]);
  });
});
