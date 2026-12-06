import { describe, expect, it } from "vitest";
import { OUTREACH_IDS, OUTREACH_RULE, TASK_GUIDES, entryTasksFor } from "@/lib/task-guides";

const t = (id: string, family: string, use_as = "free entry only") => ({ id, family, use_as });
const bank = [t("DES-01", "Design & video"), t("DES-02", "Design & video", "both"), t("DES-03", "Design & video", "paid"), t("SAL-01", "Sales & field", "both"), t("COM-02", "Community & moderation")];

describe("task guides", () => {
  it("has 3 checks and an example for every task", () => {
    expect(Object.keys(TASK_GUIDES).length).toBeGreaterThanOrEqual(40);
    for (const id of Object.keys(TASK_GUIDES)) {
      expect(TASK_GUIDES[id].checklist).toHaveLength(3);
      expect(TASK_GUIDES[id].example.length, id).toBeGreaterThanOrEqual(40);
      expect(TASK_GUIDES[id].checklist.every((c) => c.length > 10), id).toBe(true);
    }
  });
  it("shows COM-02 and SAL-01 first, then the family's entry tasks", () => {
    expect(entryTasksFor(bank, "Design & video", new Set()).map((x) => x.id)).toEqual(["COM-02", "SAL-01", "DES-01", "DES-02"]);
    expect(entryTasksFor(bank, "Sales & field", new Set()).map((x) => x.id)).toEqual(["COM-02", "SAL-01"]);
    expect(entryTasksFor(bank, "Design & video", new Set(["COM-02"])).map((x) => x.id)).toEqual(["SAL-01", "DES-01", "DES-02"]);
  });
  it("every outreach task carries the Tech Faculty + official contacts rule", () => {
    for (const id of OUTREACH_IDS) expect(TASK_GUIDES[id].outreach, id).toBe(true);
    expect(OUTREACH_RULE).toContain("0806 859 7140");
    expect(OUTREACH_RULE).toContain("thetechfaculty@gmail.com");
  });
});
