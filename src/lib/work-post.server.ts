// Tech Faculty Work takes over from Slack (Bill, 4 Dec 2026: "By Sunday, we'll be moving on").
// From WORK_CUTOVER_AT the website's Slack helpers (slack.server.ts) post, DM and add people in
// TF Work instead, as the Tech Faculty NG account. Callers keep passing Slack ids where they have
// them; people found by email get a "tfw:<user id>" id, and channels made here a "tfw:<chat id>" id.
import { slackToText } from "@/lib/slack-mirror.server";

/** Sunday 6 Dec 2026, 05:30 WAT. Override with WORK_CUTOVER_AT (ISO time) if the date moves. */
export const WORK_CUTOVER_AT = Date.parse(
  process.env["WORK_CUTOVER_AT"] || "2026-12-06T04:30:00Z",
);
export const workMode = () => Date.now() >= WORK_CUTOVER_AT;

const OWNER_FALLBACK = "8fdfaac5-51de-4c60-a028-da03d424dbb0"; // Tech Faculty NG
const TFW = "tfw:";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = any;
async function db(): Promise<Db> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as Db;
}

let ownerCache: string | null = null;
async function ownerId(admin: Db): Promise<string> {
  if (ownerCache) return ownerCache;
  const { data } = await admin.rpc("app_work_owner_id");
  ownerCache = (typeof data === "string" && data) || OWNER_FALLBACK;
  return ownerCache;
}

/** Slack-formatted text -> what TF Work shows. Mentions (<@tfw:uuid> or a Slack member id) become
 * "@Name" with the name TF Work shows (6 Dec: welcomes showed raw "<@tfw:...>" tokens). */
async function clean(admin: Db, text: string): Promise<string> {
  const names = new Map<string, string>();
  const tokens = [...text.matchAll(/<@(tfw:[0-9a-f-]{36}|[UW][A-Z0-9]+)(?:\|[^>]*)?>/g)].map((m) => m[1]!);
  for (const id of new Set(tokens)) {
    let name: string | null = null;
    try {
      const user = await userFor(admin, id);
      if (user) {
        const { data } = await admin.rpc("app_work_name", { p_user: user });
        if (typeof data === "string" && data.trim()) name = data.trim();
      }
    } catch (e) {
      console.error("tf work name lookup failed", (e as Error).message);
    }
    names.set(id, name ?? "Member");
  }
  const withTfw = text.replace(
    /<@(tfw:[0-9a-f-]{36})(?:\|[^>]*)?>/g,
    (_, id: string) => `@${names.get(id) ?? "Member"}`,
  );
  return slackToText(withTfw, names).slice(0, 4000);
}

/** A person: "tfw:<user id>" or a Slack member id linked to an account. */
async function userFor(admin: Db, id: string): Promise<string | null> {
  if (id.startsWith(TFW)) return id.slice(TFW.length);
  const { data } = await admin
    .from("app_slack_people")
    .select("user_id")
    .eq("slack_user_id", id)
    .maybeSingle();
  return (data as { user_id: string | null } | null)?.user_id ?? null;
}

/** A chat: "tfw:<chat id>" or the Slack channel id it was copied from. */
async function chatFor(admin: Db, id: string): Promise<string | null> {
  if (id.startsWith(TFW)) return id.slice(TFW.length);
  const { data } = await admin
    .from("app_conversations")
    .select("id")
    .eq("slack_channel_id", id)
    .maybeSingle();
  return (data as { id: string } | null)?.id ?? null;
}

async function insert(admin: Db, chat: string, text: string): Promise<boolean> {
  const sender = await ownerId(admin);
  const { data, error } = await admin
    .from("app_messages")
    .insert({
      conversation_id: chat,
      sender_id: sender,
      body: await clean(admin, text),
      source: "app",
    })
    .select("created_at")
    .maybeSingle();
  if (error) console.error("tf work post failed", error.message);
  else if (data?.created_at) {
    // Our own post: the chat is read up to here for the Tech Faculty account.
    const { markRead } = await import("@/lib/work-api.server");
    await markRead(admin, chat, sender, data.created_at as string);
  }
  return !error;
}

/** Finds someone's account by the email they sign in with. */
export async function workFindUser(email?: string | null): Promise<string | null> {
  if (!email) return null;
  const admin = await db();
  const { data } = await admin.rpc("app_work_api_find_user", { p_email: email });
  const row = (Array.isArray(data) ? data[0] : data) as { user_id?: string } | null;
  return row?.user_id ? TFW + row.user_id : null;
}

export async function workChannelPost(channelId: string, text: string): Promise<void> {
  try {
    const admin = await db();
    const chat = await chatFor(admin, channelId);
    if (!chat) return console.error("tf work: no chat for", channelId);
    await insert(admin, chat, text);
  } catch (e) {
    console.error("tf work post error", (e as Error).message);
  }
}

export async function workDirectMessage(personId: string, text: string): Promise<boolean> {
  try {
    const admin = await db();
    const user = await userFor(admin, personId);
    if (!user) return false;
    const owner = await ownerId(admin);
    if (user === owner) return false;
    const { data: chat, error } = await admin.rpc("app_work_api_direct", {
      p_sender: owner,
      p_user: user,
    });
    if (error || !chat) return false;
    return await insert(admin, chat as string, text);
  } catch (e) {
    console.error("tf work DM error", (e as Error).message);
    return false;
  }
}

export async function workInvite(
  channelId: string,
  personId: string,
): Promise<"invited" | "already_in_channel" | "no_slack_account"> {
  const admin = await db();
  const [chat, user] = [await chatFor(admin, channelId), await userFor(admin, personId)];
  if (!user) return "no_slack_account";
  if (!chat) throw new Error("That chat is not in Tech Faculty Work yet.");
  const { data: had } = await admin
    .from("app_conversation_members")
    .select("user_id")
    .eq("conversation_id", chat)
    .eq("user_id", user)
    .maybeSingle();
  if (had) return "already_in_channel";
  const { error } = await admin
    .from("app_conversation_members")
    .insert({ conversation_id: chat, user_id: user, role: "member" });
  if (error && error.code !== "23505") throw new Error(error.message);
  return "invited";
}

/** Finds a channel by name, or makes it. Returns a Slack-shaped channel for existing callers. */
export async function workEnsureChannel(
  name: string,
  topic?: string,
  formerNames: string[] = [],
): Promise<{ id: string; name: string; is_private?: boolean }> {
  const admin = await db();
  for (const slug of [name, ...formerNames]) {
    const { data } = await admin
      .from("app_conversations")
      .select("id, slug, is_private, slack_channel_id")
      .eq("kind", "channel")
      .eq("slug", slug)
      .is("archived_at", null)
      .maybeSingle();
    const c = data as {
      id: string;
      slug: string;
      is_private: boolean;
      slack_channel_id: string | null;
    } | null;
    if (c) return { id: c.slack_channel_id ?? TFW + c.id, name: c.slug, is_private: c.is_private };
  }
  const owner = await ownerId(admin);
  const { data, error } = await admin
    .from("app_conversations")
    .insert({
      kind: "channel",
      slug: name,
      title: name,
      topic: topic ?? null,
      created_by: owner,
      is_private: false,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  const id = (data as { id: string }).id;
  await admin
    .from("app_conversation_members")
    .insert({ conversation_id: id, user_id: owner, role: "moderator" });
  return { id: TFW + id, name, is_private: false };
}
