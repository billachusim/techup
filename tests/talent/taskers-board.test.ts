import { describe, expect, it } from "vitest";
import { buildTaskersBoard, friendlyTaskType, isRevenueTask, lagosDay, lagosWeek, payoutDayLabel, revenueSort, taskerFirstName, type BoardSourceRow } from "@/lib/taskers-board";

const row = (extra: Partial<BoardSourceRow> = {}): BoardSourceRow => ({ payee: "CHIOMA Okeke (rep)", category: "Paid task", task: "Lead list", amount: 1000, status: "paid", payout_date: "2026-11-29", currency: "NGN", ...extra });

describe("public Taskers board", () => {
  it("publishes a capitalised first word, never surnames or contact details", () => {
    expect(taskerFirstName("CHIOMA Okeke (REP01, Lagos)")).toBe("Chioma");
    expect(taskerFirstName("jennifer / Other Name")).toBe("Jennifer");
    expect(taskerFirstName("person@example.com")).toBe("Tasker");
    expect(taskerFirstName("2348068597140")).toBe("Tasker");
    expect(taskerFirstName(null)).toBe("Unknown");
  });
  it.each([
    ["", "Lead list", "Lead list"], ["business track", "outreach", "Business sign-ups"],
    ["", "Flyer post", "Social post"], ["", "QA report", "App testing"],
    ["", "AI video", "Video"], ["", "Referral", "Referral"],
    ["Commission", "outreach", "Commission"], ["service orders", "delivery", "Service order"],
    ["sales", "outreach", "Sales"], ["client work", "delivery", "Client work"],
    ["", "Private task with contact details", "Task"],
  ])("maps %s / %s to a friendly type", (category, task, expected) => {
    expect(friendlyTaskType(category, task)).toBe(expected);
  });
  it("sorts revenue before non-revenue, then newest within each group", () => {
    const rows = [row(), row({ category: "Commission", payout_date: "2026-11-20" }), row({ category: "Business track", payout_date: "2026-11-28" })];
    expect(rows.sort(revenueSort).map((r) => r.payout_date)).toEqual(["2026-11-28", "2026-11-20", "2026-11-29"]);
    for (const category of ["commission", "business track", "business sign-ups", "service orders", "sales", "client work"]) expect(isRevenueTask(category, "")).toBe(true);
    expect(isRevenueTask("", "Lead list")).toBe(false);
  });
  it("keeps only approved and paid people-pay rows", () => {
    const result = buildTaskersBoard([row(), row({ status: "approved" }), row({ status: "pending" }), row({ category: "Staff salary" }), row({ payee: "Truehost Nigeria" })], "2026-11-29", null);
    expect(result.rows).toHaveLength(2);
    expect(result.weeklyTotal).toBe(2000);
  });
  it("uses 14 calendar days inclusive of today and excludes future dates", () => {
    const result = buildTaskersBoard([row({ payout_date: "2026-11-16" }), row({ payout_date: "2026-11-15" }), row({ payout_date: "2026-11-30" }), row({ payout_date: null })], "2026-11-29", null);
    expect(result.rows.map((r) => r.payoutDate)).toEqual(["2026-11-16"]);
  });
  it("limits the board to 30 without truncating the weekly sum", () => {
    const result = buildTaskersBoard(Array.from({ length: 35 }, () => row()), "2026-11-29", null);
    expect(result.rows).toHaveLength(30);
    expect(result.weeklyTotal).toBe(35000);
    expect(Object.keys(result.rows[0] ?? {}).sort()).toEqual(["amount", "firstName", "payoutDate", "taskType"]);
  });
  it("calculates the Monday–Sunday week in Lagos even across UTC midnight", () => {
    const today = lagosDay(new Date("2026-11-29T23:30:00Z"));
    expect(today).toBe("2026-11-30");
    expect(lagosWeek(today)).toEqual({ start: "2026-11-30", end: "2026-12-06" });
    expect(buildTaskersBoard([row({ payout_date: "2026-11-29" }), row({ payout_date: "2026-11-30", status: "approved" }), row({ payout_date: "2026-12-06" }), row({ payout_date: "2026-12-07" })], today, null).weeklyTotal).toBe(2000);
  });
  it("shows calendar-day ages, not hours", () => {
    expect(payoutDayLabel("2026-11-29", "2026-11-29")).toBe("today");
    expect(payoutDayLabel("2026-11-28", "2026-11-29")).toBe("yesterday");
    expect(payoutDayLabel("2026-11-26", "2026-11-29")).toBe("3 days ago");
  });
});