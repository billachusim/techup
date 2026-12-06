// Tech Faculty Work: data layer. Reads and writes only through the app_* tables and RPCs
// (the same ones the Tech Faculty app uses), so the website, the app and Work share one inbox.
import { useEffect } from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { getSupabase } from "@/integrations/supabase/lazy";

// The app_work_* RPCs are newer than the generated types, so calls go through this loose helper.
type Loose = {
  rpc: (
    fn: string,
    args?: Record<string, unknown>,
  ) => Promise<{
    data: unknown;
    error: { message: string; code?: string } | null;
  }>;
};

export async function rpc<T>(
  fn: string,
  args?: Record<string, unknown>,
): Promise<T> {
  const sb = (await getSupabase()) as unknown as Loose;
  const { data, error } = await sb.rpc(fn, args);
  if (error)
    throw Object.assign(new Error(error.message), { code: error.code });
  return data as T;
}

export type Author = {
  user_id: string | null;
  slack_user_id: string | null;
  name: string;
  avatar: string | null;
  is_staff: boolean;
};

export type SidebarRow = {
  id: string;
  kind: "channel" | "direct" | "support" | "project" | "app";
  name: string;
  is_private: boolean;
  topic: string | null;
  unread: number;
  mentions: number;
  last_message_at: string | null;
  last_message_preview: string | null;
  muted: boolean;
  can_post: boolean;
  desk: string | null;
};

export type Attachment = {
  path?: string;
  url?: string | null;
  name: string;
  mime?: string;
  size?: number | null;
  kind?: string;
  source?: string;
};

export type Reaction = { emoji: string; count: number; mine: boolean };
export type SlackReaction = { name: string; count: number; users?: string[] };

export type Msg = {
  id: string;
  author: Author;
  body: string;
  created_at: string;
  edited_at: string | null;
  deleted: boolean;
  source: string | null;
  attachments: Attachment[] | null;
  pinned: boolean;
  reactions: Reaction[] | null;
  slack_reactions: SlackReaction[] | null;
  thread_root: string | null;
  reply_count: number | null;
  last_reply_at: string | null;
  reply_people: Author[] | null;
  also_in_channel: boolean | null;
  mentions: string[] | null;
  saved: boolean;
  /** Set only on messages shown before the server answers. */
  pending?: boolean;
};

export type HomeCounts = {
  catch_up: number;
  catch_up_messages: number;
  threads: number;
  todos: number;
  activity: number;
  huddles: number;
};

export type CatchUpCard = {
  conversation_id: string;
  kind: SidebarRow["kind"];
  name: string;
  is_private: boolean;
  unread: number;
  last_read_at: string | null;
  messages: {
    id: string;
    body: string;
    created_at: string;
    attachments: Attachment[] | null;
    reply_count: number;
    author: Author;
  }[];
};

export type ChannelInfo = {
  id: string;
  name: string;
  title: string | null;
  topic: string | null;
  description: string | null;
  is_private: boolean;
  created_at: string;
  member_count: number;
  pinned: number;
};

export type Member = {
  user_id: string | null;
  slack_user_id: string | null;
  name: string;
  title: string | null;
  avatar: string | null;
  role: string;
  has_account: boolean;
};

export type ThreadRow = {
  chat_title: string;
  conversation_id: string;
  last_reply_at: string;
  reply_count: number;
  root_body: string;
  root_id: string;
  unread: boolean;
};

export type MentionRow = {
  body: string;
  chat_title: string;
  conversation_id: string;
  created_at: string;
  message_id: string;
  sender_name: string;
  thread_root: string | null;
};

export type SavedRow = {
  attachments: Attachment[] | null;
  body: string;
  chat_title: string;
  conversation_id: string;
  created_at: string;
  message_id: string;
  remind_at: string | null;
  saved_at: string;
  sender_name: string;
};

export type SearchRow = {
  message_id: string;
  conversation_id: string;
  chat_name: string;
  thread_root: string | null;
  author: Author;
  body: string;
  created_at: string;
};

export type DirectoryRow = {
  id: string;
  slug: string | null;
  title: string;
  description: string | null;
  topic: string | null;
  audience: string | null;
  members: number;
  joined: boolean;
  last_message_at: string | null;
};

