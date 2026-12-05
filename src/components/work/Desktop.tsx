// Desktop layout: Slack's rail, sidebar, conversation and thread panes, in green, white and black.
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Bookmark,
  ChevronDown,
  Clock,
  Headphones,
  HelpCircle,
  Home,
  MessageSquareText,
  MessagesSquare,
  Plus,
  Search,
  SquarePen,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useHomeCounts, useMyStatus, type SidebarRow } from "./api";
import { Avatar, C, ChannelIcon, isChannel } from "./format";
import { CatchUp } from "./CatchUp";
import { NotifyBanner } from "./NotifyBanner";
import { useSections, useStarred } from "./starred";
import { useChatActions } from "./chatActions";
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
import { Empty, Logo, useWork, type View } from "./WorkApp";

type Dialog =
  | null
  | "workspace"
  | "avatar"
  | "history"
  | "new"
  | "browse"
  | "status"
  | "prefs";

export function DesktopShell() {
  const { view, conv, thread, go, closeThread, name, avatar, userId } =
    useWork();
  const { data: st } = useMyStatus(userId);
  const [dialog, setDialog] = useState<Dialog>(null);
  const { data: counts } = useHomeCounts();
  const { sidebar } = useWork();

  const rail: View =
    view === "dms" || view === "activity" || view === "later" ? view : "home";
  const mainView =
    view === "threads" || view === "search" || view === "catchup" ? view : null;

  const dmUnread = sidebar.some(
    (s) => !isChannel(s.kind) && s.unread > 0 && !s.muted,
  );

  let column: React.ReactNode;
  if (rail === "dms") column = <DMsView onNew={() => setDialog("new")} />;
  else if (rail === "activity") column = <ActivityView />;
  else if (rail === "later") column = <LaterView />;
  else column = <Sidebar open={setDialog} />;

  let main: React.ReactNode;
  if (mainView === "threads") main = <ThreadsView />;
  else if (mainView === "search")
    main = (
      <SearchView onBack={() => go({ v: "home", c: conv ?? undefined })} />
    );
  else if (mainView === "catchup")
    main = <CatchUp onClose={() => go({ v: "home", c: conv ?? undefined })} />;
  else if (conv) main = <ChannelView conv={conv} />;
  else
    main = (
      <div className="flex flex-1 items-center justify-center bg-white">
        <Empty
          icon={<Logo size={56} />}
          title="Welcome to Tech Faculty Work"
          body="Pick a channel or a direct message on the left to start talking."
        >
          <button
            type="button"
            onClick={() => go({ v: "catchup" })}
            className="mt-5 h-10 rounded-lg px-4 text-[14px] font-bold text-white"
            style={{ background: C.green }}
          >
            Catch up on unreads
          </button>
        </Empty>
      </div>
    );

  return (
    <div className="flex h-full flex-col" style={{ background: C.side }}>
      {/* Top bar */}
      <div className="flex h-10 shrink-0 items-center gap-2 px-2 text-white/80">
        <span className="w-[62px]" />
        <button
          type="button"
          aria-label="Back"
          onClick={() => history.back()}
          className="flex h-7 w-7 items-center justify-center rounded hover:bg-white/10"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Forward"
          onClick={() => history.forward()}
          className="flex h-7 w-7 items-center justify-center rounded hover:bg-white/10"
        >
          <ArrowRight className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="History"
          onClick={() => setDialog("history")}
          className="flex h-7 w-7 items-center justify-center rounded hover:bg-white/10"
        >
          <Clock className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => go({ v: "search", c: conv ?? undefined })}
          className="mx-auto flex h-7 w-full max-w-[680px] items-center gap-2 rounded-md bg-white/15 px-3 text-left text-[13px] text-white/80 hover:bg-white/20"
        >
          <Search className="h-3.5 w-3.5" />
          Search Tech Faculty
        </button>
        <button
          type="button"
          aria-label="Help"
          onClick={() =>
            window.open("https://techfaculty.ng/contact", "_blank")
          }
          className="flex h-7 w-7 items-center justify-center rounded hover:bg-white/10"
        >
          <HelpCircle className="h-4 w-4" />
        </button>
      </div>

      <div className="flex min-h-0 flex-1">
        {/* Rail */}
        <div className="flex w-[70px] shrink-0 flex-col items-center gap-3 pb-3 pt-1">
          <button
            type="button"
            aria-label="Workspaces"
            onClick={() => setDialog("workspace")}
          >
            <Logo size={36} />
          </button>
          <RailBtn
            label="Home"
            on={rail === "home"}
            dot={sidebar.some((s) => isChannel(s.kind) && s.mentions > 0)}
            onClick={() => go({ v: "home", c: conv ?? undefined })}
          >
            <Home />
          </RailBtn>
          <RailBtn
            label="DMs"
            on={rail === "dms"}
            dot={dmUnread}
            onClick={() => go({ v: "dms", c: conv ?? undefined })}
          >
            <MessagesSquare />
          </RailBtn>
          <RailBtn
            label="Activity"
            on={rail === "activity"}
            dot={(counts?.activity ?? 0) > 0 || (counts?.threads ?? 0) > 0}
            onClick={() => go({ v: "activity", c: conv ?? undefined })}
          >
            <Bell />
          </RailBtn>
          <RailBtn
            label="Later"
            on={rail === "later"}
            onClick={() => go({ v: "later", c: conv ?? undefined })}
          >
            <Bookmark />
          </RailBtn>
          <span className="flex-1" />
          <button
            type="button"
            aria-label="Create"
            onClick={() => setDialog("new")}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <Plus className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="You"
            onClick={() => setDialog("avatar")}
          >
            <Avatar
              name={name}
              src={avatar}
              size={36}
              presence={(st?.away ?? isAway()) ? "away" : "active"}
              ring="border-[#0b1510]"
            />
          </button>
        </div>

        {/* Sidebar + panes */}
        <div className="mb-1 mr-1 flex min-w-0 flex-1 overflow-hidden rounded-lg bg-white">
          <div
            className={cn(
              "flex shrink-0 flex-col overflow-hidden border-r border-black/10",
              rail === "home" ? "w-[268px]" : "w-[360px]",
            )}
            style={rail === "home" ? { background: "#13241b" } : undefined}
          >
            {column}
          </div>
          <div className="flex min-w-0 flex-1">
            {main}
            {conv && thread && (
              <ThreadView conv={conv} root={thread} onClose={closeThread} />
            )}
          </div>
        </div>
      </div>

      {dialog === "workspace" && (
        <WorkspaceSheet
          onClose={() => setDialog(null)}
          onPrefs={() => setDialog("prefs")}
        />
      )}
      {dialog === "avatar" && (
        <AvatarMenu
          onClose={() => setDialog(null)}
          onStatus={() => setDialog("status")}
          onPrefs={() => setDialog("prefs")}
        />
      )}
      {dialog === "status" && <StatusDialog onClose={() => setDialog(null)} />}
      {dialog === "prefs" && <PrefsDialog onClose={() => setDialog(null)} />}
      {dialog === "history" && <HistoryMenu onClose={() => setDialog(null)} />}
      {dialog === "new" && <NewMessage onClose={() => setDialog(null)} />}
      {dialog === "browse" && (
        <BrowseChannels onClose={() => setDialog(null)} />
      )}
    </div>
  );
}

