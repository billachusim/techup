/**
 * Talent earnings (Bill, 26 Nov 2026). Rows come from the Finance Master
 * "Payment requests" tab via a Google Apps Script that calls
 * /api/talent-payouts-sync. Pure helpers here are shared by the sync endpoint
 * and the Earnings page, and are unit tested.
 */
export type PayoutKind = "task" | "bonus" | "commission" | "referral" | "other";
export type PayoutStatus = "pending" | "approved" | "paid";

export type SheetPayoutRow = {
  ref: string;
  /** Email or phone the CAO wrote in the "Talent email or phone" column. */
  contact: string;
  date?: string | null;
  task: string;
  category?: string | null;
  status: string;
  amount: number | string;
  /** Payee column, e.g. "Olisa (OLISA01, Aboutbot field rep, Nnewi)". */
  payee?: string | null;
};

/**
 * Talent pay only (Bill, 27 Nov 2026): pay-per-task work, bonuses and commissions for talent,
 * side hustlers and our field reps. TIC centre partners, staff salaries, tutor/manager packages, reimbursements, founder
 * refunds, vendors, ads, domains, subscriptions and money coming in stay in the Finance Master.
 */
export function isPeoplePayRow(category: string | null | undefined, payee: string | null | undefined): boolean {
  const c = (category ?? "").toLowerCase();
  const p = (payee ?? "").trim();
  if (/\btic\b|location visit|salary|location manager|tutor pay|special package|founder|reimburse|ads\b|^ads|domain|subscription|refund received|money in|bill owes/.test(c)) return false;
  if (/^(bill \(|hq \(|truehost|meta\b|nairaland|apple\b|fannabe)/i.test(p)) return false;
  if (/\btic\b/i.test(p)) return false; // TIC centre partners are paid via the TIC campaign, not talent tasks
  return true;
}

/** Short display name from the Payee column: text before the first bracket or slash. */
export const payeeLabel = (payee: string | null | undefined) => (payee ?? "").split(/\s*[(/]/)[0].trim() || "Unknown";

export const phoneKey = (v: string | null | undefined) => (v ?? "").replace(/\D/g, "").slice(-10);
export const emailKey = (v: string | null | undefined) => {
  const s = (v ?? "").trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? s : "";
};

/** Finance statuses: requested / approved / sent to accountant / paid / confirmed / rejected. */
export function mapStatus(raw: string): PayoutStatus | null {
  const s = raw.trim().toLowerCase();
  if (s.startsWith("reject") || s.startsWith("held") || s === "") return null;
  if (s.startsWith("paid") || s.startsWith("confirm")) return "paid";
  if (s.startsWith("approv") || s.startsWith("sent")) return "approved";
  return "pending";
}

export function mapKind(category: string | null | undefined, task: string): PayoutKind {
  const s = `${category ?? ""} ${task}`.toLowerCase();
  if (/bonus|milestone/.test(s)) return "bonus";
  if (/commission/.test(s)) return "commission";
  if (/referral|invite|sign-?ups?/.test(s)) return "referral";
  if (/salary|transport|reimburse/.test(s)) return "other";
  return "task";
}

export function parseAmount(v: number | string): number | null {
  const digits = typeof v === "number" ? "" : String(v).replace(/[^\d.]/g, "");
  if (typeof v !== "number" && !digits) return null;
  const n = typeof v === "number" ? v : Number(digits);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export type Payout = {
  id: string;
  payout_date: string | null;
  task: string;
  kind: PayoutKind;
  status: PayoutStatus;
  amount: number;
  currency: string;
};

/** Totals for the three Earnings cards. */
export function summarise(rows: Payout[], now = new Date()) {
  const month = now.toISOString().slice(0, 7);
  const sum = (xs: Payout[]) => xs.reduce((t, r) => t + Number(r.amount), 0);
  const paid = rows.filter((r) => r.status === "paid");
  return {
    total: sum(paid),
    upcoming: sum(rows.filter((r) => r.status === "approved")),
    pending: sum(rows.filter((r) => r.status === "pending")),
    paidThisMonth: sum(paid.filter((r) => (r.payout_date ?? "").startsWith(month))),
    paidThisMonthCount: paid.filter((r) => (r.payout_date ?? "").startsWith(month)).length,
  };
}

/** Paid earnings per task name, biggest first (for the per-task cards). */
export function byTask(rows: Payout[]) {
  const m = new Map<string, number>();
  for (const r of rows) if (r.status === "paid") m.set(r.task, (m.get(r.task) ?? 0) + Number(r.amount));
  return [...m.entries()].map(([task, total]) => ({ task, total })).sort((a, b) => b.total - a.total);
}

/** Paid earnings per month (YYYY-MM), oldest first, for the chart. */
export function byMonth(rows: Payout[]) {
  const m = new Map<string, number>();
  for (const r of rows) {
    if (r.status !== "paid" || !r.payout_date) continue;
    const k = r.payout_date.slice(0, 7);
    m.set(k, (m.get(k) ?? 0) + Number(r.amount));
  }
  return [...m.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, total]) => ({ month, total }));
}