export type Person = {
  user_id: string;
  name: string;
  email?: string;
  audiences?: string[];
};

export type Settings = {
  rules_accepted?: boolean;
  is_staff?: boolean;
} & Record<string, unknown>;

/** #random stays on Slack: it is never shown here (Bill, 27 Nov 2026). */
const HIDDEN_CHANNELS = new Set(["random"]);
export const visible = (r: {
  name?: string | null;
  slug?: string | null;
  kind?: string;
}) => !HIDDEN_CHANNELS.has((r.slug ?? r.name ?? "").toLowerCase());

export const keys = {
  sidebar: ["work", "sidebar"] as const,
  counts: ["work", "counts"] as const,
  messages: (conv: string, thread?: string | null) =>
    ["work", "messages", conv, thread ?? null] as const,
  channel: (conv: string) => ["work", "channel", conv] as const,
  members: (conv: string, q: string) => ["work", "members", conv, q] as const,
  catchUp: ["work", "catchup"] as const,
  threads: ["work", "threads"] as const,
  mentions: ["work", "mentions"] as const,
  saved: ["work", "saved"] as const,
  search: (q: string) => ["work", "search", q] as const,
  directory: ["work", "directory"] as const,
  settings: ["work", "settings"] as const,
  status: ["work", "status"] as const,
};

/** The server hands back at most 1,000 rows per request, and staff can see more chats than that (the owner sees
 *  every desk chat), so the sidebar is read page by page until a short page comes back. */
const SIDEBAR_PAGE = 1000;
async function loadSidebar(): Promise<SidebarRow[]> {
  type Paged = {
    rpc: (fn: string) => {
      range: (
        from: number,
        to: number,
      ) => Promise<{
        data: unknown;
        error: { message: string; code?: string } | null;
      }>;
    };
  };
  const sb = (await getSupabase()) as unknown as Paged;
  const rows: SidebarRow[] = [];
  for (let from = 0; from < 20 * SIDEBAR_PAGE; from += SIDEBAR_PAGE) {
    const { data, error } = await sb
      .rpc("app_work_sidebar")
      .range(from, from + SIDEBAR_PAGE - 1);
    if (error)
      throw Object.assign(new Error(error.message), { code: error.code });
    const page = (data ?? []) as SidebarRow[];
    rows.push(...page);
    if (page.length < SIDEBAR_PAGE) break;
  }
  return rows;
}

export const useSidebar = () =>
  useQuery({
    queryKey: keys.sidebar,
    queryFn: async () => (await loadSidebar()).filter(visible),
    staleTime: 15_000,
  });

export const useHomeCounts = () =>
  useQuery({
    queryKey: keys.counts,
    queryFn: () => rpc<HomeCounts>("app_work_home_counts"),
    staleTime: 15_000,
  });

export const useMessages = (conv: string | null, thread?: string | null) =>
  useQuery({
    queryKey: keys.messages(conv ?? "", thread),
    enabled: !!conv,
    queryFn: async () => {
      const rows = await rpc<Msg[]>("app_work_messages", {
        p_conv: conv,
        p_thread: thread ?? null,
        p_before: null,
        p_limit: thread ? 200 : 80,
      });
      return sortAsc(rows ?? []);
    },
    staleTime: 10_000,
  });

export async function olderMessages(
  conv: string,
  thread: string | null,
  before: string,
) {
  const rows = await rpc<Msg[]>("app_work_messages", {
    p_conv: conv,
    p_thread: thread,
    p_before: before,
    p_limit: 80,
  });
  return sortAsc(rows ?? []);
}

const sortAsc = (rows: Msg[]) =>
  [...rows].sort((a, b) => a.created_at.localeCompare(b.created_at));

export const useChannel = (conv: string | null) =>
  useQuery({
    queryKey: keys.channel(conv ?? ""),
    enabled: !!conv,
    queryFn: () => rpc<ChannelInfo>("app_work_channel", { p_conv: conv }),
  });

