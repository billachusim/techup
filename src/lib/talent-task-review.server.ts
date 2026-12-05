// Server-only: the AI checks talent task work submitted on the dashboard (Bill, 3 Dec 2026).
// The dashboard asks for a check right after a submission, and the 5-minute ai-work-review
// cron picks up anything that was missed (no new schedule). A confident pass on a FREE ENTRY
// task approves it (paid tasks open); a confident "needs changes" goes back to the talent;
// paid work and unsure checks stay "submitted" for HR/GM/CAO with the AI's note.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { MAX_ATTEMPTS, parseReview, readableProofUrl, type AiReview } from "@/lib/ai-work-review";
import { MODEL, fetchProof } from "@/lib/ai-work-review.server";
import { buildTaskReviewPrompt, decideClaim, type TaskWorkForReview } from "@/lib/talent-task-review";

// task_claims' new columns are not in the generated types yet.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabaseAdmin as any;

const STALE_RUNNING_MS = 10 * 60 * 1000;

type ClaimRow = {
  id: string;
  task_id: string;
  task_title: string;
  talent_profile_id: string;
  status: string;
  is_entry: boolean;
  proof_url: string | null;
  proof_note: string | null;
  ai_status: string;
  ai_attempts: number;
  ai_reviewed_at: string | null;
};

function waitingForAi(row: ClaimRow) {
  if (row.status !== "submitted" || row.ai_attempts >= MAX_ATTEMPTS) return false;
  if (row.ai_status === "pending" || row.ai_status === "failed") return true;
  return row.ai_status === "running" && (!row.ai_reviewed_at || Date.now() - new Date(row.ai_reviewed_at).getTime() > STALE_RUNNING_MS);
}

async function askAi(work: TaskWorkForReview): Promise<AiReview | null> {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) throw new Error("LOVABLE_API_KEY is not set");
  const page = await fetchProof(readableProofUrl(work.proofUrl));
  const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(60_000),
    body: JSON.stringify({
      model: MODEL,
      reasoning_effort: "low",
      messages: [{ role: "user", content: buildTaskReviewPrompt(work, page) }],
      response_format: { type: "json_object" },
    }),
  });
  if (!res.ok) throw new Error(`AI gateway ${res.status}`);
  const json = await res.json();
  return parseReview(json?.choices?.[0]?.message?.content ?? "");
}

export type TaskReviewOutcome = "approved" | "needs_changes" | "for_staff" | "failed" | "not_claimed";

const COLS = "id, task_id, task_title, talent_profile_id, status, is_entry, proof_url, proof_note, ai_status, ai_attempts, ai_reviewed_at";

/** Checks one submitted claim if it is still waiting for the AI. Safe to call more than once. */
export async function aiReviewTaskClaim(id: string): Promise<TaskReviewOutcome> {
  const { data: row } = await db.from("task_claims").select(COLS).eq("id", id).maybeSingle();
  if (!row || !waitingForAi(row as ClaimRow)) return "not_claimed";

  // Claim it, so the dashboard call and the cron never check the same work twice.
  const attempts = row.ai_attempts + 1;
  const { data: claimed } = await db
    .from("task_claims")
    .update({ ai_status: "running", ai_attempts: attempts, ai_reviewed_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "submitted")
    .eq("ai_status", row.ai_status)
    .eq("ai_attempts", row.ai_attempts)
    .select(COLS)
    .maybeSingle();
  if (!claimed) return "not_claimed";
  const c = claimed as ClaimRow;

  const { data: task } = await db.from("task_bank").select("title, done_when, family").eq("id", c.task_id).maybeSingle();

  let review: AiReview | null = null;
  try {
    review = await askAi({
      taskId: c.task_id,
      title: task?.title ?? c.task_title,
      doneWhen: task?.done_when ?? null,
      family: task?.family ?? null,
      isEntry: c.is_entry,
      proofUrl: c.proof_url,
      note: c.proof_note,
    });
  } catch (e) {
    console.error("AI task review failed", (e as Error).message);
  }
  if (!review) {
    const gaveUp = attempts >= MAX_ATTEMPTS;
    await db.from("task_claims").update({ ai_status: gaveUp ? "needs_staff" : "failed" }).eq("id", id);
    if (gaveUp) {
      const { afterAiDecision } = await import("@/lib/talent-submissions.server");
      await afterAiDecision(id, "submitted", null).catch(() => undefined);
    }
    return "failed";
  }

  const decision = decideClaim(review, c.is_entry);
  const now = new Date().toISOString();
  const update: Record<string, unknown> = {
    ai_score: review.score,
    ai_verdict: review.verdict,
    ai_feedback: review.feedback,
    ai_confidence: review.confidence,
    ai_reviewed_at: now,
    ai_status: decision.aiStatus,
  };
  if (decision.status !== "submitted") {
    update.status = decision.status;
    update.status_at = now;
    update.reviewed_by = "ai";
  }
  // Only apply if HR hasn't changed it while the AI was thinking.
  const { data: applied } = await db.from("task_claims").update(update).eq("id", id).eq("status", "submitted").select("id").maybeSingle();
  if (!applied) {
    await db.from("task_claims").update({ ai_status: "skipped" }).eq("id", id);
    return "not_claimed";
  }

  try {
    const { afterAiDecision } = await import("@/lib/talent-submissions.server");
    await afterAiDecision(id, decision.status, review);
  } catch (e) {
    console.error("submission update after AI failed", (e as Error).message);
  }

  await db.from("admin_audit_log").insert({
    actor_email: "automation",
    action: "task.ai_checked",
    target_table: "task_claims",
    target_id: id,
    subject: c.task_id,
    details: { to: decision.status, entry: c.is_entry, score: review.score, verdict: review.verdict, confidence: review.confidence },
  });

  if (decision.status === "approved") {
    try {
      const { addToRoleChannelsAfterEntry } = await import("@/lib/match-slack.server");
      await addToRoleChannelsAfterEntry(c.talent_profile_id);
    } catch (e) {
      console.error("role channel after entry failed", (e as Error).message);
    }
    return "approved";
  }
  if (decision.status === "claimed") return "needs_changes";
  return "for_staff";
}

/** Cron safety net (inside the existing ai-work-review run): up to 10 claims the instant check missed. */
export async function runTaskReviewSweep() {
  const started = Date.now();
  const staleBefore = new Date(started - STALE_RUNNING_MS).toISOString();
  const settled = new Date(started - 60_000).toISOString();
  const { data: rows, error } = await db
    .from("task_claims")
    .select("id")
    .eq("status", "submitted")
    .lt("ai_attempts", MAX_ATTEMPTS)
    .lt("submitted_at", settled)
    .or(`ai_status.in.(pending,failed),and(ai_status.eq.running,ai_reviewed_at.lt.${staleBefore})`)
    .order("submitted_at", { ascending: true })
    .limit(10);
  if (error) throw new Error(error.message);
  const outcomes: Record<TaskReviewOutcome, number> = { approved: 0, needs_changes: 0, for_staff: 0, failed: 0, not_claimed: 0 };
  for (const r of (rows ?? []) as { id: string }[]) outcomes[await aiReviewTaskClaim(r.id)]++;
  return { checked: (rows ?? []).length, ...outcomes };
}
