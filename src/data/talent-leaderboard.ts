/**
 * Public Talent leaderboard (Bill, 26 Nov 2026), shown on /talent/leaderboard.
 *
 * November 2026 below is the published baseline from the Finance Master "Tasker leaderboard" tab.
 * From 1 Dec 2026 the page adds paid task pay rows (Finance Payment requests, synced to
 * talent_payouts) live from the database on every load
 * (public_leaderboard_live, Bill 4 Dec 2026), so nobody has to refresh this file any more.
 * Paid work only: people and tasks appear once the payment is made (approved-but-unpaid
 * work waits until it is paid). Privacy: first names and city only. Never add surnames, phone numbers or
 * individual pay. Staff and TIC centre people are left out.
 */
export type LadderStep = "Trial" | "Contractor" | "Pro" | "Expert" | "Specialist";

export type LeaderboardEntry = {
  firstName: string;
  city?: string;
  /** Talent Ladder step, worked out privately from the Finance sheet (pay + revenue). Raw pay never goes in this file. */
  step: LadderStep;
  /** Revenue band only (not the exact amount): 0 = none yet. Used for ranking. */
  revenueRank: number;
  /** Approved/delivered tasks to date. */
  tasks: number;
  /** ISO date of the last delivered task. */
  lastActive: string;
  /** Approved tasks this month (LEADERBOARD_STATS.month). */
  monthTasks: number;
  /** Main kind of work, for the track boards. */
  track: Track;
  /** Monday (ISO date) of every week with at least one approved task. Drives the weekly streak. */
  activeWeeks: string[];
};

export type Track = "Field sales" | "Video" | "Testing" | "Admin & VA" | "Recruiting" | "Posting" | "Other";

export const LEADERBOARD_UPDATED = "2026-11-27";

/** Headline proof numbers for the month: talent task pay only, the same people listed below (no staff, TIC partners or business expenses). */
export const LEADERBOARD_STATS = {
  month: "Nov 2026",
  talentsPaid: 7,
  tasksCompleted: 32,
  totalPaidNGN: 40_400,
};

export const LEADERBOARD: LeaderboardEntry[] = [
  { firstName: "Olisa", city: "Nnewi", step: "Contractor", revenueRank: 0, tasks: 26, monthTasks: 26, track: "Field sales", lastActive: "2026-11-16", activeWeeks: ["2026-11-02", "2026-11-09", "2026-11-16"] },
  { firstName: "Josiah", step: "Trial", revenueRank: 0, tasks: 1, monthTasks: 1, track: "Testing", lastActive: "2026-11-24", activeWeeks: ["2026-11-23"] },
  { firstName: "Cleopatra", city: "Awka", step: "Trial", revenueRank: 0, tasks: 1, monthTasks: 1, track: "Field sales", lastActive: "2026-11-26", activeWeeks: ["2026-11-23"] },
  { firstName: "Abdul-Ghaffur", city: "Kano", step: "Trial", revenueRank: 0, tasks: 1, monthTasks: 1, track: "Admin & VA", lastActive: "2026-11-25", activeWeeks: ["2026-11-23"] },
  { firstName: "Irene", step: "Trial", revenueRank: 0, tasks: 1, monthTasks: 1, track: "Video", lastActive: "2026-11-13", activeWeeks: ["2026-11-09"] },
  { firstName: "Christy", step: "Trial", revenueRank: 0, tasks: 1, monthTasks: 1, track: "Video", lastActive: "2026-11-11", activeWeeks: ["2026-11-09"] },
  { firstName: "Jennifer", step: "Trial", revenueRank: 0, tasks: 1, monthTasks: 1, track: "Video", lastActive: "2026-11-10", activeWeeks: ["2026-11-09"] },
];

/** Monthly top 3 (recognition only, no cash prize: Bill, 1 Dec 2026), added after each month closes. */
export const HALL_OF_FAME: { month: string; winners: string[] }[] = [
  { month: "Nov 2026", winners: ["Olisa", "Cleopatra", "Abdul-Ghaffur"] },
];

/* Daily and weekly challenges rotate automatically: see src/lib/challenges.ts. */

/**
 * Talent Ladder (Bill, 25-27 Nov 2026). Public copy shows earnings and weekly pay only;
 * the revenue condition and revenue ranking stay internal (Bill, 27 Nov 2026).
 */

/** Milestone rewards (Bill, 26 Nov 2026, final amounts). Milestone bonuses stack as talent climb. */
export const MILESTONES: { at: string; reward: string }[] = [
  { at: "10 tasks", reward: "N5,000 bonus" },
  { at: "25 tasks", reward: "N7,000 bonus + certificate of excellence" },
  { at: "50 tasks", reward: "N10,000 bonus + merch pack (T-shirt and more) + Contractor review" },
]

/**
 * Ladder steps with their rules and badge styles.
 */
export const LADDER: { step: LadderStep; unlock: string; pay: string; rule: string; className: string }[] = [
  { step: "Trial", unlock: "After your free entry task", pay: "Up to ₦5,000 a week", rule: "Start here: a free entry task, then small paid tasks, up to N5k a week in total, no contract. First paid task paid within 48 hours of approval", className: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40" },
  { step: "Contractor", unlock: "₦20,000 of approved work", pay: "₦5k–₦10k per task · up to ₦20,000 a week", rule: "Once your approved work hits N20k: a contract, N5k to N10k per task, up to N20k a week", className: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/40" },
  { step: "Pro", unlock: "₦200,000 earned", pay: "₦10k–₦25k per task · up to ₦50,000 a week", rule: "N200k earned: N10k to N25k per task, up to N50k a week", className: "bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/40" },
  { step: "Expert", unlock: "₦1,000,000 earned", pay: "₦25k–₦75k per task · up to ₦175,000 a week", rule: "N1M earned: N25k to N75k per task, up to N175k a week (about N700k a month)", className: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40" },
  { step: "Specialist", unlock: "₦3,000,000 earned", pay: "₦75k–₦200k+ per task · ₦300,000+ a week", rule: "N3M earned: N75k to N200k+ per task, N300k+ a week", className: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/40" },
];

export const ladderStyle = (step: LadderStep) => LADDER.find((l) => l.step === step)?.className ?? LADDER[0].className;

const stepOrder = (s: LadderStep) => LADDER.findIndex((l) => l.step === s);

/** Ranked like the Finance leaderboard (internal rule: revenue band first, then ladder step, tasks, recency). Not shown publicly. */
export const rankedLeaderboard = (entries: LeaderboardEntry[] = LEADERBOARD) =>
  [...entries].sort(
    (a, b) =>
      b.revenueRank - a.revenueRank ||
      stepOrder(b.step) - stepOrder(a.step) ||
      b.tasks - a.tasks ||
      b.lastActive.localeCompare(a.lastActive),
  );
