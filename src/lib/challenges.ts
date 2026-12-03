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

export const DAILY_PRIZE = "N1,500 bonus";
export const WEEKLY_PRIZE = "N5,000 bonus";

/**
 * Bill, 26 Nov 2026: engagement and publicity challenges come first (anything that brings
 * Nigerians to the website, the brand or a personal brand), revenue challenges from
 * Priority tasks second. 4 engagement days and 3 revenue days a week (Bill, 26 Nov 15:10).
 */
export const CHALLENGES_NOTE =
  "Engagement days count approved WhatsApp statuses, social posts, videos and shares about Tech Faculty. Revenue days count business logs, sales, paid orders and enrolments.";

type Template = Omit<Challenge, "id" | "kind" | "prize" | "date"> & { focus: "engagement" | "revenue" };

/** Monday to Sunday. Engagement first: 4 engagement days, 3 revenue days. */
const DAILY_BY_WEEKDAY: Template[] = [
  { focus: "engagement", title: "Status day", rule: "Post a Tech Faculty card or flyer on your WhatsApp status and send HR a screenshot. Every approved status is one entry in a draw." },
  { focus: "engagement", title: "Social post day", rule: "Post about Tech Faculty on Facebook, TikTok, X, Instagram or LinkedIn with a techfaculty.ng link. Every approved post is one entry in a draw." },
  { focus: "revenue", title: "First sale of the day", rule: "The first person whose customer pays today (any service, product or enrolment) wins." },
  { focus: "engagement", title: "Video day", rule: "Make a short video about Tech Faculty on TikTok or YouTube Shorts. The 5th approved video wins (fewer than 5: the last one)." },
  { focus: "revenue", title: "Closer day", rule: "Every paid order or enrolment you bring in today is one entry in a draw. One random winner." },
  { focus: "revenue", title: "Business track day", rule: "Every 10 approved business logs today is one entry in a draw. One random winner." },
  { focus: "engagement", title: "Share and invite day", rule: "Share a techfaculty.ng page in 3 WhatsApp groups (send HR the screenshots) or bring real talent signups that name you in \"Who invited you?\". Each approved share set or signup is one entry in a draw." },
];

const WEEKLY_ENGAGEMENT: Template[] = [
  { focus: "engagement", title: "Most approved posts and statuses this week", rule: "Most approved WhatsApp statuses, social posts and videos about Tech Faculty, Monday to Sunday, wins." },
  { focus: "engagement", title: "Top inviter this week", rule: "Most real talent signups naming you in \"Who invited you?\" this week wins." },
];
const WEEKLY_REVENUE: Template[] = [
  { focus: "revenue", title: "Most businesses logged this week", rule: "Log businesses with a name, phone number and one proof. Most approved logs by Sunday wins." },
  { focus: "revenue", title: "Most revenue brought in this week", rule: "Most money actually received from customers you brought in, Monday to Sunday, wins." },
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

const pick = <T,>(list: T[], n: number) => list[((n % list.length) + list.length) % list.length];

export function dailyChallenge(iso: string): Challenge & { focus: Template["focus"] } {
  const weekday = (new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7; // Monday = 0
  const t = DAILY_BY_WEEKDAY[weekday];
  return { ...t, id: `daily:${iso}`, kind: "daily", prize: DAILY_PRIZE, date: iso };
}

export function weeklyChallenge(iso: string): Challenge & { focus: Template["focus"] } {
  const monday = mondayOf(iso);
  // Week of 23 Nov 2026 (already announced: most businesses logged) is week 0. Weeks alternate revenue / engagement.
  const week = Math.floor((dayNumber(monday) - dayNumber("2026-11-23")) / 7);
  const t = week % 2 === 0 ? pick(WEEKLY_REVENUE, week / 2) : pick(WEEKLY_ENGAGEMENT, (week - 1) / 2);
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
export const CHALLENGE_WINNERS: { challengeId: string; title: string; winner: string }[] = [
  { challengeId: "daily:2026-12-01", title: "Social post day", winner: "Barakah" },
  { challengeId: "daily:2026-11-30", title: "Status day", winner: "Humble" },
  { challengeId: "weekly:2026-11-23", title: "Most businesses logged", winner: "Vivian" },
];
