// Phone layout: Home, DMs, Activity and Search tabs, full-screen chats and threads, Catch Up.
import { useEffect, useRef, useState } from "react";
import { enablePush, pushState, pushSupported } from "./pwa";
import { useQueryClient } from "@tanstack/react-query";
import {
  AtSign,
  Bell,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Hash,
  Headphones,
  LayoutGrid,
  History,
  Home,
  ListTodo,
  MessageSquareText,
  MessagesSquare,
  Plus,
  Search,
  SquarePen,
  Star,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  useHomeCounts,
  useMessages,
  useMyStatus,
  type SidebarRow,
} from "./api";
import { Avatar, C, ChannelIcon, isChannel, Rich, time } from "./format";
import { CatchUp } from "./CatchUp";
import { useSections, useStarred } from "./starred";
import { useChatActions, type ChatAction } from "./chatActions";
import { ChannelView, ThreadView } from "./Conversation";
import {
  ActivityView,
  DMsView,
  LaterView,
  SearchView,
  ThreadsView,
} from "./Lists";
import {
  AvatarMenu,
  BrowseChannels,
  HistoryMenu,
  isAway,
  NewMessage,
  PrefsDialog,
  StatusDialog,
  WorkspaceSheet,
} from "./Menus";
import { Sheet, SheetItem } from "./Message";
import { useWork, type View } from "./WorkApp";

type Dialog =
  | null
  | "workspace"
  | "avatar"
  | "history"
  | "new"
  | "browse"
  | "status"
  | "prefs"
  | "plus";

export function MobileShell() {
  const { view, conv, thread, go, setView } = useWork();
  const [dialog, setDialog] = useState<Dialog>(null);
  const tabView =
    view === "home" ||
    view === "dms" ||
    view === "activity" ||
    view === "search";

  let screen: React.ReactNode;
  if (view === "catchup")
    screen = <CatchUp isMobile onClose={() => go({ v: "home" })} />;
  else if (conv && thread)
    screen = (
      <ThreadView
        conv={conv}
        root={thread}
        isMobile
        onClose={() =>
          history.length > 1 ? history.back() : go({ v: view, c: conv })
        }
      />
    );
  else if (conv)
    screen = (
      <ChannelView conv={conv} isMobile onBack={() => go({ v: view })} />
    );
  else if (view === "dms")
    screen = <DMsView isMobile onNew={() => setDialog("new")} />;
  else if (view === "activity") screen = <ActivityView isMobile />;
  else if (view === "search") screen = <SearchView isMobile />;
  else if (view === "threads")
    screen = <ThreadsView isMobile onBack={() => go({ v: "home" })} />;
  else if (view === "later")
    screen = <LaterView isMobile onBack={() => go({ v: "home" })} />;
  else screen = <MobileHome open={setDialog} />;

  const showTabs = !conv && tabView;
  return (
    <div className="flex h-full flex-col">
      {screen}
      {showTabs && (view === "home" || view === "dms") && (
        <button
          type="button"
          aria-label="New message"
          onClick={() => setDialog(view === "home" ? "plus" : "new")}
          className="fixed bottom-[calc(96px+env(safe-area-inset-bottom))] right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full text-white shadow-[0_6px_20px_rgba(0,0,0,0.25)]"
          style={{ background: C.green }}
        >
          <SquarePen className="h-6 w-6" />
        </button>
      )}
      {showTabs && <TabBar view={view} setView={setView} />}

      {dialog === "workspace" && (
        <WorkspaceSheet
          isMobile
          onClose={() => setDialog(null)}
          onPrefs={() => setDialog("prefs")}
        />
      )}
      {dialog === "avatar" && (
        <AvatarMenu
          isMobile
          onClose={() => setDialog(null)}
          onStatus={() => setDialog("status")}
          onPrefs={() => setDialog("prefs")}
        />
      )}
      {dialog === "status" && (
        <StatusDialog isMobile onClose={() => setDialog(null)} />
      )}
      {dialog === "prefs" && (
        <PrefsDialog isMobile onClose={() => setDialog(null)} />
      )}
      {dialog === "history" && (
        <HistoryMenu isMobile onClose={() => setDialog(null)} />
      )}
      {dialog === "new" && (
        <NewMessage isMobile onClose={() => setDialog(null)} />
      )}
      {dialog === "browse" && (
        <BrowseChannels isMobile onClose={() => setDialog(null)} />
      )}
      {dialog === "plus" && (
        <Sheet onClose={() => setDialog(null)}>
          <SheetItem icon={<SquarePen />} onClick={() => setDialog("new")}>
            New message
          </SheetItem>
          <SheetItem
            icon={<ChannelIcon isPrivate={false} />}
            onClick={() => setDialog("browse")}
          >
            Browse channels
          </SheetItem>
          <SheetItem
            icon={<Headphones />}
            onClick={() => {
              setDialog(null);
              toast("Huddles are coming soon.");
            }}
          >
            Start a huddle
          </SheetItem>
        </Sheet>
      )}
    </div>
  );
}

