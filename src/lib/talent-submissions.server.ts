// Server-only: one SUB for every piece of talent work (Bill, 5 Dec 2026).
// recordSubmission() is used by both doors: the website Tasks page and TF Work desks
// ("log as submission"). It checks duplicates first, gets the SUB number from the database,
// and lets the website AI judge only text free entries. syncSubmissions() is called by the
// Finance Master script: it hands the sheet new/changed SUBs and brings the desks' decisions
// back, so the talent's task moves whichever door the work came through.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { AiReview } from "@/lib/ai-work-review";
import { aiNoteForSheet } from "@/lib/talent-task-review";
import {
  aiMayJudge,
  claimStatusFor,
  cleanLinks,
  evidenceKey,
  isSpotCheck,
  statusFromSheet,
  type SheetDecision,
  type SubmissionStatus,
} from "@/lib/talent-submissions";

// New tables are not in the generated types yet.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabaseAdmin as any;

const SITE = "https://techfaculty.ng";
const IMAGE_EXT = /\.(jpe?g|png|webp|heic)$/i;
export const MAX_FILES = 10;

export type FileIn =
  | {
      bucket: "task-proofs" | "chat-files";
      path: string;
      name?: string;
      mime?: string;
      size?: number;
    }
  | { url: string; name?: string; mime?: string };
type StoredFile = FileIn & { sha256?: string };

export type RecordInput = {
  claimId: string;
  /** The signed-in talent (website). Null when a desk logs work from TF Work. */
  userId: string | null;
  links: string[] | string;
  note?: string | null;
  files?: FileIn[];
  source: "website" | "tf_work";
  loggedBy?: string | null;
  messageIds?: string[];
  client?: string | null;
};

export type RecordResult =
  | {
      ok: true;
      subId: string;
      submissionId: string;
      version: number;
      ai: "checking" | "desk";
      dupOtherTalent: string[];
      dupSameTalent: string[];
    }
  | { ok: false; error: string };

