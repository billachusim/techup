import type { Job } from "@/lib/jobs";

/** Homepage "Open roles" curation: top-paying tech roles only (pure, tested). */
const TECH = /\b(ai|ml|machine learning|data|developer|engineer|software|full[- ]?stack|front[- ]?end|back[- ]?end|web|cyber|security|cloud|devops|python|react|qa|testing|automation|analyst|lead tutor|tutor|llm|coding|programmer)\b/i;
const NON_TECH = /\b(personal assistant|intern|internship|receptionist|cleaner|driver|secretary|field rep)\b/i;

export const isTopTechTitle = (title: string) => TECH.test(title) && !NON_TECH.test(title);

type RoleLike = { title: string; category?: string | null; pay_text?: string | null; budget_min?: number | null; budget_max?: number | null; budget_currency?: string; is_featured?: boolean | null };

const NGN_PER_USD = 1400;
const toUsd = (n: number, cur?: string | null) => (cur === "NGN" ? n / NGN_PER_USD : n);

export function pickMarketplaceRoles<T extends RoleLike>(roles: T[], n = 3): T[] {
  const hasPay = (r: T) => Boolean(r.pay_text?.trim() || r.budget_min || r.budget_max);
  return roles
    .filter((r) => hasPay(r) && isTopTechTitle(`${r.title} ${r.category ?? ""}`))
    .sort((a, b) => Number(Boolean(b.is_featured)) - Number(Boolean(a.is_featured)) ||
      toUsd(b.budget_max ?? b.budget_min ?? 0, b.budget_currency) - toUsd(a.budget_max ?? a.budget_min ?? 0, a.budget_currency))
    .slice(0, n);
}

export function pickGlobalJobs(jobs: Job[], n = 3): Job[] {
  const top = (j: Job) => toUsd(j.salary_max ?? j.salary_min ?? 0, j.salary_currency);
  return jobs
    .filter((j) => j.is_remote && (j.salary_min || j.salary_max) && isTopTechTitle(j.title))
    .sort((a, b) => top(b) - top(a))
    .slice(0, n);
}