function TabBar({ view, setView }: { view: View; setView: (v: View) => void }) {
  const { sidebar } = useWork();
  const { data: counts } = useHomeCounts();
  const dmUnread = sidebar.some(
    (s) => !isChannel(s.kind) && s.unread > 0 && !s.muted,
  );
  const homeUnread = sidebar.some(
    (s) => isChannel(s.kind) && (s.mentions > 0 || (s.unread > 0 && !s.muted)),
  );
  const tabs: {
    v: View;
    label: string;
    icon: React.ReactNode;
    dot?: boolean;
  }[] = [
    { v: "home", label: "Home", icon: <Home />, dot: homeUnread },
    { v: "dms", label: "DMs", icon: <MessagesSquare />, dot: dmUnread },
    {
      v: "activity",
      label: "Activity",
      icon: <Bell />,
      dot: (counts?.activity ?? 0) > 0 || (counts?.threads ?? 0) > 0,
    },
    { v: "search", label: "Search", icon: <Search /> },
  ];
  return (
    <nav className="fixed inset-x-3 bottom-[max(10px,env(safe-area-inset-bottom))] z-40 flex h-[66px] items-center justify-around rounded-[26px] border border-black/10 bg-white/90 shadow-[0_8px_30px_rgba(0,0,0,0.12)] backdrop-blur-xl">
      {tabs.map((t) => {
        const on = view === t.v;
        return (
          <button
            key={t.v}
            type="button"
            onClick={() => setView(t.v)}
            className={cn(
              "relative flex min-w-[72px] flex-col items-center gap-0.5 rounded-[20px] px-3 py-1.5",
              on ? "tfw-tab-on bg-black/[0.08]" : "",
            )}
          >
            <span className="relative flex h-6 items-center justify-center text-[#1d1c1d] [&_svg]:h-[22px] [&_svg]:w-[22px]">
              {t.icon}
              {t.dot && (
                <span className="absolute -right-1.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#e01e5a]" />
              )}
            </span>
            <span
              className={cn(
                "text-[11px] text-[#1d1c1d]",
                on ? "font-black" : "font-semibold opacity-75",
              )}
            >
              {t.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}

function MobileHome({ open }: { open: (d: Dialog) => void }) {
  const { sidebar, name, avatar, userId, go, openChat } = useWork();
  const qc = useQueryClient();
  const { data: counts } = useHomeCounts();
  const { data: st } = useMyStatus(userId);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [allUnreadDms, setAllUnreadDms] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const starredIds = useStarred();
  const [sheet, setSheet] = useState<SidebarRow | null>(null);
  const chatActions = useChatActions(userId);
  // Starred chats get their own section (press and hold a chat to star it), apps get "Apps".
  const starred = starredIds
    .map((id) => sidebar.find((s) => s.id === id))
    .filter((s): s is SidebarRow => !!s);
  const sections = useSections();
  const inSections = new Set(sections.flatMap((x) => x.ids));
  const rest = sidebar.filter(
    (s) => !starredIds.includes(s.id) && !inSections.has(s.id),
  );
  const apps = rest.filter((s) => s.kind === "app");
  const channels = rest.filter((s) => isChannel(s.kind));
  // Real DMs first (like Slack), then website desk chats (named "Name · HR desk" etc.).
  const dms = rest
    .filter((s) => !isChannel(s.kind) && s.kind !== "app")
    .sort(
      (a, b) =>
        Number(b.kind === "direct") - Number(a.kind === "direct") ||
        (b.last_message_at ?? "").localeCompare(a.last_message_at ?? ""),
    );
  const unreadDms = dms.filter((d) => d.unread > 0);
  const mentionChans = channels.filter((c) => c.mentions > 0);

  const cards = [
    {
      key: "catchup",
      label: "Catch Up",
      sub: counts?.catch_up ? `${counts.catch_up} new` : "All caught up",
      icon: <Zap className="h-5 w-5" />,
      onClick: () => go({ v: "catchup" }),
      hot: (counts?.catch_up ?? 0) > 0,
    },
    {
      key: "threads",
      label: "Threads",
      sub: counts?.threads ? `${counts.threads} new` : "No new replies",
      icon: <MessageSquareText className="h-5 w-5" />,
      onClick: () => go({ v: "threads" }),
      hot: (counts?.threads ?? 0) > 0,
    },
    {
      key: "huddles",
      label: "Huddles",
      sub: `${counts?.huddles ?? 0} live`,
      icon: <Headphones className="h-5 w-5" />,
      onClick: () => toast("Huddles are coming soon."),
      hot: false,
    },
    {
      key: "todos",
      label: "To-dos",
      sub: counts?.todos
        ? `${counts.todos} item${counts.todos === 1 ? "" : "s"}`
        : "Nothing saved",
      icon: <ListTodo className="h-5 w-5" />,
      onClick: () => go({ v: "later" }),
      hot: false,
    },
  ];

  const sectionIcon: Record<string, React.ReactNode> = {
    unreaddms: <MessagesSquare className="h-[18px] w-[18px]" />,
    mentions: <AtSign className="h-[18px] w-[18px]" />,
    channels: <Hash className="h-[18px] w-[18px]" />,
    dms: <MessagesSquare className="h-[18px] w-[18px]" />,
    apps: <LayoutGrid className="h-[18px] w-[18px]" />,
    starred: <Star className="h-[18px] w-[18px]" />,
  };
  const sectionGo: Record<string, () => void> = {
    unreaddms: () => go({ v: "dms" }),
    mentions: () => go({ v: "activity" }),
    channels: () => open("browse"),
    dms: () => go({ v: "dms" }),
    apps: () => apps[0] && openChat(apps[0].id),
    starred: () => starred[0] && openChat(starred[0].id),
  };

  const section = (
    id: string,
    title: string,
    rows: SidebarRow[],
    extra?: React.ReactNode,
    onPlus?: () => void,
  ) => (
    <div className="mt-2">
      <div className="flex w-full items-center gap-2 px-4 py-2">
        <button
          type="button"
          onClick={sectionGo[id]}
          className="flex min-w-0 flex-1 items-center gap-2 text-left text-[#1d1c1d]"
        >
          <span className="text-[#616061]">{sectionIcon[id]}</span>
          <span className="truncate text-[16px] font-black">{title}</span>
          <ChevronRight className="h-4 w-4 shrink-0 text-[#616061]" />
        </button>
        {onPlus && (
          <button
            type="button"
            aria-label={`Add to ${title}`}
            onClick={onPlus}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#616061] active:bg-black/[0.06]"
          >
            <Plus className="h-5 w-5" />
          </button>
        )}
        <button
          type="button"
          aria-label={collapsed[id] ? `Expand ${title}` : `Collapse ${title}`}
          onClick={() => setCollapsed((c) => ({ ...c, [id]: !c[id] }))}
          className="flex h-8 w-8 items-center justify-center rounded-full text-[#616061] active:bg-black/[0.06]"
        >
          {collapsed[id] ? (
            <ChevronDown className="h-5 w-5" />
          ) : (
            <ChevronUp className="h-5 w-5" />
          )}
        </button>
      </div>
      {!collapsed[id] && (
        <>
          {rows.map((r) => (
            <HomeRow
              key={`${id}-${r.id}`}
              r={r}
              onClick={() => openChat(r.id)}
              onLongPress={() => setSheet(r)}
            />
          ))}
          {extra}
        </>
      )}
    </div>
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="tfw-bg shrink-0 bg-white px-4 pb-2 pt-[max(10px,env(safe-area-inset-top))]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => open("workspace")}
            className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white ring-1 ring-black/10">
              <img src="/logo.png" alt="" className="h-7 w-7 object-contain" />
            </span>
            <span className="truncate text-[20px] font-black tracking-tight text-[#1d1c1d]">
              Tech Faculty
            </span>
          </button>
          <div className="flex items-center gap-1 rounded-full border border-black/10 bg-white/80 p-1 shadow-[0_2px_10px_rgba(0,0,0,0.08)] backdrop-blur-xl">
            <button
              type="button"
              aria-label="History"
              onClick={() => open("history")}
              className="flex h-9 w-9 items-center justify-center rounded-full text-[#1d1c1d] active:bg-black/[0.06]"
            >
              <History className="h-[21px] w-[21px]" />
            </button>
            <button
              type="button"
              aria-label="You"
              onClick={() => open("avatar")}
            >
              <Avatar
                name={name}
                src={avatar}
                size={34}
                rounded="rounded-full"
                presence={(st?.away ?? isAway()) ? "away" : "active"}
                ring="border-white"
              />
            </button>
          </div>
        </div>
        {st?.text && (
          <p className="mt-1 truncate pl-[46px] text-[13px] text-[#616061]">
            {st.emoji} {st.text}
          </p>
        )}
      </header>

      <div
        className="min-h-0 flex-1 overflow-y-auto pb-32"
        onScroll={(e) => {
          const el = e.currentTarget;
          if (el.scrollTop < -60 && !refreshing) {
            setRefreshing(true);
            qc.invalidateQueries({ queryKey: ["work"] }).finally(() =>
              setRefreshing(false),
            );
          }
        }}
      >
        <PushBanner />
        <div className="flex gap-2.5 overflow-x-auto px-4 pb-2 pt-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {cards.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={c.onClick}
              className="flex w-[132px] shrink-0 flex-col items-start rounded-2xl border border-black/10 bg-white p-3 text-left shadow-[0_1px_3px_rgba(0,0,0,0.06)] active:scale-[0.98]"
            >
              <span
                className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
                style={{ background: c.hot ? C.green : C.ink }}
              >
                {c.icon}
              </span>
              <span className="mt-2.5 text-[15px] font-black">{c.label}</span>
              <span
                className={cn(
                  "text-[13px]",
                  c.hot ? "font-bold text-[#007a4d]" : "text-[#616061]",
                )}
              >
                {c.sub}
              </span>
            </button>
          ))}
        </div>

        {unreadDms.length > 0 &&
          section(
            "unreaddms",
            "Unread DMs",
            allUnreadDms ? unreadDms : unreadDms.slice(0, 3),
            unreadDms.length > 3 && !allUnreadDms ? (
              <button
                type="button"
                onClick={() => setAllUnreadDms(true)}
                className="px-4 py-2 text-[15px] font-bold text-[#1264a3]"
              >
                Show all {unreadDms.length}
              </button>
            ) : null,
          )}
        {mentionChans.length > 0 &&
          section("mentions", "Mentions", mentionChans)}
        {apps.length > 0 && section("apps", "Apps", apps)}
        {starred.length > 0 && section("starred", "Starred", starred)}
        {sections.map((sec) =>
          section(
            sec.id,
            sec.name,
            sec.ids
              .map((id) => sidebar.find((x) => x.id === id))
              .filter((x): x is SidebarRow => !!x),
          ),
        )}
        {section(
          "channels",
          "Channels",
          channels,
          <button
            type="button"
            onClick={() => open("browse")}
            className="flex w-full items-center gap-3 px-4 py-2 text-left text-[16px] text-[#616061]"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-black/[0.06]">
              <Plus className="h-4 w-4" />
            </span>
            Add channel
          </button>,
        )}
        {section(
          "dms",
          "Direct Messages",
          dms.slice(0, 15),
          <button
            type="button"
            onClick={() => open("new")}
            className="flex w-full items-center gap-3 px-4 py-2 text-left text-[16px] text-[#616061]"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-black/[0.06]">
              <Plus className="h-4 w-4" />
            </span>
            Add colleagues
          </button>,
          () => open("new"),
        )}
      </div>
      {sheet && (
        <ChatPressMenu
          r={sheet}
          groups={chatActions(sheet)}
          onClose={() => setSheet(null)}
        />
      )}
    </div>
  );
}

/** Slack's press-and-hold view: the chat's latest message floats above a grouped menu, page blurred behind. */
function ChatPressMenu({
  r,
  groups,
  onClose,
}: {
  r: SidebarRow;
  groups: ChatAction[][];
  onClose: () => void;
}) {
  const { data: msgs } = useMessages(r.id);
  const last = msgs?.filter((m) => !m.deleted).at(-1);
  const [sub, setSub] = useState<ChatAction | null>(null);
  const items = sub ? [sub.children ?? []] : groups;
  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col justify-end gap-3 bg-black/35 px-3 pb-[max(16px,env(safe-area-inset-bottom))] pt-[max(16px,env(safe-area-inset-top))] backdrop-blur-md"
      onClick={onClose}
    >
      {last && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="tfw-pop max-h-[45vh] overflow-hidden rounded-[22px] bg-white px-4 py-3 shadow-2xl animate-in fade-in zoom-in-95 duration-150"
        >
          <div className="flex gap-2.5">
            <Avatar author={last.author} size={36} rounded="rounded-lg" />
            <div className="min-w-0 flex-1">
              <p className="text-[15px]">
                <span className="font-black text-[#1d1c1d]">
                  {last.author?.name}
                </span>{" "}
                <span className="text-[12px] text-[#616061]">
                  {time(last.created_at)}
                </span>
              </p>
              <Rich
                text={last.body}
                className="line-clamp-[12] text-[15px] text-[#1d1c1d]"
              />
              {!!last.reply_count && (
                <p className="mt-1 text-[13px] font-bold text-[#1264a3]">
                  {last.reply_count}{" "}
                  {last.reply_count === 1 ? "reply" : "replies"}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
      <div
        onClick={(e) => e.stopPropagation()}
        className="tfw-pop w-[78%] max-w-[330px] overflow-hidden rounded-[22px] bg-white/95 py-2 shadow-2xl backdrop-blur-2xl animate-in fade-in slide-in-from-bottom-4 duration-200"
      >
        <p className="truncate px-5 pb-1 pt-1.5 text-[14px] text-[#616061]">
          {sub ? sub.label.replace("…", "") : r.name}
        </p>
        {items.map((g, gi) => (
          <div
            key={gi}
            className={cn(gi > 0 && "mx-4 mt-1 border-t border-black/10 pt-1")}
          >
            {g.map((a) => (
              <button
                key={a.key}
                type="button"
                onClick={() => {
                  if (a.children) return setSub(a);
                  onClose();
                  void a.run?.();
                }}
                className={cn(
                  "flex w-full items-center gap-4 px-5 py-3 text-left text-[17px] active:bg-black/[0.05] [&_svg]:h-[22px] [&_svg]:w-[22px]",
                  a.danger ? "text-[#e01e5a]" : "text-[#1d1c1d]",
                )}
              >
                {a.icon}
                <span className="flex-1">{a.label}</span>
                {a.children && <ChevronRight className="text-[#616061]" />}
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function HomeRow({
  r,
  onClick,
  onLongPress,
}: {
  r: SidebarRow;
  onClick: () => void;
  onLongPress?: () => void;
}) {
  const unread = r.unread > 0 && !r.muted;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fired = useRef(false);
  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  return (
    <button
      type="button"
      onClick={() => {
        if (fired.current) {
          fired.current = false;
          return;
        }
        onClick();
      }}
      onPointerDown={() => {
        if (!onLongPress) return;
        fired.current = false;
        cancel();
        timer.current = setTimeout(() => {
          fired.current = true;
          navigator.vibrate?.(10);
          onLongPress();
        }, 450);
      }}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onContextMenu={(e) => {
        if (!onLongPress) return;
        e.preventDefault();
        cancel();
        fired.current = true;
        onLongPress();
      }}
      className="flex w-full select-none items-center gap-3 px-4 py-[7px] text-left [-webkit-touch-callout:none] active:bg-black/[0.05]"
    >
      {r.kind === "app" ? (
        <span className="flex h-6 w-6 items-center justify-center overflow-hidden rounded-md bg-white ring-1 ring-black/10">
          <img src="/logo.png" alt="" className="h-5 w-5 object-contain" />
        </span>
      ) : isChannel(r.kind) ? (
        <span className="flex h-6 w-6 items-center justify-center text-[#616061]">
          <ChannelIcon isPrivate={r.is_private} className="h-[18px] w-[18px]" />
        </span>
      ) : (
        <Avatar
          name={r.name}
          size={24}
          rounded="rounded-md"
          presence={r.kind === "support" ? "active" : null}
        />
      )}
      <span
        className={cn(
          "min-w-0 flex-1 truncate text-[16px]",
          unread || r.mentions
            ? "font-black text-[#1d1c1d]"
            : r.muted
              ? "text-[#a0a0a0]"
              : "text-[#454245]",
        )}
      >
        {r.name}
      </span>
      {r.kind === "app" && (
        <span className="rounded bg-black/[0.06] px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#616061]">
          App
        </span>
      )}
      {r.mentions > 0 ? (
        <span
          className="flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[12px] font-bold text-white"
          style={{ background: "#e01e5a" }}
        >
          {r.mentions}
        </span>
      ) : !isChannel(r.kind) && unread ? (
        <span
          className="flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[12px] font-bold text-white"
          style={{ background: "#e01e5a" }}
        >
          {r.unread}
        </span>
      ) : null}
    </button>
  );
}

// Notifications are off on this phone: one tap turns them on (on iPhone this only works from the
// Home Screen icon, so the banner shows there). "Not now" hides it on this device for 3 days.
const PUSH_NUDGE = "tfwork.pushNudge";
function PushBanner() {
  const [state, setState] = useState<ReturnType<typeof pushState> | null>(null);
  useEffect(() => {
    if (!pushSupported()) return;
    try {
      const until = Number(localStorage.getItem(PUSH_NUDGE) || 0);
      if (until > Date.now()) return;
    } catch {
      /* storage blocked: still show */
    }
    setState(pushState());
  }, []);
  if (state !== "off") return null;
  return (
    <div className="mx-4 mt-3 rounded-xl border border-black/10 bg-[#f4faf7] px-4 py-3">
      <p className="text-[15px] font-bold text-[#1d1c1d]">Turn on notifications</p>
      <p className="mt-0.5 text-[13px] text-[#616061]">
        Get a notification on this phone for DMs, mentions and replies to your threads.
      </p>
      <div className="mt-2.5 flex gap-2">
        <button
          type="button"
          onClick={async () => {
            const r = await enablePush();
            toast(r);
            setState(pushState());
          }}
          className="h-9 rounded-lg px-4 text-[14px] font-bold text-white"
          style={{ background: C.green }}
        >
          Turn on
        </button>
        <button
          type="button"
          onClick={() => {
            try {
              localStorage.setItem(PUSH_NUDGE, String(Date.now() + 3 * 24 * 3600 * 1000));
            } catch {
              /* ignore */
            }
            setState(null);
          }}
          className="h-9 rounded-lg px-3 text-[14px] font-bold text-[#616061]"
        >
          Not now
        </button>
      </div>
    </div>
  );
}
