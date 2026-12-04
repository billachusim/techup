// Slack -> Tech Faculty Work mirror (Bill, 4 Dec 2026). Every 10 minutes, pg_cron calls
// /api/public/jobs/slack-mirror. No AI. One way only for now: Slack -> app.
//  1. People: every Slack member lands in app_slack_people (name, photo, email for matching).
//  2. Channels: every channel except #random lands as a channel with the same name, topic, privacy and
//     members. Its whole visible history is copied (older pages first run, then new messages), with
//     threads, reactions and file details.
//  3. DMs between our Slack account and members keep landing in their app desk chats, as before.
// Slack allows ~50 history calls a minute, so each run does a bounded slice and continues next time.
import type { SupabaseClient } from "@supabase/supabase-js";
import { slackGet } from "@/lib/slack.server";

const RANDOM_ID = process.env["SLACK_RANDOM_ID"] || "C05DB1ZBAG7"; // never copied, never touched
const MAX_CALLS = 40;
const RECHECK_DAYS = 7; // new thread replies on messages up to a week old are picked up

type SlackFile = {
  id?: string;
  name?: string;
  title?: string;
  mimetype?: string;
  size?: number;
  permalink?: string;
};
type SlackMsg = {
  ts: string;
  user?: string;
  bot_id?: string;
  bot_profile?: { name?: string };
  username?: string;
  subtype?: string;
  text?: string;
  files?: SlackFile[];
  thread_ts?: string;
  reply_count?: number;
  latest_reply?: string;
  reactions?: { name: string; count: number; users?: string[] }[];
};
type SlackChannel = {
  id: string;
  name?: string;
  user?: string;
  is_im?: boolean;
  is_private?: boolean;
  is_archived?: boolean;
  topic?: { value?: string };
  purpose?: { value?: string };
};
type SlackAny = {
  ok: boolean;
  error?: string;
  user_id?: string;
  channels?: SlackChannel[];
  members?: unknown[];
  messages?: SlackMsg[];
  has_more?: boolean;
  response_metadata?: { next_cursor?: string };
};
type SlackUser = {
  id: string;
  name?: string;
  deleted?: boolean;
  is_bot?: boolean;
  is_admin?: boolean;
  real_name?: string;
  profile?: {
    display_name?: string;
    real_name?: string;
    title?: string;
    email?: string;
    image_192?: string;
    image_72?: string;
  };
};
type MirrorRow = {
  channel_id: string;
  kind: "im" | "channel";
  name: string | null;
  slack_user_id: string | null;
  last_ts: string | null;
  seeded: boolean;
  copied: number;
  checked_at: string | null;
  backfill_cursor: string | null;
  backfill_done: boolean;
  threads_pending: string[] | null;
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

function kindFor(mime: string): string {
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("audio/")) return "audio";
  return "file";
}

/** File details only: the files themselves stay on Slack (its links need a Slack sign-in). */
function attachmentsOf(m: SlackMsg) {
  return (m.files ?? []).map((f) => {
    const mime = f.mimetype || "application/octet-stream";
    return {
      name: f.title || f.name || "file",
      mime,
      size: f.size ?? null,
      kind: kindFor(mime),
      url: f.permalink ?? null,
      slack_file_id: f.id ?? null,
      source: "slack",
    };
  });
}

function dmBody(m: SlackMsg, names: Map<string, string>): string {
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
  "channel_archive",
  "channel_unarchive",
  "group_join",
  "group_leave",
  "group_topic",
  "group_purpose",
  "group_name",
  "message_deleted",
  "message_changed",
  "bot_add",
  "bot_remove",
  "pinned_item",
  "unpinned_item",
]);

function channelRow(m: SlackMsg, names: Map<string, string>) {
  return {
    ts: m.ts,
    user: m.user ?? null,
    label: m.user
      ? undefined
      : m.bot_profile?.name || m.username || "Tech Faculty",
    body: slackToText(m.text ?? "", names).slice(0, 4000),
    thread_ts: m.thread_ts ?? null,
    broadcast: m.subtype === "thread_broadcast",
    attachments: attachmentsOf(m),
    reactions: (m.reactions ?? []).map((r) => ({
      name: r.name,
      count: r.count,
      users: r.users ?? [],
    })),
  };
}

