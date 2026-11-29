import { isPeoplePayRow, payeeLabel } from "@/lib/talent-payouts";

export type TaskerRow = { firstName: string; taskType: string; amount: number; payoutDate: string };
export type TaskersBoardData = { rows: TaskerRow[]; weeklyTotal: number; lastUpdated: string | null; today: string };
export type BoardSourceRow = {
  payee: string | null; category: string | null; task: string; amount: number;
  payout_date: string | null; status: string; currency: string;
};

/** Never publish a contact value masquerading as a payee name. */
export function taskerFirstName(payee: string | null | undefined): string {
  const first = payeeLabel(payee).split(/\s+/)[0] ?? "";
  if (!/^[\p{L}][\p{L}'’-]*$/u.test(first)) return "Tasker";
  return first.charAt(0).toLocaleUpperCase("en-NG") + first.slice(1).toLocaleLowerCase("en-NG");
}

export function isRevenueTask(category: string | null | undefined, task: string): boolean {
  return /commission|business\s*(?:track|sign[\s-]?ups?)|service\s*orders?|sales?|client\s*work/i.test(`${category ?? ""} ${task}`);
}

export function friendlyTaskType(category: string | null | undefined, task: string): string {
  const text = `${category ?? ""} ${task}`.toLowerCase();
  if (/commission/.test(text)) return "Commission";
  if (/business\s*(?:track|sign[\s-]?ups?)|sign[\s-]?ups?/.test(text)) return "Business sign-ups";
  if (/service\s*orders?/.test(text)) return "Service order";
  if (/sales?/.test(text)) return "Sales";
  if (/client\s*work/.test(text)) return "Client work";
  if (/lead\s*(?:list|generation|research)|\bleads?\b/.test(text)) return "Lead list";
  if (/app\s*test|testing|\bqa\b|bug/.test(text)) return "App testing";
  if (/social|flyer|post/.test(text)) return "Social post";
  if (/video/.test(text)) return "Video";
  if (/referral|invite/.test(text)) return "Referral";
  return "Task";
}

export function revenueSort(a: BoardSourceRow, b: BoardSourceRow): number {
  return Number(isRevenueTask(b.category, b.task)) - Number(isRevenueTask(a.category, a.task))
    || (b.payout_date ?? "").localeCompare(a.payout_date ?? "");
}

export function lagosDay(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function offsetDay(day: string, offset: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

export function lagosWeek(today: string): { start: string; end: string } {
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
  const start = offsetDay(today, -((weekday + 6) % 7));
  return { start, end: offsetDay(start, 6) };
}

export function payoutDayLabel(day: string, today: string): string {
  const days = Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${day}T00:00:00Z`)) / 86400000);
  return days === 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`;
}

export function buildTaskersBoard(source: BoardSourceRow[], today: string, lastUpdated: string | null): TaskersBoardData {
  const { start, end } = lagosWeek(today);
  const eligible = source.filter((r) => (r.status === "approved" || r.status === "paid")
    && r.currency === "NGN" && Number.isFinite(Number(r.amount)) && Number(r.amount) >= 0
    && isPeoplePayRow(r.category, r.payee));
  return {
    today, lastUpdated,
    weeklyTotal: eligible.filter((r) => r.payout_date && r.payout_date >= start && r.payout_date <= end)
      .reduce((sum, r) => sum + Number(r.amount), 0),
    rows: eligible.filter((r) => r.payout_date && r.payout_date >= offsetDay(today, -13) && r.payout_date <= today)
      .sort(revenueSort).slice(0, 30).map((r) => ({
        firstName: taskerFirstName(r.payee), taskType: friendlyTaskType(r.category, r.task),
        amount: Number(r.amount), payoutDate: r.payout_date ?? today,
      })),
  };
}

export const taskerNaira = (amount: number) => `₦${amount.toLocaleString("en-NG", { maximumFractionDigits: 2 })}`;