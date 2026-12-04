// Automatic Slack welcome DM with the free entry task (Bill, 27 Nov 2026, Slack audit).
// Sent once per Slack member when they join the workspace (team_join event) or when the daily
// talent sync adds them to #general. The menu comes from task_bank, the same rows the
// dashboard shows, so the Slack DM, the emails and the dashboard always carry the same copy.
import { entryTaskMenu, entryWelcomeText, type EntryTaskRow } from "@/lib/task-bank";
import { isOffLimits } from "@/lib/off-limits";

// slack_welcome_dms is new and not in the generated types yet.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = any;

export type WelcomeOutcome = "sent" | "already_sent" | "off_limits" | "no_tasks" | "failed";

export async function sendSlackWelcome(
  slackUserId: string,
  opts: { email?: string | null; name?: string | null; source?: string } = {},
): Promise<WelcomeOutcome> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { sendDirectMessage, slackGet } = await import("@/lib/slack.server");
  const db = supabaseAdmin as Db;

  // Fail closed: if we cannot read the record (e.g. table missing), send nothing, so nobody is DM'd twice.
  const { data: done, error: readError } = await db.from("slack_welcome_dms").select("slack_user_id").eq("slack_user_id", slackUserId).maybeSingle();
  if (readError) {
    console.error("slack_welcome_dms unreadable, welcome DM skipped", readError.message);
    return "failed";
  }
  if (done) return "already_sent";

  let email = opts.email ?? null;
  let name = opts.name ?? null;
  const tfw = slackUserId.startsWith("tfw:"); // a TF Work account (from Sunday 6 Dec), not Slack
  if (!tfw && (!email || !name)) {
    try {
      const info = await slackGet("users.info", { user: slackUserId });
      const user = info.user as { is_bot?: boolean; deleted?: boolean; real_name?: string; profile?: { email?: string; real_name?: string } } | undefined;
      if (info.ok) {
        if (user?.is_bot || user?.deleted) return "failed";
        email = email ?? user?.profile?.email ?? null;
        name = name ?? user?.real_name ?? user?.profile?.real_name ?? null;
      }
    } catch (e) {
      console.error("slack users.info failed", (e as Error).message);
    }
  }
  if (isOffLimits({ name, slackUserId })) return "off_limits";

  let profile: { id: string; full_name: string | null; task_family: string | null } | null = null;
  if (email) {
    const { data } = await db.from("talent_profiles").select("id, full_name, task_family").ilike("email", email).limit(1).maybeSingle();
    profile = data ?? null;
  }
  if (isOffLimits({ name: profile?.full_name })) return "off_limits";

  const { data: tasks } = await db.from("task_bank").select("id, family, title, done_when, use_as, status, sort");
  const menu = entryTaskMenu((tasks ?? []) as EntryTaskRow[], profile?.task_family);
  if (!menu.length) return "no_tasks";

  const firstName = (profile?.full_name ?? name ?? "").trim().split(/\s+/)[0] || null;
  // Claim the row first (a second, overlapping run then sees it and skips), then send.
  const { error: claimError } = await db.from("slack_welcome_dms").insert(
    { slack_user_id: slackUserId, talent_profile_id: profile?.id ?? null, task_ids: menu.map((t) => t.id), source: opts.source ?? "auto", sent_at: new Date().toISOString() },
  );
  if (claimError) return claimError.code === "23505" ? "already_sent" : "failed";
  const ok = await sendDirectMessage(slackUserId, entryWelcomeText(menu, { firstName }));
  if (!ok) {
    await db.from("slack_welcome_dms").delete().eq("slack_user_id", slackUserId);
    return "failed";
  }
  if (profile && !tfw) {
    await db.from("talent_profiles").update({ slack_user_id: slackUserId }).eq("id", profile.id).is("slack_user_id", null);
  }
  return "sent";
}
