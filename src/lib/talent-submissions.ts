// Pure rules for talent work submissions (Bill, 5 Dec 2026). Every piece of work, from the
// website Tasks page or logged by a desk in TF Work, gets one SUB number from the database and
// goes through the same fraud chain in the Finance Master. Tested in tests/talent/submissions.test.ts.
import type { AiReview } from "@/lib/ai-work-review";

export type ItemKind = "url" | "file" | "phone" | "text";
export type SubmissionStatus =
  "in_review" | "needs_changes" | "approved" | "rejected" | "paid";

/**
 * Same key as the sheet's Evidence items column E, so a duplicate matches on both sides:
 * Drive/Docs ids -> "drive:<id>", phones -> last 10 digits, links -> lower case without
 * scheme/www/m., query, hash and trailing slashes, anything else -> "<kind>:<lower raw>".
 */
export function evidenceKey(kind: ItemKind, raw: string): string {
  const text = String(raw ?? "");
  const drive = text.match(/\/d\/([\w-]{20,})/);
  if (drive) return `drive:${drive[1]}`;
  if (kind === "phone") return text.replace(/\D/g, "").slice(-10);
  if (kind === "url")
    return text
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\/(www\.|m\.)?/, "")
      .replace(/([?#].*$)|(\/+$)/, "");
  return `${kind}:${text.trim().toLowerCase()}`;
}

/** Links a talent pasted: split on spaces/new lines, keep http(s) links, drop repeats. Max 10. */
export function cleanLinks(input: string[] | string): string[] {
  const parts = (Array.isArray(input) ? input : [input]).flatMap((s) =>
    String(s ?? "").split(/[\s,]+/),
  );
  const out: string[] = [];
  for (const p of parts) {
    const link = p.trim().replace(/[).,;]+$/, "");
    if (!/^https?:\/\/[^\s]+\.[^\s]+/i.test(link) || link.length > 600)
      continue;
    if (!out.includes(link)) out.push(link);
  }
  return out.slice(0, 10);
}

/**
 * Free entry tasks the website AI may judge by itself: work that is words or a sheet. Images,
 * flyers, videos, screenshots and every paid task go to the desk (Bill, 5 Dec 2026: no AI
 * credits on images or flyers).
 */
export const AI_TEXT_ENTRY_TASKS = /^(WRI-\d+|ADM-01|ADM-04|COM-01|SAL-02)$/i;

export function aiMayJudge(w: {
  taskId: string;
  isEntry: boolean;
  fileCount: number;
  linkCount: number;
  dupOtherTalent: number;
  dupSameTalent: number;
}): boolean {
  // One link only: the AI opens a single page.
  if (!w.isEntry || w.fileCount > 0 || w.linkCount !== 1) return false;
  if (w.dupOtherTalent > 0 || w.dupSameTalent > 0) return false;
  return AI_TEXT_ENTRY_TASKS.test(w.taskId.trim());
}

/** The AI approves a text free entry only when it is clearly good and sure of it. */
export const AUTO_APPROVE_SCORE = 80;
export const AUTO_APPROVE_CONFIDENCE = 0.8;
export const AUTO_RETURN_CONFIDENCE = 0.6;

export type AiOutcome = "approve" | "needs_changes" | "desk";
export function aiOutcome(r: AiReview): AiOutcome {
  if (
    r.verdict === "reviewed" &&
    r.score >= AUTO_APPROVE_SCORE &&
    r.confidence >= AUTO_APPROVE_CONFIDENCE
  )
    return "approve";
  if (r.verdict === "needs_changes" && r.confidence >= AUTO_RETURN_CONFIDENCE)
    return "needs_changes";
  return "desk";
}

/** Every 5th free entry the AI approves is re-opened by HR (the sheet shows SPOT-CHECK). */
export const SPOT_CHECK_EVERY = 5;
export const isSpotCheck = (nthAiApproval: number) =>
  nthAiApproval > 0 && nthAiApproval % SPOT_CHECK_EVERY === 0;

/** Decision cells of one Submissions row, as the Finance Master script sends them. */
export type SheetDecision = {
  sub: string;
  hr?: string; // L: pass / fail / need more
  gm?: string; // N: approved / pending final review / pending: good standing / rejected / held / fix needed
  status?: string; // S (auto): "paid in RUN-...", "on request PR-..." ...
  payReview?: string; // X: pass / redo
  client?: string; // client column
  grade?: string | number; // our own grade /10 (Bill's bar), used only for reviewer trials
};

/**
 * What the talent's task shows for a sheet decision. Only the desks' words move it: "approved"
 * and "paid" from GM decision / Status, "needs changes" for a send-back, "rejected" only as the
 * GM decision (the Thursday reviewer's final "not approved"). Everything else is "in review".
 */
export function statusFromSheet(d: SheetDecision): SubmissionStatus {
  const gm = (d.gm ?? "").trim().toLowerCase();
  const hr = (d.hr ?? "").trim().toLowerCase();
  const st = (d.status ?? "").trim().toLowerCase();
  const redo = (d.payReview ?? "").trim().toLowerCase() === "redo";
  if (st.startsWith("paid")) return "paid";
  if (redo) return "needs_changes";
  if (/^(rejected|not approved)/.test(gm)) return "rejected";
  if (gm === "approved") return "approved";
  if (/fix|send.?back|need more|re-?share/.test(gm)) return "needs_changes";
  if (!gm && /need more|fail/.test(hr)) return "needs_changes";
  return "in_review";
}

/** Claim status (task_claims) for a submission status. */
export function claimStatusFor(
  s: SubmissionStatus,
): "claimed" | "submitted" | "approved" | "paid" | "released" {
  switch (s) {
    case "needs_changes":
      return "claimed";
    case "approved":
      return "approved";
    case "paid":
      return "paid";
    case "rejected":
      return "released";
    default:
      return "submitted";
  }
}

/** "SUB-00412" -> 412; null for anything else. */
export function subNumber(sub: string | null | undefined): number | null {
  const m = String(sub ?? "")
    .trim()
    .match(/^SUB-(\d{1,7})$/i);
  return m ? Number(m[1]) : null;
}

/** Highest SUB number among sheet IDs (hand-written rows before 5 Dec, or anything a desk typed). */
export function highestSub(ids: (string | null | undefined)[]): number {
  return ids.reduce<number>((max, id) => Math.max(max, subNumber(id) ?? 0), 0);
}

export const STATUS_LABEL: Record<SubmissionStatus, string> = {
  in_review: "In review",
  needs_changes: "Needs a fix",
  approved: "Approved",
  rejected: "Not approved",
  paid: "Paid",
};
