import { describe, expect, it } from "vitest";
import { SERVICES } from "@/data/services";
import { buildTalentBoard, friendlyTaskType, groupPayoutRows, isRevenueTask, lagosDay, lagosWeek, nextLagosFriday, payoutDayLabel, revenueSort, selectWorkActivity, syncedTalentLevel, talentFirstName, talentLevelLabel, talentStripText, talentWorkingLine, talentWorkingSuffix, workNameFromSlug, workTypeForPage, type BoardSourceRow } from "@/lib/talent-board";
import { mapStatus } from "@/lib/talent-payouts";

const row = (extra: Partial<BoardSourceRow> = {}): BoardSourceRow => ({ payee: "CHIOMA Okeke (rep)", category: "Paid task", task: "Lead list", amount: 1000, status: "paid", payout_date: "2026-11-29", currency: "NGN", ...extra });

describe("public Talent board", () => {
  it("publishes a capitalised first word, never surnames or contact details", () => {
    expect(talentFirstName("CHIOMA Okeke (REP01, Lagos)")).toBe("Chioma");
    expect(talentFirstName("jennifer / Other Name")).toBe("Jennifer");
    expect(talentFirstName("person@example.com")).toBe("Talent");
    expect(talentFirstName("2348068597140")).toBe("Talent");
    expect(talentFirstName(null)).toBe("Unknown");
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
    const result = buildTalentBoard([row(), row({ status: "approved" }), row({ status: "pending" }), row({ category: "Staff salary" }), row({ payee: "Truehost Nigeria" })], "2026-11-29", null);
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]).toMatchObject({ taskCount: 2, amount: 2000 });
    expect(result.weeklyTotal).toBe(1000);
    expect(result.cycleTotal).toBe(1000);
  });
  it("uses 14 calendar days inclusive of today and excludes future dates", () => {
    const result = buildTalentBoard([row({ payout_date: "2026-11-16" }), row({ payout_date: "2026-11-15" }), row({ payout_date: "2026-11-30" }), row({ payout_date: null })], "2026-11-29", null);
    expect(result.rows.map((r) => r.payoutDate)).toEqual(["2026-11-16"]);
  });
  it("limits the board to 30 without truncating the weekly sum", () => {
    const result = buildTalentBoard(Array.from({ length: 35 }, (_, i) => row({ payee: `Talent Person${i}`, amount: 1000 + i })), "2026-11-29", null);
    expect(result.rows).toHaveLength(30);
    expect(result.weeklyTotal).toBe(35595);
    expect(Object.keys(result.rows[0] ?? {}).sort()).toEqual(["additionalTaskTypes", "amount", "firstName", "hasRevenue", "payoutDate", "taskCount", "taskType"]);
  });
  it("calculates the Monday–Sunday week in Lagos even across UTC midnight", () => {
    const today = lagosDay(new Date("2026-11-29T23:30:00Z"));
    expect(today).toBe("2026-11-30");
    expect(lagosWeek(today)).toEqual({ start: "2026-11-30", end: "2026-12-06" });
    expect(buildTalentBoard([row({ payout_date: "2026-11-29" }), row({ payout_date: "2026-11-30", status: "approved" }), row({ payout_date: "2026-12-06" }), row({ payout_date: "2026-12-07" })], today, null).weeklyTotal).toBe(1000);
  });
  it("shows calendar-day ages, not hours", () => {
    expect(payoutDayLabel("2026-11-29", "2026-11-29")).toBe("today");
    expect(payoutDayLabel("2026-11-28", "2026-11-29")).toBe("yesterday");
    expect(payoutDayLabel("2026-11-26", "2026-11-29")).toBe("3 days ago");
  });
  it("counts unique people over 30 Lagos calendar days before any list limit", () => {
    const source = [row({ talent_profile_id: "private-one" }), row({ amount: 2000, talent_profile_id: "private-one" }), row({ payee: "Chioma Different", talent_profile_id: "private-two", payout_date: "2026-10-31" }), row({ payee: "Old", payout_date: "2026-10-30" }), row({ payee: "Pending", status: "pending" })];
    const data = buildTalentBoard(source, "2026-11-29", null);
    expect(data.peoplePaid).toBe(2);
    expect(data.totalEarned).toBe(4000);
    expect(data.rows).toHaveLength(1);
    expect(data.rows[0]).toMatchObject({ taskCount: 2, amount: 3000 });
    expect(data.activity.find((a) => a.workType === "leads")).toMatchObject({ peoplePaid: 2, totalEarned: 4000 });
    expect(JSON.stringify(data)).not.toContain("private-one");
    expect(JSON.stringify(data)).not.toContain("Different");
  });
  it("matches the literal service before adjacent SEO keywords", () => {
    expect(workTypeForPage({ slug: "mobile-app-testing", name: "Mobile app testing", category: "testing-qa", keywords: ["web development"] })).toBe("testing");
    expect(workTypeForPage({ slug: "ai-video-creation", category: "content-creative" })).toBe("video");
    expect(workTypeForPage({ slug: "lead-generation", category: "field-sales" })).toBe("leads");
    expect(workTypeForPage({ slug: "logo-brand-kit-design", category: "content-creative" })).toBe("design");
    expect(workTypeForPage({ slug: "penetration-testing", category: "cybersecurity" })).toBe("security");
  });
  it("keeps the friendly label and matching bucket consistent despite broad Finance categories", () => {
    expect(friendlyTaskType("Video and social content", "Flyer post")).toBe("Social post");
    expect(friendlyTaskType("Video and social content", "AI video")).toBe("Video");
    expect(friendlyTaskType("Writing and social", "Graphic design")).toBe("Design");
    expect(friendlyTaskType("Cybersecurity", "Penetration testing")).toBe("Security check");
    const data = buildTalentBoard([row({ category: "Video and social content", task: "Flyer post" }), row({ category: "Video and social content", task: "AI video" })], "2026-11-29", null);
    expect(selectWorkActivity(data, { slug: "ai-video-creation" }).rows.map((r) => r.taskType)).toEqual(["Video"]);
  });
  it("shows only matching paid task types and their full monthly totals", () => {
    const data = buildTalentBoard([row(), row({ task: "QA report", amount: 5000 }), row({ task: "App testing", payee: "Josiah", amount: 5000 })], "2026-11-29", null);
    const selected = selectWorkActivity(data, { slug: "mobile-app-testing" });
    expect(selected.matched).toBe(true);
    expect(selected.rows.map((r) => r.taskType)).toEqual(["App testing", "App testing"]);
    expect(selected.peoplePaid).toBe(2);
    expect(selected.totalEarned).toBe(10000);
  });
  it("falls back to latest site-wide payments when this type has none", () => {
    const data = buildTalentBoard([row(), row({ payee: "Irene", task: "Social post", payout_date: "2026-11-28" })], "2026-11-29", null);
    const selected = selectWorkActivity(data, { slug: "logo-brand-kit-design" });
    expect(selected.matched).toBe(false);
    expect(selected.rows.map((r) => r.firstName)).toEqual(["Chioma", "Irene"]);
    expect(selected.totalEarned).toBe(2000);
  });
  it("uses real older monthly rows for fallback when the fortnight has none", () => {
    const data = buildTalentBoard([row({ payout_date: "2026-11-05" })], "2026-11-29", null);
    expect(data.rows).toHaveLength(0);
    expect(selectWorkActivity(data, { slug: "ai-video-creation" }).rows).toHaveLength(1);
  });
  it("counts distinct claimed/submitted people in the last 14 days, not approved/paid/released", () => {
    const claims = [
      { talent_profile_id: "person-one", task_title: "App testing", status: "claimed", claimed_at: "2026-11-16T00:00:00+01:00" },
      { talent_profile_id: "person-one", task_title: "QA report", status: "claimed", claimed_at: "2026-11-29T12:00:00Z" },
      { talent_profile_id: "person-two", task_title: "Lead list", status: "submitted", claimed_at: "2026-11-29T12:00:00Z" },
      { talent_profile_id: "old", task_title: "App testing", status: "claimed", claimed_at: "2026-11-15T22:59:59Z" },
      ...["approved", "paid", "released"].map((status) => ({ talent_profile_id: status, task_title: "App testing", status, claimed_at: "2026-11-29T12:00:00Z" })),
    ];
    const data = buildTalentBoard([row({ task: "App testing" })], "2026-11-29", null, claims);
    expect(data.workingNow).toBe(2);
    expect(selectWorkActivity(data, { slug: "mobile-app-testing" }).workingNow).toBe(1);
    expect(JSON.stringify(data)).not.toContain("person-one");
    expect(buildTalentBoard([], "2026-11-29", null).workingNow).toBeNull();
    expect(buildTalentBoard([], "2026-11-29", null, []).workingNow).toBe(0);
  });
  it("hides the count when active claim dates cannot support the window", () => {
    expect(buildTalentBoard([], "2026-11-29", null, [{ talent_profile_id: "private", task_title: "Lead list", status: "claimed" }]).workingNow).toBeNull();
  });
  it("rotates the newest eight even when older revenue rows dominate the full board", () => {
    const data = buildTalentBoard([row(), ...Array.from({ length: 35 }, (_, i) => row({ payee: `Talent Person${i}`, amount: 1000 + i, category: "Commission", payout_date: "2026-11-20" }))], "2026-11-29", null);
    expect(data.rows).toHaveLength(30);
    expect(data.latestRows).toHaveLength(8);
    expect(data.latestRows[0]?.payoutDate).toBe("2026-11-29");
  });
  it("shows only actual recognised synced levels and omits missing or unknown levels", () => {
    for (const level of ["Trial", "Contractor", "Pro", "Expert", "Specialist"]) expect(syncedTalentLevel(level)).toBe(level);
    expect(syncedTalentLevel("unverified")).toBeNull();
    expect(syncedTalentLevel(null)).toBeNull();
    const data = buildTalentBoard([row({ ladder_level: "Expert" }), row({ payee: "Irene", amount: 2000 }), row({ payee: "Josiah", amount: 3000, ladder_level: "unknown" })], "2026-11-29", null);
    expect(data.rows[0]?.level).toBe("Expert");
    expect(data.rows[1]).not.toHaveProperty("level");
    expect(data.rows[2]).not.toHaveProperty("level");
  });
  it("displays the stored Contractor tier as Contract talent without changing its value", () => {
    expect(syncedTalentLevel("Contractor")).toBe("Contractor");
    expect(talentLevelLabel("Contractor")).toBe("Contract talent");
    expect(talentLevelLabel("Trial")).toBe("Trial talent");
  });
  it("keeps the strip short with name and real level only", () => {
    const payment = { firstName: "Chioma", taskType: "Lead list", amount: 1000, payoutDate: "2026-11-29", taskCount: 1, additionalTaskTypes: 0, hasRevenue: false };
    expect(talentStripText({ ...payment, level: "Contractor" })).toBe("Chioma, Contract talent, just earned ₦1,000 for a lead list");
    expect(talentStripText(payment)).toBe("Chioma just earned ₦1,000 for a lead list");
    expect(talentStripText({ ...payment, level: "Expert" })).not.toContain("Tech Faculty");
  });
  it("resolves a service/side-hustle key using the same server-generated filters", () => {
    const data = buildTalentBoard([row({ task: "App testing" }), row()], "2026-11-29", null, null, [{ slug: "mobile-app-testing", category: "testing-qa" }]);
    expect(selectWorkActivity(data, "mobile-app-testing").rows.map((r) => r.taskType)).toEqual(["App testing"]);
    expect(selectWorkActivity(data, "no-matching-service").matched).toBe(false);
  });
  it("includes every individual service and side-hustle key without exposing offer details", () => {
    const data = buildTalentBoard([], "2026-11-29", null, null, SERVICES);
    expect(Object.keys(data.filterTypes).length).toBe(SERVICES.length);
    for (const service of SERVICES) expect(data.filterTypes).toHaveProperty(service.slug);
    expect(JSON.stringify(data.filterTypes)).not.toContain("businessFrom");
  });
  it("uses all approved-but-unpaid people pay for the current cycle, including sent to accountant", () => {
    const status = mapStatus("Sent to accountant");
    expect(status).toBe("approved");
    const data = buildTalentBoard([
      row({ status: status ?? "pending", amount: 5000, payout_date: "2026-10-01" }),
      row({ status: "approved", amount: 22000 }), row({ status: "paid", amount: 18200 }),
      row({ status: "pending", amount: 9000 }), row({ category: "Staff salary", status: "approved", amount: 30000 }),
    ], "2026-11-30", null);
    expect(data.cycleTotal).toBe(27000);
    expect(data.weeklyTotal).toBe(0);
  });
  it("chooses the next Friday in Lagos, including when today is Friday", () => {
    expect(nextLagosFriday("2026-11-30")).toBe("2026-12-04");
    expect(nextLagosFriday("2026-12-04")).toBe("2026-12-11");
  });
  it("falls back to a paid-only Monday–Sunday sum when no approved pay remains", () => {
    const data = buildTalentBoard([
      row({ payout_date: "2026-11-29", amount: 4000 }),
      row({ payout_date: "2026-11-30", amount: 5000 }),
      row({ payout_date: "2026-12-06", amount: 6000 }),
      row({ payout_date: "2026-12-07", amount: 7000 }),
    ], "2026-11-30", null);
    expect(data.cycleTotal).toBe(0);
    expect(data.weeklyTotal).toBe(11000);
  });
  it("sums approved+paid people pay all-time, not just the current month", () => {
    const data = buildTalentBoard([
      row({ amount: 22200, payout_date: "2025-01-01" }),
      row({ amount: 70000, status: "approved" }),
      row({ amount: 18200 }), row({ amount: 9000, status: "pending" }),
    ], "2026-11-30", null);
    expect(data.allTimeTotal).toBe(110400);
    expect(data.totalEarned).toBe(88200);
  });
  it("counts all-time talents by first-name plus private payee, not first-name alone", () => {
    const data = buildTalentBoard([
      row({ payee: "Chioma Okeke", payout_date: "2025-01-01" }),
      row({ payee: "CHIOMA OKEKE", status: "approved" }),
      row({ payee: "Chioma Different" }), row({ payee: "Pending", status: "pending" }),
    ], "2026-11-30", null);
    expect(data.allTimePeople).toBe(2);
    expect(JSON.stringify(data)).not.toContain("Okeke");
    expect(JSON.stringify(data)).not.toContain("Different");
  });
  it("counts every repeated task and sums amounts, without merging different people sharing a first name", () => {
    const data = buildTalentBoard([
      row({ payee: "Chibuike Name", task: "Copywriting" }),
      row({ payee: "Chibuike Name", task: "Writing", status: "approved" }),
      row({ payee: "Chibuike Other", task: "Writing" }),
      row({ payee: "Chibuike Name", task: "Writing", amount: 2000 }),
    ], "2026-11-29", null);
    expect(data.rows).toHaveLength(2);
    expect(data.latestRows).toHaveLength(2);
    expect(data.activity.find((a) => a.workType === "writing")?.rows).toHaveLength(2);
    expect(data.rows[0]).toMatchObject({ firstName: "Chibuike", taskCount: 3, amount: 4000, additionalTaskTypes: 0 });
    expect(data.rows[1]).toMatchObject({ firstName: "Chibuike", taskCount: 1, amount: 1000 });
    expect(data.allTimeTotal).toBe(5000);
  });
  it("shows two identical real Social post tasks as two tasks worth ₦2,000", () => {
    const source = row({ payee: "Chibuike Name", task: "Social post", ladder_level: "Trial" });
    const grouped = groupPayoutRows([source, { ...source }]);
    expect(grouped).toHaveLength(1);
    expect(grouped[0]).toMatchObject({ firstName: "Chibuike", level: "Trial", taskType: "Social post", taskCount: 2, amount: 2000, payoutDate: "2026-11-29" });
  });
  it("groups across the existing date range with the most recent date and top type plus remaining types", () => {
    const data = buildTalentBoard([
      row({ task: "Social post", payout_date: "2026-11-20", amount: 1000 }),
      row({ task: "Social post", payout_date: "2026-11-28", amount: 1000 }),
      row({ task: "Writing", payout_date: "2026-11-29", amount: 3000 }),
      row({ task: "Video", payout_date: "2026-11-05", amount: 2000 }),
    ], "2026-11-29", null);
    expect(data.rows).toHaveLength(1);
    expect(data.rows[0]).toMatchObject({ taskCount: 3, amount: 5000, taskType: "Social post", additionalTaskTypes: 1, payoutDate: "2026-11-29" });
    expect(data.recentRows[0]).toMatchObject({ taskCount: 4, amount: 7000, additionalTaskTypes: 2, payoutDate: "2026-11-29" });
    expect(selectWorkActivity(data, { slug: "social-media-management" }).rows[0]).toMatchObject({ taskCount: 2, amount: 2000, additionalTaskTypes: 0, taskType: "Social post" });
    expect(data.allTimeTotal).toBe(7000);
  });
  it("retains revenue-first sorting even when the most frequent grouped type is non-revenue", () => {
    const grouped = groupPayoutRows([
      row({ payee: "Chioma", task: "Social post" }),
      row({ payee: "Chioma", task: "Social post" }),
      row({ payee: "Chioma", category: "Commission", payout_date: "2026-11-20" }),
      row({ payee: "Irene", task: "Lead list" }),
    ]);
    expect(grouped[0]).toMatchObject({ firstName: "Chioma", taskType: "Social post", hasRevenue: true, taskCount: 3, amount: 3000 });
    expect(grouped[1]?.firstName).toBe("Irene");
  });
  it("groups by real private person identity even when payee descriptions differ", () => {
    const grouped = groupPayoutRows([
      row({ talent_profile_id: "private-one", payee: "Chioma Okeke (rep)" }),
      row({ talent_profile_id: "private-one", payee: "Chioma Okeke (writer)" }),
    ]);
    expect(grouped[0]).toMatchObject({ taskCount: 2, amount: 2000 });
    expect(grouped).toHaveLength(1);
    expect(JSON.stringify(grouped)).not.toContain("private-one");
    expect(JSON.stringify(grouped)).not.toContain("Okeke");
  });
});
describe("active-work line", () => {
  it("always names distinct people and distinct tasks", () => {
    expect(talentWorkingLine(47, 15)).toBe("47 talents working on 15 tasks");
    expect(talentWorkingLine(1, 1)).toBe("1 talent working on 1 task");
    expect(talentWorkingLine(1, 3)).toBe("1 talent working on 3 tasks");
    expect(talentWorkingLine(5, 1, "Google listings")).toBe("5 talents working on 1 task · Google listings");
  });
  it("stays silent when either count is missing or zero", () => {
    expect(talentWorkingLine(null, 15)).toBeNull();
    expect(talentWorkingLine(47, null)).toBeNull();
    expect(talentWorkingLine(0, 0)).toBeNull();
  });
  it("counts distinct active tasks by real task id, not by claim row", () => {
    const claims = [
      { talent_profile_id: "person-one", task_id: "task-alpha", task_title: "Lead list", status: "claimed", claimed_at: "2026-11-29T12:00:00Z" },
      { talent_profile_id: "person-two", task_id: "task-alpha", task_title: "Lead list", status: "claimed", claimed_at: "2026-11-29T12:00:00Z" },
      { talent_profile_id: "person-two", task_id: "task-beta", task_title: "QA report", status: "submitted", claimed_at: "2026-11-29T12:00:00Z" },
    ];
    const data = buildTalentBoard([row({ task: "App testing" })], "2026-11-29", null, claims);
    expect(data.workingNow).toBe(2);
    expect(data.activeTasks).toBe(2);
    expect(selectWorkActivity(data, { slug: "mobile-app-testing" }).activeTasks).toBe(1);
    expect(buildTalentBoard([], "2026-11-29", null).activeTasks).toBeNull();
    expect(JSON.stringify(data)).not.toContain("task-alpha");
  });
  it("names the page's own work only when the line stays short", () => {
    expect(workNameFromSlug("google-business-profile-setup")).toBe("Google business profile setup");
    expect(workNameFromSlug("seo-audit")).toBe("SEO audit");
    expect(workNameFromSlug(undefined)).toBeNull();
    expect(talentWorkingSuffix(5, 3, ["Google business profile setup", "business sign-ups"])).toBe("business sign-ups");
    expect(talentWorkingSuffix(5, 3, ["Google listings", "sales"])).toBe("Google listings");
    expect(talentWorkingSuffix(47, 15, ["a very long work name that cannot fit"])).toBeNull();
  });
});
