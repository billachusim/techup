import { lagosDay, lagosWeek } from "@/lib/talent-board";
import type { EntryTaskRow } from "@/lib/task-bank";

export const TALENT_FIRST_PAY = "Your first paid task is paid within 48 hours of approval, sometimes the same day. After that, pay comes every Friday.";
export const TALENT_NO_FEES = "We never charge you to join, to get tasks or to withdraw your pay.";
export const TALENT_PHONE_START = "Do it on your phone now and send it on WhatsApp. We review it the same day. Join Slack at your own pace: you need Slack before you can get a Contractor contract.";

export function taskSubmissionUrl(task: { id: string; title: string }): string {
  return `https://wa.me/2348068597140?text=${encodeURIComponent(`Task submission: ${task.id} ${task.title} - my name: `)}`;
}

/** Sheet titles occasionally carry a staff-only trailing note; never publish it. */
export function publicStarterTask(task: EntryTaskRow): EntryTaskRow {
  const publicText = (text: string) => text.replace(/\s*\(?INTERNAL\s*:[\s\S]*$/i, "").trim();
  return { ...task, title: publicText(task.title), done_when: task.done_when ? publicText(task.done_when) : null };
}

/** status_at is an approval date only while status remains approved, never a later payment date. */
export function approvedTasksThisWeek(rows: { id: string; status: string; status_at: string }[], today: string): number | null {
  const { start, end } = lagosWeek(today);
  // Paid overwrites status_at. If any claim was paid this week its approval date is unknown;
  // hide the counter rather than undercounting or treating a payment date as approval.
  if (rows.some((row) => row.status === "paid" && Number.isFinite(Date.parse(row.status_at))
    && lagosDay(new Date(row.status_at)) >= start && lagosDay(new Date(row.status_at)) <= end)) return null;
  return new Set(rows.filter((row) => {
    if (row.status !== "approved" || !Number.isFinite(Date.parse(row.status_at))) return false;
    const day = lagosDay(new Date(row.status_at));
    return day >= start && day <= end && day <= today;
  }).map((row) => row.id)).size;
}

export function visibleTrustCounters(data: { allTimeTotal: number; approvedThisWeek: number | null; workingNow: number | null }) {
  return [
    { key: "paid", label: "Total paid to talents", value: data.allTimeTotal },
    { key: "approved", label: "Tasks approved this week", value: data.approvedThisWeek },
    { key: "active", label: "Active talents", value: data.workingNow },
  ].filter((counter): counter is { key: string; label: string; value: number } => counter.value !== null && counter.value > 0);
}