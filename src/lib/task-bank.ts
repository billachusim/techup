// Task bank helpers shared by the sync endpoint, the dashboard and tests (Bill, 27 Nov 2026).

export const TASK_FAMILIES = [
  "Developers & testers",
  "Design & video",
  "Sales & field",
  "Admin & VA",
  "Writing & social",
  "Community & moderation",
] as const;

export type ClaimStatus = "claimed" | "submitted" | "approved" | "paid" | "released";
export const CLAIM_STEPS: ClaimStatus[] = ["claimed", "submitted", "approved", "paid"];

/** Sheet status text -> claim status. Unknown text -> null (ignored). */
export function mapClaimStatus(raw: string | null | undefined): ClaimStatus | null {
  const s = (raw ?? "").trim().toLowerCase();
  if (!s) return null;
  if (s.startsWith("paid") || s.startsWith("confirmed")) return "paid";
  if (s.startsWith("approved")) return "approved";
  if (s.startsWith("submitted") || s.startsWith("in review")) return "submitted";
  if (s.startsWith("claimed") || s.startsWith("in progress")) return "claimed";
  if (s.startsWith("released") || s.startsWith("rejected") || s.startsWith("cancel") || s.startsWith("dropped")) return "released";
  return null;
}

export type SheetTask = {
  id: string;
  family: string;
  title: string;
  useAs?: string;
  trialPay?: string;
  doneWhen?: string;
  status?: string;
};

/** Public fields only: never internal effort, purpose, rank, reuse owner, location or notes. */
export function cleanTask(t: SheetTask, sort: number) {
  const id = (t.id ?? "").trim();
  const family = (t.family ?? "").trim();
  const title = (t.title ?? "").trim();
  if (!/^[A-Z]{2,5}-\d{1,3}$/.test(id) || !family || !title) return null;
  return {
    id,
    family,
    title: title.slice(0, 600),
    done_when: (t.doneWhen ?? "").trim().slice(0, 400) || null,
    use_as: (t.useAs ?? "both").trim().toLowerCase() || "both",
    trial_pay: (t.trialPay ?? "").trim().slice(0, 160) || null,
    status: (t.status ?? "live").trim().toLowerCase() || "live",
    sort,
  };
}

/** Naira-style display: "N2,000" -> "₦2,000". */
export const naira = (s: string | null | undefined) => (s ?? "").replace(/\bN(\d)/g, "₦$1").replace(/\bN5k/g, "₦5k");
