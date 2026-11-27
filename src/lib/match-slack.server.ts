// Server-only: Slack + email side effects of a match changing stage.
// Shared by the admin buttons, auto-matching and the HR API.

const MATCH_EMAIL_STATUSES = ["approved", "accepted", "trial", "assessment", "interview", "hired", "declined"];

/**
 * Matched (approved) -> general talent channel.
 * Selected (accepted / hired / onboarded) -> that project's own channel too.
 */
export async function syncMatchSlack(matchId: string): Promise<{ ok: boolean; notes: string[] }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { SLACK_GENERAL_CHANNEL_ID, findSlackUserByEmail, inviteToChannel, postChannelMessage } = await import(
    "@/lib/slack.server"
  );

  const { data: match } = await supabaseAdmin
    .from("role_matches")
    .select("id, status, talent_profile_id, role_id, talent_profiles(id, full_name, email, slack_user_id), talent_roles(title, company, slack_channel_id)")
    .eq("id", matchId)
    .maybeSingle();
  if (!match) return { ok: false, notes: ["Match not found"] };

  const profile = match.talent_profiles;
  const role = match.talent_roles;
  const notes: string[] = [];
  const { isOffLimits } = await import("@/lib/off-limits");
  if (isOffLimits({ name: profile?.full_name, slackUserId: profile?.slack_user_id })) {
    return { ok: false, notes: ["This person is on the do-not-contact list. No Slack invite was sent."] };
  }

  let slackUserId: string | null = profile?.slack_user_id ?? null;
  try {
    if (!slackUserId) {
      slackUserId = await findSlackUserByEmail(profile?.email);
      if (slackUserId && profile) {
        await supabaseAdmin.from("talent_profiles").update({ slack_user_id: slackUserId }).eq("id", profile.id);
      }
    }
  } catch (e) {
    return { ok: false, notes: [(e as Error).message] };
  }

  if (!slackUserId) {
    return {
      ok: false,
      notes: [`${profile?.full_name ?? "This talent"} has no Slack account on ${profile?.email ?? "their email"} yet. Invite them to the workspace first.`],
    };
  }

  const wantsGeneral = ["approved", "accepted", "trial", "assessment", "interview", "hired", "onboarded", "offer_sent", "shortlisted", "interviewed"].includes(match.status);
  // Bill, 27 Nov 2026 (Slack audit, replaces the 22 Nov rule): a match alone no longer adds anyone to the
  // project's private channel. Matched talent get their free entry task by DM first; the role channel
  // follows once an entry task is approved (addToRoleChannelsAfterEntry) or when they are selected.
  const wantsProject = ["accepted", "hired", "onboarded"].includes(match.status);

  if (wantsGeneral) {
    try {
      const outcome = await inviteToChannel(SLACK_GENERAL_CHANNEL_ID, slackUserId);
      notes.push(outcome === "invited" ? "Added to the general talent channel." : "Already in the general talent channel.");
      if (outcome === "invited" && profile) {
        await supabaseAdmin.from("talent_profiles").update({ slack_general_joined_at: new Date().toISOString() }).eq("id", profile.id);
        await postChannelMessage(
          SLACK_GENERAL_CHANNEL_ID,
          `Welcome <@${slackUserId}> to the Tech Faculty talent pool. Matched to *${role?.title ?? "a project"}*.`,
        );
      }
    } catch (e) {
      notes.push(`General channel: ${(e as Error).message}`);
    }
  }

  if (wantsProject) {
    if (!role?.slack_channel_id) {
      notes.push("No Slack channel is set for this project yet — pick one in the project workspace fields.");
    } else {
      try {
        const outcome = await inviteToChannel(role.slack_channel_id, slackUserId);
        notes.push(outcome === "invited" ? "Added to the project Slack channel." : "Already in the project Slack channel.");
        if (outcome === "invited") {
          await postChannelMessage(
            role.slack_channel_id,
            `<@${slackUserId}> has been selected for *${role?.title ?? "this project"}*${role?.company ? ` (${role.company})` : ""}. Welcome aboard.`,
          );
        }
        await supabaseAdmin.from("role_matches").update({ slack_invited_at: new Date().toISOString() }).eq("id", match.id);
      } catch (e) {
        notes.push(`Project channel: ${(e as Error).message}`);
      }
    }
  }

  if (!wantsGeneral) notes.push("This status does not trigger Slack access.");
  return { ok: true, notes };
}

