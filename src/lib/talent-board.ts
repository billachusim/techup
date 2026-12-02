import { isPeoplePayRow, payeeLabel } from "@/lib/talent-payouts";
import { getServiceCategory } from "@/data/services";
import { matchesTalentWork, TALENT_WORK_BY_SLUG, TALENT_WORK_LABELS } from "@/lib/talent-work-matching";
import type { EntryTaskRow } from "@/lib/task-bank";

export const TALENT_LEVELS = ["Trial", "Contractor", "Pro", "Expert", "Specialist"] as const;
export type TalentLevel = (typeof TALENT_LEVELS)[number];
export type TalentPayment = { firstName: string; taskType: string; amount: number; payoutDate: string; taskCount: number; additionalTaskTypes: number; hasRevenue: boolean; level?: TalentLevel };
export type WorkType = "google" | "leads" | "business" | "sales" | "social" | "video" | "testing" | "design" | "web" | "data" | "security" | "automation" | "writing" | "admin" | "referral" | "client" | "task";
export type WorkContext = { slug?: string; name?: string; category?: string; keywords?: string[] };
export type WorkActivity = { workType: WorkType; rows: TalentPayment[]; peoplePaid: number; totalEarned: number; workingNow: number | null; activeTasks: number | null };
export type TalentBoardData = {
  approvedThisWeek: number | null; starterTasks: EntryTaskRow[];
  /** Every talent account ever created (founder, 2 Dec 2026: totals only in the proof boxes). */
  totalTalents: number | null;
  /** Businesses we have done real work for, own brands included. */
  businessesSupported: number | null;
  rows: TalentPayment[]; latestRows: TalentPayment[]; recentRows: TalentPayment[];
  weeklyTotal: number; cycleTotal: number; cycleFriday: string; allTimeTotal: number; allTimePeople: number; allTimeTasks: number; lastUpdated: string | null; today: string;
  activity: WorkActivity[]; peoplePaid: number; totalEarned: number; workingNow: number | null; activeTasks: number | null;
  filterTypes: Record<string, WorkType | null>;
  filteredActivity: Record<string, WorkActivity & { matchedRows: number }>;
  familyActivity: Record<string, WorkActivity & { matchedRows: number }>;
};
export type BoardSourceRow = {
  payee: string | null; category: string | null; task: string; amount: number;
  payout_date: string | null; status: string; currency: string;
  /** Private identity used for distinct-person counts; never part of a public row. */
  talent_profile_id?: string | null;
  ladder_level?: string | null;
};
export type ActiveClaim = { talent_profile_id: string; task_title: string; status: string; family?: string; claimed_at?: string | null; task_id?: string | null };

export function syncedTalentLevel(value: string | null | undefined): TalentLevel | null {
  return TALENT_LEVELS.find((level) => level.toLowerCase() === (value ?? "").trim().toLowerCase()) ?? null;
}

export function talentLevelLabel(level: TalentLevel): string {
  return `${level === "Contractor" ? "Contract" : level} talent`;
}

export function talentStripText(row: TalentPayment): string {
  const name = `${row.firstName}${row.level ? `, ${talentLevelLabel(row.level)},` : ""}`;
  if (row.taskCount > 1) return `${name} just earned ${talentNaira(row.amount)} for ${row.taskCount} tasks (${row.taskType}${row.additionalTaskTypes ? ` +${row.additionalTaskTypes} more` : ""})`;
  const activity = row.taskType.toLowerCase();
  const article = ["App testing", "Business sign-ups", "Sales", "Client work", "Website work", "Data work", "Writing", "Automation"].includes(row.taskType) ? "" : /^[aeiou]/i.test(activity) ? "an " : "a ";
  return `${name} just earned ${talentNaira(row.amount)} for ${article}${activity}`;
}

