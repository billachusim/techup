// TF Work desk API (Bill, 4 Dec 2026). Server only. HR, GM and the other desks use it the way they used
// Slack's API: read channels and DMs, post, reply in threads, DM someone by email, react.
// Reached two ways, both doing the same actions below:
//   - REST:  /api/public/work-api/<path>   with header "x-work-api-key: <key>"
//   - MCP:   /api/public/work-mcp/<key>    (a Claude connector; see work-mcp.server.ts)
// Each key belongs to one desk (label, e.g. "HR Desk") and posts as its account (default: the Tech Faculty
// NG owner account) with the desk's label as the author name. Only a SHA-256 hash of a key is stored.
// A key reads public channels and any chat its account is a member of, nothing else. Every call is logged.
import { z } from "zod";
import { sameKey } from "@/lib/hr-api-rules";

type Admin =
  (typeof import("@/integrations/supabase/client.server"))["supabaseAdmin"];

export type DeskKey = { id: string; label: string; sender_id: string };
type Ctx = { admin: Admin; key: DeskKey };

export const WORK_API_RATE_PER_MINUTE = 120;
const MAX_TEXT = 4000;

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function sha256Hex(s: string): Promise<string> {
  const buf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(s),
  );
  return [...new Uint8Array(buf)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** The desk key for a presented secret, or null. */
export async function resolveKey(
  admin: Admin,
  secret: string,
): Promise<DeskKey | null> {
  if (!secret || secret.length < 20 || secret.length > 200) return null;
  const hash = await sha256Hex(secret);
  const { data } = await admin
    .from("app_work_api_keys" as never)
    .select("id, label, key_hash, sender_id, revoked_at")
    .eq("key_hash", hash)
    .maybeSingle();
  const row = data as {
    id: string;
    label: string;
    key_hash: string;
    sender_id: string | null;
    revoked_at: string | null;
  } | null;
  if (!row || row.revoked_at || !sameKey(row.key_hash, hash)) return null;
  let sender = row.sender_id;
  if (!sender) {
    const { data: owner } = await admin.rpc("app_work_owner_id" as never);
    sender = (owner as string | null) ?? null;
  }
  if (!sender) return null;
  return { id: row.id, label: row.label, sender_id: sender };
}

export async function overRateLimit(
  admin: Admin,
  keyId: string,
): Promise<boolean> {
  const { count } = await admin
    .from("app_work_api_audit" as never)
    .select("id", { count: "exact", head: true })
    .eq("key_id", keyId)
    .gte("created_at", new Date(Date.now() - 60_000).toISOString());
  return (count ?? 0) >= WORK_API_RATE_PER_MINUTE;
}

export async function auditCall(
  admin: Admin,
  keyId: string | null,
  method: string,
  endpoint: string,
  status: number,
  detail: Record<string, unknown> = {},
) {
  const { error } = await admin.from("app_work_api_audit" as never).insert({
    key_id: keyId,
    method,
    endpoint: endpoint.slice(0, 200),
    status,
    detail,
  } as never);
  if (error) console.error("work-api audit failed", error.message);
  if (keyId)
    await admin
      .from("app_work_api_keys" as never)
      .update({ last_used_at: new Date().toISOString() } as never)
      .eq("id", keyId);
}

// ---------------------------------------------------------------------------------------------
// Inputs
// ---------------------------------------------------------------------------------------------
const UUID = z.string().uuid();
const Since = z
  .string()
  .refine(
    (s) => !Number.isNaN(Date.parse(s)),
    "Use an ISO date/time, e.g. 2026-12-04T09:00:00Z",
  )
  .optional();
const Limit = z.coerce.number().int().min(1).max(200).default(50);

export const Inputs = {
  conversations: z.object({
    kind: z
      .enum(["channel", "direct", "support", "project", "all"])
      .default("all"),
    query: z.string().trim().max(80).optional(),
    limit: Limit,
  }),
  history: z.object({
    channel: z.string().trim().min(1).max(120),
    since: Since,
    before: Since,
    limit: Limit,
  }),
  replies: z.object({ message_id: UUID }),
  inbox: z.object({
    since: Since,
    limit: Limit,
    include_slack_copies: z
      .union([
        z.boolean(),
        z.enum(["true", "false"]).transform((v) => v === "true"),
      ])
      .optional(),
  }),
  search: z.object({
    query: z.string().trim().min(2).max(100),
    channel: z.string().trim().max(120).optional(),
    since: Since,
    limit: Limit,
  }),
  lookup: z.object({ email: z.string().trim().email().max(200) }),
  post: z.object({
    channel: z.string().trim().min(1).max(120),
    text: z.string().trim().min(1).max(MAX_TEXT),
    thread_root: UUID.optional(),
    also_in_channel: z.boolean().default(false),
    ref: z.string().trim().max(120).optional(),
    desk: z.string().trim().min(2).max(40).optional(),
  }),
  dm: z
    .object({
      email: z.string().trim().email().max(200).optional(),
      user_id: UUID.optional(),
      text: z.string().trim().min(1).max(MAX_TEXT),
      ref: z.string().trim().max(120).optional(),
      desk: z.string().trim().min(2).max(40).optional(),
    })
    .refine((v) => v.email || v.user_id, "Give email or user_id"),
  react: z.object({
    message_id: UUID,
    emoji: z.string().trim().min(1).max(16),
    remove: z.boolean().default(false),
  }),
  // Talent work (Bill, 5 Dec 2026): one SUB counter for the website and TF Work.
  logSubmission: z
    .object({
      email: z.string().trim().email().max(200),
      task_id: z.string().trim().min(2).max(40),
      task_title: z.string().trim().max(300).optional(),
      entry: z.boolean().optional(),
      links: z.array(z.string().trim().max(600)).max(10).optional(),
      message_ids: z.array(UUID).max(20).optional(),
      note: z.string().trim().max(1000).optional(),
      client: z.string().trim().max(120).optional(),
      desk: z.string().trim().min(2).max(40).optional(),
    })
    .refine(
      (v) => (v.links?.length ?? 0) > 0 || (v.message_ids?.length ?? 0) > 0,
      "Give links or message_ids",
    ),
  getSubmission: z.object({
    sub: z
      .string()
      .trim()
      .regex(/^SUB-\d{1,7}$/i, "A SUB id like SUB-00412"),
  }),
};

// ---------------------------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------------------------
type Conv = {
  id: string;
  kind: string;
  title: string | null;
  slug: string | null;
  slack_channel_id: string | null;
  is_private: boolean;
  archived_at: string | null;
  last_message_at: string | null;
  topic: string | null;
};
const CONV_COLS =
  "id, kind, title, slug, slack_channel_id, is_private, archived_at, last_message_at, topic";

type Msg = {
  id: string;
  conversation_id: string;
  sender_id: string | null;
  slack_user_id: string | null;
  author_label: string | null;
  body: string;
  created_at: string;
  edited_at: string | null;
  thread_root: string | null;
  reply_count: number;
  also_in_channel: boolean;
  source: string;
  deleted_at: string | null;
  hidden_at: string | null;
};
const MSG_COLS =
  "id, conversation_id, sender_id, slack_user_id, author_label, body, created_at, edited_at, thread_root, reply_count, also_in_channel, source, deleted_at, hidden_at";

async function isMember(ctx: Ctx, convId: string) {
  const { data } = await ctx.admin
    .from("app_conversation_members")
    .select("user_id")
    .eq("conversation_id", convId)
    .eq("user_id", ctx.key.sender_id)
    .maybeSingle();
  return !!data;
}

/** A chat by id, Slack channel id, slug or channel name ("general", "#general"). */
async function findConv(ctx: Ctx, ref: string): Promise<Conv> {
  const r = ref.trim().replace(/^#/, "");
  const q = ctx.admin.from("app_conversations").select(CONV_COLS);
  let res;
  if (UUID.safeParse(r).success) res = await q.eq("id", r).maybeSingle();
  else if (/^[CDG][A-Z0-9]{6,}$/.test(r))
    res = await q.eq("slack_channel_id", r).maybeSingle();
  else {
    const name = r.toLowerCase();
    res = await q
      .eq("kind", "channel")
      .is("archived_at", null)
      .or(
        `slug.eq.${name.replace(/[^a-z0-9-]/g, "")},title.ilike.${name.replace(/[,()%*]/g, "")}`,
      )
      .limit(1)
      .maybeSingle();
  }
  const conv = res.data as Conv | null;
  if (!conv) throw new ApiError(404, `No chat found for "${ref}"`);
  return conv;
}

async function readable(ctx: Ctx, conv: Conv) {
  if (conv.kind === "channel" && !conv.is_private) return true;
  return isMember(ctx, conv.id);
}

async function names(ctx: Ctx, msgs: Msg[]) {
  const users = [
    ...new Set(msgs.map((m) => m.sender_id).filter(Boolean)),
  ] as string[];
  const slack = [
    ...new Set(
      msgs
        .filter((m) => !m.sender_id && m.slack_user_id)
        .map((m) => m.slack_user_id),
    ),
  ] as string[];
  const out = new Map<string, string>();
  if (users.length) {
    const { data } = await ctx.admin
      .from("profiles")
      .select("id, name")
      .in("id", users);
    for (const p of (data ?? []) as { id: string; name: string | null }[])
      out.set(p.id, p.name || "Member");
  }
  if (slack.length) {
    const { data } = await ctx.admin
      .from("app_slack_people" as never)
      .select("slack_user_id, name")
      .in("slack_user_id", slack);
    for (const p of (data ?? []) as {
      slack_user_id: string;
      name: string | null;
    }[])
      out.set(p.slack_user_id, p.name || "Slack member");
  }
  return out;
}

async function reactionsFor(ctx: Ctx, ids: string[]) {
  const out = new Map<string, { emoji: string; count: number }[]>();
  if (!ids.length) return out;
  const { data } = await ctx.admin
    .from("app_message_reactions")
    .select("message_id, emoji")
    .in("message_id", ids);
  for (const r of (data ?? []) as { message_id: string; emoji: string }[]) {
    const list = out.get(r.message_id) ?? [];
    const hit = list.find((x) => x.emoji === r.emoji);
    if (hit) hit.count++;
    else list.push({ emoji: r.emoji, count: 1 });
    out.set(r.message_id, list);
  }
  return out;
}

async function shape(ctx: Ctx, msgs: Msg[]) {
  const visible = msgs.filter((m) => !m.deleted_at && !m.hidden_at);
  const [who, reacts] = await Promise.all([
    names(ctx, visible),
    reactionsFor(
      ctx,
      visible.map((m) => m.id),
    ),
  ]);
  return visible.map((m) => ({
    id: m.id,
    conversation_id: m.conversation_id,
    user:
      m.author_label ||
      (m.sender_id
        ? who.get(m.sender_id)
        : m.slack_user_id
          ? who.get(m.slack_user_id)
          : null) ||
      "Tech Faculty",
    user_id: m.sender_id,
    from_this_desk: m.sender_id === ctx.key.sender_id,
    text: m.body,
    at: m.created_at,
    edited: !!m.edited_at,
    thread_root: m.thread_root,
    reply_count: m.reply_count,
    reactions: reacts.get(m.id) ?? [],
    source: m.source,
  }));
}

const convOut = (c: Conv) => ({
  id: c.id,
  kind: c.kind,
  name: c.title ?? null,
  slug: c.slug,
  slack_channel_id: c.slack_channel_id,
  private: c.is_private,
  topic: c.topic,
  last_message_at: c.last_message_at,
});

// ---------------------------------------------------------------------------------------------
// Actions (shared by REST and MCP)
// ---------------------------------------------------------------------------------------------
export const actions = {
  async logSubmission(ctx: Ctx, input: z.infer<typeof Inputs.logSubmission>) {
    const { logFromWork } = await import("@/lib/talent-submissions.server");
    const r = await logFromWork({
      email: input.email,
      taskId: input.task_id,
      taskTitle: input.task_title,
      entry: input.entry,
      links: input.links,
      messageIds: input.message_ids,
      note: input.note,
      client: input.client,
      desk: (input.desk || ctx.key.label).slice(0, 80),
    });
    if (!r.ok) throw new ApiError(400, r.error);
    return {
      sub: r.subId,
      version: r.version,
      claim_id: r.claimId,
      duplicates_same_talent: r.dupSameTalent,
      duplicates_other_talents: r.dupOtherTalent,
      next:
        r.version > 1
          ? `Resubmission of ${r.subId} (fix ${r.version - 1}). It goes back to the desk in the Finance Master.`
          : `Logged as ${r.subId}. It reaches the Finance Master Submissions tab within minutes; decide it there.`,
    };
  },

  async getSubmission(_ctx: Ctx, input: z.infer<typeof Inputs.getSubmission>) {
    const { getSubmission } = await import("@/lib/talent-submissions.server");
    const s = await getSubmission(input.sub);
    if (!s)
      throw new ApiError(
        404,
        `No ${input.sub.toUpperCase()} issued by the website (SUB-00399 and below were numbered by hand in the sheet)`,
      );
    return s;
  },

  async me(ctx: Ctx) {
    const { data } = await ctx.admin
      .from("profiles")
      .select("name")
      .eq("id", ctx.key.sender_id)
      .maybeSingle();
    return {
      desk: ctx.key.label,
      posts_as:
        (data as { name: string | null } | null)?.name ?? "Tech Faculty NG",
      user_id: ctx.key.sender_id,
    };
  },

  async conversations(ctx: Ctx, input: z.infer<typeof Inputs.conversations>) {
    // Public channels, plus every chat the desk's account is in.
    const { data: mem } = await ctx.admin
      .from("app_conversation_members")
      .select("conversation_id")
      .eq("user_id", ctx.key.sender_id)
      .limit(5000);
    const mine = new Set(
      ((mem ?? []) as { conversation_id: string }[]).map(
        (m) => m.conversation_id,
      ),
    );
    let q = ctx.admin
      .from("app_conversations")
      .select(CONV_COLS)
      .is("archived_at", null);
    if (input.kind !== "all") q = q.eq("kind", input.kind);
    if (input.query)
      q = q.ilike("title", `%${input.query.replace(/[%,()*]/g, "")}%`);
    const { data, error } = await q
      .order("last_message_at", { ascending: false, nullsFirst: false })
      .limit(1000);
    if (error) throw new Error(error.message);
    const rows = ((data ?? []) as Conv[]).filter(
      (c) => (c.kind === "channel" && !c.is_private) || mine.has(c.id),
    );
    // Direct chats: name them after the other person.
    const directs = rows
      .filter((c) => c.kind === "direct" && !c.title)
      .slice(0, input.limit)
      .map((c) => c.id);
    const other = new Map<string, string>();
    if (directs.length) {
      const { data: ms } = await ctx.admin
        .from("app_conversation_members")
        .select("conversation_id, user_id")
        .in("conversation_id", directs)
        .neq("user_id", ctx.key.sender_id);
      const pairs = (ms ?? []) as {
        conversation_id: string;
        user_id: string;
      }[];
      const ids = [...new Set(pairs.map((p) => p.user_id))];
      const { data: ps } = ids.length
        ? await ctx.admin.from("profiles").select("id, name").in("id", ids)
        : { data: [] };
      const nm = new Map(
        ((ps ?? []) as { id: string; name: string | null }[]).map((p) => [
          p.id,
          p.name || "Member",
        ]),
      );
      for (const p of pairs)
        other.set(p.conversation_id, nm.get(p.user_id) ?? "Member");
    }
    return {
      conversations: rows.slice(0, input.limit).map((c) => ({
        ...convOut(c),
        name: c.title ?? other.get(c.id) ?? null,
        member: mine.has(c.id),
      })),
    };
  },

  async history(ctx: Ctx, input: z.infer<typeof Inputs.history>) {
    const conv = await findConv(ctx, input.channel);
    if (!(await readable(ctx, conv)))
      throw new ApiError(403, "This desk is not in that chat");
    let q = ctx.admin
      .from("app_messages")
      .select(MSG_COLS)
      .eq("conversation_id", conv.id)
      .or("thread_root.is.null,also_in_channel.eq.true");
    if (input.since)
      q = q.gt("created_at", new Date(input.since).toISOString());
    if (input.before)
      q = q.lt("created_at", new Date(input.before).toISOString());
    const { data, error } = await q
      .order("created_at", { ascending: false })
      .limit(input.limit);
    if (error) throw new Error(error.message);
    const msgs = ((data ?? []) as Msg[]).reverse();
    return {
      conversation: convOut(conv),
      messages: await shape(ctx, msgs),
      has_more: msgs.length === input.limit,
    };
  },

  async replies(ctx: Ctx, input: z.infer<typeof Inputs.replies>) {
    const { data: root } = await ctx.admin
      .from("app_messages")
      .select(MSG_COLS)
      .eq("id", input.message_id)
      .maybeSingle();
    if (!root) throw new ApiError(404, "Message not found");
    const conv = await findConv(ctx, (root as Msg).conversation_id);
    if (!(await readable(ctx, conv)))
      throw new ApiError(403, "This desk is not in that chat");
    const { data } = await ctx.admin
      .from("app_messages")
      .select(MSG_COLS)
      .eq("thread_root", input.message_id)
      .order("created_at")
      .limit(500);
    return {
      root: (await shape(ctx, [root as Msg]))[0] ?? null,
      replies: await shape(ctx, (data ?? []) as Msg[]),
    };
  },

  /** New messages for the desk: its DMs and support chats, mentions of it, and replies in its threads.
   *  Messages copied from Slack are left out unless include_slack_copies is set. */
  async inbox(ctx: Ctx, input: z.infer<typeof Inputs.inbox>) {
    const since = new Date(
      input.since ?? Date.now() - 24 * 3600 * 1000,
    ).toISOString();
    const me = ctx.key.sender_id;
    const { data: mem } = await ctx.admin
      .from("app_conversation_members")
      .select("conversation_id, app_conversations!inner(kind)")
      .eq("user_id", me)
      .in("app_conversations.kind", ["direct", "support", "project"])
      .limit(5000);
    const chats = ((mem ?? []) as { conversation_id: string }[]).map(
      (m) => m.conversation_id,
    );
    const found = new Map<string, Msg>();
    const add = (rows: unknown) =>
      ((rows ?? []) as Msg[]).forEach(
        (m) =>
          m.sender_id !== me &&
          // While Slack runs beside TF Work, Slack's own desks answer what was written in Slack.
          (input.include_slack_copies || m.source !== "slack") &&
          found.set(m.id, m),
      );
    for (let i = 0; i < chats.length; i += 200) {
      const { data } = await ctx.admin
        .from("app_messages")
        .select(MSG_COLS)
        .in("conversation_id", chats.slice(i, i + 200))
        .gt("created_at", since)
        .order("created_at", { ascending: false })
        .limit(input.limit);
      add(data);
    }
    const { data: mentions } = await ctx.admin
      .from("app_messages")
      .select(MSG_COLS)
      .contains("mentions", [me])
      .gt("created_at", since)
      .limit(input.limit);
    add(mentions);
    const { data: myRoots } = await ctx.admin
      .from("app_messages")
      .select("id")
      .eq("sender_id", me)
      .gt("last_reply_at", since)
      .limit(200);
    const roots = ((myRoots ?? []) as { id: string }[]).map((r) => r.id);
    if (roots.length) {
      const { data } = await ctx.admin
        .from("app_messages")
        .select(MSG_COLS)
        .in("thread_root", roots)
        .gt("created_at", since)
        .limit(input.limit);
      add(data);
    }
    const msgs = [...found.values()]
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .slice(-input.limit);
    return { since, messages: await shape(ctx, msgs) };
  },

  async search(ctx: Ctx, input: z.infer<typeof Inputs.search>) {
    let q = ctx.admin
      .from("app_messages")
      .select(MSG_COLS)
      .ilike("body", `%${input.query.replace(/[%_]/g, "")}%`)
      .is("deleted_at", null);
    let only: Conv | null = null;
    if (input.channel) {
      only = await findConv(ctx, input.channel);
      if (!(await readable(ctx, only)))
        throw new ApiError(403, "This desk is not in that chat");
      q = q.eq("conversation_id", only.id);
    }
    if (input.since)
      q = q.gt("created_at", new Date(input.since).toISOString());
    const { data, error } = await q
      .order("created_at", { ascending: false })
      .limit(only ? input.limit : 200);
    if (error) throw new Error(error.message);
    let msgs = (data ?? []) as Msg[];
    if (!only) {
      // Keep only chats this desk may read.
      const ids = [...new Set(msgs.map((m) => m.conversation_id))];
      const ok = new Set<string>();
      for (const id of ids)
        if (await readable(ctx, await findConv(ctx, id))) ok.add(id);
      msgs = msgs
        .filter((m) => ok.has(m.conversation_id))
        .slice(0, input.limit);
    }
    return { messages: await shape(ctx, msgs) };
  },

  async lookup(ctx: Ctx, input: z.infer<typeof Inputs.lookup>) {
    const { data } = await ctx.admin.rpc(
      "app_work_api_find_user" as never,
      { p_email: input.email } as never,
    );
    const row = ((data ?? []) as { user_id: string; name: string }[])[0];
    if (!row) return { found: false };
    return { found: true, user_id: row.user_id, name: row.name };
  },

  async post(ctx: Ctx, input: z.infer<typeof Inputs.post>) {
    const conv = await findConv(ctx, input.channel);
    if (conv.archived_at) throw new ApiError(409, "That chat is archived");
    if (!(await isMember(ctx, conv.id))) {
      if (conv.kind !== "channel" || conv.is_private)
        throw new ApiError(403, "This desk is not in that chat");
      await ctx.admin.from("app_conversation_members").upsert(
        {
          conversation_id: conv.id,
          user_id: ctx.key.sender_id,
          role: "moderator",
        } as never,
        { onConflict: "conversation_id,user_id", ignoreDuplicates: true },
      );
    }
    if (input.thread_root) {
      const { data: root } = await ctx.admin
        .from("app_messages")
        .select("conversation_id, thread_root")
        .eq("id", input.thread_root)
        .maybeSingle();
      const r = root as {
        conversation_id: string;
        thread_root: string | null;
      } | null;
      if (!r || r.conversation_id !== conv.id)
        throw new ApiError(400, "thread_root is not a message in that chat");
      if (r.thread_root) input.thread_root = r.thread_root;
    }
    return {
      conversation: convOut(conv),
      ...(await insertMessage(
        ctx,
        conv.id,
        input.text,
        input.ref,
        input.thread_root,
        input.also_in_channel,
        input.desk,
      )),
    };
  },

  async dm(ctx: Ctx, input: z.infer<typeof Inputs.dm>) {
    let userId = input.user_id ?? null;
    let name: string | null = null;
    if (!userId && input.email) {
      const found = await actions.lookup(ctx, { email: input.email });
      if (!found.found)
        throw new ApiError(404, `No Tech Faculty account uses ${input.email}`);
      userId = found.user_id!;
      name = found.name ?? null;
    }
    const { data: cid, error } = await ctx.admin.rpc(
      "app_work_api_direct" as never,
      { p_sender: ctx.key.sender_id, p_user: userId } as never,
    );
    if (error || !cid)
      throw new ApiError(400, error?.message ?? "Could not open the chat");
    return {
      conversation_id: cid as string,
      to: name,
      ...(await insertMessage(
        ctx,
        cid as string,
        input.text,
        input.ref,
        undefined,
        false,
        input.desk,
      )),
    };
  },

  async react(ctx: Ctx, input: z.infer<typeof Inputs.react>) {
    const { data: msg } = await ctx.admin
      .from("app_messages")
      .select("conversation_id")
      .eq("id", input.message_id)
      .maybeSingle();
    if (!msg) throw new ApiError(404, "Message not found");
    const conv = await findConv(
      ctx,
      (msg as { conversation_id: string }).conversation_id,
    );
    if (!(await readable(ctx, conv)))
      throw new ApiError(403, "This desk is not in that chat");
    const row = {
      message_id: input.message_id,
      user_id: ctx.key.sender_id,
      emoji: input.emoji,
    };
    if (input.remove) {
      await ctx.admin.from("app_message_reactions").delete().match(row);
      return { ok: true, removed: true };
    }
    const { data: had } = await ctx.admin
      .from("app_message_reactions")
      .select("message_id")
      .match(row)
      .limit(1);
    if (had?.length) return { ok: true, already: true };
    const { error } = await ctx.admin
      .from("app_message_reactions")
      .insert(row as never);
    if (error && error.code !== "23505") throw new Error(error.message);
    return { ok: true };
  },
};

async function insertMessage(
  ctx: Ctx,
  convId: string,
  text: string,
  ref?: string,
  threadRoot?: string,
  alsoInChannel = false,
  desk?: string,
) {
  const row: Record<string, unknown> = {
    conversation_id: convId,
    sender_id: ctx.key.sender_id,
    body: text,
    source: "app",
    author_label: (desk || ctx.key.label).slice(0, 80),
  };
  if (ref) row.source_ref = `api:${ref}`;
  if (threadRoot) {
    row.thread_root = threadRoot;
    row.also_in_channel = alsoInChannel;
  }
  const { data, error } = await ctx.admin
    .from("app_messages")
    .insert(row as never)
    .select("id, created_at")
    .maybeSingle();
  if (error) {
    if (error.code === "23505" && ref) {
      const { data: old } = await ctx.admin
        .from("app_messages")
        .select("id, created_at")
        .eq("conversation_id", convId)
        .eq("source", "app")
        .eq("source_ref", `api:${ref}`)
        .maybeSingle();
      if (old)
        return {
          message_id: (old as { id: string }).id,
          at: (old as { created_at: string }).created_at,
          duplicate: true,
        };
    }
    throw new ApiError(400, error.message);
  }
  const m = data as { id: string; created_at: string };
  // Our own reply means the chat is read up to here for the desk's account (Bill 6 Dec: answered chats still
  // showed as unread DMs when he opened TF Work as Tech Faculty). Thread replies leave the chat marker alone.
  if (!threadRoot) await markRead(ctx.admin, convId, ctx.key.sender_id, m.created_at);
  return { message_id: m.id, at: m.created_at };
}

/** Moves a member's read marker forward to `at` (never back). */
export async function markRead(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  admin: any,
  convId: string,
  userId: string,
  at: string,
): Promise<void> {
  // Only one-to-one chats (DMs, desk chats). In channels, automated desk and website posts (welcomes,
  // announcements) must not clear the channel's unread state for the person using the Tech Faculty account
  // (Bill 6 Dec: #general stopped turning bold after PR 421).
  const { data: conv } = await admin
    .from("app_conversations")
    .select("kind")
    .eq("id", convId)
    .maybeSingle();
  if (!conv || (conv as { kind: string }).kind === "channel") return;
  const { error } = await admin
    .from("app_conversation_members")
    .update({ last_read_at: at })
    .eq("conversation_id", convId)
    .eq("user_id", userId)
    .or(`last_read_at.is.null,last_read_at.lt.${at}`);
  if (error) console.error("tf work mark read failed", error.message);
}

// ---------------------------------------------------------------------------------------------
// REST
// ---------------------------------------------------------------------------------------------
const ROUTES: {
  method: string;
  path: RegExp;
  run: (
    ctx: Ctx,
    m: RegExpMatchArray,
    q: Record<string, string>,
    body: () => Promise<Record<string, unknown>>,
  ) => Promise<unknown>;
}[] = [
  { method: "GET", path: /^\/me$/, run: (c) => actions.me(c) },
  {
    method: "GET",
    path: /^\/conversations$/,
    run: (c, _m, q) => actions.conversations(c, Inputs.conversations.parse(q)),
  },
  {
    method: "GET",
    path: /^\/conversations\/([^/]+)\/history$/,
    run: (c, m, q) =>
      actions.history(
        c,
        Inputs.history.parse({ ...q, channel: decodeURIComponent(m[1]!) }),
      ),
  },
  {
    method: "GET",
    path: /^\/messages\/([^/]+)\/replies$/,
    run: (c, m) =>
      actions.replies(c, Inputs.replies.parse({ message_id: m[1] })),
  },
  {
    method: "GET",
    path: /^\/inbox$/,
    run: (c, _m, q) => actions.inbox(c, Inputs.inbox.parse(q)),
  },
  {
    method: "GET",
    path: /^\/search$/,
    run: (c, _m, q) =>
      actions.search(c, Inputs.search.parse({ ...q, query: q.q ?? q.query })),
  },
  {
    method: "GET",
    path: /^\/users\/lookup$/,
    run: (c, _m, q) => actions.lookup(c, Inputs.lookup.parse(q)),
  },
  {
    method: "POST",
    path: /^\/messages$/,
    run: async (c, _m, _q, b) => actions.post(c, Inputs.post.parse(await b())),
  },
  {
    method: "POST",
    path: /^\/dm$/,
    run: async (c, _m, _q, b) => actions.dm(c, Inputs.dm.parse(await b())),
  },
  {
    method: "POST",
    path: /^\/submissions$/,
    run: async (c, _m, _q, b) =>
      actions.logSubmission(c, Inputs.logSubmission.parse(await b())),
  },
  {
    method: "GET",
    path: /^\/submissions\/([^/]+)$/,
    run: (c, m) =>
      actions.getSubmission(
        c,
        Inputs.getSubmission.parse({ sub: decodeURIComponent(m[1]!) }),
      ),
  },
  {
    method: "POST",
    path: /^\/reactions$/,
    run: async (c, _m, _q, b) =>
      actions.react(c, Inputs.react.parse(await b())),
  },
];

const json = (body: unknown, status = 200) => Response.json(body, { status });

export async function handleWorkApi(
  request: Request,
  splat: string,
): Promise<Response> {
  const { supabaseAdmin } =
    await import("@/integrations/supabase/client.server");
  const method = request.method.toUpperCase();
  const path = "/" + splat.replace(/^\/+|\/+$/g, "");
  const secret =
    request.headers.get("x-work-api-key") ??
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ??
    "";
  const key = await resolveKey(supabaseAdmin, secret);
  if (!key)
    return json(
      { error: "Unauthorized: send a valid desk key in x-work-api-key" },
      401,
    );
  if (await overRateLimit(supabaseAdmin, key.id)) {
    await auditCall(supabaseAdmin, key.id, method, path, 429);
    return json(
      { error: `Rate limit: ${WORK_API_RATE_PER_MINUTE} requests a minute` },
      429,
    );
  }
  const ctx = { admin: supabaseAdmin, key };
  const url = new URL(request.url);
  const q = Object.fromEntries(url.searchParams.entries());
  const body = async () =>
    (await request.json().catch(() => ({}))) as Record<string, unknown>;
  let status = 200;
  let out: unknown;
  try {
    const hit = ROUTES.map((r) => ({
      r,
      m: r.method === method ? path.match(r.path) : null,
    })).find((x) => x.m);
    if (!hit) {
      status = 404;
      out = {
        error: "Unknown endpoint",
        endpoints: ROUTES.map((r) => `${r.method} ${r.path.source}`),
      };
    } else out = await hit.r.run(ctx, hit.m!, q, body);
  } catch (e) {
    ({ status, out } = errorOut(e));
  }
  await auditCall(supabaseAdmin, key.id, method, path, status);
  return json(out, status);
}

export function errorOut(e: unknown): { status: number; out: unknown } {
  if (e instanceof z.ZodError)
    return {
      status: 400,
      out: {
        error: "Invalid input",
        issues: e.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
      },
    };
  if (e instanceof ApiError)
    return { status: e.status, out: { error: e.message } };
  console.error("work-api error", (e as Error).message);
  return { status: 500, out: { error: "Server error" } };
}
