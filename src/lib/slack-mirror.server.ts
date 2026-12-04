// Slack -> app mirror (Bill, 4 Dec 2026). Every 10 minutes, pg_cron calls /api/public/jobs/slack-mirror.
// It copies Slack DMs between our Slack account and members into their app desk chats (first run: the
// whole history), and #talents-general / #students-general into the app's Talents and Students lounges.
// No AI is used. One way only: Slack -> app. Rows land through app_mirror_slack_rows (service role).
import type { SupabaseClient } from "@supabase/supabase-js";
import { slackGet } from "@/lib/slack.server";

const LOUNGES: Record<string, "talents" | "students"> = {
  [process.env["SLACK_TALENTS_GENERAL_ID"] || "C0CNHHA546L"]: "talents",
  [process.env["SLACK_STUDENTS_GENERAL_ID"] || "C0C5G8M39T7"]: "students",
};
const MAX_HISTORY_CALLS = 35; // Slack allows ~50 history calls a minute; stay under it each run.

type SlackMsg = {
  ts: string;
  user?: string;
  bot_id?: string;
  subtype?: string;
  text?: string;
  files?: { name?: string; title?: string }[];
  thread_ts?: string;
};
type SlackAny = {
  ok: boolean;
  error?: string;
  user_id?: string;
  channels?: { id: string; user?: string; is_im?: boolean }[];
  members?: {
    id: string;
    deleted?: boolean;
    is_bot?: boolean;
    real_name?: string;
    profile?: { display_name?: string; real_name?: string };
  }[];
  messages?: SlackMsg[];
  has_more?: boolean;
  response_metadata?: { next_cursor?: string };
};
type MirrorRow = {
  channel_id: string;
  kind: "im" | "channel";
  slack_user_id: string | null;
  last_ts: string | null;
  seeded: boolean;
  copied: number;
  checked_at: string | null;
};

const get = (m: string, q?: Record<string, string>) =>
  slackGet(m, q) as unknown as Promise<SlackAny>;