export const useMembers = (conv: string | null, q = "", enabled = true) =>
  useQuery({
    queryKey: keys.members(conv ?? "", q),
    enabled: !!conv && enabled,
    queryFn: () =>
      rpc<Member[]>("app_work_channel_members", {
        p_conv: conv,
        p_search: q || null,
        p_limit: 100,
        p_offset: 0,
      }),
    staleTime: 60_000,
  });

export const useCatchUp = () =>
  useQuery({
    queryKey: keys.catchUp,
    queryFn: async () =>
      (await rpc<CatchUpCard[]>("app_work_catch_up", { p_limit: 50 })).filter(
        visible,
      ),
  });

export const useThreads = () =>
  useQuery({
    queryKey: keys.threads,
    queryFn: () => rpc<ThreadRow[]>("app_my_threads"),
  });
export const useMentions = () =>
  useQuery({
    queryKey: keys.mentions,
    queryFn: () => rpc<MentionRow[]>("app_my_mentions"),
  });
export const useSaved = () =>
  useQuery({
    queryKey: keys.saved,
    queryFn: () => rpc<SavedRow[]>("app_my_saved"),
  });
export const useSettings = () =>
  useQuery({
    queryKey: keys.settings,
    queryFn: () => rpc<Settings>("app_my_settings"),
    staleTime: 300_000,
  });

/** Message search; `limit` grows with "Show more" (the server returns at most 200). */
export const useSearch = (q: string, limit = 50) =>
  useQuery({
    queryKey: [...keys.search(q), limit],
    enabled: q.trim().length >= 2,
    placeholderData: (prev) => prev,
    queryFn: () =>
      rpc<SearchRow[]>("app_work_search", {
        p_query: q.trim(),
        p_limit: limit,
      }),
  });

export const useDirectory = (enabled: boolean) =>
  useQuery({
    queryKey: keys.directory,
    enabled,
    queryFn: async () =>
      (await rpc<DirectoryRow[]>("app_channel_directory")).filter(visible),
  });

export type MyStatus = {
  emoji: string | null;
  text: string | null;
  clear_at: string | null;
  dnd_until: string | null;
  away?: boolean;
};

export const useMyStatus = (userId: string | undefined) =>
  useQuery({
    queryKey: keys.status,
    enabled: !!userId,
    queryFn: async () => {
      const sb = await getSupabase();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- app_* tables newer than generated types
      const { data } = await (sb as unknown as { from: (t: string) => any })
        .from("app_user_status")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();
      return (data ?? {
        emoji: null,
        text: null,
        clear_at: null,
        dnd_until: null,
        away: false,
      }) as MyStatus;
    },
  });

/** Away and paused notifications, stored on the server so pushes respect them. */
export const setPresence = (p: {
  away?: boolean;
  pauseUntil?: string | null;
  clearPause?: boolean;
}) =>
  rpc("app_work_set_presence", {
    p_away: p.away ?? null,
    p_pause_until: p.pauseUntil ?? null,
    p_clear_pause: !!p.clearPause,
  });

export type MyRoles = {
  roles: string[];
  business_role: string | null;
  onboarded: boolean;
  audiences: string[];
};
export const useMyRoles = (userId: string | undefined) =>
  useQuery({
    queryKey: ["work", "my-roles", userId],
    enabled: !!userId,
    staleTime: 5 * 60_000,
    queryFn: () => rpc<MyRoles>("app_work_my_roles"),
  });

export type ReactionAlert = {
  id: string;
  title: string;
  body: string | null;
  link: string | null;
  read_at: string | null;
  created_at: string;
};
export const useReactionAlerts = (userId: string | undefined) =>
  useQuery({
    queryKey: ["work", "reaction-alerts", userId],
    enabled: !!userId,
    queryFn: async () => {
      const sb = await getSupabase();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- app_* tables newer than generated types
      const { data } = await (sb as unknown as { from: (t: string) => any })
        .from("app_notifications")
        .select("id,title,body,link,read_at,created_at")
        .eq("user_id", userId)
        .eq("kind", "reaction")
        .order("created_at", { ascending: false })
        .limit(50);
      return (data ?? []) as ReactionAlert[];
    },
  });

