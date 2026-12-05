// Two-way sync with the Finance Master (Apps Script calls /api/task-bank-sync):
// 1. Task bank tab -> task_bank (public fields only; tasks missing from the sheet are retired).
// 2. 'Task claims' tab statuses -> task_claims (HR/GM set Submitted / Approved / Paid; HR can add
//    rows for entry tasks with a contact and no claim id).
// 3. Returns every claim from the last 60 days so the script can write new site claims into the tab.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { cleanTask, ladderRank, mapClaimStatus, normaliseStep, sheetMayMoveClaim, type ClaimStatus, type SheetTask } from "@/lib/task-bank";
import { aiNoteForSheet } from "@/lib/talent-task-review";
import { phoneKey, emailKey } from "@/lib/talent-payouts";

// New tables are not in the generated types yet.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabaseAdmin as any;

export type SheetClaimRow = {
  claimId?: string;
  ref?: string;          // stable key for HR-added rows (e.g. the sheet row's first-entered timestamp)
  contact?: string;      // email or phone, needed for HR-added rows
  taskId?: string;
  taskTitle?: string;
  status?: string;
  entry?: boolean | string;
};

async function findProfile(contact: string) {
  const email = emailKey(contact);
  if (email) {
    const { data } = await db.from("talent_profiles").select("id").ilike("email", email).limit(1).maybeSingle();
    if (data) return data.id as string;
  }
  const phone = phoneKey(contact);
  if (phone.length === 10) {
    const { data } = await db.from("talent_profiles").select("id, phone, whatsapp").or(`phone.ilike.%${phone},whatsapp.ilike.%${phone}`).limit(5);
    const hit = (data ?? []).find((p: { phone: string | null; whatsapp: string | null }) => phoneKey(p.phone) === phone || phoneKey(p.whatsapp) === phone);
    if (hit) return hit.id as string;
  }
  return null;
}

// Bill, 27 Nov 2026: the private role channel opens once the free entry task is approved.
export async function afterEntryApproved(profileId: string | null | undefined) {
  if (!profileId) return;
  try {
    const { addToRoleChannelsAfterEntry } = await import("@/lib/match-slack.server");
    await addToRoleChannelsAfterEntry(profileId);
  } catch (e) {
    console.error("role channel after entry failed", (e as Error).message);
  }
}