/** Slack mrkdwn -> plain text the app shows. */
export function slackToText(text: string, names: Map<string, string>): string {
  return text
    .replace(
      /<@([UW][A-Z0-9]+)(?:\|[^>]*)?>/g,
      (_, id: string) => `@${names.get(id) ?? "someone"}`,
    )
    .replace(/<#[A-Z0-9]+\|([^>]+)>/g, "#$1")
    .replace(/<!(here|channel|everyone)>/g, "@$1")
    .replace(/<(https?:[^|>]+)\|([^>]+)>/g, "$2 ($1)")
    .replace(/<(https?:[^>]+)>/g, "$1")
    .replace(/<mailto:[^|>]+\|([^>]+)>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .trim();
}

function bodyOf(m: SlackMsg, names: Map<string, string>): string {
  const parts = [slackToText(m.text ?? "", names)];
  for (const f of m.files ?? [])
    parts.push(`[Shared a file on Slack: ${f.title || f.name || "file"}]`);
  return parts.filter(Boolean).join("\n").slice(0, 4000);
}

const SKIP_SUBTYPES = new Set([
  "channel_join",
  "channel_leave",
  "channel_topic",
  "channel_purpose",
  "channel_name",
  "message_deleted",
  "message_changed",
  "bot_add",
  "pinned_item",
]);

export async function runSlackMirror(db: SupabaseClient) {
  const report = {
    ims: 0,
    channelsChecked: 0,
    historyCalls: 0,
    added: 0,
    duplicates: 0,
    skipped: 0,
    unmatched: 0,
    errors: [] as string[],
  };

  const me = await get("auth.test");
  if (!me.ok) throw new Error(`Slack auth.test failed: ${me.error}`);
  const selfId = me.user_id ?? "";

  // Names for mentions and lounge posters without an account.
  const names = new Map<string, string>();
  let cursor = "";
  for (let i = 0; i < 5; i++) {
    const r = await get("users.list", {
      limit: "1000",
      ...(cursor ? { cursor } : {}),
    });
    if (!r.ok) break;
    for (const u of r.members ?? [])
      names.set(
        u.id,
        u.profile?.display_name ||
          u.profile?.real_name ||
          u.real_name ||
          "Slack member",
      );
    cursor = r.response_metadata?.next_cursor ?? "";
    if (!cursor) break;
  }

  // DM channels we have, registered in the state table.
  const ims: { id: string; user: string }[] = [];
  cursor = "";
  for (let i = 0; i < 10; i++) {
    const r = await get("conversations.list", {
      types: "im",
      limit: "1000",
      ...(cursor ? { cursor } : {}),
    });
    if (!r.ok) {
      report.errors.push(`conversations.list: ${r.error}`);
      break;
    }
    for (const c of r.channels ?? [])
      if (c.user) ims.push({ id: c.id, user: c.user });
    cursor = r.response_metadata?.next_cursor ?? "";
    if (!cursor) break;
  }
  report.ims = ims.length;

  const { data: skipRows } = await db
    .from("app_slack_mirror_skip")
    .select("slack_user_id");
  const skip = new Set(
    (skipRows ?? []).map((r: { slack_user_id: string }) => r.slack_user_id),
  );
  skip.add(selfId);

  const want = [
    ...ims
      .filter((c) => !skip.has(c.user))
      .map((c) => ({
        channel_id: c.id,
        kind: "im" as const,
        slack_user_id: c.user,
      })),
    ...Object.keys(LOUNGES).map((id) => ({
      channel_id: id,
      kind: "channel" as const,
      slack_user_id: null,
    })),
  ];
  if (want.length)
    await db
      .from("app_slack_mirror")
      .upsert(want, { onConflict: "channel_id", ignoreDuplicates: true });

  // Slack id -> member, from profiles and talent profiles.
  const slackIds = [
    ...new Set(ims.map((c) => c.user).concat([...names.keys()])),
  ];
  const members = new Map<string, string>();
  for (let i = 0; i < slackIds.length; i += 300) {
    const chunk = slackIds.slice(i, i + 300);
    const [p, t] = await Promise.all([
      db
        .from("profiles")
        .select("id, slack_user_id")
        .in("slack_user_id", chunk),
      db
        .from("talent_profiles")
        .select("user_id, slack_user_id")
        .in("slack_user_id", chunk)
        .not("user_id", "is", null),
    ]);
    for (const r of (t.data ?? []) as {
      user_id: string;
      slack_user_id: string;
    }[])
      members.set(r.slack_user_id, r.user_id);
    for (const r of (p.data ?? []) as { id: string; slack_user_id: string }[])
      members.set(r.slack_user_id, r.id);
  }

  // Work through the channels checked longest ago (lounges and unseeded DMs first).
  const { data: state } = await db
    .from("app_slack_mirror")
    .select("*")
    .order("checked_at", { ascending: true, nullsFirst: true })
    .limit(400);
  const queue = ((state ?? []) as MirrorRow[]).filter(
    (s) =>
      s.kind === "channel" || (s.slack_user_id && !skip.has(s.slack_user_id)),
  );
  queue.sort(
    (a, b) => (a.kind === "channel" ? -1 : 0) - (b.kind === "channel" ? -1 : 0),
  );

  for (const s of queue) {
    if (report.historyCalls >= MAX_HISTORY_CALLS) break;
    const memberId = s.slack_user_id ? members.get(s.slack_user_id) : undefined;
    if (s.kind === "im" && !memberId) {
      report.unmatched++;
      await db
        .from("app_slack_mirror")
        .update({
          checked_at: new Date().toISOString(),
          note: "No app account for this Slack member yet",
        })
        .eq("channel_id", s.channel_id);
      continue;
    }
    let newest = s.last_ts;
    let pageCursor = "";
    let done = false;
    let complete = false;
    let copied = 0;
    while (!done && report.historyCalls < MAX_HISTORY_CALLS) {
      report.historyCalls++;
      const q: Record<string, string> = {
        channel: s.channel_id,
        limit: "200",
        inclusive: "false",
      };
      if (s.last_ts) q["oldest"] = s.last_ts;
      if (pageCursor) q["cursor"] = pageCursor;
      const r = await get("conversations.history", q);
      if (!r.ok) {
        report.errors.push(`${s.channel_id}: ${r.error}`);
        done = true;
        break;
      }
      const rows: Record<string, unknown>[] = [];
      for (const m of r.messages ?? []) {
        if (m.subtype && SKIP_SUBTYPES.has(m.subtype)) continue;
        if (m.thread_ts && m.thread_ts !== m.ts) continue; // thread replies stay in Slack
        const body = bodyOf(m, names);
        if (!body) continue;
        const at = new Date(Number(m.ts) * 1000).toISOString();
        const fromUs =
          m.user === selfId || (!!m.bot_id && m.user !== s.slack_user_id);
        if (s.kind === "im") {
          rows.push({
            user_id: memberId,
            ref: `${s.channel_id}:${m.ts}`,
            at,
            from_us: fromUs,
            body,
          });
        } else {
          const sender = m.user ? members.get(m.user) : undefined;
          rows.push({
            lounge: LOUNGES[s.channel_id],
            ref: `${s.channel_id}:${m.ts}`,
            at,
            body,
            ...(sender && !fromUs
              ? { sender_id: sender }
              : {
                  label: fromUs
                    ? "Tech Faculty"
                    : `${names.get(m.user ?? "") ?? "Slack member"} (Slack)`,
                }),
          });
        }
        if (!newest || Number(m.ts) > Number(newest)) newest = m.ts;
      }
      if (rows.length) {
        const { data, error } = await db.rpc("app_mirror_slack_rows", {
          p_rows: rows,
        });
        if (error) {
          report.errors.push(`${s.channel_id}: ${error.message}`);
          done = true;
          break;
        }
        const res = data as {
          added: number;
          duplicates: number;
          skipped: number;
        };
        report.added += res.added;
        report.duplicates += res.duplicates;
        report.skipped += res.skipped;
        copied += res.added;
      }
      pageCursor = r.response_metadata?.next_cursor ?? "";
      // With `oldest` set Slack pages newest-first; keep paging until the gap is filled.
      if (!r.has_more || !pageCursor) {
        done = true;
        complete = true;
      }
    }
    // Only move the bookmark once the whole gap was read, so nothing is skipped.
    await db
      .from("app_slack_mirror")
      .update({
        checked_at: new Date().toISOString(),
        ...(complete ? { last_ts: newest, seeded: true } : {}),
        copied: (s.copied ?? 0) + copied,
        note: null,
      })
      .eq("channel_id", s.channel_id);
    report.channelsChecked++;
  }
  return report;
}
