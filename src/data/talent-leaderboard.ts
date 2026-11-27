/**
 * Public Talent leaderboard (Bill, 26 Nov 2026), shown on /talent/leaderboard.
 *
 * Source of truth is the Finance Master "Tasker leaderboard" tab, NOT the
 * website database (Lovable doesn't hold payment data). The SEO desk refreshes
 * this file every Wednesday after payment verification.
 * Privacy: first names and city only. Never add surnames, phone numbers or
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

/** Headline proof numbers for the month (all talent, staff included). */
export const LEADERBOARD_STATS = {
  month: "Nov 2026",
  talentsPaid: 12,
  tasksCompleted: 39,
  totalPaidNGN: 225_400,
};

export const LEADERBOARD: LeaderboardEntry[] = [
  { firstName: "Olisa", city: "Nnewi", step: "Trial", revenueRank: 0, tasks: 26, monthTasks: 26, track: "Field sales", lastActive: "2026-11-16", activeWeeks: ["2026-11-02", "2026-11-09", "2026-11-16"] },
  { firstName: "Josiah", step: "Trial", revenueRank: 0, tasks: 2, monthTasks: 2, track: "Testing", lastActive: "2026-11-24", activeWeeks: ["2026-11-23"] },
  { firstName: "Emmanuel", city: "Lagos", step: "Trial", revenueRank: 0, tasks: 2, monthTasks: 2, track: "Video", lastActive: "2026-11-18", activeWeeks: ["2026-11-09", "2026-11-16"] },
  { firstName: "Cleopatra", city: "Awka", step: "Trial", revenueRank: 0, tasks: 1, monthTasks: 1, track: "Field sales", lastActive: "2026-11-26", activeWeeks: ["2026-11-23"] },
  { firstName: "Abdul-Ghaffur", city: "Kano", step: "Trial", revenueRank: 0, tasks: 1, monthTasks: 1, track: "Admin & VA", lastActive: "2026-11-25", activeWeeks: ["2026-11-23"] },
  { firstName: "Cynthia", step: "Trial", revenueRank: 0, tasks: 1, monthTasks: 1, track: "Other", lastActive: "2026-11-26", activeWeeks: ["2026-11-23"] },
  { firstName: "Zainab", step: "Trial", revenueRank: 0, tasks: 1, monthTasks: 1, track: "Testing", lastActive: "2026-11-23", activeWeeks: ["2026-11-23"] },
  { firstName: "Kiama", step: "Trial", revenueRank: 0, tasks: 1, monthTasks: 1, track: "Testing", lastActive: "2026-11-24", activeWeeks: ["2026-11-23"] },
  { firstName: "Irene", step: "Trial", revenueRank: 0, tasks: 1, monthTasks: 1, track: "Video", lastActive: "2026-11-13", activeWeeks: ["2026-11-09"] },
  { firstName: "Christy", step: "Trial", revenueRank: 0, tasks: 1, monthTasks: 1, track: "Video", lastActive: "2026-11-11", activeWeeks: ["2026-11-09"] },
  { firstName: "Jennifer", step: "Trial", revenueRank: 0, tasks: 1, monthTasks: 1, track: "Video", lastActive: "2026-11-10", activeWeeks: ["2026-11-09"] },
];

/** Monthly winners (top 3 by the ranking rule), added after each month closes. */
export const HALL_OF_FAME: { month: string; winners: string[] }[] = [];

/* Daily and weekly challenges rotate automatically: see src/lib/challenges.ts. */

/**
 * Talent Ladder (Bill, 25-26 Nov 2026). A step needs BOTH total paid to the
 * talent AND revenue they brought in. All thresholds confirmed by Bill.
 */

/** Milestone rewards (Bill, 26 Nov 2026, final amounts). Milestone bonuses stack as talent climb. */
export const MILESTONES: { at: string; reward: string }[] = [
  { at: "10 tasks", reward: "N5,000 bonus" },
  { at: "25 tasks", reward: "N7,000 bonus + certificate of excellence" },
  { at: "50 tasks", reward: "N10,000 bonus + merch pack (T-shirt and more) + Contractor review" },
  { at: "Top 3 each month", reward: "N10,000 / N7,000 / N5,000 bonus" },
  { at: "December", reward: "N1,500 bonus on every approved task" },
]

/**
 * Ladder steps with their rules and badge styles.
 */
export const LADDER: { step: LadderStep; rule: string; className: string }[] = [
  { step: "Trial", rule: "Start here: a free entry task, then small paid tasks, up to N5k a week in total, no contract", className: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40" },
  { step: "Contractor", rule: "After about a month and N20k earned (plus N10k revenue brought in): a contract, N5k to N10k per task, up to N20k a week", className: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/40" },
  { step: "Pro", rule: "N200k earned + N100k revenue brought in", className: "bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/40" },
  { step: "Expert", rule: "N1M earned + N500k revenue brought in", className: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40" },
  { step: "Specialist", rule: "N3M earned + N2M revenue brought in", className: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/40" },
];

export const ladderStyle = (step: LadderStep) => LADDER.find((l) => l.step === step)?.className ?? LADDER[0].className;

const stepOrder = (s: LadderStep) => LADDER.findIndex((l) => l.step === s);

/** Ranked like the Finance leaderboard: revenue brought in first, then delivery (tasks), then most recent. */
export const rankedLeaderboard = (entries: LeaderboardEntry[] = LEADERBOARD) =>
  [...entries].sort(
    (a, b) =>
      b.revenueRank - a.revenueRank ||
      stepOrder(b.step) - stepOrder(a.step) ||
      b.tasks - a.tasks ||
      b.lastActive.localeCompare(a.lastActive),
  );
