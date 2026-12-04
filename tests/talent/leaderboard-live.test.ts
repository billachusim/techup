import { describe, expect, it } from "vitest";
import { mergeLiveBoard, monthLabel, trackForFamily } from "../../src/lib/leaderboard-game";
import type { LeaderboardEntry } from "../../src/data/talent-leaderboard";

const base: LeaderboardEntry[] = [
  { firstName: "Olisa", city: "Nnewi", step: "Contractor", revenueRank: 0, tasks: 26, monthTasks: 26, track: "Field sales", lastActive: "2026-11-16", activeWeeks: ["2026-11-16"] },
  { firstName: "Irene", step: "Trial", revenueRank: 0, tasks: 1, monthTasks: 1, track: "Video", lastActive: "2026-11-13", activeWeeks: ["2026-11-09"] },
];

describe("mergeLiveBoard", () => {
  it("rolls the month over: November counts do not show as December", () => {
    const out = mergeLiveBoard(base, "Nov 2026", [], "Dec 2026");
    expect(out.map((e) => e.monthTasks)).toEqual([0, 0]);
    expect(out[0].tasks).toBe(26);
  });
  it("keeps November counts while it is still November", () => {
    expect(mergeLiveBoard(base, "Nov 2026", [], "Nov 2026")[0].monthTasks).toBe(26);
  });
  it("adds December work to the same person and adds new people", () => {
    const out = mergeLiveBoard(
      base,
      "Nov 2026",
      [
        { first_name: "olisa", city: "Nnewi", step: "Contractor", family: "Sales & field", tasks: 3, month_tasks: 3, last_active: "2026-12-03", active_weeks: ["2026-11-30"] },
        { first_name: "Vivian", city: "Awka", step: "Trial", family: "Sales & field", tasks: 2, month_tasks: 2, last_active: "2026-12-02", active_weeks: ["2026-11-30"] },
      ],
      "Dec 2026",
    );
    expect(out[0]).toMatchObject({ tasks: 29, monthTasks: 3, lastActive: "2026-12-03", activeWeeks: ["2026-11-16", "2026-11-30"] });
    expect(out[2]).toMatchObject({ firstName: "Vivian", city: "Awka", tasks: 2, monthTasks: 2, track: "Field sales" });
  });
  it("does not merge two people who share a first name in different cities", () => {
    const out = mergeLiveBoard(base, "Nov 2026", [{ first_name: "Olisa", city: "Lagos", step: "Trial", family: null, tasks: 1, month_tasks: 1, last_active: "2026-12-04", active_weeks: [] }], "Dec 2026");
    expect(out).toHaveLength(3);
    expect(out[0].tasks).toBe(26);
  });
  it("skips empty rows", () => {
    expect(mergeLiveBoard(base, "Nov 2026", [{ first_name: "", city: null, step: null, family: null, tasks: 4, month_tasks: 4, last_active: null, active_weeks: null }], "Dec 2026")).toHaveLength(2);
  });
});

describe("helpers", () => {
  it("labels the month", () => {
    expect(monthLabel("2026-12-04")).toBe("Dec 2026");
  });
  it("maps task families to tracks", () => {
    expect(trackForFamily("Design & video")).toBe("Video");
    expect(trackForFamily("Developers & testers")).toBe("Testing");
    expect(trackForFamily("Writing & social")).toBe("Posting");
    expect(trackForFamily(null)).toBe("Other");
  });
});
