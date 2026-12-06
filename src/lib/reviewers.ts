// Reviewers (Bill, 6 Dec 2026): shared rules for the trial, the spot check and the listings.
import { TASK_FAMILIES } from "@/lib/task-bank";

/** One Reviewer listing per task family (slugs match migration 20261206120000). */
export const REVIEWER_ROLES: Record<(typeof TASK_FAMILIES)[number], string> = {
  "Developers & testers": "reviewer-development-testing",
  "Design & video": "reviewer-design-video",
  "Sales & field": "reviewer-sales-field",
  "Admin & VA": "reviewer-admin-va",
  "Writing & social": "reviewer-writing-social",
  "Community & moderation": "reviewer-community-moderation",
};
export const familyForReviewerRole = (slug: string) =>
  (Object.entries(REVIEWER_ROLES).find(([, s]) => s === slug)?.[0] as
    string | undefined) ?? null;

export const TRIAL_SIZE = 5;
export const REVIEW_PAY_NGN = 100; // internal only, never on a listing
export const SPOT_CHECK_EVERY = 10;

export type TrialAnswer = { ours: number; theirs: number };

/**
 * A trial passes when the candidate is at least as strict as our bar: never above our grade, about
 * 1 to 3.5 points below on average (our 5/10 should get about 3, our 6-7 about 5), and never wildly
 * harsh on any one item. Our grades are never shown to the candidate.
 */
export function scoreTrial(answers: TrialAnswer[]): {
  passed: boolean;
  avgGap: number;
  reason: string;
} {
  if (answers.length < TRIAL_SIZE)
    return { passed: false, avgGap: 0, reason: "incomplete" };
  const gaps = answers.map((a) => a.ours - a.theirs);
  const avgGap = gaps.reduce((s, g) => s + g, 0) / gaps.length;
  if (gaps.some((g) => g < 0))
    return {
      passed: false,
      avgGap,
      reason: "more lenient than our bar on at least one item",
    };
  if (gaps.some((g) => g > 5))
    return {
      passed: false,
      avgGap,
      reason: "far too harsh on at least one item",
    };
  if (avgGap < 1)
    return { passed: false, avgGap, reason: "not strict enough on average" };
  if (avgGap > 3.5)
    return { passed: false, avgGap, reason: "too harsh on average" };
  return { passed: true, avgGap, reason: "as strict as our bar" };
}

/** Spot check: grades 3 or more points apart count as drift. Two drifts in a reviewer's last 10 checks pause them. */
export const SPOT_DRIFT = 3;
export const isDrift = (first: number, second: number) =>
  Math.abs(first - second) >= SPOT_DRIFT;
export const shouldPause = (recentDrifts: number) => recentDrifts >= 2;

/** A grade from 0 to 10 in half steps. */
export const validGrade = (g: unknown): g is number =>
  typeof g === "number" &&
  Number.isFinite(g) &&
  g >= 0 &&
  g <= 10 &&
  Math.round(g * 2) === g * 2;