/** Never publish a contact value masquerading as a payee name. */
export function talentFirstName(payee: string | null | undefined): string {
  const label = payeeLabel(payee);
  const realWord = (w: string) => /^[\p{L}][\p{L}'’-]*$/u.test(w) && [...w].length > 1;
  // Skip initials ("O.B", "A.", single letters); use the next real word, else a bracketed nickname.
  const outside = label.split(/\s+/).filter(Boolean);
  const inside = [...(payee ?? "").split("/")[0].matchAll(/\(([^)]*)\)/g)].flatMap((m) => (m[1] ?? "").split(/[\s,]+/));
  const first = outside.find(realWord) ?? inside.find((w) => realWord(w) && !/^(?:trial|contract(?:or)?|pro|expert|specialist|design|writing|video|talent)$/i.test(w));
  if (!first) return "Talent";
  return first.charAt(0).toLocaleUpperCase("en-NG") + first.slice(1).toLocaleLowerCase("en-NG");
}

export function isRevenueTask(category: string | null | undefined, task: string): boolean {
  return /commission|business\s*(?:track|sign[\s-]?ups?)|service\s*orders?|sales?|client\s*work/i.test(`${category ?? ""} ${task}`);
}

export function friendlyTaskType(category: string | null | undefined, task: string): string {
  const text = `${category ?? ""} ${task}`.toLowerCase();
  if (/commission/.test(text)) return "Commission";
  if (/service\s*orders?/.test(text)) return "Service order";
  if (/client\s*work/.test(text)) return "Client work";
  const labels: Record<WorkType, string> = {
    google: "Google listings", leads: "Lead list", business: "Business sign-ups", sales: "Sales", social: "Social post",
    video: "Video", testing: "App testing", design: "Design", web: "Website work", data: "Data work",
    security: "Security check", automation: "Automation", writing: "Writing", admin: "Support task",
    referral: "Referral", client: "Client work", task: "Task",
  };
  return labels[workTypeFor(category, task)];
}

function classifyWorkText(raw: string): WorkType {
  const text = raw.toLowerCase().replace(/[-_]/g, " ");
  if (/cyber|security|phishing|pen\s*test|penetration|vulnerability/.test(text)) return "security";
  if (/business\s*(?:track|sign\s*ups?)|sign\s*ups?|onboard.*business/.test(text)) return "business";
  if (/commission|\bsales?\b|door to door|field rep|market survey|mystery shop/.test(text)) return "sales";
  if (/lead\s*(?:list|generation|research)|\bleads?\b/.test(text)) return "leads";
  if (/app\s*test|testing|tester|\bqa\b|usability|regression|bug report|user feedback|service check/.test(text)) return "testing";
  if (/video|reels?|tiktok/.test(text)) return "video";
  if (/design|logo|graphic|photo/.test(text)) return "design";
  if (/social|flyer|post|engagement crew|community|moderation|influencer/.test(text)) return "social";
  if (/spreadsheet|data entry|data clean|\bexcel\b|data analytics/.test(text)) return "data";
  if (/automation|chatbot|ai assistant|workflow/.test(text)) return "automation";
  if (/website|wordpress|landing page|developer|web development/.test(text)) return "web";
  if (/writing|article|\bseo\b|copywriting/.test(text)) return "writing";
  if (/support|virtual assist|admin|transcri|bookkeep|research|customer|inbox/.test(text)) return "admin";
  if (/referral|invite/.test(text)) return "referral";
  if (/service\s*orders?|client\s*work/.test(text)) return "client";
  return "task";
}

/** Fixed public buckets: neither private task text nor Finance categories leave the server. */
export function workTypeFor(category: string | null | undefined, task: string): WorkType {
  const c = category ?? "";
  // Explicit revenue categories retain their Finance meaning; otherwise the actual task wins.
  if (/commission|business\s*(?:track|sign[\s-]?ups?)/i.test(c)) return classifyWorkText(c);
  const specific = classifyWorkText(task);
  return specific === "task" ? classifyWorkText(c) : specific;
}

