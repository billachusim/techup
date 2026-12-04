import type { LadderStep, LeaderboardEntry, Track } from "@/data/talent-leaderboard";

/** Monday (UTC, ISO date) of the week that contains `d`. */
export function weekStart(d: Date): string {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = (x.getUTCDay() + 6) % 7; // Monday = 0
  x.setUTCDate(x.getUTCDate() - day);
  return x.toISOString().slice(0, 10);
}

const addWeeks = (iso: string, n: number) => {
  const x = new Date(`${iso}T00:00:00Z`);
  x.setUTCDate(x.getUTCDate() + 7 * n);
  return x.toISOString().slice(0, 10);
};

/**
 * Weeks in a row with at least one approved task, counting back from this week
 * (or last week, so a streak isn't lost before this week's tasks are approved).
 */
export function weeklyStreak(activeWeeks: string[], now = new Date()): number {
  const set = new Set(activeWeeks);
  let cursor = weekStart(now);
  if (!set.has(cursor)) cursor = addWeeks(cursor, -1);
  let n = 0;
  while (set.has(cursor)) {
    n++;
    cursor = addWeeks(cursor, -1);
  }
  return n;
}

export type Badge = { id: string; label: string; emoji: string; hint: string };

export const BADGES: Badge[] = [
  { id: "first", label: "First task", emoji: "🚀", hint: "Delivered a first approved task" },
  { id: "t10", label: "10 tasks", emoji: "🔟", hint: "10 approved tasks" },
  { id: "t25", label: "25 tasks", emoji: "🏅", hint: "25 approved tasks" },
  { id: "t50", label: "50 tasks", emoji: "🏆", hint: "50 approved tasks" },
  { id: "streak4", label: "4-week streak", emoji: "🔥", hint: "Approved tasks 4 weeks in a row" },
  { id: "revenue", label: "Brought in sales", emoji: "💰", hint: "Brought in paying customers" },
  { id: "top3", label: "Top 3 this month", emoji: "👑", hint: "In the top 3 this month" },
];

export function badgesFor(e: LeaderboardEntry, opts: { streak: number; monthRank?: number }): Badge[] {
  const has = (id: string) => BADGES.find((b) => b.id === id)!;
  const out: Badge[] = [];
  if (e.tasks >= 1) out.push(has("first"));
  if (e.tasks >= 10) out.push(has("t10"));
  if (e.tasks >= 25) out.push(has("t25"));
  if (e.tasks >= 50) out.push(has("t50"));
  if (opts.streak >= 4) out.push(has("streak4"));
  if (e.revenueRank > 0) out.push(has("revenue"));
  if (opts.monthRank !== undefined && opts.monthRank < 3 && e.monthTasks > 0) out.push(has("top3"));
  return out;
}

const TASK_MILESTONES = [10, 25, 50];

/** The next task milestone and how many tasks are left to reach it (null after 50). */
export function nextMilestone(tasks: number): { at: number; left: number } | null {
  const at = TASK_MILESTONES.find((m) => tasks < m);
  return at ? { at, left: at - tasks } : null;
}

export type Board = "month" | "all";

/** Same rule as the Finance sheet: revenue band, ladder step (via the caller's sort), tasks, recency. */
export function filterBoard(
  ranked: LeaderboardEntry[],
  opts: { board: Board; city?: string; track?: Track | "" },
): LeaderboardEntry[] {
  let list = ranked;
  if (opts.city) list = list.filter((e) => (e.city ?? "") === opts.city);
  if (opts.track) list = list.filter((e) => e.track === opts.track);
  if (opts.board === "month") {
    list = list
      .filter((e) => e.monthTasks > 0)
      .sort((a, b) => b.revenueRank - a.revenueRank || b.monthTasks - a.monthTasks || b.lastActive.localeCompare(a.lastActive));
  }
  return list;
}

/** Finds a signed-in talent on the public board by first name (the board holds first names only). */
export function findMe(ranked: LeaderboardEntry[], fullName: string | null | undefined): { entry: LeaderboardEntry; rank: number } | null {
  const first = (fullName ?? "").trim().split(/\s+/)[0]?.toLowerCase();
  if (!first) return null;
  const i = ranked.findIndex((e) => e.firstName.toLowerCase() === first);
  return i >= 0 ? { entry: ranked[i], rank: i + 1 } : null;
}

/* ------------------------------------------------------------------ live board (4 Dec 2026) */

/** One row of public_leaderboard_live(): paid task pay rows from 1 Dec 2026 (Finance Payment requests), first name and city only. */
export type LiveLeaderboardRow = {
  first_name: string | null;
  city: string | null;
  step: string | null;
  family: string | null;
  tasks: number | null;
  month_tasks: number | null;
  last_active: string | null;
  active_weeks: string[] | null;
};

const STEPS: LadderStep[] = ["Trial", "Contractor", "Pro", "Expert", "Specialist"];

/** Task bank family -> leaderboard track. */
export function trackForFamily(family: string | null | undefined): Track {
  const f = (family ?? "").toLowerCase();
  if (f.includes("sales") || f.includes("field")) return "Field sales";
  if (f.includes("video") || f.includes("design")) return "Video";
  if (f.includes("test") || f.includes("develop")) return "Testing";
  if (f.includes("admin")) return "Admin & VA";
  if (f.includes("recruit")) return "Recruiting";
  if (f.includes("writing") || f.includes("social") || f.includes("community")) return "Posting";
  return "Other";
}

/** "Dec 2026" for a Lagos ISO date. */
export function monthLabel(isoDate: string): string {
  const [y, m] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
}

/**
 * November is the published baseline (hand-checked from Finance). From December the database adds
 * each person's approved paid tasks. Baseline "this month" counts belong to their own month only.
 */
export function mergeLiveBoard(
  baseline: LeaderboardEntry[],
  baselineMonth: string,
  rows: LiveLeaderboardRow[],
  currentMonth: string,
): LeaderboardEntry[] {
  const out = baseline.map((e) => ({ ...e, activeWeeks: [...e.activeWeeks], monthTasks: baselineMonth === currentMonth ? e.monthTasks : 0 }));
  for (const r of rows) {
    const first = (r.first_name ?? "").trim();
    const tasks = Number(r.tasks) || 0;
    if (!first || tasks <= 0) continue;
    const name = first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
    const city = r.city?.trim() || undefined;
    const step = STEPS.find((s) => s.toLowerCase() === (r.step ?? "").trim().toLowerCase()) ?? "Trial";
    const hit = out.find(
      (e) => e.firstName.toLowerCase() === name.toLowerCase() && (!e.city || !city || e.city.toLowerCase() === city.toLowerCase()),
    );
    const weeks = (r.active_weeks ?? []).map((w) => String(w).slice(0, 10));
    const last = r.last_active ? String(r.last_active).slice(0, 10) : "";
    if (hit) {
      hit.tasks += tasks;
      hit.monthTasks += Number(r.month_tasks) || 0;
      if (last > hit.lastActive) hit.lastActive = last;
      hit.activeWeeks = [...new Set([...hit.activeWeeks, ...weeks])].sort();
      if (STEPS.indexOf(step) > STEPS.indexOf(hit.step)) hit.step = step;
      hit.city ??= city;
    } else {
      out.push({
        firstName: name,
        city,
        step,
        revenueRank: 0,
        tasks,
        monthTasks: Number(r.month_tasks) || 0,
        track: trackForFamily(r.family),
        lastActive: last,
        activeWeeks: weeks.sort(),
      });
    }
  }
  return out;
}
