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

export const LADDER_STEPS = ["Trial", "Contractor", "Pro", "Expert", "Specialist"] as const;
export type Step = (typeof LADDER_STEPS)[number];
export const ladderRank = (s: string | null | undefined) => {
  const i = LADDER_STEPS.findIndex((x) => x.toLowerCase() === (s ?? "").trim().toLowerCase());
  return i < 0 ? 0 : i;
};
export const normaliseStep = (s: string | null | undefined): Step => LADDER_STEPS[ladderRank(s)];

/** Pay line for a task at the talent's level: Contractor and up use the Contractor pay when set. */
export const payFor = (task: { trial_pay: string | null; contractor_pay?: string | null }, step: string | null | undefined) =>
  ladderRank(step) >= 1 && task.contractor_pay ? task.contractor_pay : task.trial_pay;

/** The pay rule shown above the task list, by level. */
export const levelPayNote = (step: string | null | undefined) => {
  const r = ladderRank(step);
  if (r === 0) return "Trial pay is up to ₦5,000 a week for your first month. Every task is reviewed and paid by our rules, on Fridays.";
  if (r === 1) return "Contractor pay: ₦5,000 to ₦10,000 per task, up to ₦20,000 a week. Every task is reviewed and paid by our rules, on Fridays.";
  return "Your level has higher-paying tasks. Every task is reviewed and paid by our rules, on Fridays.";
};

export type SheetTask = {
  id: string;
  family: string;
  title: string;
  useAs?: string;
  trialPay?: string;
  doneWhen?: string;
  status?: string;
  contractorPay?: string;
  minLevel?: string;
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
    contractor_pay: (t.contractorPay ?? "").trim().slice(0, 160) || null,
    min_level: normaliseStep(t.minLevel),
    sort,
  };
}

/** Naira-style display: "N2,000" -> "₦2,000". */
export const naira = (s: string | null | undefined) => (s ?? "").replace(/\bN(\d)/g, "₦$1").replace(/\bN5k/g, "₦5k");
