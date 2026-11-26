import { describe, expect, it } from "vitest";
import { badgesFor, filterBoard, findMe, nextMilestone, weekStart, weeklyStreak } from "@/lib/leaderboard-game";
import { rankedLeaderboard, type LeaderboardEntry } from "@/data/talent-leaderboard";

const e = (o: Partial<LeaderboardEntry>): LeaderboardEntry => ({
  firstName: "Ada", step: "Trial", revenueRank: 0, tasks: 1, monthTasks: 1, track: "Video", lastActive: "2026-11-20", activeWeeks: [], ...o,
});

describe("leaderboard game", () => {
  it("finds the Monday of a week", () => {
    expect(weekStart(new Date("2026-11-26T10:00:00Z"))).toBe("2026-11-23");
    expect(weekStart(new Date("2026-11-23T00:00:00Z"))).toBe("2026-11-23");
    expect(weekStart(new Date("2026-11-29T23:00:00Z"))).toBe("2026-11-23");
  });

  it("counts consecutive weeks, allowing this week to be pending", () => {
    const now = new Date("2026-11-26T10:00:00Z");
    expect(weeklyStreak(["2026-11-09", "2026-11-16", "2026-11-23"], now)).toBe(3);
    expect(weeklyStreak(["2026-11-02", "2026-11-09", "2026-11-16"], now)).toBe(3);
    expect(weeklyStreak(["2026-11-02", "2026-11-16"], now)).toBe(1);
    expect(weeklyStreak(["2026-11-09"], now)).toBe(0);
  });

  it("gives badges by tasks, streak, revenue and month rank", () => {
    const ids = (b: { id: string }[]) => b.map((x) => x.id);
    expect(ids(badgesFor(e({ tasks: 12 }), { streak: 4, monthRank: 0 }))).toEqual(["first", "t10", "streak4", "top3"]);
    expect(ids(badgesFor(e({ tasks: 0, monthTasks: 0, revenueRank: 1 }), { streak: 0, monthRank: 1 }))).toEqual(["revenue"]);
  });

  it("works out the next milestone", () => {
    expect(nextMilestone(0)).toEqual({ at: 10, left: 10 });
    expect(nextMilestone(18)).toEqual({ at: 25, left: 7 });
    expect(nextMilestone(50)).toBeNull();
  });

  it("filters boards by city and track and ranks the month by month tasks", () => {
    const list = [e({ firstName: "A", monthTasks: 1, city: "Kano" }), e({ firstName: "B", monthTasks: 5, track: "Testing" }), e({ firstName: "C", monthTasks: 0 })];
    expect(filterBoard(list, { board: "month" }).map((x) => x.firstName)).toEqual(["B", "A"]);
    expect(filterBoard(list, { board: "all", city: "Kano" }).map((x) => x.firstName)).toEqual(["A"]);
    expect(filterBoard(list, { board: "all", track: "Testing" }).map((x) => x.firstName)).toEqual(["B"]);
  });

  it("finds a signed-in talent by first name", () => {
    const ranked = rankedLeaderboard();
    expect(findMe(ranked, "olisa agu")?.rank).toBe(1);
    expect(findMe(ranked, "Nobody Here")).toBeNull();
  });
});
