// Talent-pool sync (pg_cron -> /api/talent-slack-sync, every 2 hours 06:17-22:17 Lagos since 27 Nov 2026).
// Small batches with a time budget, so the host never cuts a run off mid-way (it used to fail 4 days in 7).
// Every talent who is open to work goes into the general Slack channel as soon as
// they have a Slack account with their profile email, whether or not they have a
// role match yet. Talent without a Slack account get a short "join Slack with this
// email" reminder: at most three, a week apart.

import { isOffLimits } from "@/lib/off-limits";

const REMINDER_GAP_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_REMINDERS = 3;

export type TalentPoolResult = {
  checked: number;
  added: number;
  reminded: number;
  welcomed: number;
  failed: number;
};

export async function syncTalentPool(limit = 60, budgetMs = 40_000): Promise<TalentPoolResult> {
  const startedAt = Date.now();
  const { supabaseAdmin } =
    await import("@/integrations/supabase/client.server");
  const {
    SLACK_GENERAL_CHANNEL_ID,
    findSlackUserByEmail,
    inviteToChannel,
    postChannelMessage,
  } = await import("@/lib/slack.server");
  const { sendTemplateEmail } =
    await import("@/lib/email-templates/send-email");
  const { SLACK_LINK } = await import("@/data/coursePrograms");
  const { HR_REPLY_TO } = await import("@/lib/hr-api-rules");

  const { data, error } = await supabaseAdmin
    .from("talent_profiles")
    .select(
      "id, full_name, email, slack_user_id, slack_invite_sent_at, slack_invite_count",
    )
    .is("slack_general_joined_at", null)
    .neq("availability", "unavailable")
    .not("email", "is", null)
    // Only people who can be acted on now: already linked to Slack, or due an invite
    // (fewer than 3 sent and none in the last 7 days). Never-invited first, so new
    // sign-ups are no longer stuck behind the same oldest 60 every run (27 Nov 2026).
    .or(
      `slack_user_id.not.is.null,slack_invite_sent_at.is.null,slack_invite_sent_at.lt.${new Date(Date.now() - REMINDER_GAP_MS).toISOString()}`,
    )
    .or(`slack_user_id.not.is.null,slack_invite_count.is.null,slack_invite_count.lt.${MAX_REMINDERS}`)
    .order("slack_invite_sent_at", { ascending: true, nullsFirst: true })
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);

  const result: TalentPoolResult = {
    checked: 0,
    added: 0,
    reminded: 0,
    welcomed: 0,
    failed: 0,
  };
  const now = Date.now();
  // One batched welcome per run, like Slack's "Welcome, A, B and C" (Bill 6 Dec: one post per person
  // flooded #general).
  const newcomers: string[] = [];

  for (const p of data ?? []) {
    // Stop well before the host's time limit; the next run (2 hours later) picks up the rest.
    if (Date.now() - startedAt > budgetMs) break;
    result.checked++;
    if (isOffLimits({ name: p.full_name, slackUserId: p.slack_user_id })) continue;
    try {
      let slackUserId = p.slack_user_id;
      if (!slackUserId) {
        slackUserId = await findSlackUserByEmail(p.email);
        // TF Work ids ("tfw:...", from Sunday 6 Dec) are not Slack ids, so they are not stored here.
        if (slackUserId && !slackUserId.startsWith("tfw:"))
          await supabaseAdmin
            .from("talent_profiles")
            .update({ slack_user_id: slackUserId })
            .eq("id", p.id);
      }

      if (slackUserId) {
        const outcome = await inviteToChannel(
          SLACK_GENERAL_CHANNEL_ID,
          slackUserId,
        );
        await supabaseAdmin
          .from("talent_profiles")
          .update({ slack_general_joined_at: new Date().toISOString() })
          .eq("id", p.id);
        if (outcome === "invited") {
          result.added++;
          newcomers.push(slackUserId);
        }
        // Bill, 27 Nov 2026: Slack is primary, so everyone in the pool gets the free entry task by DM
        // (once; the same Task bank copy as the dashboard and emails).
        if (!isOffLimits({ name: p.full_name, slackUserId })) {
          const { sendSlackWelcome } = await import("@/lib/slack-welcome.server");
          const w = await sendSlackWelcome(slackUserId, { email: p.email, name: p.full_name, source: "talent_sync" });
          if (w === "sent") result.welcomed++;
        }
        continue;
      }

      const count = p.slack_invite_count ?? 0;
      const last = p.slack_invite_sent_at
        ? new Date(p.slack_invite_sent_at).getTime()
        : 0;
      if (count >= MAX_REMINDERS || now - last < REMINDER_GAP_MS) continue;
      await sendTemplateEmail("talent-slack-invite", p.email!, {
        templateData: {
          name: p.full_name,
          email: p.email,
          slackUrl: SLACK_LINK,
          reminder: count > 0,
        },
        idempotencyKey: `talent-slack-invite-${p.id}-${count + 1}`,
        replyTo: HR_REPLY_TO,
      });
      await supabaseAdmin
        .from("talent_profiles")
        .update({
          slack_invite_sent_at: new Date().toISOString(),
          slack_invite_count: count + 1,
        })
        .eq("id", p.id);
      result.reminded++;
    } catch (e) {
      const message = (e as Error).message;
      // Slack's email lookup allows about 100 a minute. When it says slow down, stop this
      // run cleanly; the next run carries on where this one stopped.
      const status = (e as { status?: number }).status;
      const code = (e as { code?: string }).code;
      // Same for the email service's workspace-wide hourly limit (HTTP 429 "rate_limited"):
      // stop instead of letting one person's invite eat the whole run (27 Nov 2026).
      if (/ratelimited|rate limit|\[429\]/i.test(message) || status === 429 || code === "rate_limited") {
        result.checked--;
        break;
      }
      result.failed++;
      console.error("talent pool sync failed", p.id, message);
    }
  }
  if (newcomers.length) {
    const tags = newcomers.map((id) => `<@${id}>`);
    const list =
      tags.length === 1 ? tags[0] : `${tags.slice(0, -1).join(", ")} and ${tags[tags.length - 1]}`;
    try {
      await postChannelMessage(
        SLACK_GENERAL_CHANNEL_ID,
        `Welcome, ${list}, to the Tech Faculty talent pool. Updates, assessments and new paid tasks are shared here.`,
      );
    } catch (e) {
      console.error("talent pool welcome post failed", (e as Error).message);
    }
  }
  return result;
}
