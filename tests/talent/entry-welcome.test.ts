import { describe, expect, it } from "vitest";
import { entryTaskMenu, entryWelcomeText, taskLabel, type EntryTaskRow } from "@/lib/task-bank";
import { isOffLimits } from "@/lib/off-limits";

const bank: EntryTaskRow[] = [
  { id: "DEV-01", family: "Developers & testers", title: "Test one of our live sites", done_when: "5 issues with steps, device, screenshots", use_as: "both", status: "live", sort: 1 },
  { id: "DEV-02", family: "Developers & testers", title: "3-day app test", done_when: "3 days of dated screenshots", use_as: "both", status: "live", sort: 2 },
  { id: "DEV-09", family: "Developers & testers", title: "Paid only", done_when: null, use_as: "paid", status: "live", sort: 3 },
  { id: "SAL-01", family: "Sales & field", title: "Business track", done_when: "10 logs with proof", use_as: "both", status: "live", sort: 4 },
  { id: "SAL-03", family: "Sales & field", title: "Recruit", done_when: "10 verified sign-ups", use_as: "both", status: "live", sort: 5 },
  { id: "COM-02", family: "Community & moderation", title: "Engagement crew", done_when: "screenshots of each action", use_as: "free entry only", status: "live", sort: 6 },
  { id: "WRI-01", family: "Writing & social", title: "Retired", done_when: null, use_as: "both", status: "retired", sort: 7 },
];

describe("uniform entry-task copy", () => {
  it("offers the talent's family entry tasks plus the engagement crew task", () => {
    expect(entryTaskMenu(bank, "Developers & testers").map((t) => t.id)).toEqual(["DEV-01", "DEV-02", "COM-02"]);
  });
  it("falls back to the default menu when the family is unknown or has no live entry task", () => {
    expect(entryTaskMenu(bank, null).map((t) => t.id)).toEqual(["COM-02", "SAL-01", "SAL-03"]);
    expect(entryTaskMenu(bank, "Writing & social").map((t) => t.id)).toEqual(["COM-02", "SAL-01", "SAL-03"]);
  });
  it("quotes the Task bank wording exactly", () => {
    const text = entryWelcomeText(entryTaskMenu(bank, null));
    expect(text).toContain("a free entry task, sent to you on Tech Faculty Work the same day you join (no rush, do it at your own pace), then paid tasks");
    expect(text).toContain("1. Engagement crew (code COM-02). Done when: screenshots of each action.");
    expect(text).toContain("up to N5,000 a week in total at trial stage");
  });
});

describe("task label", () => {
  it("puts the task name first and the code in brackets", () => {
    expect(taskLabel({ id: "COM-02", title: "Engagement crew: comment on 3 posts" })).toBe("Engagement crew (code COM-02): comment on 3 posts");
    expect(taskLabel({ id: "SAL-03", title: "Recruit: 10 real talent sign-ups." })).toBe("Recruit (code SAL-03): 10 real talent sign-ups");
    expect(taskLabel({ id: "DEV-02", title: "3-day app test" })).toBe("3-day app test (code DEV-02)");
  });
});

describe("off-limits list", () => {
  it("matches full names and Slack ids only", () => {
    expect(isOffLimits({ name: "Ifunanya Okoye" })).toBe(true);
    expect(isOffLimits({ slackUserId: "U0CEDGPCU5B" })).toBe(true);
    expect(isOffLimits({ name: "Ifunanya Eze" })).toBe(false);
    expect(isOffLimits({ name: "Usman Mohammed" })).toBe(false);
  });
});