export function workTypeForPage(work?: WorkContext): WorkType | null {
  const rule = work?.slug ? TALENT_WORK_BY_SLUG[work.slug] : null;
  if (!rule) return null;
  const buckets: Record<string, WorkType> = { google: "google", leads: "leads", business: "business", sales: "sales", social: "social", video: "video", testing: "testing", design: "design", web: "web", data: "data", security: "security", automation: "automation", writing: "writing", research: "admin" };
  return buckets[rule] ?? "task";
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

export function nextLagosFriday(today: string): string {
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
  return offsetDay(today, (5 - weekday + 7) % 7 || 7);
}

/** One live claim row is one person's hold on one task; distinct tasks are counted, never named. */
function distinctActiveTasks(claims: ActiveClaim[]): number {
  return new Set(claims.map((c) => c.task_id?.trim() || c.task_title.trim().toLowerCase()).filter(Boolean)).size;
}

/** The only public wording for active work: "47 talents working on 15 tasks", plus an optional short suffix. */
export function talentWorkingLine(people: number | null, tasks: number | null, suffix?: string | null): string | null {
  if (people === null || tasks === null || people < 1 || tasks < 1) return null;
  const line = `${people} ${people === 1 ? "talent" : "talents"} working on ${tasks} ${tasks === 1 ? "task" : "tasks"}`;
  return suffix ? `${line} · ${suffix}` : line;
}

/** Human name for a filtered board's own work, from the page's real slug. */
export function workNameFromSlug(slug: string | undefined): string | null {
  if (slug?.startsWith("family:")) {
    const family = getServiceCategory(slug.slice("family:".length));
    if (family) return family.name;
  }
  const offerOrFamily = slug?.startsWith("family:") ? slug.slice("family:".length) : slug;
  const words = (offerOrFamily ?? "").split(/[-_\s]+/).filter(Boolean);
  if (!words.length) return null;
  const acronym = /^(?:seo|qa|ai|ui|ux|it|uk|us|pdf|api|crm|saas)$/i;
  const text = words.map((w, i) => (acronym.test(w) ? w.toUpperCase() : i === 0 ? w.charAt(0).toLocaleUpperCase("en-NG") + w.slice(1).toLocaleLowerCase("en-NG") : w.toLocaleLowerCase("en-NG"))).join(" ");
  return text || null;
}

/** Short public name for a work bucket; used when a page slug is too long for one line. */
export function workTypeLabel(workType: WorkType): string {
  const labels: Record<WorkType, string> = {
    google: "Google listings", leads: "lead lists", business: "business sign-ups", sales: "sales", social: "social posts",
    video: "videos", testing: "app testing", design: "design work", web: "website work",
    data: "data work", security: "security checks", automation: "automation", writing: "writing",
    admin: "support tasks", referral: "referrals", client: "client work", task: "tasks",
  };
  return labels[workType];
}

/** Shortest work name that keeps the active-work line on one short line; null means no name. */
export function talentWorkingSuffix(people: number | null, tasks: number | null, candidates: (string | null | undefined)[], maxLength = 52): string | null {
  for (const candidate of candidates) {
    const line = talentWorkingLine(people, tasks, candidate ?? null);
    if (line && line.length <= maxLength) return candidate ?? null;
  }
  return null;
}

function personKey(row: BoardSourceRow): string {
  return row.talent_profile_id || payeeLabel(row.payee).trim().toLocaleLowerCase("en-NG");
}

/** Every source row is a real task. Group privately before any display limit. */
export function groupPayoutRows(rows: BoardSourceRow[], sort: "revenue" | "newest" = "revenue", taskLabel: (row: BoardSourceRow) => string = (row) => friendlyTaskType(row.category, row.task)): TalentPayment[] {
  const people = new Map<string, BoardSourceRow[]>();
  for (const row of rows) {
    const key = personKey(row);
    const group = people.get(key);
    if (group) group.push(row);
    else people.set(key, [row]);
  }
  const payments: TalentPayment[] = [];
  for (const group of people.values()) {
    const newest = [...group].sort((a, b) => (b.payout_date ?? "").localeCompare(a.payout_date ?? ""));
    const first = newest[0];
    if (!first?.payout_date) continue;
    const types = new Map<string, { count: number; newest: string; revenue: boolean }>();
    for (const row of newest) {
      const label = taskLabel(row);
      const type = types.get(label);
      if (type) type.count += 1;
      else types.set(label, { count: 1, newest: row.payout_date ?? "", revenue: isRevenueTask(row.category, row.task) });
    }
    const top = [...types].sort((a, b) => b[1].count - a[1].count || Number(b[1].revenue) - Number(a[1].revenue) || b[1].newest.localeCompare(a[1].newest) || a[0].localeCompare(b[0]))[0];
    if (!top) continue;
    const level = newest.map((r) => syncedTalentLevel(r.ladder_level)).find((value) => value !== null);
    payments.push({
      firstName: talentFirstName(first.payee), taskType: top[0],
      amount: group.reduce((sum, row) => sum + Number(row.amount), 0),
      taskCount: group.length, additionalTaskTypes: types.size - 1,
      payoutDate: first.payout_date, hasRevenue: group.some((r) => isRevenueTask(r.category, r.task)),
      ...(level ? { level } : {}),
    });
  }
  return payments.sort((a, b) => (sort === "revenue" ? Number(b.hasRevenue) - Number(a.hasRevenue) : 0) || b.payoutDate.localeCompare(a.payoutDate));
}

export function buildTalentBoard(source: BoardSourceRow[], today: string, lastUpdated: string | null, claims: ActiveClaim[] | null = null, filters: WorkContext[] = []): TalentBoardData {
  const { start, end } = lagosWeek(today);
  const eligible = source.filter((r) => (r.status === "approved" || r.status === "paid")
    && r.currency === "NGN" && Number.isFinite(Number(r.amount)) && Number(r.amount) >= 0
    && isPeoplePayRow(r.category, r.payee));
  const monthly = eligible.filter((r) => r.payout_date && r.payout_date >= offsetDay(today, -29) && r.payout_date <= today);
  const recent = monthly.filter((r) => r.payout_date && r.payout_date >= offsetDay(today, -13));
  const unfinished = claims?.filter((c) => c.status === "claimed" || c.status === "submitted") ?? null;
  const datedClaims = unfinished?.every((c) => c.claimed_at && Number.isFinite(Date.parse(c.claimed_at)));
  const active = unfinished && datedClaims ? unfinished.filter((c) => {
    const day = lagosDay(new Date(c.claimed_at ?? ""));
    return day >= offsetDay(today, -13) && day <= today && Boolean(c.talent_profile_id);
  }) : null;
  const claimType = (c: ActiveClaim) => {
    const specific = workTypeFor(null, c.task_title);
    return specific === "task" ? workTypeFor(c.family, "") : specific;
  };
  const buckets = new Set<WorkType>(monthly.map((r) => workTypeFor(r.category, r.task)));
  for (const c of active ?? []) buckets.add(claimType(c));
  const activity = [...buckets].map((workType): WorkActivity => {
    const mine = monthly.filter((r) => workTypeFor(r.category, r.task) === workType);
    const workers = active?.filter((c) => claimType(c) === workType);
    return {
      workType, rows: groupPayoutRows(mine).slice(0, 5),
      peoplePaid: new Set(mine.map(personKey)).size,
      totalEarned: mine.reduce((sum, r) => sum + Number(r.amount), 0),
      workingNow: workers ? new Set(workers.map((c) => c.talent_profile_id)).size : null,
      activeTasks: workers ? distinctActiveTasks(workers) : null,
    };
  });
  const filteredActivity = Object.fromEntries(Object.keys(TALENT_WORK_BY_SLUG).map((slug) => {
    const mine = monthly.filter((r) => matchesTalentWork(slug, r.category, r.task));
    const workers = active?.filter((c) => matchesTalentWork(slug, c.family, c.task_title));
    const rule = TALENT_WORK_BY_SLUG[slug];
    return [slug, {
      workType: workTypeForPage({ slug }) ?? "task", rows: groupPayoutRows(mine, "revenue", (row) => rule ? TALENT_WORK_LABELS[rule] : friendlyTaskType(row.category, row.task)).slice(0, 5), matchedRows: mine.length,
      peoplePaid: new Set(mine.map(personKey)).size, totalEarned: mine.reduce((sum, r) => sum + Number(r.amount), 0),
      workingNow: workers ? new Set(workers.map((c) => c.talent_profile_id)).size : null,
      activeTasks: workers ? distinctActiveTasks(workers) : null,
    }];
  }));
  const familyOffers = new Map<string, string[]>();
  for (const offer of filters) {
    if (!offer.slug || !offer.category) continue;
    const slugs = familyOffers.get(offer.category) ?? [];
    if (!slugs.includes(offer.slug)) slugs.push(offer.slug);
    familyOffers.set(offer.category, slugs);
  }
  // A family is the strict union of its offers. Filter source rows once so shared
  // work types never duplicate a payout, a person, a task or a naira in the totals.
  const familyActivity = Object.fromEntries([...familyOffers].map(([family, slugs]) => {
    const matchingSlug = (category: string | null | undefined, task: string) => slugs.find((slug) => matchesTalentWork(slug, category, task));
    const mine = monthly.filter((r) => Boolean(matchingSlug(r.category, r.task)));
    const workers = active?.filter((c) => Boolean(matchingSlug(c.family, c.task_title)));
    return [family, {
      workType: "task" as WorkType,
      rows: groupPayoutRows(mine, "revenue", (row) => {
        const rule = matchingSlug(row.category, row.task);
        return rule ? TALENT_WORK_LABELS[TALENT_WORK_BY_SLUG[rule]] : friendlyTaskType(row.category, row.task);
      }).slice(0, 5),
      matchedRows: mine.length,
      peoplePaid: new Set(mine.map(personKey)).size,
      totalEarned: mine.reduce((sum, r) => sum + Number(r.amount), 0),
      workingNow: workers ? new Set(workers.map((c) => c.talent_profile_id)).size : null,
      activeTasks: workers ? distinctActiveTasks(workers) : null,
    }];
  }));
  return {
    approvedThisWeek: null, starterTasks: [], totalTalents: null, businessesSupported: null,
    today, lastUpdated,
    cycleTotal: eligible.filter((r) => r.status === "approved").reduce((sum, r) => sum + Number(r.amount), 0),
    cycleFriday: nextLagosFriday(today),
    allTimeTotal: eligible.reduce((sum, r) => sum + Number(r.amount), 0),
    // Each approved or paid payout row is one task (founder, 2 Dec 2026: totals only on the homepage).
    allTimeTasks: eligible.length,
    allTimePeople: new Set(eligible.map((r) => `${talentFirstName(r.payee)}|${payeeLabel(r.payee).trim().toLocaleLowerCase("en-NG")}`)).size,
    filterTypes: Object.fromEntries(filters.flatMap((work) => work.slug ? [[work.slug, workTypeForPage(work)]] : [])),
    activity, filteredActivity, familyActivity,
    peoplePaid: new Set(monthly.map(personKey)).size,
    totalEarned: monthly.reduce((sum, r) => sum + Number(r.amount), 0),
    workingNow: active ? new Set(active.map((c) => c.talent_profile_id)).size : null,
    activeTasks: active ? distinctActiveTasks(active) : null,
    latestRows: groupPayoutRows(recent, "newest").slice(0, 8),
    recentRows: groupPayoutRows(monthly, "newest").slice(0, 30),
    weeklyTotal: eligible.filter((r) => r.status === "paid" && r.payout_date && r.payout_date >= start && r.payout_date <= end)
      .reduce((sum, r) => sum + Number(r.amount), 0),
    rows: groupPayoutRows(recent).slice(0, 30),
  };
}

export function selectWorkActivity(data: TalentBoardData, work?: WorkContext | string) {
  if (typeof work === "string" && work.startsWith("family:")) {
    const match = data.familyActivity[work.slice("family:".length)];
    if (match) return { ...match, matched: match.matchedRows > 0 };
    return { matched: false, workType: null, rows: [], matchedRows: 0, peoplePaid: 0, totalEarned: 0, workingNow: null, activeTasks: null };
  }
  const slug = typeof work === "string" ? work : work?.slug;
  const workType = workTypeForPage(slug ? { slug } : undefined);
  const match = slug ? data.filteredActivity[slug] : null;
  if (match) return { ...match, matched: match.matchedRows > 0 };
  if (work) return { matched: false, workType, rows: [], matchedRows: 0, peoplePaid: 0, totalEarned: 0, workingNow: null, activeTasks: null };
  return {
    matched: true, workType, rows: (data.latestRows.length ? data.latestRows : data.recentRows).slice(0, 5), matchedRows: 0,
    peoplePaid: data.peoplePaid, totalEarned: data.totalEarned, workingNow: data.workingNow, activeTasks: data.activeTasks,
  };
}

export const talentNaira = (amount: number) => `₦${amount.toLocaleString("en-NG", { maximumFractionDigits: 2 })}`;