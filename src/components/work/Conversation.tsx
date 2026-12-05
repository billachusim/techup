// A channel or DM, and the thread panel, Slack style.
import {
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowUp,
  BellOff,
  ChevronDown,
  ChevronLeft,
  Headphones,
  ScrollText,
  Pin,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  keys,
  olderMessages,
  refreshAll,
  rpc,
  setRead,
  useChannel,
  useMessages,
  type Msg,
} from "./api";
import {
  Avatar,
  C,
  ChannelIcon,
  dayLabel,
  isChannel,
  Rich,
  time,
} from "./format";
import { Composer } from "./Composer";
import { MessageRow } from "./Message";
import { ChannelDetails } from "./Menus";
import { useWork } from "./WorkApp";

const GROUP_MS = 5 * 60_000;

function MessageList({
  conv,
  thread,
  messages,
  newAfter,
  focus,
  isMobile,
  onLoadOlder,
  header,
  bottomRef,
}: {
  conv: string;
  thread?: string | null;
  messages: Msg[];
  newAfter: string | null;
  focus?: string | null;
  isMobile?: boolean;
  onLoadOlder?: () => Promise<boolean>;
  header?: React.ReactNode;
  bottomRef: React.RefObject<HTMLDivElement | null>;
}) {
  const box = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const loading = useRef(false);
  const [done, setDone] = useState(false);
  const lastLen = useRef(0);

  // Stay pinned to the bottom when new messages arrive, unless the reader scrolled up.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    if (focus) {
      const target = document.getElementById(`msg-${focus}`);
      if (target) {
        target.scrollIntoView({ block: "center" });
        return;
      }
    }
    if (stick.current || messages.length - lastLen.current > 30)
      el.scrollTop = el.scrollHeight;
    lastLen.current = messages.length;
  }, [messages, focus]);

  useEffect(() => {
    stick.current = true;
    setDone(false);
    lastLen.current = 0;
  }, [conv, thread]);

  // Opening a search result, mention or saved item: page back until that message is loaded, like Slack's jump.
  const seeking = useRef<string | null>(null);
  const pagesBack = useRef(0);
  useEffect(() => {
    if (
      !focus ||
      !onLoadOlder ||
      done ||
      loading.current ||
      messages.length === 0
    )
      return;
    if (messages.some((m) => m.id === focus)) {
      seeking.current = null;
      return;
    }
    if (seeking.current !== focus) {
      seeking.current = focus;
      pagesBack.current = 0;
    }
    if (pagesBack.current >= 40) return;
    pagesBack.current++;
    loading.current = true;
    onLoadOlder()
      .then((more) => {
        if (!more) setDone(true);
      })
      .finally(() => {
        loading.current = false;
      });
  }, [focus, messages, onLoadOlder, done]);

  const onScroll = async () => {
    const el = box.current;
    if (!el) return;
    stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    if (el.scrollTop < 200 && onLoadOlder && !loading.current && !done) {
      loading.current = true;
      const prevH = el.scrollHeight;
      const more = await onLoadOlder();
      if (!more) setDone(true);
      requestAnimationFrame(() => {
        el.scrollTop += el.scrollHeight - prevH;
        loading.current = false;
      });
    }
  };

  let lastDay = "";
  let newShown = false;
  return (
    <div
      ref={box}
      onScroll={onScroll}
      className="flex-1 overflow-y-auto overflow-x-hidden overscroll-contain"
    >
      {header}
      {messages.map((m, i) => {
        const prev = messages[i - 1];
        const day = new Date(m.created_at).toDateString();
        const showDay = day !== lastDay;
        lastDay = day;
        const isNew =
          !newShown && !!newAfter && m.created_at > newAfter && !m.pending;
        if (isNew) newShown = true;
        const compact =
          !showDay &&
          !isNew &&
          !!prev &&
          !prev.deleted &&
          (prev.author.user_id ??
            prev.author.slack_user_id ??
            prev.author.name) ===
            (m.author.user_id ?? m.author.slack_user_id ?? m.author.name) &&
          new Date(m.created_at).getTime() -
            new Date(prev.created_at).getTime() <
            GROUP_MS &&
          !(thread && prev.id === thread);
        return (
          <Fragment key={m.id}>
            {showDay && (
              <div className="relative my-2 flex items-center justify-center">
                <div className="absolute inset-x-0 top-1/2 h-px bg-black/10" />
                <span className="sticky top-1 z-10 rounded-full border border-black/10 bg-white px-4 py-1 text-[13px] font-bold shadow-sm">
                  {dayLabel(m.created_at)}
                </span>
              </div>
            )}
            {isNew && (
              <div id="new-line" className="relative my-1 flex items-center">
                <div className="h-px flex-1 bg-[#e01e5a]" />
                <span className="ml-1 mr-4 text-[12px] font-bold text-[#e01e5a]">
                  New
                </span>
              </div>
            )}
            <MessageRow
              m={m}
              conv={conv}
              compact={compact}
              inThread={!!thread}
              highlight={focus === m.id}
              isMobile={isMobile}
            />
            {thread && m.id === thread && messages.length > 1 && (
              <div className="my-2 flex items-center gap-3 px-5 text-[13px] text-[#616061]">
                <span>
                  {messages.length - 1}{" "}
                  {messages.length - 1 === 1 ? "reply" : "replies"}
                </span>
                <div className="h-px flex-1 bg-black/10" />
              </div>
            )}
          </Fragment>
        );
      })}
      <div ref={bottomRef} className="h-3" />
    </div>
  );
}