async function sha256(buf: ArrayBuffer): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", buf);
  return [...new Uint8Array(d)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Website photos must be the talent's own uploads; TF Work files come from chat attachments. */
export function checkFiles(
  files: FileIn[],
  source: RecordInput["source"],
  userId: string | null,
): string | null {
  if (files.length > MAX_FILES) return `Up to ${MAX_FILES} photos`;
  for (const f of files) {
    if ("url" in f) {
      if (source === "website" || !/^https:\/\//i.test(f.url))
        return "That file can't be used";
      continue;
    }
    if (source === "website") {
      if (
        f.bucket !== "task-proofs" ||
        !userId ||
        !f.path.startsWith(`${userId}/`)
      )
        return "That photo can't be used";
      if (!IMAGE_EXT.test(f.path))
        return "Photos only (JPG, PNG, WEBP or HEIC)";
    } else if (f.bucket !== "chat-files" && f.bucket !== "task-proofs")
      return "That file can't be used";
    if (f.path.includes("..")) return "That file can't be used";
  }
  return null;
}

/** Same file sent twice matches on its content, whatever it is called. */
async function hashFiles(
  files: FileIn[],
): Promise<{ stored: StoredFile[]; error?: string }> {
  const stored: StoredFile[] = [];
  for (const f of files) {
    if ("url" in f) {
      stored.push({
        url: f.url.slice(0, 600),
        name: f.name?.slice(0, 200),
        mime: f.mime,
      });
      continue;
    }
    if ((f.size ?? 0) > 20 * 1024 * 1024) {
      // Big videos: matched on where they are stored, not downloaded to hash.
      stored.push({
        bucket: f.bucket,
        path: f.path,
        name: f.name?.slice(0, 200),
        mime: f.mime,
        size: f.size,
      });
      continue;
    }
    const { data, error } = await supabaseAdmin.storage
      .from(f.bucket)
      .download(f.path);
    if (error || !data)
      return { stored, error: "A photo didn't upload. Please add it again" };
    stored.push({
      bucket: f.bucket,
      path: f.path,
      name: f.name?.slice(0, 200),
      mime: f.mime ?? data.type,
      size: data.size,
      sha256: await sha256(await data.arrayBuffer()),
    });
  }
  return { stored };
}

function itemsFor(links: string[], files: StoredFile[]) {
  const items: { kind: "url" | "file"; raw: string; key: string }[] = [];
  for (const l of links)
    items.push({ kind: "url", raw: l, key: evidenceKey("url", l) });
  for (const f of files) {
    if ("url" in f)
      items.push({ kind: "url", raw: f.url, key: evidenceKey("url", f.url) });
    else
      items.push({
        kind: "file",
        raw: f.name || f.path,
        key: f.sha256 ? `file:${f.sha256}` : `file:${f.bucket}/${f.path}`,
      });
  }
  return items;
}

/** SUB ids already holding any of these items: this talent's own, and anyone else's. */
/**
 * Desks often log a Drive file as its bare id (sheet key "file:<id in lower case>"), the
 * website as a link (key "drive:<id>"): look for both.
 */
export function matchKeys(keys: string[]): string[] {
  const out = new Set(keys);
  for (const k of keys)
    if (k.startsWith("drive:")) out.add(`file:${k.slice(6).toLowerCase()}`);
  return [...out];
}

async function findDuplicates(
  keys: string[],
  talentProfileId: string,
  ownSubId: string | null,
) {
  const same = new Set<string>();
  const other = new Set<string>();
  if (!keys.length) return { same: [] as string[], other: [] as string[] };
  keys = matchKeys(keys);
  const { data: hits } = await db
    .from("talent_submission_items")
    .select("key, talent_submissions!inner(sub_id, talent_profile_id, status)")
    .in("key", keys)
    .limit(200);
  for (const h of (hits ?? []) as {
    talent_submissions: {
      sub_id: string;
      talent_profile_id: string | null;
      status: string;
    };
  }[]) {
    const s = h.talent_submissions;
    if (s.sub_id === ownSubId) continue;
    if (s.talent_profile_id === talentProfileId) {
      if (s.status !== "rejected") same.add(s.sub_id);
    } else other.add(s.sub_id);
  }
  // Hand-numbered SUBs from before 5 Dec (Evidence items tab): the owner isn't known here, so
  // the desk decides.
  const { data: old } = await db
    .from("talent_sheet_evidence")
    .select("sub_id")
    .in("key", keys)
    .limit(50);
  for (const o of (old ?? []) as { sub_id: string }[])
    if (o.sub_id !== ownSubId) other.add(o.sub_id);
  return { same: [...same], other: [...other] };
}

export async function recordSubmission(
  input: RecordInput,
): Promise<RecordResult> {
  const links = cleanLinks(input.links);
  const files = input.files ?? [];
  const bad = checkFiles(files, input.source, input.userId);
  if (bad) return { ok: false, error: bad };
  if (!links.length && !files.length)
    return {
      ok: false,
      error: "Add a link or at least one photo of your work",
    };

  const { data: claim } = await db
    .from("task_claims")
    .select("id, talent_profile_id, task_id, is_entry, status, sub_id")
    .eq("id", input.claimId)
    .maybeSingle();
  if (!claim) return { ok: false, error: "Task not found" };
  if (claim.status !== "claimed")
    return { ok: false, error: "This task has already been submitted" };

  const { stored, error: fileError } = await hashFiles(files);
  if (fileError) return { ok: false, error: fileError };
  const items = itemsFor(links, stored);
  const dups = await findDuplicates(
    [...new Set(items.map((i) => i.key))],
    claim.talent_profile_id,
    claim.sub_id,
  );
  // A talent can't send the same work again for another task on the website. A desk logging
  // from TF Work still records it, and the sheet shows the repeat.
  if (dups.same.length && input.source === "website") {
    return {
      ok: false,
      error: `You already sent this work as ${dups.same[0]}. Please send new work for this task`,
    };
  }

  const { data: rec, error } = await db.rpc("record_task_submission", {
    p_claim: input.claimId,
    p_user: input.userId,
    p_links: links,
    p_note: input.note ?? "",
    p_files: stored,
    p_source: input.source,
    p_logged_by: input.loggedBy ?? null,
    p_message_ids: input.messageIds ?? [],
    p_client: input.client ?? null,
  });
  if (error)
    return { ok: false, error: String(error.message ?? "Could not submit") };
  const {
    submission_id: submissionId,
    sub_id: subId,
    version,
  } = rec as { submission_id: string; sub_id: string; version: number };

  if (items.length) {
    await db.from("talent_submission_items").upsert(
      items.map((i) => ({ ...i, submission_id: submissionId, version })),
      { onConflict: "submission_id,key", ignoreDuplicates: true },
    );
  }
  const { data: sub } = await db
    .from("talent_submissions")
    .select("links, files, dup_same_talent, dup_other_talent")
    .eq("id", submissionId)
    .single();
  const dupSame = [...new Set([...(sub?.dup_same_talent ?? []), ...dups.same])];
  const dupOther = [
    ...new Set([...(sub?.dup_other_talent ?? []), ...dups.other]),
  ];

  const ai =
    input.source === "website" &&
    aiMayJudge({
      taskId: claim.task_id,
      isEntry: claim.is_entry,
      fileCount: (sub?.files ?? []).length,
      linkCount: (sub?.links ?? []).length,
      dupOtherTalent: dupOther.length,
      dupSameTalent: dupSame.length,
    });
  await db
    .from("talent_submissions")
    .update({
      dup_same_talent: dupSame,
      dup_other_talent: dupOther,
      ai_status: ai ? "pending" : "skipped",
      updated_at: new Date().toISOString(),
    })
    .eq("id", submissionId);
  if (ai)
    await db
      .from("task_claims")
      .update({ ai_status: "pending" })
      .eq("id", input.claimId)
      .eq("status", "submitted");

  await db.from("admin_audit_log").insert({
    actor_email:
      input.source === "website"
        ? "talent"
        : `tf_work:${input.loggedBy ?? "desk"}`,
    action: "task.submitted",
    target_table: "talent_submissions",
    target_id: submissionId,
    subject: subId,
    details: {
      claim: input.claimId,
      task: claim.task_id,
      version,
      links: links.length,
      files: stored.length,
      dup_same: dupSame,
      dup_other: dupOther,
      ai,
    },
  });
  return {
    ok: true,
    subId,
    submissionId,
    version,
    ai: ai ? "checking" : "desk",
    dupOtherTalent: dupOther,
    dupSameTalent: dupSame,
  };
}

/**
 * Called after the website AI decided a claim (claim status approved / claimed / submitted).
 * Puts the same result on the SUB and marks it for the sheet; every 5th AI approval is a
 * spot-check that HR re-opens.
 */
export async function afterAiDecision(
  claimId: string,
  claimStatus: "approved" | "claimed" | "submitted",
  review: AiReview | null,
) {
  const { data: claim } = await db
    .from("task_claims")
    .select("sub_id, ai_status")
    .eq("id", claimId)
    .maybeSingle();
  if (!claim?.sub_id) return;
  const status: SubmissionStatus =
    claimStatus === "approved"
      ? "approved"
      : claimStatus === "claimed"
        ? "needs_changes"
        : "in_review";
  const aiStatus = review
    ? claimStatus === "submitted"
      ? "needs_staff"
      : "done"
    : "needs_staff";
  const update: Record<string, unknown> = {
    status,
    ai_status: aiStatus,
    ai_note: aiNoteForSheet({
      ai_score: review?.score ?? null,
      ai_verdict: review?.verdict ?? null,
      ai_confidence: review?.confidence ?? null,
      ai_feedback: review?.feedback ?? null,
      ai_status: aiStatus,
    }).slice(0, 600),
    sheet_synced_at: null,
    updated_at: new Date().toISOString(),
  };
  if (status === "approved") {
    update.ai_approved_at = new Date().toISOString();
    const { count } = await db
      .from("talent_submissions")
      .select("id", { count: "exact", head: true })
      .not("ai_approved_at", "is", null);
    update.spot_check = isSpotCheck((count ?? 0) + 1);
  }
  await db
    .from("talent_submissions")
    .update(update)
    .eq("sub_id", claim.sub_id)
    .eq("status", "in_review");
}

// ---------- Evidence file links for the sheet ----------

async function hmac(text: string): Promise<string> {
  const secret = process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "";
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(`sub-file:${secret}`),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(text),
  );
  return [...new Uint8Array(mac)]
    .slice(0, 16)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** A lasting link the desks can open from the sheet; it hands out a fresh 10-minute file URL. */
export async function fileLink(bucket: string, path: string): Promise<string> {
  const ref = `${bucket}/${path}`;
  return `${SITE}/api/sub-file?f=${encodeURIComponent(ref)}&s=${await hmac(ref)}`;
}

export async function openFileLink(
  ref: string,
  sig: string,
): Promise<string | null> {
  if (!ref || !sig || sig !== (await hmac(ref))) return null;
  const slash = ref.indexOf("/");
  const bucket = ref.slice(0, slash);
  if (bucket !== "task-proofs" && bucket !== "chat-files") return null;
  const { data } = await supabaseAdmin.storage
    .from(bucket)
    .createSignedUrl(ref.slice(slash + 1), 600);
  return data?.signedUrl ?? null;
}

// ---------- Finance Master sync ----------

export type SubmissionSyncInput = {
  /** Highest SUB number already in the sheet (hand-numbered rows): the counter moves past it. */
  sheetHighestSub?: number;
  /** Decision cells of SUB rows the website issued (and any other row with a SUB we know). */
  decisions?: SheetDecision[];
  /** Rows the script wrote, as it got them: {sub, version, updated}. */
  ack?: { sub: string; version: number; updated: string }[];
  /** Evidence items rows the script appended (item ids), acked on their own. */
  ackItems?: number[];
  /** Evidence items of hand-numbered SUBs: {sub, key}. */
  evidence?: { sub: string; key: string }[];
  /** Reviews tab rows the script wrote (review job ids), so each review is paid once. */
  ackReviews?: string[];
};

type SubRow = {
  id: string;
  sub_id: string;
  claim_id: string | null;
  talent_profile_id: string | null;
  is_entry: boolean;
  status: SubmissionStatus;
  client: string | null;
  sheet_state: SheetDecision | null;
  staff_grade?: number | null;
};

const decisionKey = (d: SheetDecision | null | undefined) =>
  JSON.stringify(
    [d?.hr ?? "", d?.gm ?? "", d?.status ?? "", d?.payReview ?? ""].map((x) =>
      String(x).trim().toLowerCase(),
    ),
  );

/**
 * One sheet decision onto the SUB and its claim. Only a CHANGE in the sheet's cells moves
 * anything, so a row still saying "fix needed" can't send back work the talent already redid,
 * and a sheet the script hasn't updated yet can't undo the website AI.
 */
async function applyDecision(
  d: SheetDecision,
): Promise<"moved" | "same" | "unknown"> {
  const { data: s } = (await db
    .from("talent_submissions")
    .select(
      "id, sub_id, claim_id, talent_profile_id, is_entry, status, client, sheet_state, staff_grade",
    )
    .eq(
      "sub_id",
      String(d.sub ?? "")
        .trim()
        .toUpperCase(),
    )
    .maybeSingle()) as { data: SubRow | null };
  if (!s) return "unknown";
  const update: Record<string, unknown> = {};
  const client = String(d.client ?? "").trim();
  if (client && client !== s.client) update.client = client.slice(0, 120);
  // Our grade /10 from the sheet: only for reviewer trials, never shown to talents or reviewers.
  const grade = Number(String(d.grade ?? "").replace(/\/\s*10$/, "").trim());
  if (String(d.grade ?? "").trim() && Number.isFinite(grade) && grade >= 0 && grade <= 10 && grade !== Number(s.staff_grade ?? NaN))
    update.staff_grade = grade;
  let moved = false;
  if (decisionKey(d) !== decisionKey(s.sheet_state)) {
    update.sheet_state = {
      hr: d.hr ?? "",
      gm: d.gm ?? "",
      status: d.status ?? "",
      payReview: d.payReview ?? "",
    };
    const next = statusFromSheet(d);
    const before = s.sheet_state ? statusFromSheet(s.sheet_state) : "in_review";
    if (next !== before && next !== s.status) {
      update.status = next;
      moved = true;
    }
  }
  if (!Object.keys(update).length) return "same";
  update.updated_at = new Date().toISOString();
  await db.from("talent_submissions").update(update).eq("id", s.id);
  if (!moved || !s.claim_id) return moved ? "moved" : "same";

  const next = update.status as SubmissionStatus;
  const claimStatus = claimStatusFor(next);
  const { data: c } = await db
    .from("task_claims")
    .select("status")
    .eq("id", s.claim_id)
    .maybeSingle();
  // Paid stays paid unless the post-pay re-check asks for a redo.
  if (
    c &&
    c.status !== claimStatus &&
    (c.status !== "paid" || next === "needs_changes")
  ) {
    const now = new Date().toISOString();
    await db
      .from("task_claims")
      .update({ status: claimStatus, status_at: now, reviewed_by: "sheet" })
      .eq("id", s.claim_id)
      .eq("status", c.status);
    if (claimStatus === "approved" && s.is_entry) {
      const { afterEntryApproved } = await import("@/lib/task-bank.server");
      await afterEntryApproved(s.talent_profile_id);
    }
  }
  return "moved";
}

export async function syncSubmissions(input: SubmissionSyncInput) {
  const out = { bumpedTo: 0, evidence: 0, acked: 0, moved: 0, unknown: 0 };
  if (
    Number.isFinite(input.sheetHighestSub) &&
    (input.sheetHighestSub ?? 0) > 0
  ) {
    const { data } = await db.rpc("talent_submission_bump", {
      p_highest: Math.floor(input.sheetHighestSub as number),
    });
    out.bumpedTo = Number(data ?? 0);
  }
  const evidence = (input.evidence ?? [])
    .map((e) => ({
      key: String(e.key ?? "")
        .trim()
        .slice(0, 600),
      sub_id: String(e.sub ?? "")
        .trim()
        .toUpperCase(),
    }))
    .filter((e) => e.key && /^SUB-\d+$/.test(e.sub_id));
  for (let i = 0; i < evidence.length; i += 500) {
    const { error } = await db
      .from("talent_sheet_evidence")
      .upsert(evidence.slice(i, i + 500), {
        onConflict: "key,sub_id",
        ignoreDuplicates: true,
      });
    if (!error) out.evidence += Math.min(500, evidence.length - i);
  }
  for (const a of input.ack ?? []) {
    const sub = String(a.sub ?? "")
      .trim()
      .toUpperCase();
    // Same version and no change since the script read it (an AI result or a resubmit in
    // between is sent again).
    const { data } = await db
      .from("talent_submissions")
      .update({ sheet_synced_at: new Date().toISOString() })
      .eq("sub_id", sub)
      .eq("versions", Number(a.version) || 1)
      .eq("updated_at", String(a.updated ?? ""))
      .is("sheet_synced_at", null)
      .select("id");
    out.acked += (data ?? []).length;
  }
  const itemIds = (input.ackItems ?? [])
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0);
  for (let i = 0; i < itemIds.length; i += 500) {
    await db
      .from("talent_submission_items")
      .update({ sheet_synced: true })
      .in("id", itemIds.slice(i, i + 500));
  }
  const reviewsMod = await import("@/lib/reviewers.server");
  if (input.ackReviews?.length) await reviewsMod.ackReviews(input.ackReviews.map(String));
  for (const d of input.decisions ?? []) {
    const r = await applyDecision(d);
    if (r === "moved") out.moved++;
    if (r === "unknown") out.unknown++;
  }

  // What the sheet still needs: new SUBs and new versions (resubmits, AI results).
  const { data: rows } = await db
    .from("talent_submissions")
    .select(
      "id, sub_id, claim_id, task_id, task_title, is_entry, source, links, note, files, status, versions, client, dup_same_talent, dup_other_talent, ai_status, ai_note, spot_check, logged_by, review_grade, review_reason, reviewed_by, created_at, updated_at, talent_profiles(full_name, email, phone, whatsapp, slack_user_id, ladder_step)",
    )
    .is("sheet_synced_at", null)
    .order("sub_no", { ascending: true })
    .limit(150);
  const ids = (rows ?? []).map((r: { id: string }) => r.id);
  const { data: items } = ids.length
    ? await db
        .from("talent_submission_items")
        .select("id, submission_id, version, kind, raw, key, sheet_synced")
        .in("submission_id", ids)
    : { data: [] };
  const submissions = [];
  for (const r of (rows ?? []) as (Record<string, unknown> & {
    id: string;
    files: StoredFile[];
    talent_profiles?: Record<string, string | null>;
  })[]) {
    const p = r.talent_profiles ?? {};
    const fileLinks: string[] = [];
    const linkByKey = new Map<string, string>();
    for (const f of r.files ?? []) {
      const link = "url" in f ? f.url : await fileLink(f.bucket, f.path);
      fileLinks.push(link);
      if (!("url" in f))
        linkByKey.set(
          f.sha256 ? `file:${f.sha256}` : `file:${f.bucket}/${f.path}`,
          link,
        );
    }
    submissions.push({
      sub: r.sub_id,
      version: r.versions,
      received: r.created_at,
      updated: r.updated_at,
      claimId: r.claim_id,
      talent: p.full_name ?? "",
      contact: p.email || p.whatsapp || p.phone || "",
      slackId: p.slack_user_id ?? "",
      level: p.ladder_step ?? "",
      taskId: r.task_id,
      taskTitle: r.task_title,
      entry: r.is_entry,
      source:
        r.source === "tf_work"
          ? `TF Work${r.logged_by ? ` (${r.logged_by})` : ""}`
          : r.source === "app"
            ? "App"
            : "Website",
      links: r.links,
      files: fileLinks,
      note: r.note ?? "",
      status: r.status,
      client: r.client ?? "",
      dupSameTalent: r.dup_same_talent,
      dupOtherTalent: r.dup_other_talent,
      aiStatus: r.ai_status,
      aiNote: r.ai_note ?? "",
      spotCheck: r.spot_check,
      // Reviewer's final grade (Bill 6 Dec: reviewers grade talents' work, desks decide pay).
      reviewer: await reviewsMod.reviewerName(r.reviewed_by as string | null),
      reviewGrade: r.review_grade ?? "",
      reviewNote: r.review_reason ?? "",
      // Evidence items the sheet hasn't got yet; a photo shows as a link a desk can open.
      items: (
        (items ?? []) as {
          id: number;
          submission_id: string;
          version: number;
          kind: string;
          raw: string;
          key: string;
          sheet_synced: boolean;
        }[]
      )
        .filter((i) => i.submission_id === r.id && !i.sheet_synced)
        .map((i) => ({
          id: i.id,
          kind: i.kind,
          raw: linkByKey.get(i.key) ?? i.raw,
          key: i.key,
          version: i.version,
        })),
    });
  }
  return { ...out, submissions, reviews: await reviewsMod.reviewsForSheet() };
}

/** For TF Work desks: one SUB with its evidence. */
export async function getSubmission(subId: string) {
  const { data: s } = await db
    .from("talent_submissions")
    .select("*, talent_profiles(full_name, email, ladder_step)")
    .eq(
      "sub_id",
      String(subId ?? "")
        .trim()
        .toUpperCase(),
    )
    .maybeSingle();
  if (!s) return null;
  const files: {
    name: string;
    mime: string | null;
    link: string;
    bucket?: string;
    path?: string;
  }[] = [];
  for (const f of (s.files ?? []) as StoredFile[]) {
    if ("url" in f)
      files.push({ name: f.name ?? "file", mime: f.mime ?? null, link: f.url });
    else
      files.push({
        name: f.name ?? f.path.split("/").pop() ?? "file",
        mime: f.mime ?? null,
        link: await fileLink(f.bucket, f.path),
        bucket: f.bucket,
        path: f.path,
      });
  }
  return {
    sub: s.sub_id as string,
    status: s.status as SubmissionStatus,
    version: s.versions as number,
    source: s.source as string,
    taskId: s.task_id as string,
    taskTitle: s.task_title as string,
    entry: s.is_entry as boolean,
    talent: s.talent_profiles?.full_name ?? "",
    email: s.talent_profiles?.email ?? "",
    level: s.talent_profiles?.ladder_step ?? "",
    links: s.links as string[],
    note: (s.note as string | null) ?? "",
    client: (s.client as string | null) ?? "",
    dupSameTalent: s.dup_same_talent as string[],
    dupOtherTalent: s.dup_other_talent as string[],
    aiNote: (s.ai_note as string | null) ?? "",
    spotCheck: s.spot_check as boolean,
    received: s.created_at as string,
    files,
  };
}

// ---------- TF Work desks: "log as submission" ----------

export type LogFromWorkInput = {
  email: string;
  taskId: string;
  taskTitle?: string;
  entry?: boolean;
  links?: string[];
  messageIds?: string[];
  note?: string;
  client?: string;
  desk: string;
};

type MsgRow = {
  id: string;
  sender_id: string | null;
  slack_user_id: string | null;
  body: string | null;
  attachments:
    | {
        path?: string | null;
        url?: string | null;
        name?: string;
        mime?: string;
        size?: number | null;
      }[]
    | null;
};

/**
 * A desk logs work a talent sent in TF Work. Uses the talent's open claim for the task (or
 * opens one), takes the files and links from the talent's own messages, and records it with
 * the same SUB counter and duplicate check as the website. Never approves anything.
 */
export async function logFromWork(
  input: LogFromWorkInput,
): Promise<RecordResult & { claimId?: string }> {
  const email = input.email.trim().toLowerCase();
  const { data: profile } = await db
    .from("talent_profiles")
    .select("id, user_id, slack_user_id")
    .ilike("email", email)
    .limit(1)
    .maybeSingle();
  if (!profile)
    return { ok: false, error: `No talent profile with the email ${email}` };
  const taskId = input.taskId.trim().toUpperCase();
  const { data: task } = await db
    .from("task_bank")
    .select("id, title, use_as")
    .eq("id", taskId)
    .maybeSingle();

  const files: FileIn[] = [];
  const links = [...(input.links ?? [])];
  const ids = [...new Set(input.messageIds ?? [])].slice(0, 20);
  if (ids.length) {
    const { data: msgs } = await db
      .from("app_messages")
      .select("id, sender_id, slack_user_id, body, attachments")
      .in("id", ids);
    const found = (msgs ?? []) as MsgRow[];
    for (const id of ids) {
      const m = found.find((x) => x.id === id);
      if (!m) return { ok: false, error: `Message ${id} not found` };
      const own =
        (m.sender_id && m.sender_id === profile.user_id) ||
        (m.slack_user_id && m.slack_user_id === profile.slack_user_id);
      if (!own)
        return { ok: false, error: `Message ${id} was not sent by ${email}` };
      links.push(...cleanLinks(m.body ?? ""));
      for (const a of m.attachments ?? []) {
        if (a.path)
          files.push({
            bucket: "chat-files",
            path: a.path,
            name: a.name,
            mime: a.mime,
            size: a.size ?? undefined,
          });
        else if (a.url) files.push({ url: a.url, name: a.name, mime: a.mime });
      }
    }
  }
  if (files.length > MAX_FILES)
    return {
      ok: false,
      error: `Up to ${MAX_FILES} files per SUB: log the rest as another SUB`,
    };

  // The talent's open claim for this task (also one sent back for a fix), or a new one.
  const { data: open } = await db
    .from("task_claims")
    .select("id")
    .eq("talent_profile_id", profile.id)
    .eq("task_id", taskId)
    .eq("status", "claimed")
    .order("claimed_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  let claimId = open?.id as string | undefined;
  if (!claimId) {
    // Free entry until one task is approved (talent rule); "both" tasks follow that.
    let entry = input.entry;
    if (entry === undefined) {
      const useAs = String(task?.use_as ?? "").toLowerCase();
      const { count } = await db
        .from("task_claims")
        .select("id", { count: "exact", head: true })
        .eq("talent_profile_id", profile.id)
        .in("status", ["approved", "paid"]);
      entry =
        useAs.startsWith("free entry") || (useAs.startsWith("both") && !count);
    }
    const { data: made, error } = await db
      .from("task_claims")
      .insert({
        task_id: taskId,
        task_title: (task?.title ?? input.taskTitle ?? taskId).slice(0, 600),
        talent_profile_id: profile.id,
        status: "claimed",
        is_entry: entry,
      })
      .select("id")
      .single();
    if (error || !made)
      return {
        ok: false,
        error: `Could not open the task for this talent: ${error?.message ?? "unknown"}`,
      };
    claimId = made.id as string;
  }
  const res = await recordSubmission({
    claimId,
    userId: null,
    links,
    note: input.note,
    files,
    source: "tf_work",
    loggedBy: input.desk,
    messageIds: ids,
    client: input.client,
  });
  return { ...res, claimId };
}

/** Image files of a SUB as base64, for a desk's AI to look at (max 4 images, 4 MB each). */
export async function submissionImages(
  files: { bucket?: string; path?: string; mime: string | null }[],
) {
  const out: { data: string; mimeType: string }[] = [];
  for (const f of files) {
    if (out.length >= 4) break;
    if (
      !f.bucket ||
      !f.path ||
      !(f.mime ?? "").startsWith("image/") ||
      /heic/i.test(f.mime ?? "")
    )
      continue;
    const { data } = await supabaseAdmin.storage
      .from(f.bucket)
      .download(f.path);
    if (!data || data.size > 4 * 1024 * 1024) continue;
    const bytes = new Uint8Array(await data.arrayBuffer());
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000)
      bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    out.push({ data: btoa(bin), mimeType: f.mime as string });
  }
  return out;
}
