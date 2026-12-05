// Slack -> Tech Faculty Work mirror (Bill, 4 Dec 2026). Every 10 minutes, pg_cron calls
// /api/public/jobs/slack-mirror. No AI. One way only for now: Slack -> app.
//  1. People: every Slack member lands in app_slack_people (name, photo, email for matching).
//  2. Channels: every channel except #random lands as a channel with the same name, topic, privacy and
//     members. Its whole visible history is copied (older pages first run, then new messages), with
//     threads, reactions and file details.
//  3. Group DMs the bot is in become Work group DMs.
//  4. The Tech Faculty NG account's own DMs and group DMs, read with its read-only user token
//     (SLACK_USER_TOKEN, from the "Mercor Data Export" Slack app). Skipped until that token is saved.
// Slack allows ~50 history calls a minute, so each run does a bounded slice and continues next time.
import type { SupabaseClient } from "@supabase/supabase-js";
import { slackGet } from "@/lib/slack.server";

const RANDOM_ID = process.env["SLACK_RANDOM_ID"] || "C05DB1ZBAG7"; // never copied, never touched
const MAX_CALLS = 40;
// The owner token has its own Slack rate limit: conversations.history allows about 50 calls a minute, and a run
// every 3 minutes at 130 calls is about 43 a minute. 60 a run left ~680 DMs re-read only every 1-2 hours (5 Dec).
const OWNER_MAX_CALLS = 130;
const OWNER_PARALLEL = 4; // chats read at the same time, so a bigger run doesn't take longer
const RECHECK_DAYS = 7;
// Every 6 hours (with the pins check) a channel is looked back 90 days, so a new reply on an older thread
// is still found: 5 Dec, a 09:20 reply under a September thread in #general never reached TF Work.
const DEEP_RECHECK_DAYS = 90;
const BACKFILL_PAGES = 2; // history pages per chat per run, so one long chat can't use the whole run
const HOT_SECS = 2 * 3600; // a chat with a message in the last 2 hours is re-read on every run
const MEMBERS_EVERY = 6 * 3600_000; // owner-read channels: member list refreshed every 6 hours
const BUSY_DM_EVERY = 6 * 60; // seconds between re-reads of a chat with a message today (not the last 2 hours)
const QUIET_DM_EVERY = 10 * 60; // seconds between re-reads of a DM with no message in the last day // new thread replies on messages up to a week old are picked up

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
  pinned_to?: string[];
  reactions?: { name: string; count: number; users?: string[] }[];
  edited?: { ts?: string };
};
type SlackChannel = {
  id: string;
  name?: string;
  user?: string;
  is_im?: boolean;
  is_mpim?: boolean;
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
  items?: { message?: { ts?: string } }[];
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
  pins_checked_at?: string | null;
  seeded: boolean;
  copied: number;
  checked_at: string | null;
  backfill_cursor: string | null;
  backfill_done: boolean;
  threads_pending: string[] | null;
};

const get = (m: string, q?: Record<string, string>) =>
  slackGet(m, q) as unknown as Promise<SlackAny>;

const OWNER_SLACK_ID = process.env["SLACK_OWNER_ID"] || "U05DRHRLT42"; // Tech Faculty NG

/** Slack Web API with the owner's read-only user token (direct, not through the bot connection). */
async function userGet(
  m: string,
  q?: Record<string, string>,
): Promise<SlackAny> {
  const qs = q ? `?${new URLSearchParams(q).toString()}` : "";
  const res = await fetch(`https://slack.com/api/${m}${qs}`, {
    headers: { Authorization: `Bearer ${process.env["SLACK_USER_TOKEN"]}` },
  });
  if (res.status === 429) return { ok: false, error: "ratelimited" };
  try {
    return (await res.json()) as SlackAny;
  } catch {
    return { ok: false, error: `HTTP ${res.status}` };
  }
}

/** Slack channel ids -> names, filled in by each copy run, so "<#C0CK6Q2HUCC>" reads "#general". */
const channelNames = new Map<string, string>();