/** "/chat/<conv>?thread=<root>" from a notification into the chat and thread ids. */
export const parseChatLink = (link: string | null) => {
  const m = link?.match(
    /\/chat\/([0-9a-f-]{36})(?:\?thread=([0-9a-f-]{36}))?/i,
  );
  return m ? { conv: m[1]!, thread: m[2] ?? null } : null;
};

/** The signed-in person's Slack photo, when their account is linked to a Slack profile. */
export const useSlackAvatar = (slackId: string | null) =>
  useQuery({
    queryKey: ["work", "avatar", slackId],
    enabled: !!slackId,
    staleTime: Infinity,
    queryFn: async () => {
      const { data } = await (
        await table("app_slack_people")
      )
        .select("avatar_url")
        .eq("slack_user_id", slackId)
        .maybeSingle();
      return (data?.avatar_url as string | null) ?? null;
    },
  }).data ?? null;

// ---- writes ----------------------------------------------------------------------------------

async function table(name: string) {
  const sb = await getSupabase();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- app_* tables newer than generated types
  return (sb as unknown as { from: (t: string) => any }).from(name);
}

export type Outgoing = {
  conv: string;
  body: string;
  thread?: string | null;
  alsoInChannel?: boolean;
  mentions?: string[];
  mentionAll?: boolean;
  attachments?: Attachment[];
};

export async function sendMessage(o: Outgoing) {
  const { error } = await (
    await table("app_messages")
  ).insert({
    conversation_id: o.conv,
    body: o.body,
    ...(o.thread ? { thread_root: o.thread } : {}),
    ...(o.thread && o.alsoInChannel ? { also_in_channel: true } : {}),
    ...(o.mentions?.length ? { mentions: o.mentions.slice(0, 20) } : {}),
    ...(o.mentionAll ? { mention_all: true } : {}),
    ...(o.attachments?.length
      ? { attachments: o.attachments, body_auto: !o.body.trim() }
      : {}),
  });
  if (error)
    throw Object.assign(new Error(error.message), { code: error.code });
}

export async function uploadFile(
  conv: string,
  file: File,
): Promise<Attachment> {
  if (file.size > 50 * 1024 * 1024)
    throw new Error("Files can be up to 50 MB.");
  const sb = await getSupabase();
  const safe = file.name.replace(/[^\w.-]+/g, "_").slice(-80);
  const path = `${conv}/${crypto.randomUUID()}-${safe}`;
  const mime = file.type || "application/octet-stream";
  const { error } = await sb.storage
    .from("chat-files")
    .upload(path, file, { contentType: mime, upsert: false });
  if (error) throw new Error(error.message);
  const kind = mime.startsWith("image/")
    ? "image"
    : mime.startsWith("video/")
      ? "video"
      : mime.startsWith("audio/")
        ? "audio"
        : "file";
  return { path, name: file.name, mime, size: file.size, kind };
}

const signed = new Map<string, { url: string; until: number }>();
export async function fileUrl(path: string) {
  const hit = signed.get(path);
  if (hit && hit.until > Date.now()) return hit.url;
  const sb = await getSupabase();
  const { data, error } = await sb.storage
    .from("chat-files")
    .createSignedUrl(path, 3600);
  if (error || !data) throw new Error(error?.message ?? "File not found");
  signed.set(path, { url: data.signedUrl, until: Date.now() + 50 * 60_000 });
  return data.signedUrl;
}

export const react = (id: string, emoji: string) =>
  rpc("app_react", { p_id: id, p_emoji: emoji });
export const saveMessage = (
  id: string,
  save: boolean,
  remindAt?: string | null,
) =>
  rpc("app_save_message", {
    p_id: id,
    p_save: save,
    p_remind_at: remindAt ?? null,
  });
export const setRead = (
  conv: string,
  read: boolean,
  fromMessage?: string | null,
) =>
  rpc("app_work_set_read", {
    p_conv: conv,
    p_read: read,
    p_from_message: fromMessage ?? null,
  });
export const editMessage = (id: string, body: string) =>
  rpc("app_edit_message", { p_id: id, p_body: body });
export const deleteMessage = (id: string) =>
  rpc("app_delete_message", { p_id: id });