export function ChannelView({
  conv,
  isMobile,
  onBack,
}: {
  conv: string;
  isMobile?: boolean;
  onBack?: () => void;
}) {
  const { chat, openThread, focus, sidebar } = useWork();
  const qc = useQueryClient();
  const row = chat(conv);
  const { data: info } = useChannel(conv);
  const { data: messages = [], isLoading } = useMessages(conv, null);
  const [older, setOlder] = useState<Msg[]>([]);
  const [details, setDetails] = useState<null | "about" | "members">(null);
  const [tab, setTab] = useState<"messages" | "pins">("messages");
  const bottomRef = useRef<HTMLDivElement>(null);

  // The NEW line and the unread pill come from where the reader was when they opened the chat.
  const [entry, setEntry] = useState<{
    conv: string;
    unread: number;
    after: string | null;
  } | null>(null);
  useEffect(() => {
    setOlder([]);
    setTab("messages");
    setEntry(null);
  }, [conv]);
  useEffect(() => {
    if (entry?.conv === conv || !row || isLoading) return;
    const unread = row.unread;
    const list = messages.filter((m) => !m.pending);
    const after =
      unread > 0 && list.length >= unread
        ? (list[list.length - unread - 1]?.created_at ?? "0")
        : null;
    setEntry({ conv, unread, after });
    if (unread > 0 || row.mentions > 0) {
      setRead(conv, true).then(() => refreshAll(qc));
    }
  }, [conv, row, isLoading, messages, entry, qc]);

  // Keep marking read while the chat is open and new messages come in.
  const lastId = messages[messages.length - 1]?.id;
  useEffect(() => {
    if (
      !entry ||
      entry.conv !== conv ||
      !lastId ||
      document.visibilityState !== "visible"
    )
      return;
    if ((row?.unread ?? 0) > 0)
      void setRead(conv, true).then(() => refreshAll(qc));
  }, [lastId]); // eslint-disable-line react-hooks/exhaustive-deps

  const all = useMemo(() => {
    const seen = new Set(messages.map((m) => m.id));
    return [...older.filter((m) => !seen.has(m.id)), ...messages];
  }, [older, messages]);

  const loadOlder = useCallback(async () => {
    const first = all.find((m) => !m.pending);
    if (!first) return false;
    const rows = await olderMessages(conv, null, first.created_at);
    setOlder((o) => [...rows, ...o]);
    return rows.length > 0;
  }, [all, conv]);

  const name = row?.name ?? info?.name ?? "";
  const channel = row ? isChannel(row.kind) : true;
  const isDm = row && !isChannel(row.kind);
  const [pillOpen, setPillOpen] = useState(true);
  useEffect(() => setPillOpen(true), [conv]);
  const showPill = pillOpen && entry?.conv === conv && entry.unread > 0;

  const intro = (
    <div className="px-5 pb-4 pt-10">
      {isDm ? (
        <>
          <Avatar name={name} size={72} />
          <p className="mt-3 text-[22px] font-black">{name}</p>
          <p className="mt-1 text-[15px] text-[#616061]">
            This conversation is just between you and {name}.
          </p>
        </>
      ) : (
        <>
          <p className="flex items-center gap-1 text-[26px] font-black">
            <ChannelIcon
              isPrivate={!!(row?.is_private ?? info?.is_private)}
              className="h-6 w-6"
            />
            {name}
          </p>
          <p className="mt-1 text-[15px] text-[#616061]">
            {info?.description ||
              info?.topic ||
              `This is the very beginning of the #${name} channel.`}
          </p>
        </>
      )}
    </div>
  );

  return (
    <div className="relative flex h-full min-w-0 flex-1 flex-col bg-white">
      {/* Header */}
      {isMobile ? (
        <div className="absolute inset-x-0 top-0 z-30 px-3 pt-[max(8px,env(safe-area-inset-top))]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Back"
              onClick={onBack}
              className="tfw-pop flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-black/10 bg-white/85 shadow-[0_4px_16px_rgba(0,0,0,0.10)] backdrop-blur-xl active:scale-95"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={() => setDetails("about")}
              className="tfw-pop flex h-11 min-w-0 flex-1 flex-col items-center justify-center px-4 rounded-full border border-black/10 bg-white/85 shadow-[0_4px_16px_rgba(0,0,0,0.10)] backdrop-blur-xl"
            >
              <span className="flex max-w-full items-center gap-0.5 truncate text-[16px] font-black leading-tight">
                {channel && !isDm && (
                  <ChannelIcon
                    isPrivate={!!row?.is_private}
                    className="h-4 w-4 shrink-0"
                  />
                )}
                <span className="truncate">{name}</span>
                {row?.muted && (
                  <BellOff className="ml-1 h-3.5 w-3.5 shrink-0 text-[#616061]" />
                )}
              </span>
              <span className="block max-w-full truncate text-[12px] leading-tight text-[#616061]">
                {isDm
                  ? "Tap for details"
                  : `${info?.member_count ?? "…"} members • ${info?.pinned ? `${info.pinned} pinned` : "2 tabs"}`}
              </span>
            </button>
            <div className="tfw-pop flex h-11 shrink-0 items-center px-0.5 rounded-full border border-black/10 bg-white/85 shadow-[0_4px_16px_rgba(0,0,0,0.10)] backdrop-blur-xl">
              <button
                type="button"
                aria-label="Channel details"
                onClick={() => setDetails("about")}
                className="flex h-10 w-10 items-center justify-center rounded-full active:bg-black/5"
              >
                <ScrollText className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Huddle"
                onClick={() => toast("Huddles are coming soon.")}
                className="flex h-10 w-10 items-center justify-center rounded-full active:bg-black/5"
              >
                <Headphones className="h-5 w-5" />
              </button>
            </div>
          </div>
          {showPill && (
            <div className="mt-2 flex justify-center">
              <UnreadPill
                n={entry!.unread}
                onJump={() =>
                  document
                    .getElementById("new-line")
                    ?.scrollIntoView({ block: "center", behavior: "smooth" })
                }
                onClose={() => setPillOpen(false)}
              />
            </div>
          )}
        </div>
      ) : (
        <div className="shrink-0 border-b border-black/10">
          <div className="flex h-[49px] items-center gap-2 px-4">
            <button
              type="button"
              onClick={() => setDetails("about")}
              className="flex min-w-0 items-center gap-1 rounded-md px-1.5 py-1 text-[18px] font-black hover:bg-black/[0.05]"
            >
              {isDm ? (
                <Avatar name={name} size={24} rounded="rounded-md" />
              ) : (
                <ChannelIcon
                  isPrivate={!!row?.is_private}
                  className="h-[18px] w-[18px]"
                />
              )}
              <span className="truncate">{name}</span>
              <ChevronDown className="h-4 w-4 shrink-0" />
            </button>
            {row?.muted && <BellOff className="h-4 w-4 text-[#616061]" />}
            <span className="flex-1" />
            {!isDm && (
              <button
                type="button"
                onClick={() => setDetails("members")}
                className="flex h-7 items-center gap-1.5 rounded-md border border-black/15 pl-1 pr-2 text-[13px] font-bold hover:bg-black/[0.04]"
              >
                <Users className="h-4 w-4 text-[#616061]" />
                {info?.member_count ?? "…"}
              </button>
            )}
            <button
              type="button"
              title="Huddle"
              aria-label="Huddle"
              onClick={() => toast("Huddles are coming soon.")}
              className="flex h-7 items-center gap-1 rounded-md border border-black/15 px-2 hover:bg-black/[0.04]"
            >
              <Headphones className="h-4 w-4" />
              <ChevronDown className="h-3 w-3" />
            </button>
          </div>
          <div className="flex items-center gap-1 px-4 text-[13px]">
            <TabBtn on={tab === "messages"} onClick={() => setTab("messages")}>
              Messages
            </TabBtn>
            <TabBtn on={tab === "pins"} onClick={() => setTab("pins")}>
              <Pin className="h-3.5 w-3.5" /> Pins
              {info?.pinned ? ` ${info.pinned}` : ""}
            </TabBtn>
          </div>
        </div>
      )}

      {!isMobile && showPill && tab === "messages" && (
        <div className="absolute left-1/2 top-[96px] z-20 -translate-x-1/2">
          <UnreadPill
            n={entry!.unread}
            onJump={() =>
              document
                .getElementById("new-line")
                ?.scrollIntoView({ block: "center", behavior: "smooth" })
            }
            onClose={() => setPillOpen(false)}
          />
        </div>
      )}

      {tab === "pins" && !isMobile ? (
        <Pins conv={conv} />
      ) : isLoading ? (
        <ListSkeleton />
      ) : (
        <MessageList
          conv={conv}
          messages={all}
          newAfter={entry?.conv === conv ? entry.after : null}
          focus={focus}
          isMobile={isMobile}
          onLoadOlder={loadOlder}
          header={
            <div className={isMobile ? "pt-20" : ""}>
              {all.length < 80 && intro}
            </div>
          }
          bottomRef={bottomRef}
        />
      )}

      <div className="shrink-0">
        {row?.kind === "app" ? (
          <div className="mx-3 mb-[max(12px,env(safe-area-inset-bottom))] rounded-xl border border-black/15 px-4 py-3 text-[15px] text-[#616061]">
            Sending messages to this app has been turned off.
          </div>
        ) : (
          <Composer
            conv={conv}
            placeholder={isDm ? `Message ${name}` : `Message #${name}`}
            canPost={row?.can_post ?? true}
            isMobile={isMobile}
            onSent={() => bottomRef.current?.scrollIntoView()}
          />
        )}
      </div>

      {details && (
        <ChannelDetails
          conv={conv}
          initialTab={details}
          onClose={() => setDetails(null)}
          isMobile={isMobile}
          onOpenThread={(root) => openThread(conv, root)}
          dmName={isDm ? name : undefined}
          sidebarRow={sidebar.find((s) => s.id === conv)}
        />
      )}
    </div>
  );
}

