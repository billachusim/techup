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

const CLAIM_RANK: Record<ClaimStatus, number> = { released: -1, claimed: 0, submitted: 1, approved: 2, paid: 3 };

/**
 * May the Finance Master move a claim from `current` to `next`? Only forward, or to released
 * (rejected / dropped). Talent submit on the dashboard and the AI approves entry tasks there,
 * so a sheet row still saying "claimed" must not undo that.
 */
export function sheetMayMoveClaim(current: ClaimStatus, next: ClaimStatus): boolean {
  if (current === next) return false;
  if (next === "released") return current !== "paid";
  if (current === "released") return true;
  return CLAIM_RANK[next] > CLAIM_RANK[current];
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
  if (r === 0) return "Trial pay is up to ₦5,000 a week. Your first paid task is paid within 48 hours of approval (sometimes the same day), then weekly on Fridays. Next: Contractor, up to ₦20,000 a week at ₦5k–₦10k per task, reached when your approved work hits ₦20,000.";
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

// ---- Uniform entry-task copy (Bill, 27 Nov 2026) ----
// "Entry task must be the same copy on their dashboard, which also goes to email and Slack.
// And WhatsApp as backups. So always uniform." The Slack welcome DM, the match emails and the
// dashboard all build the entry menu from the same task_bank rows with these helpers.

export type EntryTaskRow = { id: string; family: string; title: string; done_when: string | null; use_as: string; status?: string | null; sort?: number | null };

/** Used when we don't know the talent's role family yet (same three the catch-up DMs used). */
export const DEFAULT_ENTRY_TASK_IDS = ["COM-02", "SAL-01", "SAL-03"];

export const isEntryEligible = (t: { use_as: string; status?: string | null }) =>
  /^(free entry|both)/i.test(t.use_as) && (!t.status || /^live/i.test(t.status));

/** The free entry tasks to offer: the talent's family first (as on the dashboard), else the defaults. */
export function entryTaskMenu(tasks: EntryTaskRow[], family?: string | null, max = 3): EntryTaskRow[] {
  const live = tasks.filter(isEntryEligible).sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
  const mine = family ? live.filter((t) => t.family === family) : [];
  if (mine.length) {
    // Always keep the engagement crew task as an easy option when there is room.
    const picked = mine.slice(0, max);
    const com = live.find((t) => t.id === "COM-02");
    if (com && picked.length < max && !picked.some((t) => t.id === com.id)) picked.push(com);
    return picked;
  }
  return DEFAULT_ENTRY_TASK_IDS.map((id) => live.find((t) => t.id === id)).filter(Boolean) as EntryTaskRow[];
}

/**
 * Task name first, code at the end in brackets (Bill, 27 Nov 2026):
 * "Engagement crew: comment on 3 posts" -> "Engagement crew (code COM-02): comment on 3 posts".
 * Same on the dashboard, Slack, email and WhatsApp copies.
 */
export function taskLabel(t: { id: string; title: string }): string {
  const title = t.title.trim().replace(/\.\s*$/, "");
  const i = title.indexOf(":");
  if (i > 0 && i <= 60) return `${title.slice(0, i)} (code ${t.id})${title.slice(i)}`;
  return `${title} (code ${t.id})`;
}

/** One line per task, exactly as the Task bank words it. */
export const entryTaskLine = (t: EntryTaskRow, n: number) =>
  `${n}. ${taskLabel(t)}.${t.done_when ? ` Done when: ${t.done_when.replace(/\.\s*$/, "")}.` : ""}`;

/** The Slack welcome DM (same wording the 27 Nov catch-up DMs used). */
export function entryWelcomeText(menu: EntryTaskRow[], opts: { firstName?: string | null } = {}): string {
  const hi = opts.firstName ? `Hi ${opts.firstName}, welcome to Tech Faculty.` : "Hi there, welcome to Tech Faculty.";
  return [
    hi,
    "Everyone starts with a free entry task, sent to you on Tech Faculty Work the same day you join (no rush, do it at your own pace), then paid tasks. These are the same tasks you see on your dashboard at techfaculty.ng/talent. Pick ONE:",
    menu.map((t, i) => entryTaskLine(t, i + 1)).join("\n"),
    "Send your work here in this DM (a copy on WhatsApp is fine). If you already got your entry task by email or WhatsApp, carry on and send it here. If you are here only for classes, you can ignore this.",
    "After this, small paid tasks open up: up to N5,000 a week in total at trial stage. Your first paid task is paid within 48 hours of approval, then weekly on Fridays. Next: Contractor, up to N20,000 a week at N5k-N10k per task, once your approved work hits N20,000.",
  ].join("\n\n");
}