export const pinMessage = (id: string, pin: boolean) =>
  rpc("app_pin_message", { p_id: id, p_pin: pin });
export const startDirect = (user: string) =>
  rpc<string>("app_start_direct", { p_user: user });
export const joinChannel = (conv: string, join: boolean) =>
  rpc("app_join_channel", { p_conv: conv, p_join: join });
export const findPeople = (q: string) =>
  rpc<Person[]>("app_find_people", { p_query: q });

/** Anyone by name, Slack name or email: TF Work accounts plus Slack members who haven't joined yet. */
export type WorkPerson = {
  user_id: string | null;
  slack_user_id: string | null;
  name: string;
  email: string | null;
  avatar: string | null;
  joined: boolean;
  dm_id: string | null;
};
export const findWorkPeople = (q: string, limit = 20) =>
  rpc<WorkPerson[]>("app_work_people", { p_query: q, p_limit: limit });
export const usePeopleSearch = (q: string) =>
  useQuery({
    queryKey: ["work", "people", q] as const,
    enabled: q.trim().length >= 2,
    queryFn: () => findWorkPeople(q.trim(), 8),
    staleTime: 60_000,
  });

/** Opens the chat with a person found by findWorkPeople. Returns the chat id, or null if they can't be messaged yet. */
export async function chatWithPerson(p: WorkPerson): Promise<string | null> {
  if (p.dm_id) return p.dm_id;
  if (p.user_id) return startDirect(p.user_id);
  return null;
}
export const acceptRules = () => rpc("app_accept_rules");
export const markSeen = () => rpc("app_seen").catch(() => undefined);
export const setStatus = (
  emoji: string | null,
  text: string | null,
  clearAt: string | null,
  dndUntil: string | null,
) =>
  rpc("app_set_status", {
    p_emoji: emoji,
    p_text: text,
    p_clear_at: clearAt,
    p_dnd_until: dndUntil,
  });
export const setChannelTopic = (conv: string, topic: string) =>
  rpc("app_set_channel_topic", { p_conv: conv, p_topic: topic });
export const createChannel = (
  title: string,
  description: string,
  audience: string,
  staffOnly: boolean,
) =>
  rpc<string>("app_create_channel", {
    p_title: title,
    p_description: description,
    p_audience: audience,
    p_staff_only: staffOnly,
  });

export async function reportMessage(id: string, reason: string) {
  const sb = await getSupabase();
  const { data } = await sb.auth.getUser();
  const { error } = await (
    await table("app_message_reports")
  ).insert({ message_id: id, reason, reporter_id: data.user?.id });
  if (error) throw new Error(error.message);
}

export async function setMuted(conv: string, userId: string, muted: boolean) {
  const { error } = await (
    await table("app_conversation_members")
  )
    .update({ muted })
    .eq("conversation_id", conv)
    .eq("user_id", userId);
  if (error) throw new Error(error.message);
}

/** Refreshes everything that a new or changed message can affect. */
export function refreshAll(qc: QueryClient, conv?: string) {
  qc.invalidateQueries({ queryKey: keys.sidebar });
  qc.invalidateQueries({ queryKey: keys.counts });
  qc.invalidateQueries({ queryKey: keys.threads });
  qc.invalidateQueries({ queryKey: keys.catchUp });
  if (conv) qc.invalidateQueries({ queryKey: ["work", "messages", conv] });
}

