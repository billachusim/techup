import { describe, expect, it } from "vitest";
import { dailyChallenge, drawPosition, lagosDate, mondayOf, weeklyChallenge } from "@/lib/challenges";

describe("challenges", () => {
  it("rotates daily challenges by date", () => {
    const a = dailyChallenge("2026-11-26");
    const b = dailyChallenge("2026-11-27");
    expect(a.id).toBe("daily:2026-11-26");
    expect(a.title).not.toBe(b.title);
    expect(dailyChallenge("2026-12-03").title).toBe(a.title); // 7 templates: repeats weekly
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
