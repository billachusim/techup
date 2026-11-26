import { describe, expect, it } from "vitest";
import { dailyChallenge, drawPosition, lagosDate, mondayOf, weeklyChallenge } from "@/lib/challenges";

describe("challenges", () => {
  it("runs engagement first: 4 engagement days and 3 revenue days a week", () => {
    const week = ["2026-11-23", "2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27", "2026-11-28", "2026-11-29"].map(dailyChallenge);
    expect(week.filter((c) => c.focus === "engagement")).toHaveLength(4);
    expect(week[0].title).toBe("Status day");
    expect(dailyChallenge("2026-12-03").title).toBe(dailyChallenge("2026-11-26").title);
    expect(dailyChallenge("2026-11-26").id).toBe("daily:2026-11-26");
  });

  it("alternates weekly revenue and engagement, starting with the announced one", () => {
    expect(weeklyChallenge("2026-11-26").title).toBe("Most businesses logged this week");
    expect(weeklyChallenge("2026-12-01").focus).toBe("engagement");
    expect(weeklyChallenge("2026-12-08").focus).toBe("revenue");
  });

  it("keeps one weekly challenge per Monday", () => {
    expect(mondayOf("2026-11-26")).toBe("2026-11-23");
    expect(weeklyChallenge("2026-11-26").id).toBe(weeklyChallenge("2026-11-29").id);
    expect(weeklyChallenge("2026-11-30").id).toBe("weekly:2026-11-30");
  });

  it("draw position is stable and in range", () => {
    const p = drawPosition("2026-11-26", 7);
    expect(p).toBeGreaterThanOrEqual(1);
    expect(p).toBeLessThanOrEqual(7);
    expect(drawPosition("2026-11-26", 7)).toBe(p);
    expect(drawPosition("2026-11-26", 0)).toBe(0);
  });

  it("uses Lagos time for the day", () => {
    expect(lagosDate(new Date("2026-11-26T23:30:00Z"))).toBe("2026-11-27");
  });
});
