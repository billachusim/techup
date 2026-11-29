import { describe, expect, it } from "vitest";
import { SERVICES } from "@/data/services";
import { buildTalentBoard, friendlyTaskType, isRevenueTask, lagosDay, lagosWeek, payoutDayLabel, revenueSort, selectWorkActivity, syncedTalentLevel, talentFirstName, talentLevelLabel, talentStripText, workTypeForPage, type BoardSourceRow } from "@/lib/talent-board";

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
    expect(result.rows).toHaveLength(2);
    expect(result.weeklyTotal).toBe(2000);
  });
  it("uses 14 calendar days inclusive of today and excludes future dates", () => {
    const result = buildTalentBoard([row({ payout_date: "2026-11-16" }), row({ payout_date: "2026-11-15" }), row({ payout_date: "2026-11-30" }), row({ payout_date: null })], "2026-11-29", null);
    expect(result.rows.map((r) => r.payoutDate)).toEqual(["2026-11-16"]);
  });
  it("limits the board to 30 without truncating the weekly sum", () => {
    const result = buildTalentBoard(Array.from({ length: 35 }, () => row()), "2026-11-29", null);
    expect(result.rows).toHaveLength(30);
    expect(result.weeklyTotal).toBe(35000);
    expect(Object.keys(result.rows[0] ?? {}).sort()).toEqual(["amount", "firstName", "payoutDate", "taskType"]);
  });
  it("calculates the Monday–Sunday week in Lagos even across UTC midnight", () => {
    const today = lagosDay(new Date("2026-11-29T23:30:00Z"));
    expect(today).toBe("2026-11-30");
    expect(lagosWeek(today)).toEqual({ start: "2026-11-30", end: "2026-12-06" });
    expect(buildTalentBoard([row({ payout_date: "2026-11-29" }), row({ payout_date: "2026-11-30", status: "approved" }), row({ payout_date: "2026-12-06" }), row({ payout_date: "2026-12-07" })], today, null).weeklyTotal).toBe(2000);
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
    expect(data.rows).toHaveLength(2);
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
  it("deduplicates in-progress task claims and excludes reviewed/completed/released work", () => {
    const claims = [
      { talent_profile_id: "person-one", task_title: "App testing", status: "claimed" },
      { talent_profile_id: "person-one", task_title: "QA report", status: "claimed" },
      { talent_profile_id: "person-two", task_title: "Lead list", status: "claimed" },
      ...["submitted", "approved", "paid", "released"].map((status) => ({ talent_profile_id: status, task_title: "App testing", status })),
    ];
    const data = buildTalentBoard([row({ task: "App testing" })], "2026-11-29", null, claims);
    expect(data.workingNow).toBe(2);
    expect(selectWorkActivity(data, { slug: "mobile-app-testing" }).workingNow).toBe(1);
    expect(JSON.stringify(data)).not.toContain("person-one");
    expect(buildTalentBoard([], "2026-11-29", null).workingNow).toBeNull();
    expect(buildTalentBoard([], "2026-11-29", null, []).workingNow).toBe(0);
  });
  it("rotates the newest eight even when older revenue rows dominate the full board", () => {
    const data = buildTalentBoard([row(), ...Array.from({ length: 35 }, () => row({ category: "Commission", payout_date: "2026-11-20" }))], "2026-11-29", null);
    expect(data.rows).toHaveLength(30);
    expect(data.latestRows).toHaveLength(8);
    expect(data.latestRows[0]?.payoutDate).toBe("2026-11-29");
  });
  it("shows only actual recognised synced levels and omits missing or unknown levels", () => {
    for (const level of ["Trial", "Contractor", "Pro", "Expert", "Specialist"]) expect(syncedTalentLevel(level)).toBe(level);
    expect(syncedTalentLevel("unverified")).toBeNull();
    expect(syncedTalentLevel(null)).toBeNull();
    const data = buildTalentBoard([row({ ladder_level: "Expert" }), row(), row({ ladder_level: "unknown" })], "2026-11-29", null);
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
    const payment = { firstName: "Chioma", taskType: "Lead list", amount: 1000, payoutDate: "2026-11-29" };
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
});