function UnreadPill({
  n,
  onJump,
  onClose,
}: {
  n: number;
  onJump: () => void;
  onClose: () => void;
}) {
  return (
    <div className="tfw-pop flex h-9 items-center overflow-hidden rounded-full border border-black/10 bg-white/90 text-[14px] font-bold text-[#1d1c1d] shadow-[0_4px_16px_rgba(0,0,0,0.12)] backdrop-blur-xl">
      <button
        type="button"
        onClick={onJump}
        className="flex h-full items-center gap-1.5 pl-3 pr-2"
      >
        <ArrowUp className="h-3.5 w-3.5" />
        {n > 10 ? "10+" : n} unread
      </button>
      <button
        type="button"
        aria-label="Mark as read"
        onClick={onClose}
        className="flex h-full items-center border-l border-black/10 px-2.5"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function TabBtn({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex items-center gap-1 border-b-2 px-2 pb-2 pt-1 font-bold",
        on
          ? "border-[#00A86B] text-[#1d1c1d]"
          : "border-transparent text-[#616061] hover:text-[#1d1c1d]",
      )}
    >
      {children}
    </button>
  );
}

function Pins({ conv }: { conv: string }) {
  const { openChat } = useWork();
  const { data = [], isLoading } = useQuery({
    queryKey: ["work", "pins", conv],
    queryFn: () =>
      rpc<
        { id: string; body: string; sender_name: string; created_at: string }[]
      >("app_pinned_messages", { p_conv: conv }),
  });
  if (isLoading) return <ListSkeleton />;
  if (!data.length)
    return (
      <p className="p-8 text-center text-[15px] text-[#616061]">
        Nothing is pinned yet. Pin important messages from a message's ⋯ menu.
      </p>
    );
  return (
    <div className="flex-1 overflow-y-auto p-4">
      {data.map((p) => (
        <button
          key={p.id}
          type="button"
          onClick={() => openChat(conv, { focus: p.id })}
          className="mb-2 block w-full rounded-lg border border-black/10 p-3 text-left hover:bg-[#f8f8f8]"
        >
          <p className="text-[14px] font-black">
            {p.sender_name}{" "}
            <span className="font-normal text-[#616061]">
              {dayLabel(p.created_at)} at {time(p.created_at)}
            </span>
          </p>
          <Rich text={p.body} className="line-clamp-4" />
        </button>
      ))}
    </div>
  );
}

