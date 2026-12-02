import { describe, expect, it } from "vitest";
import { approvedTasksThisWeek, publicStarterTask, taskSubmissionUrl, visibleTrustCounters } from "@/lib/talent-trust";
import { entryTaskMenu, type EntryTaskRow } from "@/lib/task-bank";

describe("talent trust", () => {
  it("never exposes staff-only sheet notes in public instructions or submission links", () => {
    const task = publicStarterTask({ id: "SAL-01", family: "Sales & field", title: "Talk to businesses (INTERNAL: staff follow-up notes)", done_when: "Log the business (INTERNAL: private reference)", use_as: "both" });
    expect(task.title).toBe("Talk to businesses");
    expect(task.done_when).toBe("Log the business");
    expect(decodeURIComponent(taskSubmissionUrl(task))).not.toContain("INTERNAL");
  });
  it("opens the official WhatsApp number with the exact task and unfinished name field", () => {
    const url = new URL(taskSubmissionUrl({ id: "COM-02", title: "Engagement crew: follow our 6 pages" }));
    expect(url.origin + url.pathname).toBe("https://wa.me/2348068597140");
    expect(url.searchParams.get("text")).toBe("Task submission: COM-02 Engagement crew: follow our 6 pages - my name: ");
  });
  it("offers the three synced default entry tasks only, excluding retired or paid-only work", () => {
    const task = (id: string, extra: Partial<EntryTaskRow> = {}): EntryTaskRow => ({ id, family: "Sales & field", title: "Real synced task", done_when: null, use_as: "both", status: "live", ...extra });
    expect(entryTaskMenu([task("SAL-03"), task("COM-02"), task("SAL-01"), task("DEV-01")]).map((t) => t.id)).toEqual(["COM-02", "SAL-01", "SAL-03"]);
    expect(entryTaskMenu([task("COM-02", { status: "retired" }), task("SAL-01", { use_as: "paid" })])).toEqual([]);
  });
  it("counts distinct current approvals in the Lagos Monday–Sunday week, not payment dates", () => {
    const rows = [
      { id: "a", status: "approved", status_at: "2026-11-29T23:30:00Z" },
      { id: "a", status: "approved", status_at: "2026-12-01T10:00:00Z" },
      { id: "b", status: "approved", status_at: "2026-12-02T10:00:00Z" },
      { id: "old", status: "approved", status_at: "2026-11-29T22:59:00Z" },
      { id: "active", status: "claimed", status_at: "2026-12-01T10:00:00Z" },
      { id: "future", status: "approved", status_at: "2026-12-07T10:00:00Z" },
    ];
    expect(approvedTasksThisWeek(rows, "2026-12-02")).toBe(2);
  });
  it("hides the approval counter when a later payment overwrote the approval timestamp", () => {
    expect(approvedTasksThisWeek([{ id: "paid", status: "paid", status_at: "2026-12-01T10:00:00Z" }], "2026-12-02")).toBeNull();
  });
  it("hides zero and unavailable counters without replacing real values", () => {
    expect(visibleTrustCounters({ allTimeTotal: 110400, approvedThisWeek: 2, workingNow: 47 }).map((c) => c.value)).toEqual([110400, 2, 47]);
    expect(visibleTrustCounters({ allTimeTotal: 0, approvedThisWeek: 0, workingNow: null })).toEqual([]);
  });
});