/**
 * Bill, 27 Nov 2026: role channels only after the free entry task is approved. Called when an entry
 * claim turns approved; adds the talent to the private channel of each role they are matched to.
 */
export async function addToRoleChannelsAfterEntry(talentProfileId: string): Promise<number> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { findSlackUserByEmail, inviteToChannel, postChannelMessage } = await import("@/lib/slack.server");
  const { isOffLimits } = await import("@/lib/off-limits");
  const { data: rows } = await supabaseAdmin
    .from("role_matches")
    .select("id, talent_profiles(id, full_name, email, slack_user_id), talent_roles(title, slack_channel_id)")
    .eq("talent_profile_id", talentProfileId)
    .in("status", ["approved", "trial", "accepted", "hired", "onboarded"])
    .is("slack_invited_at", null);
  let added = 0;
  for (const m of rows ?? []) {
    const p = m.talent_profiles;
    const channel = m.talent_roles?.slack_channel_id;
    if (!p || !channel || isOffLimits({ name: p.full_name, slackUserId: p.slack_user_id })) continue;
    try {
      const slackUserId = p.slack_user_id ?? (await findSlackUserByEmail(p.email));
      if (!slackUserId) continue;
      const outcome = await inviteToChannel(channel, slackUserId);
      if (outcome === "invited") {
        added++;
        await postChannelMessage(channel, `Welcome <@${slackUserId}> to *${m.talent_roles?.title ?? "this project"}*. Your free entry task is approved, so paid tasks are open for you now. Task briefs and submissions stay in your DM.`);
      }
      await supabaseAdmin.from("role_matches").update({ slack_invited_at: new Date().toISOString() }).eq("id", m.id);
    } catch (e) {
      console.error("role channel after entry failed", m.id, (e as Error).message);
    }
  }
  return added;
}

/** Sends the existing "match / selection update" email when the stage has one. */
export async function sendMatchEmail(matchId: string): Promise<void> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
  const { data: m } = await supabaseAdmin
    .from("role_matches")
    .select("id, status, trial_started_at, trial_due_at, talent_profiles(full_name, email, slack_user_id, task_family), talent_roles(title, company, assessment_url, interview_url, interview_channel, work_trial_works, work_trial_days, trial_brief, slack_channel_url, whatsapp_group_url)")
    .eq("id", matchId)
    .maybeSingle();
  if (!m || !MATCH_EMAIL_STATUSES.includes(m.status) || !m.talent_profiles?.email) return;
  // "Declined" is only emailed when it closes a work trial; other declines (talent said no,
  // staff skipped a suggestion) stay silent as before.
  if (m.status === "declined" && !m.trial_started_at) return;
  const status = m.status === "declined" ? "trial_declined" : m.status;
  const r = m.talent_roles;
  const { SLACK_JOIN_URL } = await import("@/data/coursePrograms");
  const { HR_REPLY_TO } = await import("@/lib/hr-api-rules");
  // Talent not yet in the workspace can't be added to the pool, so the email carries the join link.
  const slackUrl = m.talent_profiles.slack_user_id ? null : SLACK_JOIN_URL;
  // Bill, 27 Nov 2026: the email lists the same free entry tasks as the Slack DM and the dashboard.
  let entryTasks: { id: string; title: string; doneWhen: string | null }[] | undefined;
  if (status === "approved" || status === "trial") {
    const { entryTaskMenu } = await import("@/lib/task-bank");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: bank } = await (supabaseAdmin as any).from("task_bank").select("id, family, title, done_when, use_as, status, sort");
    entryTasks = entryTaskMenu(bank ?? [], m.talent_profiles.task_family).map((t) => ({ id: t.id, title: t.title, doneWhen: t.done_when }));
  }
  try {
    await sendTemplateEmail("match-update", m.talent_profiles.email, {
      templateData: {
        name: m.talent_profiles.full_name, roleTitle: r?.title, company: r?.company, status,
        assessmentUrl: r?.assessment_url, interviewUrl: r?.interview_url, interviewChannel: r?.interview_channel, slackUrl,
        projectSlackUrl: r?.slack_channel_url, groupUrl: r?.whatsapp_group_url,
        trialWorks: r?.work_trial_works, trialDays: r?.work_trial_days, trialDueAt: m.trial_due_at, trialBrief: r?.trial_brief,
        entryTasks,
      },
      idempotencyKey: `match-update-${m.id}-${status}`,
      replyTo: HR_REPLY_TO,
    });
  } catch (e) {
    console.error("match email failed", (e as Error).message);
  }
}

