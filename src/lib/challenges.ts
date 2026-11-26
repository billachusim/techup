/**
 * Daily and weekly challenges on the Talent leaderboard (Bill, 26 Nov 2026).
 * They rotate automatically by date, so nobody has to post them. HR judges each one
 * from the order tasks are approved in the Finance Master (approval time), which
 * talent cannot see or control, and logs winners in CHALLENGE_WINNERS.
 *
 * Random draws are cheat-proof: the winning position is worked out from the date
 * only AFTER the day's approved tasks are counted, with the public formula below,
 * so nobody can know in advance which task will win.
 */
export type Challenge = {
  id: string;
  kind: "daily" | "weekly";
  title: string;
  rule: string;
  prize: string;
  /** ISO date the challenge runs on (daily) or the Monday of its week (weekly). */
  date: string;
};

export const DAILY_PRIZE = "N500 bonus";
export const WEEKLY_PRIZE = "N2,000 bonus";

const DAILY_TEMPLATES: Omit<Challenge, "id" | "kind" | "prize" | "date">[] = [
  { title: "First task of the day", rule: "The first task HR approves today wins." },
  { title: "Number 5 wins", rule: "The 5th task HR approves today wins." },
  { title: "Lucky draw", rule: "One approved task from today is picked at random with the public draw formula." },
  { title: "Number 10 wins", rule: "The 10th task HR approves today wins. If fewer than 10, the last one approved wins." },
  { title: "Priority task day", rule: "Every approved Priority task today enters a draw. One random winner." },
  { title: "Share day", rule: "Share your rank, badge or earnings card on WhatsApp status and send HR a screenshot today. One random winner." },
  { title: "Recruiter day", rule: "Every real talent signup today that names you in \"Who invited you?\" is one entry in a draw. One random winner." },
];

const WEEKLY_TEMPLATES: Omit<Challenge, "id" | "kind" | "prize" | "date">[] = [
  { title: "Most businesses logged this week", rule: "Log businesses with a name, phone number and one proof. Most approved logs by Sunday wins." },
  { title: "Most tasks approved this week", rule: "Most approved tasks from Monday to Sunday wins. Ties go to whoever reached the number first." },
  { title: "Top recruiter this week", rule: "Most real talent signups naming you in \"Who invited you?\" this week wins." },
];

/** Days since 1 Jan 1970 (UTC) for an ISO date. */
const dayNumber = (iso: string) => Math.floor(Date.parse(`${iso}T00:00:00Z`) / 86_400_000);

/** Lagos date (UTC+1) as ISO yyyy-mm-dd. */
export function lagosDate(now = new Date()): string {
  return new Date(now.getTime() + 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function mondayOf(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

export function dailyChallenge(iso: string): Challenge {
  const t = DAILY_TEMPLATES[((dayNumber(iso) % DAILY_TEMPLATES.length) + DAILY_TEMPLATES.length) % DAILY_TEMPLATES.length];
  return { ...t, id: `daily:${iso}`, kind: "daily", prize: DAILY_PRIZE, date: iso };
}

export function weeklyChallenge(iso: string): Challenge {
  const monday = mondayOf(iso);
  // Week of 23 Nov 2026 (the first challenge, already announced) is template 0.
  const week = Math.floor((dayNumber(monday) - dayNumber("2026-11-23")) / 7);
  const t = WEEKLY_TEMPLATES[((week % WEEKLY_TEMPLATES.length) + WEEKLY_TEMPLATES.length) % WEEKLY_TEMPLATES.length];
  return { ...t, id: `weekly:${monday}`, kind: "weekly", prize: WEEKLY_PRIZE, date: monday };
}

/**
 * Public draw formula: FNV-1a hash of the date text (e.g. "2026-11-26"), modulo the
 * number of entries, plus 1. Entries are numbered in the order HR approved them.
 */
export function drawPosition(iso: string, entries: number): number {
  if (entries < 1) return 0;
  let h = 0x811c9dc5;
  for (const ch of iso) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return (h % entries) + 1;
}

/** Winners HR has confirmed (first names only), newest first. Filled in by the weekly data refresh. */
export const CHALLENGE_WINNERS: { challengeId: string; title: string; winner: string }[] = [];