export async function syncTaskBank(input: { tasks?: SheetTask[]; claims?: SheetClaimRow[]; levels?: { contact?: string; level?: string }[] }) {
  const out = { tasks: 0, retired: 0, statusUpdates: 0, created: 0, unmatched: 0, levels: 0, levelsUnmatched: 0 };

  // 'Talent levels' tab: HR/GM set each talent's ladder step.
  for (const l of input.levels ?? []) {
    if (!l.contact || !l.level) continue;
    const profileId = await findProfile(l.contact);
    if (!profileId) {
      out.levelsUnmatched++;
      continue;
    }
    // A talent who accepted the Contractor terms on the dashboard is not moved back down by a
    // stale row in the tab; HR/GM can still move them up, or down by clearing contractor_terms_at.
    const step = normaliseStep(l.level);
    const { data: current } = await db.from("talent_profiles").select("ladder_step, contractor_terms_at").eq("id", profileId).maybeSingle();
    if (current?.contractor_terms_at && ladderRank(step) < ladderRank(current.ladder_step)) continue;
    const { error } = await db.from("talent_profiles").update({ ladder_step: step }).eq("id", profileId);
    if (!error) out.levels++;
  }

  if (Array.isArray(input.tasks)) {
    const rows = input.tasks.map((t, i) => cleanTask(t, i)).filter(Boolean) as NonNullable<ReturnType<typeof cleanTask>>[];
    if (rows.length) {
      const { error } = await db.from("task_bank").upsert(rows.map((r) => ({ ...r, synced_at: new Date().toISOString() })), { onConflict: "id" });
      if (error) throw new Error(error.message);
      out.tasks = rows.length;
      const ids = rows.map((r) => r.id);
      const { data: retired } = await db.from("task_bank").update({ status: "retired" }).not("id", "in", `(${ids.map((i) => `"${i}"`).join(",")})`).select("id");
      out.retired = retired?.length ?? 0;
    }
  }

  for (const c of input.claims ?? []) {
    const status = mapClaimStatus(c.status);
    if (!status) continue;
    if (c.claimId) {
      // The dashboard moves claims forward too (talent submit, the AI approves entry tasks), so the
      // sheet only moves a claim forward, or releases it (rejected / dropped).
      const { data: cur } = await db.from("task_claims").select("status, sub_id").eq("id", c.claimId).maybeSingle();
      // Work with a SUB is moved by the Submissions tab (talent-submissions sync), not here.
      if (!cur || cur.sub_id || !sheetMayMoveClaim(cur.status as ClaimStatus, status)) continue;
      const { data } = await db.from("task_claims").update({ status, status_at: new Date().toISOString() }).eq("id", c.claimId).eq("status", cur.status).select("id, is_entry, talent_profile_id");
      out.statusUpdates += data?.length ?? 0;
      for (const row of data ?? []) if (status === "approved" && row.is_entry) await afterEntryApproved(row.talent_profile_id);
      continue;
    }
    // HR-added row (e.g. an entry task given on WhatsApp/Slack).
    if (!c.ref || !c.contact || !c.taskId) continue;
    const profileId = await findProfile(c.contact);
    if (!profileId) {
      out.unmatched++;
      continue;
    }
    const entry = c.entry === true || /^(y|yes|true|entry)/i.test(String(c.entry ?? ""));
    const { data: existing } = await db.from("task_claims").select("id, status").eq("source_ref", c.ref).maybeSingle();
    if (existing) {
      if (sheetMayMoveClaim(existing.status as ClaimStatus, status)) {
        await db.from("task_claims").update({ status, status_at: new Date().toISOString() }).eq("id", existing.id);
        out.statusUpdates++;
        if (status === "approved" && entry) await afterEntryApproved(profileId);
      }
    } else {
      const { error } = await db.from("task_claims").insert({
        task_id: c.taskId.trim(),
        task_title: (c.taskTitle ?? c.taskId).trim().slice(0, 600),
        talent_profile_id: profileId,
        status,
        is_entry: entry,
        source_ref: c.ref,
      });
      if (!error) {
        out.created++;
        if (status === "approved" && entry) await afterEntryApproved(profileId);
      }
    }
  }

  const since = new Date(Date.now() - 60 * 86_400_000).toISOString();
  const { data: claims } = await db
    .from("task_claims")
    .select("id, task_id, task_title, status, is_entry, fit_score, claimed_at, source_ref, proof_url, ai_status, ai_score, ai_verdict, ai_confidence, ai_feedback, talent_profiles(full_name, email, phone, whatsapp)")
    .gte("claimed_at", since)
    .order("claimed_at", { ascending: true })
    .limit(2000);
  return {
    ...out,
    claims: (claims ?? []).map((c: Record<string, unknown> & { talent_profiles?: { full_name?: string; email?: string; phone?: string; whatsapp?: string } }) => ({
      claimId: c.id,
      ref: c.source_ref,
      claimedAt: c.claimed_at,
      talent: c.talent_profiles?.full_name ?? "",
      contact: c.talent_profiles?.email || c.talent_profiles?.whatsapp || c.talent_profiles?.phone || "",
      taskId: c.task_id,
      taskTitle: c.task_title,
      status: c.status,
      entry: c.is_entry,
      fit: c.fit_score,
      // For HR in the 'Task claims' tab (columns L and M): the work link and the AI's check.
      proofUrl: (c.proof_url as string | null) ?? "",
      aiNote: aiNoteForSheet(c as never),
    })),
  };
}