/** Live updates: new messages, edits and reactions refresh the open chat, sidebar and counts. */
export function useWorkRealtime(userId: string | undefined) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!userId) return;
    let stop: (() => void) | undefined;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const pending = new Set<string>();
    const flush = () => {
      timer = undefined;
      // A hidden tab catches up when it is shown again (onVisible), so it doesn't refetch on every change.
      if (document.visibilityState !== "visible") return;
      const convs = [...pending];
      pending.clear();
      if (convs.length === 0) refreshAll(qc);
      for (const c of convs) refreshAll(qc, c);
      qc.invalidateQueries({ queryKey: keys.mentions });
    };
    const bump = (conv?: string) => {
      if (conv) pending.add(conv);
      if (!timer) timer = setTimeout(flush, 1500);
    };
    getSupabase().then((sb) => {
      if (cancelled) return;
      const ch = sb
        .channel(`work-${userId}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "app_messages" },
          (p) => {
            const row = (p.new ?? p.old) as
              { conversation_id?: string } | undefined;
            bump(row?.conversation_id);
          },
        )
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "app_notifications",
            filter: `user_id=eq.${userId}`,
          },
          () => qc.invalidateQueries({ queryKey: keys.counts }),
        )
        .subscribe();
      stop = () => void sb.removeChannel(ch);
    });
    // Reactions are not in the realtime feed: a light poll (every 2 minutes, visible tabs only) keeps them and anything missed current.
    const poll = setInterval(() => {
      if (document.visibilityState === "visible") {
        qc.invalidateQueries({ queryKey: ["work", "messages"] });
        qc.invalidateQueries({ queryKey: keys.sidebar });
        qc.invalidateQueries({ queryKey: keys.counts });
      }
    }, 120_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        refreshAll(qc);
        void markSeen();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    void markSeen();
    const seen = setInterval(
      () => document.visibilityState === "visible" && void markSeen(),
      120_000,
    );
    return () => {
      cancelled = true;
      stop?.();
      clearInterval(poll);
      clearInterval(seen);
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [userId, qc]);
}

export function useAction<A extends unknown[]>(
  fn: (...a: A) => Promise<unknown>,
  after?: (qc: QueryClient, ...a: A) => void,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (a: A) => fn(...a),
    onSuccess: (_d, a) => after?.(qc, ...a),
  });
}

export function friendlyError(e: unknown): string {
  const err = e as { code?: string; message?: string };
  if (err?.code === "42501") return "You can't post here right now.";
  const m = err?.message ?? "Something went wrong. Please try again.";
  if (/Failed to fetch|NetworkError/i.test(m))
    return "You're offline. Check your connection and try again.";
  return m.length > 160 ? "Something went wrong. Please try again." : m;
}

/** A person's profile card, like Slack's (TF Work name, full name, title, photo; email for staff). */
export type WorkProfile = {
  user_id: string | null;
  slack_user_id: string | null;
  name: string;
  full_name: string | null;
  title: string | null;
  avatar: string | null;
  email: string | null;
  is_staff: boolean;
  on_work: boolean;
  dm_id: string | null;
  name_set: boolean;
};
export const useWorkProfile = (
  who: { user_id?: string | null; slack_user_id?: string | null } | null,
) =>
  useQuery({
    queryKey: [
      "work",
      "profile",
      who?.user_id ?? null,
      who?.slack_user_id ?? null,
    ] as const,
    enabled: !!(who?.user_id || who?.slack_user_id),
    queryFn: async () => {
      const rows = await rpc<WorkProfile[]>("app_work_person", {
        p_user: who?.user_id ?? null,
        p_slack: who?.user_id ? null : (who?.slack_user_id ?? null),
      });
      return rows?.[0] ?? null;
    },
    staleTime: 60_000,
  });
/** The name everyone sees in TF Work. Empty goes back to the Slack name (or first name). */
export const setWorkName = (name: string) =>
  rpc<string>("app_work_set_name", { p_name: name });

// ---- Notification choices, like Slack (Bill, 5 Dec 2026) ------------------------------------------------------
/** Preferences "Notify me about": every new message, DMs + mentions + replies (default), or nothing. */
export type NotifyLevel = "all" | "mentions" | "nothing";
/** One chat: follow Preferences, every new message, only mentions and replies, or nothing (muted). */
export type ChatNotify = "default" | NotifyLevel;

export const useNotify = (conv?: string | null) =>
  useQuery({
    queryKey: ["work", "notify", conv ?? null],
    queryFn: () =>
      rpc<{ level: NotifyLevel; chat: ChatNotify | null } | null>(
        "app_work_notify",
        { p_conv: conv ?? null },
      ),
  });

export const setChatNotify = (conv: string, level: ChatNotify) =>
  rpc<string>("app_work_set_chat_notify", { p_conv: conv, p_level: level });

export const setNotifyLevel = (level: NotifyLevel) =>
  rpc<string>("app_work_set_notify_level", { p_level: level });