/** Email + Slack after a match moves stage, never throwing. */
export async function afterMatchStageChange(matchId: string): Promise<void> {
  await sendMatchEmail(matchId);
  try {
    await syncMatchSlack(matchId);
  } catch (e) {
    console.error("match slack failed", (e as Error).message);
  }
}

/**
 * Retries the talent-pool invite for matched talent who had no Slack account when they were matched.
 * Runs with each auto-match rescan, so joining the workspace later is enough.
 */
export async function retryPendingSlackPool(): Promise<{ checked: number; added: number }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin
    .from("role_matches")
    .select("id, talent_profile_id, talent_profiles!inner(slack_general_joined_at)")
    .in("status", ["approved", "accepted", "assessment", "interview", "hired", "onboarded"])
    .is("talent_profiles.slack_general_joined_at", null)
    .limit(200);
  const seen = new Set<string>();
  let added = 0;
  for (const row of data ?? []) {
    if (seen.has(row.talent_profile_id)) continue;
    seen.add(row.talent_profile_id);
    try {
      const res = await syncMatchSlack(row.id);
      if (res.notes.includes("Added to the general talent channel.")) added++;
      // Joined before this column existed: stamp it so we stop rechecking them.
      if (res.notes.includes("Already in the general talent channel.")) {
        await supabaseAdmin.from("talent_profiles").update({ slack_general_joined_at: new Date().toISOString() }).eq("id", row.talent_profile_id);
      }
    } catch (e) {
      console.error("slack pool retry failed", (e as Error).message);
    }
  }
  return { checked: seen.size, added };
}

/** Slack-safe channel name for a project role, e.g. proj-frontend-developer-1234. */
export function projectChannelName(slug: string): string {
  const clean = slug.toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
  return `proj-${clean}`.slice(0, 80);
}

/**
 * Gives every published role without a Slack channel its own #proj-… channel,
 * saves the link on the role, and adds anyone already selected for it.
 * Roles that already have a channel or a channel link (set by hand or earlier) are left alone.
 */
export async function ensureProjectChannels(roleIds?: string[]): Promise<{ created: number; failed: string[] }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { ensureChannel } = await import("@/lib/slack.server");
  let q = supabaseAdmin
    .from("talent_roles")
    .select("id, slug, title, company")
    .eq("status", "published")
    .is("slack_channel_id", null)
    .is("slack_channel_url", null);
  if (roleIds?.length) q = q.in("id", roleIds);
  const { data: roles } = await q;

  const out = { created: 0, failed: [] as string[] };
  for (const role of roles ?? []) {
    try {
      const channel = await ensureChannel(projectChannelName(role.slug), `${role.title} · ${role.company}`);
      await supabaseAdmin
        .from("talent_roles")
        .update({
          slack_channel_id: channel.id,
          slack_channel_url: `https://slack.com/app_redirect?channel=${channel.id}`,
        })
        .eq("id", role.id);
      await supabaseAdmin.from("admin_audit_log").insert({
        action: "slack.channel_created",
        actor_email: "automation",
        target_table: "talent_roles",
        target_id: role.id,
        subject: role.title,
        details: { channel: `#${channel.name}` },
      });
      out.created++;

      const { data: selected } = await supabaseAdmin
        .from("role_matches")
        .select("id")
        .eq("role_id", role.id)
        .in("status", ["accepted", "hired", "onboarded"]);
      for (const m of selected ?? []) await syncMatchSlack(m.id).catch(() => undefined);
    } catch (e) {
      console.error("project channel failed", role.id, (e as Error).message);
      out.failed.push(role.title);
    }
  }
  return out;
}
