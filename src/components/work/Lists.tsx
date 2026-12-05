// Activity, Threads, Later, Search and DMs: shared by the phone and desktop layouts.
import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  AtSign,
  Bookmark,
  Check,
  CheckCheck,
  ChevronLeft,
  MessageSquareText,
  Search as SearchIcon,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  friendlyError,
  keys,
  refreshAll,
  saveMessage,
  setRead,
  parseChatLink,
  useMentions,
  useMessages,
  useReactionAlerts,
  useSaved,
  useSearch,
  usePeopleSearch,
  chatWithPerson,
  useThreads,
  type SidebarRow,
  type ThreadRow,
} from "./api";
import {
  Avatar,
  C,
  ChannelIcon,
  emojiFor,
  isChannel,
  plain,
  Rich,
  hourOpts,
  shortAgo,
  time,
} from "./format";
import { useSwipe } from "./Message";
import { Empty, useWork } from "./WorkApp";
import { useKeepScroll } from "./keepScroll";
import { ListSkeleton } from "./Conversation";

export function ScreenTitle({
  title,
  sub,
  right,
  isMobile,
}: {
  title: string;
  sub?: string;
  right?: React.ReactNode;
  isMobile?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex shrink-0 items-center gap-2 border-b border-black/10 bg-white px-4",
        isMobile ? "pb-3 pt-[max(14px,env(safe-area-inset-top))]" : "h-[49px]",
      )}
    >
      <div className="min-w-0 flex-1">
        <h1
          className={cn(
            "font-black leading-tight",
            isMobile ? "text-[26px]" : "text-[18px]",
          )}
        >
          {title}
        </h1>
        {sub && <p className="text-[13px] text-[#616061]">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

// ---- Activity ----------------------------------------------------------------------------------

export function ActivityView({ isMobile }: { isMobile?: boolean }) {
  const { openChat, openThread, chat, userId, sidebar } = useWork();
  const [tab, setTab] = useState<
    "all" | "dms" | "mentions" | "threads" | "reactions"
  >("all");
  const { data: mentions = [], isLoading: l1 } = useMentions();
  const { data: threads = [], isLoading: l2 } = useThreads();
  const { data: reactions = [] } = useReactionAlerts(userId);
  const items = useMemo(() => {
    const a = mentions.map((m) => ({
      kind: "mention" as const,
      at: m.created_at,
      key: `m-${m.message_id}`,
      m,
    }));
    const b = threads.map((t) => ({
      kind: "thread" as const,
      at: t.last_reply_at,
      key: `t-${t.root_id}`,
      t,
    }));
    const c = reactions.map((r) => ({
      kind: "reaction" as const,
      at: r.created_at,
      key: `r-${r.id}`,
      r,
    }));
    // Unread direct messages, like Slack's Activity > DMs.
    const d = sidebar
      .filter(
        (s) =>
          s.kind === "direct" && s.unread > 0 && !s.muted && s.last_message_at,
      )
      .map((s) => ({
        kind: "dm" as const,
        at: s.last_message_at as string,
        key: `d-${s.id}`,
        s,
      }));
    const all =
      tab === "mentions"
        ? a
        : tab === "threads"
          ? b
          : tab === "reactions"
            ? c
            : tab === "dms"
              ? d
              : [...a, ...b, ...c, ...d];
    return all
      .filter(
        (x) =>
          x.kind === "reaction" ||
          x.kind === "dm" ||
          chat(
            x.kind === "mention" ? x.m.conversation_id : x.t.conversation_id,
          ),
      )
      .sort((x, y) => y.at.localeCompare(x.at));
  }, [mentions, threads, reactions, sidebar, tab, chat]);

  return (
    <div className="flex h-full min-w-0 flex-1 flex-col bg-white">
      <ScreenTitle title="Activity" isMobile={isMobile} />
      <div className="flex shrink-0 gap-2 overflow-x-auto px-4 py-2 [scrollbar-width:none]">
        {(["all", "dms", "mentions", "threads", "reactions"] as const).map(
          (t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={cn(
                "h-8 shrink-0 rounded-full px-3.5 text-[14px] font-bold capitalize",
                tab === t ? "text-white" : "bg-black/[0.06] text-[#1d1c1d]",
              )}
              style={tab === t ? { background: C.ink } : undefined}
            >
              {t === "all"
                ? "All"
                : t === "dms"
                  ? "DMs"
                  : t === "mentions"
                    ? "@ Mentions"
                    : t === "threads"
                      ? "Threads"
                      : "Reactions"}
            </button>
          ),
        )}
      </div>
      <div className={cn("flex-1 overflow-y-auto", isMobile && "pb-28")}>
        {(l1 || l2) && <ListSkeleton />}
        {!l1 && !l2 && items.length === 0 && (
          <Empty
            icon={<AtSign className="h-10 w-10" />}
            title="You're all caught up"
            body="Mentions and replies to your threads show up here."
          />
        )}
        {items.map((x) => {
          if (x.kind === "dm") {
            return (
              <button
                key={x.key}
                type="button"
                onClick={() => openChat(x.s.id)}
                className="flex w-full gap-3 border-b border-black/[0.06] bg-[#00A86B]/[0.06] px-4 py-3 text-left hover:bg-[#f8f8f8]"
              >
                <Avatar name={x.s.name ?? "Member"} size={40} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-2">
                    <span className="truncate text-[13px] text-[#616061]">
                      Direct message
                    </span>
                    <span className="ml-auto shrink-0 text-[12px] text-[#616061]">
                      {shortAgo(x.at)}
                    </span>
                  </span>
                  <span className="block text-[15px] font-black">
                    {x.s.name ?? "Member"}
                    {x.s.unread > 1 && (
                      <span className="ml-2 text-[13px] font-bold text-[#616061]">
                        {x.s.unread} new
                      </span>
                    )}
                  </span>
                  {x.s.last_message_preview && (
                    <span className="line-clamp-2 text-[15px] text-[#1d1c1d]">
                      {plain(x.s.last_message_preview)}
                    </span>
                  )}
                </span>
              </button>
            );
          }
          if (x.kind === "reaction") {
            const to = parseChatLink(x.r.link);
            const raw = x.r.title.match(/ reacted (\S+) /)?.[1] ?? "";
            const shown = /^:?[a-z0-9_+-]+:?$/i.test(raw)
              ? emojiFor(raw.replace(/:/g, ""))
              : raw || "🙂";
            return (
              <button
                key={x.key}
                type="button"
                onClick={() =>
                  to &&
                  (to.thread
                    ? openThread(to.conv, to.thread)
                    : openChat(to.conv))
                }
                className="flex w-full gap-3 border-b border-black/[0.06] px-4 py-3 text-left hover:bg-[#f8f8f8]"
              >
                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-black/[0.06] text-[20px]">
                  {shown}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-2">
                    <span className="truncate text-[13px] text-[#616061]">
                      Reaction
                    </span>
                    <span className="ml-auto shrink-0 text-[12px] text-[#616061]">
                      {shortAgo(x.at)}
                    </span>
                  </span>
                  <span className="block text-[15px] font-black">
                    {raw ? x.r.title.replace(raw, shown) : x.r.title}
                  </span>
                  {x.r.body && (
                    <span className="line-clamp-2 text-[15px] text-[#1d1c1d]">
                      {plain(x.r.body)}
                    </span>
                  )}
                </span>
              </button>
            );
          }
          const conv =
            x.kind === "mention" ? x.m.conversation_id : x.t.conversation_id;
          const row = chat(conv);
          const unread = x.kind === "thread" ? x.t.unread : false;
          return (
            <button
              key={x.key}
              type="button"
              onClick={() =>
                x.kind === "mention"
                  ? x.m.thread_root
                    ? openThread(conv, x.m.thread_root)
                    : openChat(conv, { focus: x.m.message_id })
                  : openThread(conv, x.t.root_id)
              }
              className={cn(
                "flex w-full gap-3 border-b border-black/[0.06] px-4 py-3 text-left hover:bg-[#f8f8f8]",
                unread && "bg-[#00A86B]/[0.06]",
              )}
            >
              <span className="relative mt-0.5">
                <Avatar
                  name={x.kind === "mention" ? x.m.sender_name : x.t.chat_title}
                  size={40}
                />
                <span
                  className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white text-white"
                  style={{
                    background: x.kind === "mention" ? "#e01e5a" : C.green,
                  }}
                >
                  {x.kind === "mention" ? (
                    <AtSign className="h-3 w-3" />
                  ) : (
                    <MessageSquareText className="h-3 w-3" />
                  )}
                </span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline gap-2">
                  <span className="truncate text-[13px] text-[#616061]">
                    {x.kind === "mention" ? "Mention in " : "Thread in "}
                    {row && isChannel(row.kind) ? "#" : ""}
                    {row?.name ??
                      (x.kind === "mention" ? x.m.chat_title : x.t.chat_title)}
                  </span>
                  <span className="ml-auto shrink-0 text-[12px] text-[#616061]">
                    {shortAgo(x.at)}
                  </span>
                </span>
                <span className="block text-[15px] font-black">
                  {x.kind === "mention"
                    ? x.m.sender_name
                    : `${x.t.reply_count} ${x.t.reply_count === 1 ? "reply" : "replies"}`}
                </span>
                <span className="line-clamp-2 text-[15px] text-[#1d1c1d]">
                  {plain(x.kind === "mention" ? x.m.body : x.t.root_body)}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ---- Threads -----------------------------------------------------------------------------------

export function ThreadsView({
  isMobile,
  onBack,
}: {
  isMobile?: boolean;
  onBack?: () => void;
}) {
  const { data: threads = [], isLoading } = useThreads();
  const { chat } = useWork();
  const list = threads.filter((t) => chat(t.conversation_id));
  const unread = list.filter((t) => t.unread).length;
  return (
    <div className="tfw-bg flex h-full min-w-0 flex-1 flex-col bg-white">
      {isMobile ? (
        <div className="flex shrink-0 items-center px-3 pb-2 pt-[max(10px,env(safe-area-inset-top))]">
          <button
            type="button"
            aria-label="Back"
            onClick={onBack}
            className="tfw-pop flex h-11 w-11 items-center justify-center rounded-full border border-black/10 bg-white/85 shadow-[0_4px_16px_rgba(0,0,0,0.10)] backdrop-blur-xl active:scale-95"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <div className="min-w-0 flex-1 text-center">
            <p className="text-[17px] font-black leading-tight">Threads</p>
            <p className="text-[12px] text-[#616061]">
              {unread
                ? `${unread} unread${unread === 1 ? "" : "s"}`
                : "All read"}
            </p>
          </div>
          <span className="w-11" />
        </div>
      ) : (
        <ScreenTitle
          title="Threads"
          sub={unread ? `${unread} unread` : undefined}
          right={onBack && <BackX onClick={onBack} />}
        />
      )}
      <div className={cn("flex-1 overflow-y-auto", isMobile && "pb-28")}>
        {isLoading && <ListSkeleton />}
        {!isLoading && list.length === 0 && (
          <Empty
            icon={<MessageSquareText className="h-10 w-10" />}
            title="No threads yet"
            body="Threads you start or reply to show up here."
          />
        )}
        {list.map((t) => (
          <ThreadCard key={t.root_id} t={t} isMobile={isMobile} />
        ))}
      </div>
    </div>
  );
}

function ThreadCard({ t, isMobile }: { t: ThreadRow; isMobile?: boolean }) {
  const { chat, openThread } = useWork();
  const row = chat(t.conversation_id);
  const { data: msgs = [] } = useMessages(t.conversation_id, t.root_id);
  const root = msgs.find((m) => m.id === t.root_id);
  const replies = msgs.filter((m) => m.id !== t.root_id);
  const last = replies.slice(-2);
  const people = [...new Set(msgs.map((m) => m.author.name))];
  return (
    <div className="border-b border-black/10 pb-3 pt-3">
      <button
        type="button"
        onClick={() => openThread(t.conversation_id, t.root_id)}
        className="block w-full px-4 text-left"
      >
        <p className="flex items-center gap-1 text-[16px] font-black">
          {row && isChannel(row.kind) ? (
            <ChannelIcon isPrivate={row.is_private} className="h-4 w-4" />
          ) : null}
          {row?.name ?? t.chat_title}
          {t.unread && (
            <span className="ml-1 h-2 w-2 rounded-full bg-[#e01e5a]" />
          )}
        </p>
        <p className="truncate text-[13px] text-[#616061]">
          {people.length
            ? `${people.slice(0, 3).join(", ")}${people.length > 3 ? ` and ${people.length - 3} other${people.length - 3 === 1 ? "" : "s"}` : ""}`
            : " "}
        </p>
      </button>
      <div className="pt-1">
        {root && (
          <MiniMsg
            name={root.author.name}
            avatar={root.author.avatar}
            at={root.created_at}
            body={root.body}
          />
        )}
        {replies.length > 2 && (
          <button
            type="button"
            onClick={() => openThread(t.conversation_id, t.root_id)}
            className="px-4 py-1 text-[14px] font-bold text-[#1264a3]"
          >
            Show {replies.length - 2} more{" "}
            {replies.length - 2 === 1 ? "reply" : "replies"}
          </button>
        )}
        {last.map((m) => (
          <MiniMsg
            key={m.id}
            name={m.author.name}
            avatar={m.author.avatar}
            at={m.created_at}
            body={m.body}
          />
        ))}
        {!root && <p className="px-4 py-2 text-[15px]">{plain(t.root_body)}</p>}
      </div>
      <div className="px-4 pt-2">
        <button
          type="button"
          onClick={() => openThread(t.conversation_id, t.root_id)}
          className={cn(
            "rounded-lg border border-black/25 px-4 font-bold text-[#1d1c1d]",
            isMobile ? "h-9 text-[15px]" : "h-8 text-[14px]",
          )}
        >
          Reply
        </button>
      </div>
    </div>
  );
}

function MiniMsg({
  name,
  avatar,
  at,
  body,
}: {
  name: string;
  avatar: string | null;
  at: string;
  body: string;
}) {
  return (
    <div className="flex gap-2 px-3 py-1.5">
      <Avatar name={name} src={avatar} size={32} />
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-black">
          {name}{" "}
          <span className="text-[12px] font-normal text-[#616061]">
            {time(at)}
          </span>
        </p>
        <Rich text={body} className="line-clamp-6" />
      </div>
    </div>
  );
}

const BackX = ({ onClick }: { onClick: () => void }) => (
  <button
    type="button"
    aria-label="Close"
    onClick={onClick}
    className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-black/[0.06]"
  >
    <X className="h-5 w-5" />
  </button>
);

// ---- Later (saved) -----------------------------------------------------------------------------

export function LaterView({
  isMobile,
  onBack,
}: {
  isMobile?: boolean;
  onBack?: () => void;
}) {
  const { openChat, chat } = useWork();
  const qc = useQueryClient();
  const { data = [], isLoading } = useSaved();
  const list = data.filter((s) => chat(s.conversation_id));
  return (
    <div className="flex h-full min-w-0 flex-1 flex-col bg-white">
      <ScreenTitle
        title="Later"
        sub={
          list.length
            ? `${list.length} item${list.length === 1 ? "" : "s"}`
            : undefined
        }
        isMobile={isMobile}
        right={onBack && <BackX onClick={onBack} />}
      />
      <div className={cn("flex-1 overflow-y-auto", isMobile && "pb-28")}>
        {isLoading && <ListSkeleton />}
        {!isLoading && list.length === 0 && (
          <Empty
            icon={<Bookmark className="h-10 w-10" />}
            title="Nothing saved for later"
            body="Save messages from their menu to come back to them here, like a to-do list."
          />
        )}
        {list.map((s) => {
          const row = chat(s.conversation_id);
          return (
            <div
              key={s.message_id}
              className="group flex gap-3 border-b border-black/[0.06] px-4 py-3 hover:bg-[#f8f8f8]"
            >
              <button
                type="button"
                className="flex min-w-0 flex-1 gap-3 text-left"
                onClick={() =>
                  openChat(s.conversation_id, { focus: s.message_id })
                }
              >
                <Avatar name={s.sender_name} size={36} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] text-[#616061]">
                    {row && isChannel(row.kind) ? "#" : ""}
                    {row?.name ?? s.chat_title}
                    {s.remind_at &&
                      ` · Due ${new Date(s.remind_at).toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit", ...hourOpts() })}`}
                  </span>
                  <span className="block text-[15px] font-black">
                    {s.sender_name}
                  </span>
                  <span className="line-clamp-3 text-[15px]">
                    {plain(s.body)}
                  </span>
                </span>
              </button>
              <button
                type="button"
                title="Mark complete"
                aria-label="Mark complete"
                onClick={async () => {
                  try {
                    await saveMessage(s.message_id, false);
                    qc.invalidateQueries({ queryKey: keys.saved });
                    qc.invalidateQueries({ queryKey: keys.counts });
                    toast.success("Marked complete");
                  } catch (e) {
                    toast.error(friendlyError(e));
                  }
                }}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-black/15 text-[#616061] hover:border-[#00A86B] hover:text-[#00A86B]"
              >
                <Check className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---- Search ------------------------------------------------------------------------------------

export function SearchView({
  isMobile,
  initial = "",
  onBack,
}: {
  isMobile?: boolean;
  initial?: string;
  onBack?: () => void;
}) {
  const { openChat, openThread, sidebar } = useWork();
  const [q, setQ] = useState(initial);
  const [debounced, setDebounced] = useState(initial);
  const [limit, setLimit] = useState(50);
  useEffect(() => setLimit(50), [debounced]);
  const { data = [], isFetching } = useSearch(debounced, limit);
  const capped = data.length >= limit;
  const { data: people = [] } = usePeopleSearch(debounced);
  const qc = useQueryClient();
  const chats = q.trim()
    ? sidebar
        .filter((s) => s.name.toLowerCase().includes(q.trim().toLowerCase()))
        .slice(0, 6)
    : [];
  return (
    <div className="flex h-full min-w-0 flex-1 flex-col bg-white">
      <div
        className={cn(
          "shrink-0 border-b border-black/10 px-4",
          isMobile ? "pb-3 pt-[max(14px,env(safe-area-inset-top))]" : "py-2.5",
        )}
      >
        {isMobile && <h1 className="mb-2 text-[26px] font-black">Search</h1>}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setDebounced(q);
          }}
          className="relative flex items-center gap-2"
        >
          <SearchIcon className="absolute left-3 h-4 w-4 text-[#616061]" />
          <input
            autoFocus={!isMobile || !!initial}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              const v = e.target.value;
              clearTimeout((window as unknown as { __tfs?: number }).__tfs);
              (window as unknown as { __tfs?: number }).__tfs =
                window.setTimeout(() => setDebounced(v), 350);
            }}
            placeholder="Search messages, people, channels (try from:name or in:channel)"
            className="h-10 w-full rounded-lg bg-black/[0.06] pl-9 pr-3 text-[15px] outline-none focus:bg-white focus:ring-2 focus:ring-[#00A86B]"
          />
          {onBack && <BackX onClick={onBack} />}
        </form>
      </div>
      <div className={cn("flex-1 overflow-y-auto", isMobile && "pb-28")}>
        {chats.length > 0 && (
          <div className="border-b border-black/10 py-2">
            <p className="px-4 pb-1 text-[13px] font-bold text-[#616061]">
              Channels and conversations
            </p>
            {chats.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => openChat(c.id)}
                className="flex w-full items-center gap-2 px-4 py-2 text-left text-[15px] hover:bg-[#f8f8f8]"
              >
                {isChannel(c.kind) ? (
                  <ChannelIcon
                    isPrivate={c.is_private}
                    className="text-[#616061]"
                  />
                ) : (
                  <Avatar name={c.name} size={22} rounded="rounded-md" />
                )}
                <span className="font-bold">{c.name}</span>
              </button>
            ))}
          </div>
        )}
        {people.length > 0 && (
          <div className="border-b border-black/10 py-2">
            <p className="px-4 pb-1 text-[13px] font-bold text-[#616061]">
              People
            </p>
            {people.map((p) => (
              <button
                key={p.user_id ?? p.slack_user_id ?? p.name}
                type="button"
                onClick={() =>
                  void chatWithPerson(p).then(
                    (id) => {
                      if (!id) {
                        toast(
                          `${p.name} hasn't signed in to TF Work yet, and there's no Slack DM with them to show.`,
                        );
                        return;
                      }
                      refreshAll(qc);
                      openChat(id);
                    },
                    (e) => toast.error(friendlyError(e)),
                  )
                }
                className="flex w-full items-center gap-2 px-4 py-2 text-left text-[15px] hover:bg-[#f8f8f8]"
              >
                <Avatar name={p.name} size={22} rounded="rounded-md" />
                <span className="min-w-0 flex-1 truncate">
                  <span className="font-bold">{p.name}</span>
                  {p.email && (
                    <span className="ml-2 text-[13px] text-[#616061]">
                      {p.email}
                    </span>
                  )}
                </span>
                {!p.joined && (
                  <span className="shrink-0 rounded bg-black/[0.06] px-1.5 py-px text-[11px] font-bold text-[#616061]">
                    Slack only
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
        {debounced.trim().length >= 2 && (
          <p className="px-4 pb-1 pt-3 text-[13px] font-bold text-[#616061]">
            {isFetching && !data.length
              ? "Searching…"
              : `${data.length}${capped ? "+" : ""} message${data.length === 1 ? "" : "s"}`}
          </p>
        )}
        {data.map((r) => (
          <button
            key={r.message_id}
            type="button"
            onClick={() =>
              r.thread_root
                ? openThread(r.conversation_id, r.thread_root)
                : openChat(r.conversation_id, { focus: r.message_id })
            }
            className="flex w-full gap-3 border-b border-black/[0.06] px-4 py-3 text-left hover:bg-[#f8f8f8]"
          >
            <Avatar author={r.author} size={36} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] text-[#616061]">
                {r.chat_name} · {shortAgo(r.created_at)}
              </span>
              <span className="block text-[15px] font-black">
                {r.author.name}
              </span>
              <Highlight text={plain(r.body)} q={debounced} />
            </span>
          </button>
        ))}
        {capped && limit < 200 && (
          <button
            type="button"
            disabled={isFetching}
            onClick={() => setLimit((n) => Math.min(n * 2, 200))}
            className="mx-4 my-3 rounded-lg border border-black/15 px-4 py-2 text-[14px] font-bold hover:bg-[#f8f8f8] disabled:opacity-50"
          >
            {isFetching ? "Loading…" : "Show more results"}
          </button>
        )}
        {capped && limit >= 200 && (
          <p className="px-4 py-3 text-[13px] text-[#616061]">
            Showing the newest 200. Add another word to narrow it down.
          </p>
        )}
        {!q && (
          <Empty
            icon={<SearchIcon className="h-10 w-10" />}
            title="Search Tech Faculty"
            body="Find messages, files, channels and people."
          />
        )}
      </div>
    </div>
  );
}

function Highlight({ text: full, q }: { text: string; q: string }) {
  let text = full;
  // Words to mark: "quoted phrases" stay whole; from:/in: filters are not marked.
  const words = (q.match(/"[^"]+"|\S+/g) ?? [])
    .filter((w) => !/^(from|in):/i.test(w))
    .map((w) => w.replace(/^"|"$/g, ""))
    .filter((w) => w.length > 1)
    .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!words.length)
    return <span className="line-clamp-3 text-[15px]">{text}</span>;
  // Like Slack, start the snippet near the first match so it is always visible.
  const at = text.search(new RegExp(words.join("|"), "i"));
  if (at > 120) {
    const from = text.lastIndexOf(" ", at - 60);
    text = "…" + text.slice(from > 0 ? from + 1 : at - 60);
  }
  const parts = text.split(new RegExp(`(${words.join("|")})`, "gi"));
  return (
    <span className="line-clamp-3 text-[15px]">
      {parts.map((p, i) =>
        i % 2 ? (
          <mark key={i} className="rounded bg-[#fff3a3] px-0.5">
            {p}
          </mark>
        ) : (
          p
        ),
      )}
    </span>
  );
}

// ---- DMs (phone tab) ---------------------------------------------------------------------------

export function DMsView({
  isMobile,
  onNew,
}: {
  isMobile?: boolean;
  onNew: () => void;
}) {
  const { sidebar } = useWork();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const keep = useKeepScroll<HTMLDivElement>("dms");
  const dms = sidebar
    // Like Slack: a DM shows once it has messages, so empty duplicates stay out of the list.
    .filter(
      (s) => !isChannel(s.kind) && (s.kind !== "direct" || !!s.last_message_at),
    )
    .filter((s) => !unreadOnly || s.unread > 0)
    .sort((a, b) =>
      (b.last_message_at ?? "").localeCompare(a.last_message_at ?? ""),
    );
  return (
    <div className="flex h-full min-w-0 flex-1 flex-col bg-white">
      <ScreenTitle
        title="DMs"
        isMobile={isMobile}
        right={
          <button
            type="button"
            onClick={() => setUnreadOnly((v) => !v)}
            className={cn(
              "flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] font-bold",
              unreadOnly ? "border-transparent text-white" : "border-black/20",
            )}
            style={unreadOnly ? { background: C.ink } : undefined}
          >
            Unreads
          </button>
        }
      />
      <div
        ref={keep.ref}
        onScroll={keep.onScroll}
        className={cn("flex-1 overflow-y-auto", isMobile && "pb-28")}
      >
        {dms.length === 0 && (
          <Empty
            icon={<MessageSquareText className="h-10 w-10" />}
            title={unreadOnly ? "No unread DMs" : "No direct messages yet"}
            body="Start a conversation with anyone at Tech Faculty."
          >
            <button
              type="button"
              onClick={onNew}
              className="mt-4 h-10 rounded-lg px-4 text-[14px] font-bold text-white"
              style={{ background: C.green }}
            >
              New message
            </button>
          </Empty>
        )}
        {dms.map((d) => (
          <DMRow key={d.id} d={d} isMobile={isMobile} />
        ))}
      </div>
    </div>
  );
}

/** Swipe left to mark read, swipe right to mark unread (Slack's swipe-away DMs). */
function DMRow({ d, isMobile }: { d: SidebarRow; isMobile?: boolean }) {
  const { openChat } = useWork();
  const qc = useQueryClient();
  const mark = async (read: boolean) => {
    try {
      await setRead(d.id, read);
      refreshAll(qc);
      toast(read ? "Marked as read" : "Marked as unread");
    } catch (e) {
      toast.error(friendlyError(e));
    }
  };
  const swipe = useSwipe({
    enabled: !!isMobile,
    onLeft: () => void mark(true),
    onRight: () => void mark(false),
  });
  const unread = d.unread > 0;
  return (
    <div className="relative overflow-hidden">
      <div
        className="absolute inset-0 flex items-center justify-between px-5 text-white"
        style={{
          background:
            swipe.reveal &&
            (swipe.style?.transform?.includes("-") ? C.green : C.ink),
        }}
      >
        <span className="flex items-center gap-2 text-[14px] font-bold">
          <X className="h-4 w-4" /> Unread
        </span>
        <span className="flex items-center gap-2 text-[14px] font-bold">
          Read <CheckCheck className="h-4 w-4" />
        </span>
      </div>
      <button
        type="button"
        {...swipe.handlers}
        style={swipe.style}
        onClick={() => openChat(d.id)}
        className="relative flex w-full items-center gap-3 bg-white px-4 py-3 text-left active:bg-[#f8f8f8]"
      >
        <Avatar
          name={d.name}
          size={44}
          presence={d.kind === "support" ? "active" : null}
        />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-2">
            <span
              className={cn(
                "truncate text-[16px]",
                unread ? "font-black" : "font-bold",
              )}
            >
              {d.name}
            </span>
            <span className="ml-auto shrink-0 text-[12px] text-[#616061]">
              {shortAgo(d.last_message_at)}
            </span>
          </span>
          <span
            className={cn(
              "line-clamp-2 text-[15px]",
              unread ? "text-[#1d1c1d]" : "text-[#616061]",
            )}
          >
            {plain(d.last_message_preview ?? "")}
          </span>
        </span>
        {unread && (
          <span
            className="flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[12px] font-bold text-white"
            style={{ background: "#e01e5a" }}
          >
            {d.unread}
          </span>
        )}
      </button>
    </div>
  );
}