/** Slack escapes &, < and >; some texts came through escaped twice ("&amp;amp;"). */
export function decodeSlackEntities(text: string): string {
  let t = text;
  for (let i = 0; i < 3 && /&amp;/.test(t); i++) t = t.replace(/&amp;/g, "&");
  return t.replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}

/** Slack mrkdwn -> plain text the app shows. */
export function slackToText(text: string, names: Map<string, string>): string {
  return decodeSlackEntities(
    text
      .replace(
        /<@([UW][A-Z0-9]+)(?:\|[^>]*)?>/g,
        (_, id: string) => `@${names.get(id) ?? "someone"}`,
      )
      .replace(/<#[A-Z0-9]+\|([^>]+)>/g, "#$1")
      .replace(
        /<#([CG][A-Z0-9]+)>/g,
        (_, id: string) => `#${channelNames.get(id) ?? "channel"}`,
      )
      .replace(/<!(here|channel|everyone)>/g, "@$1")
      .replace(/<(https?:[^|>]+)\|([^>]+)>/g, "$2 ($1)")
      .replace(/<(https?:[^>]+)>/g, "$1")
      .replace(/<mailto:[^|>]+\|([^>]+)>/g, "$1")
      .replace(/<tel:[^|>]+\|([^>]+)>/g, "$1"),
  ).trim();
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
    edited: m.edited?.ts ?? null,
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
    ownerCalls: 0,
    ownerDms: 0,
    ownerChannels: 0,
    ownerHot: 0,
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
  // Which Slack connection the shared channel/DM copier below uses, and its call budget.
  let api: (m: string, q?: Record<string, string>) => Promise<SlackAny> = call;
  let room = () => report.calls < MAX_CALLS;
  const ownerInfo = new Map<string, SlackChannel>();
  const joined = new Set<string>();
  const needOwner: MirrorRow[] = [];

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
      types: "public_channel,private_channel,mpim,im",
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
  for (const c of channels) if (c.name) channelNames.set(c.id, c.name);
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

  // ---------- 3. Work through what was checked longest ago ----------
  // Channels only: with 700+ owner DMs in the same table, "the 400 checked longest ago" left out any channel
  // read recently, so #general was read once at 08:24 and then never again (5 Dec audit, 10:01 post missing).
  const { data: state } = await db
    .from("app_slack_mirror")
    .select("*")
    .eq("kind", "channel")
    .order("checked_at", { ascending: true, nullsFirst: true })
    .limit(1000);
  // The website's Slack connection is the Tech Faculty bot, so its DMs are the bot's welcome DMs, not
  // the Tech Faculty NG account's conversations. Those need the owner's own Slack access, so bot DMs
  // are not copied here.
  const queue = ((state ?? []) as MirrorRow[]).filter(
    (s) => s.kind === "channel" && channelInfo.has(s.channel_id),
  );
  // Channels still being copied, and channels with threads waiting, go first.
  const rank = (s: MirrorRow) =>
    !s.checked_at || !s.backfill_done || (s.threads_pending ?? []).length
      ? 0
      : 1;
  // 5 Dec audit: #general sat unread for over an hour (a 10:01 post missing at 10:30) because channels still
  // copying history or threads always went first. Now channels a Slack event flagged or with a message in
  // the last 2 hours go first, then channels still copying, then the rest (oldest checked first in each).
  const nowSec = Date.now() / 1000;
  const botTier = (s: MirrorRow) =>
    !s.checked_at || Number(s.last_ts ?? 0) > nowSec - HOT_SECS
      ? 0
      : rank(s) === 0
        ? 1
        : 2;
  queue.sort((a, b) => botTier(a) - botTier(b));

  for (const s of queue) {
    if (!room()) break;
    await mirrorChannel(s);
  }

  // ---------- 4. The Tech Faculty NG account's own DMs (user token) ----------
  // The bot cannot read the owner's DMs, so these use a read-only Slack user token installed by the
  // Tech Faculty NG account (SLACK_USER_TOKEN). It only runs when that token is saved and belongs to
  // the owner, so nobody else's DMs are ever filed as the owner's.
  if (process.env["SLACK_USER_TOKEN"]) await mirrorOwnerDms();
  if (process.env["SLACK_USER_TOKEN"]) await copySlackFiles(db, report);
  return report;

  async function mirrorOwnerDms() {
    let limited = false;
    api = async (m, q) => {
      report.ownerCalls++;
      const r = await userGet(m, q);
      // Slack said slow down: stop this run's owner reads at once; the next run carries on.
      if (r.error === "ratelimited" && !limited) {
        limited = true;
        report.errors.push("owner token rate limited: stopped early");
      }
      return r;
    };
    room = () => !limited && report.ownerCalls < OWNER_MAX_CALLS;
    const who = await api("auth.test");
    if (!who.ok) {
      report.errors.push(`owner auth.test: ${who.error}`);
      return;
    }
    if (who.user_id !== OWNER_SLACK_ID) {
      report.errors.push(
        `SLACK_USER_TOKEN belongs to ${who.user_id}, not the Tech Faculty NG account (${OWNER_SLACK_ID}); owner DMs not copied`,
      );
      return;
    }
    const dms: SlackChannel[] = [];
    let c = "";
    for (let i = 0; i < 10 && room(); i++) {
      const r = await api("conversations.list", {
        types: "im,mpim,private_channel",
        limit: "1000",
        ...(c ? { cursor: c } : {}),
      });
      if (!r.ok) {
        report.errors.push(`owner conversations.list: ${r.error}`);
        return;
      }
      dms.push(...(r.channels ?? []));
      c = r.response_metadata?.next_cursor ?? "";
      if (!c) break;
    }
    // Private channels only the owner is in (the bot can't see them at all).
    const privates = dms.filter(
      (d) =>
        !d.is_im &&
        !d.is_mpim &&
        d.id !== RANDOM_ID &&
        !d.is_archived &&
        !channelInfo.has(d.id),
    );
    report.ownerChannels = privates.length;
    for (const d of privates) channelInfo.set(d.id, d);
    if (privates.length) {
      await db.from("app_slack_mirror").upsert(
        privates.map((d) => ({
          channel_id: d.id,
          kind: "channel" as const,
          slack_user_id: null,
        })),
        { onConflict: "channel_id", ignoreDuplicates: true },
      );
    }
    // Slackbot shows as "USLACK" to the owner's token in this workspace (5 Dec: its 625 notices became a "Member" DM).
    const ownerSkip = new Set([...skip, OWNER_SLACK_ID, "USLACKBOT", "USLACK"]);
    const mine = dms.filter(
      (d) => d.is_mpim || (d.user && !ownerSkip.has(d.user)),
    );
    report.ownerDms = mine.length;
    for (const d of mine) ownerInfo.set(d.id, d);
    if (mine.length)
      await db.from("app_slack_mirror").upsert(
        mine.map((d) => ({
          channel_id: d.id,
          kind: "im" as const,
          slack_user_id: d.is_mpim ? null : (d.user ?? null),
        })),
        { onConflict: "channel_id", ignoreDuplicates: true },
      );
    const { data: rows } = await db
      .from("app_slack_mirror")
      .select("*")
      .eq("kind", "im")
      .order("checked_at", { ascending: true, nullsFirst: true })
      .limit(1000);
    // Private channels only the owner is in, and channels the bot lost access to, share the same queue.
    const ownerChannelIds = [
      ...new Set([
        ...privates.map((d) => d.id),
        ...needOwner.map((s) => s.channel_id),
      ]),
    ];
    const { data: crows } = ownerChannelIds.length
      ? await db
          .from("app_slack_mirror")
          .select("*")
          .in("channel_id", ownerChannelIds)
      : { data: [] };
    // Slack gives no cheap "this DM changed" signal for a user token, and there are ~500 DMs but only
    // ~55 calls a run. Round robin made new DM messages show up 45-60+ minutes late (5 Dec audit:
    // sommy, Ultimate, Goodness). So busy DMs (a message in the last day) go first on every run and
    // are re-read about every 12 minutes; quiet DMs are re-read at most every 30 minutes.
    // 5 Dec audit, part 2: while the full DM history was being re-copied, those DMs went first and
    // only paged backwards, so busy DMs (kaylee, Ultimate) were 20+ minutes behind. Now: DMs a Slack
    // event flagged (checked_at cleared) and DMs with a message in the last day go first; DMs still
    // copying their history come next (a few pages each run); quiet DMs every 30 minutes.
    // 5 Dec audit, part 3: every run spent all 60 owner calls, and private channels were re-read on
    // every run (each with a member-list call too), so kaylee's 9:51 message was still missing 15
    // minutes later. Now one queue for everything the owner token reads: chats a Slack event flagged
    // and chats with a message in the last 2 hours first (every run), then the rest of the day's busy
    // chats, then chats still copying their history, then quiet chats every 30 minutes.
    const now = Date.now() / 1000;
    // Part 4 (after Publish, 10:33): with every chat active today and every chat still copying its history
    // read on every run, the 130 calls ran out before quiet chats (Racheal Naza: last read 07:42 UTC).
    // Now only the last 2 hours' chats are read every run; today's are due every 6 minutes, quiet ones
    // every 10, and old-history copying only uses what's left.
    const tier = (s: MirrorRow) => {
      const last = Number(s.last_ts ?? 0);
      if (!s.checked_at || last > now - HOT_SECS) return 0;
      const age = now - Date.parse(s.checked_at) / 1000;
      if (last > now - 86400)
        return age >= BUSY_DM_EVERY ? 1 : rank(s) === 0 ? 3 : 4;
      if (age >= QUIET_DM_EVERY) return 2;
      return rank(s) === 0 ? 3 : 4;
    };
    const checkedAt = (s: MirrorRow) =>
      s.checked_at ? Date.parse(s.checked_at) : 0;
    const q = [
      ...((crows ?? []) as MirrorRow[]).filter((s) =>
        channelInfo.has(s.channel_id),
      ),
      ...((rows ?? []) as MirrorRow[]).filter((s) =>
        ownerInfo.has(s.channel_id),
      ),
    ]
      .map((s) => ({ s, t: tier(s) }))
      .filter((x) => x.t < 4)
      .sort((a, b) => a.t - b.t || checkedAt(a.s) - checkedAt(b.s))
      .map((x) => x.s);
    report.ownerHot = q.filter((s) => tier(s) === 0).length;
    let next = 0;
    await Promise.all(
      Array.from({ length: OWNER_PARALLEL }, async () => {
        while (next < q.length && room()) await mirrorChannel(q[next++]!);
      }),
    );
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
    for (let i = 0; i < 10 && room(); i++) {
      const r = await api("conversations.members", {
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

  async function resolveChat(s: MirrorRow) {
    const own = ownerInfo.get(s.channel_id);
    if (own?.is_mpim) {
      const mem = await channelMembers(s.channel_id);
      return db.rpc("app_slack_import_dm", {
        p: { id: s.channel_id, members: mem ?? [] },
      });
    }
    if (s.kind === "im")
      return db.rpc("app_slack_import_dm", {
        p: { id: s.channel_id, user: s.slack_user_id },
      });
    const info = channelInfo.get(s.channel_id)!;
    // The member list changes rarely, so it is refreshed every 6 hours (and when a Slack event flags the
    // channel), not on every read: it cost a call each time. Kept as-is in between.
    const membersDue =
      !s.checked_at ||
      !s.pins_checked_at ||
      Date.now() - Date.parse(s.pins_checked_at) > MEMBERS_EVERY;
    const mem = membersDue ? await channelMembers(s.channel_id) : null;
    if (info.is_mpim)
      return db.rpc("app_slack_import_dm", {
        p: { id: s.channel_id, members: mem ?? [] },
      });
    return db.rpc("app_slack_import_channel", {
      p: {
        id: info.id,
        name: info.name,
        topic: decodeSlackEntities(info.topic?.value ?? ""),
        purpose: decodeSlackEntities(info.purpose?.value ?? ""),
        is_private: !!info.is_private,
        is_archived: !!info.is_archived,
        ...(mem ? { members: mem } : {}),
      },
    });
  }

  /** The bot isn't in a channel: join it if public; otherwise copy it later with the owner's token. */
  async function regainAccess(s: MirrorRow, error?: string) {
    if (s.kind !== "channel" || api !== call) return false;
    if (error !== "not_in_channel" && error !== "channel_not_found")
      return false;
    const info = channelInfo.get(s.channel_id);
    if (info && !info.is_private && !joined.has(s.channel_id)) {
      joined.add(s.channel_id);
      const j = await call("conversations.join", { channel: s.channel_id });
      if (j.ok) return true;
    }
    if (!needOwner.some((x) => x.channel_id === s.channel_id))
      needOwner.push(s);
    return false;
  }

  async function mirrorChannel(s: MirrorRow) {
    const info = channelInfo.get(s.channel_id);
    const { data: conv, error: convErr } = await resolveChat(s);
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
    // The 6-hourly deep look back, due when the pins are. Replies since a day before the last deep look
    // (or ever, the first time) count as new there, so nothing slips between two looks.
    const pinsDue =
      s.kind === "channel" &&
      (!s.pins_checked_at ||
        Date.now() - Date.parse(s.pins_checked_at) > 6 * 3600_000);
    const deepEpoch = s.pins_checked_at
      ? Date.parse(s.pins_checked_at) / 1000 - 86400
      : 0;
    // Pinned messages seen while reading (Slack marks them with pinned_to). The bot has no pins:read, so
    // pins.list alone never found any (0 pins copied by 5 Dec).
    const pinnedRefs = new Set<string>();
    let newest = s.last_ts;
    let copied = 0;
    let backfillCursor = s.backfill_cursor;
    let backfillDone = s.backfill_done;
    const note = (m: SlackMsg) => {
      const since =
        pinsDue && Number(m.ts) < Date.now() / 1000 - RECHECK_DAYS * 86400
          ? Math.min(checkedEpoch, deepEpoch)
          : checkedEpoch;
      if (
        (m.reply_count ?? 0) > 0 &&
        (!backfillDone || Number(m.latest_reply ?? 0) > since)
      )
        pending.add(m.ts);
      if (m.pinned_to?.includes(s.channel_id))
        pinnedRefs.add(`${s.channel_id}:${m.ts}`);
      if (!newest || Number(m.ts) > Number(newest)) newest = m.ts;
    };
    const keep = (m: SlackMsg) =>
      !(m.subtype && SKIP_SUBTYPES.has(m.subtype)) &&
      !(
        m.thread_ts &&
        m.thread_ts !== m.ts &&
        m.subtype !== "thread_broadcast"
      );

    if ((s.last_ts || backfillDone) && room()) {
      // New messages first (also while the history is still being copied), plus a look back a week
      // so new replies on recent threads and recent edits are found.
      const since = Math.min(
        Number(s.last_ts ?? 0) || Infinity,
        Date.now() / 1000 -
          (pinsDue ? DEEP_RECHECK_DAYS : RECHECK_DAYS) * 86400,
      );
      let c = "";
      while (room()) {
        const r = await api("conversations.history", {
          channel: s.channel_id,
          limit: "200",
          oldest: String(since),
          ...(c ? { cursor: c } : {}),
        });
        if (!r.ok) {
          if (await regainAccess(s, r.error)) continue;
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

    if (!backfillDone) {
      // Whole history, newest page first, one page per call, resumed next run from the saved cursor.
      for (let page = 0; page < BACKFILL_PAGES && room(); page++) {
        const r = await api("conversations.history", {
          channel: s.channel_id,
          limit: "200",
          ...(backfillCursor ? { cursor: backfillCursor } : {}),
        });
        if (!r.ok) {
          if (await regainAccess(s, r.error)) continue;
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
    }

    // Thread replies.
    for (const ts of [...pending]) {
      if (!room()) break;
      let c = "";
      let ok = true;
      const rows: ReturnType<typeof channelRow>[] = [];
      for (let i = 0; i < 20; i++) {
        if (!room()) {
          ok = false;
          break;
        }
        const r = await api("conversations.replies", {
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

    // Pinned messages, like Slack's pins (checked every 6 hours per channel).
    if (pinnedRefs.size)
      await db
        .from("app_messages")
        .update({ pinned_at: new Date().toISOString() })
        .eq("conversation_id", convId)
        .is("pinned_at", null)
        .in("source_ref", [...pinnedRefs]);
    let pinsChecked = s.pins_checked_at ?? null;
    if (pinsDue && room()) {
      const r = await api("pins.list", { channel: s.channel_id });
      if (r.ok) {
        const refs = (r.items ?? [])
          .map((it) => it.message?.ts)
          .filter((t): t is string => !!t)
          .map((t) => `${s.channel_id}:${t}`);
        if (refs.length)
          await db
            .from("app_messages")
            .update({ pinned_at: new Date().toISOString() })
            .eq("conversation_id", convId)
            .is("pinned_at", null)
            .in("source_ref", refs);
        pinsChecked = new Date().toISOString();
      } else {
        // Pins are a nice-to-have: a channel the app can't read pins in (missing_scope, not_in_channel)
        // is skipped for 6 hours instead of failing every run.
        pinsChecked = new Date().toISOString();
        if (r.error !== "missing_scope" && r.error !== "not_in_channel")
          report.errors.push(`${s.channel_id} pins: ${r.error}`);
      }
    }

    await db
      .from("app_slack_mirror")
      .update({
        checked_at: new Date().toISOString(),
        name: info?.name ?? s.name ?? null,
        pins_checked_at: pinsChecked,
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

/**
 * A Slack event said a chat changed (new message, edit): the next copy run (every 3 minutes) reads it
 * first. A deleted Slack message is hidden in TF Work straight away, like Slack.
 */
export async function noteSlackChange(
  channel: string,
  change: { deletedTs?: string },
) {
  if (channel === RANDOM_ID) return;
  const { supabaseAdmin } =
    await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as unknown as SupabaseClient;
  if (change.deletedTs)
    await db
      .from("app_messages")
      .update({ deleted_at: new Date().toISOString() })
      .eq("source", "slack")
      .eq("source_ref", `${channel}:${change.deletedTs}`)
      .is("deleted_at", null);
  await db
    .from("app_slack_mirror")
    .update({ checked_at: null })
    .eq("channel_id", channel);
}

/** Queues one Slack thread to be re-read by the next copy run (called from the Slack events endpoint). */
export async function queueSlackThread(channel: string, threadTs: string) {
  if (channel === RANDOM_ID) return;
  const { supabaseAdmin } =
    await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as unknown as SupabaseClient;
  const { data } = await db
    .from("app_slack_mirror")
    .select("threads_pending")
    .eq("channel_id", channel)
    .maybeSingle();
  if (!data) return;
  const pending = new Set<string>(
    (data as { threads_pending: string[] | null }).threads_pending ?? [],
  );
  if (pending.has(threadTs)) return;
  pending.add(threadTs);
  await db
    .from("app_slack_mirror")
    .update({ threads_pending: [...pending].slice(-2000), checked_at: null })
    .eq("channel_id", channel);
}

/**
 * Copies Slack files into TF Work's own storage (bucket chat-files, "<chat id>/slack-<file id>-<name>", the same folder as files sent in TF Work) so
 * screenshots and PDFs show inline and keep working after Slack's trial ends (free Slack hides files over 90 days
 * old). Uses the Tech Faculty NG account's read-only token, which can open the files in its channels and DMs.
 * A bounded number per run, newest first; the Slack link stays on the attachment as a fallback.
 */
const FILES_PER_RUN = 20; // ~400 an hour at one run every 3 minutes
const MAX_FILE_BYTES = 50 * 1024 * 1024;
type FileAtt = {
  name?: string;
  mime?: string;
  size?: number | null;
  kind?: string;
  url?: string | null;
  path?: string | null;
  slack_file_id?: string | null;
  source?: string;
  copy_error?: string;
};
async function copySlackFiles(
  db: SupabaseClient,
  report: { filesCopied?: number; errors: string[] },
) {
  // Only messages whose Slack files are still to copy (app_slack_files_pending). Until that function
  // exists, the same filter through the API: a jsonb `contains` needs the JSON as text, because an array
  // is sent as a Postgres array ("{[object Object]}") and refused (5 Dec audit: 0 files had been copied).
  let { data: rows, error } = await db.rpc("app_slack_files_pending", {
    p_limit: 40,
  });
  if (error) {
    ({ data: rows, error } = await db
      .from("app_messages")
      .select("id, conversation_id, attachments")
      .eq("source", "slack")
      .contains("attachments", JSON.stringify([{ source: "slack" }]))
      .order("created_at", { ascending: false })
      .limit(400));
  }
  if (error) {
    report.errors.push(`files: ${error.message}`);
    return;
  }
  let done = 0;
  for (const row of (rows ?? []) as {
    id: string;
    conversation_id: string;
    attachments: FileAtt[];
  }[]) {
    if (done >= FILES_PER_RUN) break;
    const atts = [...(row.attachments ?? [])];
    let changed = false;
    for (let i = 0; i < atts.length && done < FILES_PER_RUN; i++) {
      const a = atts[i];
      if (a.source !== "slack" || a.path || a.copy_error || !a.slack_file_id)
        continue;
      done++;
      changed = true;
      try {
        const info = (await userGet("files.info", {
          file: a.slack_file_id,
        })) as SlackAny & {
          file?: {
            url_private_download?: string;
            url_private?: string;
            size?: number;
            mimetype?: string;
          };
        };
        if (!info.ok || !info.file) {
          if (info.error === "ratelimited") return;
          atts[i] = { ...a, copy_error: info.error ?? "no file" };
          continue;
        }
        const size = info.file.size ?? a.size ?? 0;
        if (size > MAX_FILE_BYTES) {
          atts[i] = { ...a, copy_error: "too_big" };
          continue;
        }
        const src = info.file.url_private_download || info.file.url_private;
        if (!src) {
          atts[i] = { ...a, copy_error: "no link" };
          continue;
        }
        const res = await fetch(src, {
          headers: {
            Authorization: `Bearer ${process.env["SLACK_USER_TOKEN"]}`,
          },
        });
        const type = res.headers.get("content-type") ?? "";
        if (!res.ok || type.startsWith("text/html")) {
          atts[i] = { ...a, copy_error: `download ${res.status}` };
          continue;
        }
        const blob = await res.blob();
        const safe = (a.name || "file").replace(/[^\w.-]+/g, "_").slice(-80);
        const path = `${row.conversation_id}/slack-${a.slack_file_id}-${safe}`;
        const mime =
          a.mime ||
          info.file.mimetype ||
          blob.type ||
          "application/octet-stream";
        const up = await db.storage
          .from("chat-files")
          .upload(path, blob, { contentType: mime, upsert: true });
        if (up.error) {
          atts[i] = { ...a, copy_error: up.error.message.slice(0, 80) };
          continue;
        }
        atts[i] = { ...a, path, size: a.size ?? blob.size };
        report.filesCopied = (report.filesCopied ?? 0) + 1;
      } catch (e) {
        atts[i] = { ...a, copy_error: (e as Error).message.slice(0, 80) };
      }
    }
    if (changed) {
      const { error: ue } = await db
        .from("app_messages")
        .update({ attachments: atts })
        .eq("id", row.id);
      if (ue) report.errors.push(`files ${row.id}: ${ue.message}`);
    }
  }
}