function RailBtn({
  label,
  on,
  dot,
  onClick,
  children,
}: {
  label: string;
  on: boolean;
  dot?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex flex-col items-center gap-0.5 text-white"
    >
      <span
        className={cn(
          "relative flex h-9 w-9 items-center justify-center rounded-lg [&_svg]:h-5 [&_svg]:w-5",
          on ? "bg-white/25" : "group-hover:bg-white/15",
        )}
      >
        {children}
        {dot && (
          <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#0b1510] bg-[#e01e5a]" />
        )}
      </span>
      <span className="text-[11px] font-bold">{label}</span>
    </button>
  );
}

function Sidebar({ open }: { open: (d: Dialog) => void }) {
  const { sidebar, conv, view, go, openChat, userId } = useWork();
  const chatActions = useChatActions(userId);
  const { data: counts } = useHomeCounts();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({
    desks: true,
  });
  const starredIds = useStarred();
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(
    null,
  );
  // Starred chats move into their own section (like Slack); apps (e.g. New Members) get "Apps".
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
  const byRecent = (a: SidebarRow, b: SidebarRow) =>
    (b.last_message_at ?? "").localeCompare(a.last_message_at ?? "");
  // The same order as the Tech Faculty NG Slack sidebar (Bill, 5 Dec: "mirror the original Slack"):
  // unread DMs on top, then everyone A to Z by name, so a person is always where you expect them.
  const slackDmOrder = (a: SidebarRow, b: SidebarRow) => {
    const ua = a.unread > 0 && !a.muted ? 0 : 1;
    const ub = b.unread > 0 && !b.muted ? 0 : 1;
    if (ua !== ub) return ua - ub;
    return (a.name ?? "").localeCompare(b.name ?? "", undefined, {
      sensitivity: "base",
      numeric: true,
    });
  };
  // Real one-to-one and group DMs, like Slack. Website desk chats (HR, Accounts, support, task work) are
  // listed apart, so one person doesn't appear several times among the DMs.
  // Like Slack, a DM shows once it has messages (or is open), so empty duplicates stay out of the list.
  const dms = rest
    .filter(
      (s) => s.kind === "direct" && (!!s.last_message_at || s.id === conv),
    )
    .sort(slackDmOrder);
  const desks = rest
    .filter(
      (s) => !isChannel(s.kind) && s.kind !== "direct" && s.kind !== "app",
    )
    .sort(byRecent);
  const deskUnread = desks.filter((d) => d.unread > 0 && !d.muted).length;

  const nav = (
    key: View,
    label: string,
    icon: React.ReactNode,
    badge?: number,
    onClick?: () => void,
  ) => (
    <button
      type="button"
      onClick={onClick ?? (() => go({ v: key, c: conv ?? undefined }))}
      className={cn(
        "mx-2 flex h-7 items-center gap-2 rounded-md px-2 text-left text-[15px] [&_svg]:h-4 [&_svg]:w-4",
        view === key ? "text-white" : "text-white/75 hover:bg-white/10",
      )}
      style={view === key ? { background: C.green } : undefined}
    >
      {icon}
      <span
        className={cn("flex-1 truncate", badge ? "font-bold text-white" : "")}
      >
        {label}
      </span>
      {!!badge && (
        <span className="rounded-full bg-[#e01e5a] px-1.5 text-[11px] font-bold text-white">
          {badge}
        </span>
      )}
    </button>
  );

  const row = (r: SidebarRow) => {
    const on =
      conv === r.id &&
      view !== "threads" &&
      view !== "search" &&
      view !== "catchup";
    const unread = r.unread > 0 && !r.muted;
    return (
      <button
        key={r.id}
        type="button"
        onClick={() => openChat(r.id)}
        onContextMenu={(e) => {
          e.preventDefault();
          setMenu({ id: r.id, x: e.clientX, y: e.clientY });
        }}
        className={cn(
          "mx-2 flex h-7 items-center gap-2 rounded-md px-2 text-left text-[15px]",
          on
            ? "text-white"
            : unread || r.mentions
              ? "font-bold text-white hover:bg-white/10"
              : r.muted
                ? "text-white/40 hover:bg-white/10"
                : "text-white/70 hover:bg-white/10",
        )}
        style={on ? { background: C.green } : undefined}
      >
        {isChannel(r.kind) ? (
          <ChannelIcon
            isPrivate={r.is_private}
            className="h-4 w-4 shrink-0 opacity-80"
          />
        ) : r.kind === "app" ? (
          <span className="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded bg-white">
            <img src="/logo.png" alt="" className="h-4 w-4 object-contain" />
          </span>
        ) : (
          <Avatar
            name={r.name}
            size={20}
            rounded="rounded"
            presence={r.kind === "support" ? "active" : null}
            ring="border-[#13241b]"
          />
        )}
        <span className="truncate">{r.name}</span>
        {r.kind === "app" && (
          <span className="rounded bg-white/15 px-1 text-[10px] font-bold uppercase tracking-wide text-white/70">
            App
          </span>
        )}
        <span className="flex-1" />
        {(r.mentions > 0 || (!isChannel(r.kind) && unread)) && (
          <span className="rounded-full bg-[#e01e5a] px-1.5 text-[11px] font-bold text-white">
            {r.mentions || r.unread}
          </span>
        )}
      </button>
    );
  };

  const header = (id: string, title: string, onAdd?: () => void) => (
    <div className="group mx-2 mt-3 flex h-7 items-center rounded-md px-1 text-white/75 hover:bg-white/10">
      <button
        type="button"
        onClick={() => setCollapsed((c) => ({ ...c, [id]: !c[id] }))}
        className="flex flex-1 items-center gap-1 text-left text-[15px]"
      >
        <ChevronDown
          className={cn(
            "h-4 w-4 transition-transform",
            collapsed[id] && "-rotate-90",
          )}
        />
        {title}
      </button>
      {onAdd && (
        <button
          type="button"
          aria-label={`Add to ${title}`}
          onClick={onAdd}
          className="hidden h-6 w-6 items-center justify-center rounded hover:bg-white/15 group-hover:flex"
        >
          <Plus className="h-4 w-4" />
        </button>
      )}
    </div>
  );

  return (
    <div className="flex h-full flex-col text-white">
      <div className="flex h-[49px] shrink-0 items-center gap-1 px-3">
        <button
          type="button"
          onClick={() => open("workspace")}
          className="flex min-w-0 flex-1 items-center gap-1 rounded-md px-1.5 py-1 text-left hover:bg-white/10"
        >
          <span className="truncate text-[18px] font-black">Tech Faculty</span>
          <ChevronDown className="h-4 w-4 shrink-0" />
        </button>
        <button
          type="button"
          aria-label="New message"
          title="New message"
          onClick={() => open("new")}
          className="flex h-8 w-8 items-center justify-center rounded-md bg-white/15 hover:bg-white/25"
        >
          <SquarePen className="h-4 w-4" />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto pb-6">
        <NotifyBanner dark />
        <div className="space-y-0.5 pt-1">
          {nav("catchup", "Catch Up", <Zap />, counts?.catch_up)}
          {nav("threads", "Threads", <MessageSquareText />, counts?.threads)}
          {nav("people", "Huddles", <Headphones />, 0, () =>
            toast("Huddles are coming soon."),
          )}
          {nav("later", "Later", <Bookmark />, counts?.todos)}
        </div>
        {starred.length > 0 && (
          <>
            {header("starred", "Starred")}
            {!collapsed.starred && (
              <div className="space-y-0.5">{starred.map(row)}</div>
            )}
          </>
        )}
        {sections.map((sec) => (
          <div key={sec.id}>
            {header(sec.id, sec.name)}
            {!collapsed[sec.id] && (
              <div className="space-y-0.5">
                {sec.ids
                  .map((id) => sidebar.find((x) => x.id === id))
                  .filter((x): x is SidebarRow => !!x)
                  .map(row)}
              </div>
            )}
          </div>
        ))}
        {header("channels", "Channels", () => open("browse"))}
        {!collapsed.channels && (
          <div className="space-y-0.5">
            {channels.map(row)}
            <button
              type="button"
              onClick={() => open("browse")}
              className="mx-2 flex h-7 w-[calc(100%-16px)] items-center gap-2 rounded-md px-2 text-left text-[15px] text-white/70 hover:bg-white/10"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded bg-white/15">
                <Plus className="h-3.5 w-3.5" />
              </span>
              Add channels
            </button>
          </div>
        )}
        {header("dms", "Direct messages", () => open("new"))}
        {!collapsed.dms && (
          <div className="space-y-0.5">
            {dms.map(row)}
            <button
              type="button"
              onClick={() => open("new")}
              className="mx-2 flex h-7 w-[calc(100%-16px)] items-center gap-2 rounded-md px-2 text-left text-[15px] text-white/70 hover:bg-white/10"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded bg-white/15">
                <Plus className="h-3.5 w-3.5" />
              </span>
              Add colleagues
            </button>
          </div>
        )}
        {desks.length > 0 && (
          <>
            {header(
              "desks",
              deskUnread ? `Support desks (${deskUnread})` : "Support desks",
              () => open("new"),
            )}
            {!collapsed.desks && (
              <div className="space-y-0.5">{desks.map(row)}</div>
            )}
          </>
        )}
        {apps.length > 0 && (
          <>
            {header("apps", "Apps")}
            {!collapsed.apps && (
              <div className="space-y-0.5">{apps.map(row)}</div>
            )}
          </>
        )}
      </div>
      {menu && (
        <div
          className="fixed inset-0 z-50"
          onClick={() => setMenu(null)}
          onContextMenu={(e) => {
            e.preventDefault();
            setMenu(null);
          }}
        >
          <div
            className="absolute min-w-[220px] rounded-lg border border-black/10 bg-white py-1.5 text-[15px] text-[#1d1c1d] shadow-xl"
            style={{ left: menu.x, top: menu.y }}
          >
            {(() => {
              const r = sidebar.find((x) => x.id === menu.id);
              if (!r) return null;
              return chatActions(r).map((g, gi) => (
                <div
                  key={gi}
                  className={cn(
                    gi > 0 && "mt-1.5 border-t border-black/10 pt-1.5",
                  )}
                >
                  {g
                    .flatMap((a) => a.children ?? [a])
                    .map((a) => (
                      <button
                        key={a.key}
                        type="button"
                        onClick={() => {
                          setMenu(null);
                          void a.run?.();
                        }}
                        className={cn(
                          "flex w-full items-center gap-2.5 px-4 py-1.5 text-left hover:bg-[#1264a3] hover:text-white [&_svg]:h-4 [&_svg]:w-4",
                          a.danger && "text-[#e01e5a]",
                        )}
                      >
                        {a.icon}
                        {a.label}
                      </button>
                    ))}
                </div>
              ));
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