export function ListSkeleton() {
  return (
    <div className="flex-1 space-y-5 overflow-hidden p-5">
      {Array.from({ length: 7 }).map((_, i) => (
        <div key={i} className="flex gap-2">
          <div className="h-9 w-9 animate-pulse rounded-lg bg-black/[0.07]" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-40 animate-pulse rounded bg-black/[0.07]" />
            <div
              className="h-3 animate-pulse rounded bg-black/[0.05]"
              style={{ width: `${40 + ((i * 37) % 55)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ThreadView({
  conv,
  root,
  isMobile,
  onClose,
}: {
  conv: string;
  root: string;
  isMobile?: boolean;
  onClose: () => void;
}) {
  const { chat, focus } = useWork();
  const row = chat(conv);
  const { data: messages = [], isLoading } = useMessages(conv, root);
  const bottomRef = useRef<HTMLDivElement>(null);
  const qc = useQueryClient();
  // Opening a thread (or a new reply arriving while it is open) marks it read, like Slack.
  useEffect(() => {
    if (isLoading) return;
    rpc("app_mark_thread_read", { p_root: root })
      .then(() => qc.invalidateQueries({ queryKey: keys.threads }))
      .catch(() => {});
  }, [root, messages.length, isLoading, qc]);
  const name = row?.name ?? "";
  const isDm = row && !isChannel(row.kind);
  return (
    <div
      className={cn(
        "flex h-full min-w-0 flex-col bg-white",
        isMobile ? "flex-1" : "w-[420px] shrink-0 border-l border-black/10",
      )}
    >
      <div
        className={cn(
          "flex shrink-0 items-center gap-2 border-b border-black/10 px-4",
          isMobile
            ? "pb-2 pt-[max(10px,env(safe-area-inset-top))]"
            : "h-[49px]",
        )}
      >
        {isMobile && (
          <button
            type="button"
            aria-label="Back"
            onClick={onClose}
            className="-ml-2 flex h-10 w-10 items-center justify-center"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-[18px] font-black leading-tight">Thread</p>
          <p className="flex items-center gap-0.5 truncate text-[13px] text-[#616061]">
            {!isDm && (
              <ChannelIcon isPrivate={!!row?.is_private} className="h-3 w-3" />
            )}
            {name}
          </p>
        </div>
        {!isMobile && (
          <button
            type="button"
            aria-label="Close thread"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-md hover:bg-black/[0.06]"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>
      {isLoading ? (
        <ListSkeleton />
      ) : (
        <MessageList
          conv={conv}
          thread={root}
          messages={messages}
          newAfter={null}
          focus={focus}
          isMobile={isMobile}
          bottomRef={bottomRef}
          header={<div className="h-2" />}
        />
      )}
      <div className="shrink-0">
        <Composer
          conv={conv}
          thread={root}
          placeholder="Reply…"
          canPost={row?.can_post ?? true}
          isMobile={isMobile}
          channelName={isDm ? undefined : name}
          onSent={() => bottomRef.current?.scrollIntoView()}
        />
      </div>
    </div>
  );
}