export async function runSlackMirror(db: SupabaseClient) {
  const report = {
    people: 0,
    linked: 0,
    channels: 0,
    ims: 0,
    channelsChecked: 0,
    threadsRead: 0,
    calls: 0,
    added: 0,
    updated: 0,
    duplicates: 0,
    skipped: 0,
    unmatched: 0,
    errors: [] as string[],
  };
  const call = async (m: string, q?: Record<string, string>) => {
    report.calls++;
    return get(m, q);
  };

  const me = await call("auth.test");
  if (!me.ok) throw new Error(`Slack auth.test failed: ${me.error}`);
  const selfId = me.user_id ?? "";

  // ---------- 1. People ----------
  const names = new Map<string, string>();
  let cursor = "";
  for (let i = 0; i < 5; i++) {
    const r = await call("users.list", {
      limit: "1000",
      ...(cursor ? { cursor } : {}),
    });
    if (!r.ok) {
      report.errors.push(`users.list: ${r.error}`);
      break;
    }
    const users = (r.members ?? []) as SlackUser[];
    const rows = users.map((u) => {
      const name =
        u.profile?.display_name ||
        u.profile?.real_name ||
        u.real_name ||
        u.name ||
        "Slack member";
      names.set(u.id, name);
      return {
        id: u.id,
        name,
        real_name: u.profile?.real_name || u.real_name || null,
        title: u.profile?.title || null,
        avatar: u.profile?.image_192 || u.profile?.image_72 || null,
        email: u.profile?.email || null,
        is_bot: !!u.is_bot,
        deleted: !!u.deleted,
        is_admin: !!u.is_admin,
      };
    });
    if (rows.length) {
      const { data, error } = await db.rpc("app_slack_import_people", {
        p_rows: rows,
      });
      if (error) report.errors.push(`people: ${error.message}`);
      else report.people += Number(data) || 0;
    }
    cursor = r.response_metadata?.next_cursor ?? "";
    if (!cursor) break;
  }
  {
    const { data, error } = await db.rpc("app_slack_link_people", {});
    if (error) report.errors.push(`link: ${error.message}`);
    else report.linked = Number(data) || 0;
  }

  // ---------- 2. Channel and DM lists ----------
  const channels: SlackChannel[] = [];
  const ims: { id: string; user: string }[] = [];
  cursor = "";
  for (let i = 0; i < 10; i++) {
    const r = await call("conversations.list", {
      types: "public_channel,private_channel,im",
      limit: "1000",
      ...(cursor ? { cursor } : {}),
    });
    if (!r.ok) {
      report.errors.push(`conversations.list: ${r.error}`);
      break;
    }
    for (const c of r.channels ?? []) {
      if (c.is_im) {
        if (c.user) ims.push({ id: c.id, user: c.user });
      } else if (c.id !== RANDOM_ID) channels.push(c);
    }
    cursor = r.response_metadata?.next_cursor ?? "";
    if (!cursor) break;
  }
  report.channels = channels.length;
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
    ...channels.map((c) => ({
      channel_id: c.id,
      kind: "channel" as const,
      slack_user_id: null,
    })),
  ];
  if (want.length)
    await db
      .from("app_slack_mirror")
      .upsert(want, { onConflict: "channel_id", ignoreDuplicates: true });
  const channelInfo = new Map(channels.map((c) => [c.id, c]));

  // Slack id -> member (for DMs).
  const members = new Map<string, string>();
  {
    const { data } = await db
      .from("app_slack_people")
      .select("slack_user_id, user_id")
      .not("user_id", "is", null);
    for (const r of (data ?? []) as {
      slack_user_id: string;
      user_id: string;
    }[])
      members.set(r.slack_user_id, r.user_id);
  }

  // ---------- 3. Work through what was checked longest ago ----------
  const { data: state } = await db
    .from("app_slack_mirror")
    .select("*")
    .order("checked_at", { ascending: true, nullsFirst: true })
    .limit(400);
  const queue = ((state ?? []) as MirrorRow[]).filter((s) =>
    s.kind === "channel"
      ? channelInfo.has(s.channel_id)
      : !!s.slack_user_id && !skip.has(s.slack_user_id),
  );
  // Channels still being copied, and channels with threads waiting, go first.
  const rank = (s: MirrorRow) =>
    s.kind === "channel" &&
    (!s.backfill_done || (s.threads_pending ?? []).length)
      ? 0
      : 1;
  queue.sort((a, b) => rank(a) - rank(b));

  for (const s of queue) {
    if (report.calls >= MAX_CALLS) break;
    if (s.kind === "im") await mirrorDm(s);
    else await mirrorChannel(s);
  }
  return report;

  // ---------- DMs (unchanged behaviour) ----------
  async function mirrorDm(s: MirrorRow) {
    const memberId = s.slack_user_id ? members.get(s.slack_user_id) : undefined;
    if (!memberId) {
      report.unmatched++;
      await db
        .from("app_slack_mirror")
        .update({
          checked_at: new Date().toISOString(),
          note: "No app account for this Slack member yet",
        })
        .eq("channel_id", s.channel_id);
      return;
    }
    let newest = s.last_ts;
    let pageCursor = "";
    let complete = false;
    let copied = 0;
    while (report.calls < MAX_CALLS) {
      const q: Record<string, string> = {
        channel: s.channel_id,
        limit: "200",
        inclusive: "false",
      };
      if (s.last_ts) q["oldest"] = s.last_ts;
      if (pageCursor) q["cursor"] = pageCursor;
      const r = await call("conversations.history", q);
      if (!r.ok) {
        report.errors.push(`${s.channel_id}: ${r.error}`);
        break;
      }
      const rows: Record<string, unknown>[] = [];
      for (const m of r.messages ?? []) {
        if (m.subtype && SKIP_SUBTYPES.has(m.subtype)) continue;
        if (m.thread_ts && m.thread_ts !== m.ts) continue;
        const body = dmBody(m, names);
        if (!body) continue;
        rows.push({
          user_id: memberId,
          ref: `${s.channel_id}:${m.ts}`,
          at: new Date(Number(m.ts) * 1000).toISOString(),
          from_us:
            m.user === selfId || (!!m.bot_id && m.user !== s.slack_user_id),
          body,
        });
        if (!newest || Number(m.ts) > Number(newest)) newest = m.ts;
      }
      if (rows.length) {
        const { data, error } = await db.rpc("app_mirror_slack_rows", {
          p_rows: rows,
        });
        if (error) {
          report.errors.push(`${s.channel_id}: ${error.message}`);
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
      if (!r.has_more || !pageCursor) {
        complete = true;
        break;
      }
    }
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

  // ---------- Channels ----------
  async function importRows(
    conv: string,
    rows: ReturnType<typeof channelRow>[],
  ) {
    let added = 0;
    for (let i = 0; i < rows.length; i += 400) {
      const { data, error } = await db.rpc("app_slack_import_messages", {
        p_conv: conv,
        p_rows: rows.slice(i, i + 400),
      });
      if (error) {
        report.errors.push(`messages: ${error.message}`);
        return added;
      }
      const res = data as { added: number; updated: number; skipped: number };
      report.added += res.added;
      report.updated += res.updated;
      report.skipped += res.skipped;
      added += res.added;
    }
    return added;
  }

  async function channelMembers(id: string): Promise<string[] | null> {
    const out: string[] = [];
    let c = "";
    for (let i = 0; i < 10 && report.calls < MAX_CALLS; i++) {
      const r = await call("conversations.members", {
        channel: id,
        limit: "1000",
        ...(c ? { cursor: c } : {}),
      });
      if (!r.ok) {
        report.errors.push(`${id} members: ${r.error}`);
        return null;
      }
      out.push(...((r.members ?? []) as string[]));
      c = r.response_metadata?.next_cursor ?? "";
      if (!c) return out;
    }
    return null; // ran out of budget: keep the old member list this time
  }

  async function mirrorChannel(s: MirrorRow) {
    const info = channelInfo.get(s.channel_id)!;
    const mem = await channelMembers(s.channel_id);
    const { data: conv, error: convErr } = await db.rpc(
      "app_slack_import_channel",
      {
        p: {
          id: info.id,
          name: info.name,
          topic: info.topic?.value ?? "",
          purpose: info.purpose?.value ?? "",
          is_private: !!info.is_private,
          is_archived: !!info.is_archived,
          ...(mem ? { members: mem } : {}),
        },
      },
    );
    if (convErr || !conv) {
      report.errors.push(
        `${s.channel_id} channel: ${convErr?.message ?? "no id"}`,
      );
      await db
        .from("app_slack_mirror")
        .update({
          checked_at: new Date().toISOString(),
          note: convErr?.message ?? null,
        })
        .eq("channel_id", s.channel_id);
      return;
    }
    const convId = conv as string;
    const checkedEpoch = s.checked_at ? Date.parse(s.checked_at) / 1000 : 0;
    const pending = new Set(s.threads_pending ?? []);
    let newest = s.last_ts;
    let copied = 0;
    let backfillCursor = s.backfill_cursor;
    let backfillDone = s.backfill_done;
    const note = (m: SlackMsg) => {
      if (
        (m.reply_count ?? 0) > 0 &&
        (!backfillDone || Number(m.latest_reply ?? 0) > checkedEpoch)
      )
        pending.add(m.ts);
      if (!newest || Number(m.ts) > Number(newest)) newest = m.ts;
    };
    const keep = (m: SlackMsg) =>
      !(m.subtype && SKIP_SUBTYPES.has(m.subtype)) &&
      !(
        m.thread_ts &&
        m.thread_ts !== m.ts &&
        m.subtype !== "thread_broadcast"
      );

    if (!backfillDone) {
      // Whole history, newest page first, one page per call, resumed next run from the saved cursor.
      while (report.calls < MAX_CALLS) {
        const r = await call("conversations.history", {
          channel: s.channel_id,
          limit: "200",
          ...(backfillCursor ? { cursor: backfillCursor } : {}),
        });
        if (!r.ok) {
          report.errors.push(`${s.channel_id}: ${r.error}`);
          break;
        }
        const msgs = (r.messages ?? []).filter(keep);
        msgs.forEach(note);
        copied += await importRows(
          convId,
          msgs.map((m) => channelRow(m, names)).reverse(),
        );
        backfillCursor = r.response_metadata?.next_cursor || null;
        if (!r.has_more || !backfillCursor) {
          backfillDone = true;
          backfillCursor = null;
          break;
        }
      }
    } else if (report.calls < MAX_CALLS) {
      // New messages, plus a look back a week so new replies on recent threads are found.
      const since = Math.min(
        Number(s.last_ts ?? 0) || Infinity,
        Date.now() / 1000 - RECHECK_DAYS * 86400,
      );
      let c = "";
      while (report.calls < MAX_CALLS) {
        const r = await call("conversations.history", {
          channel: s.channel_id,
          limit: "200",
          oldest: String(since),
          ...(c ? { cursor: c } : {}),
        });
        if (!r.ok) {
          report.errors.push(`${s.channel_id}: ${r.error}`);
          break;
        }
        const msgs = (r.messages ?? []).filter(keep);
        msgs.forEach(note);
        copied += await importRows(
          convId,
          msgs.map((m) => channelRow(m, names)).reverse(),
        );
        c = r.response_metadata?.next_cursor ?? "";
        if (!r.has_more || !c) break;
      }
    }

    // Thread replies.
    for (const ts of [...pending]) {
      if (report.calls >= MAX_CALLS) break;
      let c = "";
      let ok = true;
      const rows: ReturnType<typeof channelRow>[] = [];
      for (let i = 0; i < 20; i++) {
        if (report.calls >= MAX_CALLS) {
          ok = false;
          break;
        }
        const r = await call("conversations.replies", {
          channel: s.channel_id,
          ts,
          limit: "200",
          ...(c ? { cursor: c } : {}),
        });
        if (!r.ok) {
          report.errors.push(`${s.channel_id} thread ${ts}: ${r.error}`);
          break; // thread gone: drop it
        }
        for (const m of r.messages ?? [])
          if (m.ts !== ts && !(m.subtype && SKIP_SUBTYPES.has(m.subtype)))
            rows.push(channelRow(m, names));
        c = r.response_metadata?.next_cursor ?? "";
        if (!r.has_more || !c) break;
      }
      if (!ok) break;
      copied += await importRows(convId, rows);
      pending.delete(ts);
      report.threadsRead++;
    }

    await db
      .from("app_slack_mirror")
      .update({
        checked_at: new Date().toISOString(),
        name: info.name ?? null,
        last_ts: newest,
        seeded: backfillDone,
        backfill_cursor: backfillCursor,
        backfill_done: backfillDone,
        threads_pending: [...pending].slice(0, 2000),
        copied: (s.copied ?? 0) + copied,
        note: null,
      })
      .eq("channel_id", s.channel_id);
    report.channelsChecked++;
  }
}
