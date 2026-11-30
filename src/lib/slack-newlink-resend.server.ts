// One-off resend of the new Slack link (founder approved in writing, 30 Nov 2026 21:56 WAT).
// The old invite expired; everyone who signed up before then but is not in Slack yet gets one
// email with https://techfaculty.ng/slack. Sent in small batches from the 2-hourly
// talent-slack-sync run; stops on the email service's hourly limit (429) and carries on next run.
// Each person gets at most one email (slack_newlink_sends + a fixed idempotency key); a student
// who is also in the talent list only gets the talent email. Finishes on its own when nobody is left.

import { isOffLimits } from "@/lib/off-limits";
import { grantsAccess } from "../../supabase/functions/_shared/enrollment-access.ts";

const COHORT_BEFORE = "2026-12-01T00:00:00Z";
const NOTICE = "Our Slack link has changed: the old one expired, so here is the new one.";

export type NewLinkResult = { sent: number; skipped: number; failed: number; remaining: number; rateLimited: boolean };

type Recipient = { kind: "talent" | "student"; id: string; email: string; name: string | null };

async function cohort(): Promise<Recipient[]> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const talents: Recipient[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabaseAdmin
      .from("talent_profiles")
      .select("id, full_name, email, availability")
      .is("slack_general_joined_at", null)
      .is("slack_user_id", null)
      .not("email", "is", null)
      .lt("created_at", COHORT_BEFORE)
      .order("created_at", { ascending: true })
      .range(from, from + 999);
    if (error) throw new Error(error.message);
    for (const t of data ?? []) {
      if (t.availability === "unavailable" || isOffLimits({ name: t.full_name })) continue;
      talents.push({ kind: "talent", id: t.id, email: t.email!, name: t.full_name });
    }
    if ((data ?? []).length < 1000) break;
  }
  const talentEmails = new Set(talents.map((t) => t.email.trim().toLowerCase()));

  const { data: profiles, error: pe } = await supabaseAdmin
    .from("profiles")
    .select("id, name, email, faculty_id")
    .is("slack_joined_at", null)
    .not("email", "is", null)
    .not("faculty_id", "is", null)
    .lt("created_at", COHORT_BEFORE)
    .limit(5000);
  if (pe) throw new Error(pe.message);
  const ids = [...new Set((profiles ?? []).map((p) => p.faculty_id!))];
  const paid = new Set<string>();
  for (let i = 0; i < ids.length; i += 200) {
    const { data: en, error } = await supabaseAdmin
      .from("enrollments")
      .select("faculty_id, plan_name, status")
      .in("faculty_id", ids.slice(i, i + 200));
    if (error) throw new Error(error.message);
    for (const e of en ?? []) if (e.faculty_id && grantsAccess(e)) paid.add(e.faculty_id);
  }
  const students: Recipient[] = [];
  for (const p of profiles ?? []) {
    if (!paid.has(p.faculty_id!) || isOffLimits({ name: p.name })) continue;
    if (talentEmails.has(p.email!.trim().toLowerCase())) continue;
    students.push({ kind: "student", id: p.id, email: p.email!, name: p.name });
  }
  return [...talents, ...students];
}

export async function countNewLinkCohort() {
  const all = await cohort();
  return { talents: all.filter((r) => r.kind === "talent").length, students: all.filter((r) => r.kind === "student").length };
}

export async function resendSlackNewLink(batch = 40, budgetMs = 20_000): Promise<NewLinkResult> {
  const started = Date.now();
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
  const { SLACK_LINK } = await import("@/data/coursePrograms");
  const { HR_REPLY_TO } = await import("@/lib/hr-api-rules");

  const { data: done, error } = await supabaseAdmin.from("slack_newlink_sends").select("kind, recipient_id");
  if (error) throw new Error(error.message);
  const sentKeys = new Set((done ?? []).map((d) => `${d.kind}:${d.recipient_id}`));
  const todo = (await cohort()).filter((r) => !sentKeys.has(`${r.kind}:${r.id}`));

  const result: NewLinkResult = { sent: 0, skipped: 0, failed: 0, remaining: todo.length, rateLimited: false };
  for (const r of todo.slice(0, batch)) {
    if (Date.now() - started > budgetMs) break;
    try {
      const out =
        r.kind === "talent"
          ? await sendTemplateEmail("talent-slack-invite", r.email, {
              templateData: { name: r.name, email: r.email, slackUrl: SLACK_LINK, notice: NOTICE },
              idempotencyKey: `talent-slack-newlink-20261130-${r.id}`,
              replyTo: HR_REPLY_TO,
            })
          : await sendTemplateEmail("student-slack-newlink", r.email, {
              templateData: { name: r.name, email: r.email, slackUrl: SLACK_LINK },
              idempotencyKey: `student-slack-newlink-20261130-${r.id}`,
            });
      await supabaseAdmin.from("slack_newlink_sends").insert({ kind: r.kind, recipient_id: r.id, email: r.email });
      result.remaining--;
      if ((out as { sent?: boolean }).sent === false) result.skipped++;
      else result.sent++;
    } catch (e) {
      const message = (e as Error).message;
      const status = (e as { status?: number }).status;
      const code = (e as { code?: string }).code;
      if (/rate limit|\[429\]/i.test(message) || status === 429 || code === "rate_limited") {
        result.rateLimited = true;
        break;
      }
      result.failed++;
      console.error("slack new-link resend failed", r.kind, r.id, message);
    }
  }
  return result;
}
