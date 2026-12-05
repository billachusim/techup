// Dialogs and menus: channel details, workspace switcher, your avatar menu, history,
// new message, channel browser and status.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BellOff,
  Check,
  ChevronRight,
  Clock,
  Hash,
  HelpCircle,
  LogOut,
  MessageSquareText,
  Moon,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Smartphone,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useUser } from "@/contexts/UserContext";
import {
  chatWithPerson,
  createChannel,
  findPeople,
  findWorkPeople,
  friendlyError,
  joinChannel,
  keys,
  refreshAll,
  rpc,
  setChannelTopic,
  setChatNotify,
  setNotifyLevel,
  useNotify,
  type ChatNotify,
  type NotifyLevel,
  setPresence,
  setStatus,
  startDirect,
  useChannel,
  useDirectory,
  useMembers,
  useMyStatus,
  useThreads,
  type Person,
  type SidebarRow,
  type WorkPerson,
} from "./api";
import {
  Avatar,
  C,
  ChannelIcon,
  hourOpts,
  isChannel,
  setClock,
  shortAgo,
  useClock,
} from "./format";
import { Logo, readRecent, useWork } from "./WorkApp";
import { pushState, enablePush, pushSupported, disablePush } from "./pwa";
import { workPath } from "./host";
import {
  createDeskKey,
  listDeskKeys,
  revokeDeskKey,
  type DeskKeyRow,
} from "@/lib/work-api.functions";

export function Modal({
  onClose,
  title,
  children,
  isMobile,
  wide,
  variant,
}: {
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  isMobile?: boolean;
  wide?: boolean;
  /** Phone only: "popover" drops from the top right, "drawer" slides in from the left. */
  variant?: "popover" | "drawer";
}) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);
  if (isMobile && variant === "popover")
    return (
      <div className="fixed inset-0 z-[60] bg-black/25" onClick={onClose}>
        <div
          onClick={(e) => e.stopPropagation()}
          className="tfw-pop absolute right-3 top-[calc(max(10px,env(safe-area-inset-top))+52px)] max-h-[75vh] w-[min(320px,calc(100vw-24px))] origin-top-right animate-in fade-in zoom-in-95 overflow-y-auto rounded-[22px] border border-black/10 bg-white/95 py-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.22)] backdrop-blur-2xl duration-150"
        >
          {title !== undefined && (
            <div className="px-4 pb-1 pt-2 text-[13px] font-bold text-[#616061]">
              {title}
            </div>
          )}
          {children}
        </div>
      </div>
    );
  if (isMobile && variant === "drawer")
    return (
      <div className="fixed inset-0 z-[60] bg-black/50" onClick={onClose}>
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute inset-y-0 left-0 flex w-[84vw] max-w-[340px] animate-in slide-in-from-left flex-col bg-white pb-[env(safe-area-inset-bottom)] pt-[max(14px,env(safe-area-inset-top))] shadow-2xl duration-200"
        >
          {title !== undefined && (
            <div className="px-5 pb-2 pt-1 text-[22px] font-black">{title}</div>
          )}
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
            {children}
          </div>
        </div>
      </div>
    );
  return (
    <div
      className={cn(
        "fixed inset-0 z-[60] flex bg-black/50",
        isMobile ? "items-end" : "items-center justify-center p-6",
      )}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "flex max-h-[90vh] w-full flex-col overflow-hidden bg-white shadow-2xl",
          isMobile
            ? "rounded-t-2xl pb-[env(safe-area-inset-bottom)]"
            : cn("rounded-xl", wide ? "max-w-[620px]" : "max-w-[520px]"),
        )}
      >
        {isMobile && (
          <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-black/20" />
        )}
        {title !== undefined && (
          <div className="flex shrink-0 items-center gap-3 px-6 pb-3 pt-5">
            <div className="min-w-0 flex-1 text-[22px] font-black">{title}</div>
            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-black/[0.06]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

// ---- Channel details ---------------------------------------------------------------------------

export function ChannelDetails({
  conv,
  initialTab,
  onClose,
  isMobile,
  dmName,
  sidebarRow,
}: {
  conv: string;
  initialTab: "about" | "members";
  onClose: () => void;
  isMobile?: boolean;
  onOpenThread?: (root: string) => void;
  dmName?: string;
  sidebarRow?: SidebarRow;
}) {
  const { userId, go, openChat } = useWork();
  const qc = useQueryClient();
  const { data: info } = useChannel(conv);
  const [tab, setTab] = useState<"about" | "members" | "settings">(initialTab);
  const [q, setQ] = useState("");
  const { data: members = [], isLoading } = useMembers(
    conv,
    q,
    tab === "members",
  );
  const [editingTopic, setEditingTopic] = useState(false);
  const [topic, setTopic] = useState("");
  const name = dmName ?? info?.name ?? sidebarRow?.name ?? "";

  const leave = async () => {
    if (!confirm(`Leave #${name}?`)) return;
    try {
      await joinChannel(conv, false);
      refreshAll(qc);
      onClose();
      go({ v: "home" });
    } catch (e) {
      toast.error(friendlyError(e));
    }
  };

  return (
    <Modal
      onClose={onClose}
      isMobile={isMobile}
      wide
      title={
        <span className="flex items-center gap-1 truncate">
          {dmName ? (
            <Avatar name={dmName} size={28} rounded="rounded-md" />
          ) : (
            <ChannelIcon isPrivate={!!info?.is_private} className="h-5 w-5" />
          )}
          <span className="truncate">{name}</span>
        </span>
      }
    >
      <div className="flex gap-1 border-b border-black/10 px-6">
        {(["about", ...(dmName ? [] : ["members"]), "settings"] as const).map(
          (t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t as typeof tab)}
              className={cn(
                "border-b-2 px-2 pb-2 text-[14px] font-bold capitalize",
                tab === t
                  ? "border-[#00A86B]"
                  : "border-transparent text-[#616061]",
              )}
            >
              {t === "members" ? `Members ${info?.member_count ?? ""}` : t}
            </button>
          ),
        )}
      </div>

      {tab === "about" && (
        <div className="space-y-3 bg-[#f8f8f8] p-5">
          <div className="rounded-lg border border-black/10 bg-white">
            <div className="border-b border-black/10 p-4">
              <div className="flex items-center justify-between">
                <p className="text-[15px] font-bold">Topic</p>
                {!dmName && !editingTopic && (
                  <button
                    type="button"
                    className="text-[13px] font-bold text-[#1264a3]"
                    onClick={() => {
                      setTopic(info?.topic ?? "");
                      setEditingTopic(true);
                    }}
                  >
                    Edit
                  </button>
                )}
              </div>
              {editingTopic ? (
                <div className="mt-2 flex gap-2">
                  <input
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="h-9 flex-1 rounded-md border border-black/20 px-3 text-[14px] outline-none focus:border-[#00A86B]"
                  />
                  <button
                    type="button"
                    className="h-9 rounded-md px-3 text-[13px] font-bold text-white"
                    style={{ background: C.green }}
                    onClick={async () => {
                      try {
                        await setChannelTopic(conv, topic.trim());
                        qc.invalidateQueries({ queryKey: keys.channel(conv) });
                        setEditingTopic(false);
                      } catch (e) {
                        toast.error(friendlyError(e));
                      }
                    }}
                  >
                    Save
                  </button>
                </div>
              ) : (
                <p className="mt-1 text-[14px] text-[#616061]">
                  {info?.topic || "Add a topic"}
                </p>
              )}
            </div>
            {!dmName && (
              <div className="border-b border-black/10 p-4">
                <p className="text-[15px] font-bold">Description</p>
                <p className="mt-1 whitespace-pre-wrap text-[14px] text-[#616061]">
                  {info?.description || "No description yet."}
                </p>
              </div>
            )}
            <div className="p-4">
              <p className="text-[15px] font-bold">
                {dmName ? "About this conversation" : "Created"}
              </p>
              <p className="mt-1 text-[14px] text-[#616061]">
                {info?.created_at
                  ? new Date(info.created_at).toLocaleDateString([], {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })
                  : "—"}
              </p>
            </div>
          </div>
          {!dmName && sidebarRow && isChannel(sidebarRow.kind) && (
            <button
              type="button"
              onClick={leave}
              className="w-full rounded-lg border border-black/10 bg-white p-4 text-left text-[15px] font-bold text-[#e01e5a]"
            >
              Leave channel
            </button>
          )}
        </div>
      )}

      {tab === "members" && (
        <div className="p-4">
          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#616061]" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Find members"
              className="h-10 w-full rounded-lg border border-black/20 pl-9 pr-3 text-[15px] outline-none focus:border-[#00A86B]"
            />
          </div>
          {isLoading && (
            <p className="p-4 text-center text-[14px] text-[#616061]">
              Loading members…
            </p>
          )}
          {members.map((p) => (
            <button
              key={p.user_id ?? p.slack_user_id ?? p.name}
              type="button"
              disabled={!p.user_id || p.user_id === userId}
              onClick={async () => {
                if (!p.user_id) return;
                try {
                  const id = await startDirect(p.user_id);
                  refreshAll(qc);
                  onClose();
                  openChat(id);
                } catch (e) {
                  toast.error(friendlyError(e));
                }
              }}
              className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-black/[0.04] disabled:hover:bg-transparent"
            >
              <Avatar name={p.name} src={p.avatar} size={36} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-bold">
                  {p.name}
                  {p.user_id === userId && (
                    <span className="font-normal text-[#616061]"> (you)</span>
                  )}
                </span>
                <span className="block truncate text-[13px] text-[#616061]">
                  {p.title ||
                    (p.has_account
                      ? p.role === "member"
                        ? ""
                        : p.role
                      : "Not on Tech Faculty Work yet")}
                </span>
              </span>
              {p.user_id && p.user_id !== userId && (
                <MessageSquareText className="h-4 w-4 text-[#616061]" />
              )}
            </button>
          ))}
        </div>
      )}

      {tab === "settings" && (
        <div className="p-4">
          <ChatNotifyChoices
            conv={conv}
            channel={!!sidebarRow && isChannel(sidebarRow.kind)}
          />
          <SheetRow
            icon={<Smartphone />}
            onClick={() => void enablePush().then((r) => toast(r))}
          >
            Notifications on this device
          </SheetRow>
        </div>
      )}
    </Modal>
  );
}

const CHAT_CHOICES: { id: ChatNotify; label: string; channelOnly?: boolean }[] =
  [
    { id: "default", label: "Use my default (Preferences)" },
    { id: "all", label: "Every new message" },
    {
      id: "mentions",
      label: "Only @mentions and replies",
      channelOnly: true,
    },
    { id: "nothing", label: "Nothing (muted)" },
  ];

/** "Notify me about…" for one channel or DM, like Slack's per-channel notification setting. */
function ChatNotifyChoices({
  conv,
  channel,
}: {
  conv: string;
  channel: boolean;
}) {
  const qc = useQueryClient();
  const { data } = useNotify(conv);
  const current = data?.chat ?? "default";
  const pick = async (level: ChatNotify) => {
    try {
      await setChatNotify(conv, level);
      refreshAll(qc);
      qc.invalidateQueries({ queryKey: ["work", "notify"] });
      toast.success("Notifications updated");
    } catch (e) {
      toast.error(friendlyError(e));
    }
  };
  return (
    <div className="mb-3 rounded-lg border border-black/10 p-3">
      <p className="text-[15px] font-bold">Notify me about</p>
      <div className="mt-2 space-y-1" role="radiogroup">
        {CHAT_CHOICES.filter((c) => channel || !c.channelOnly).map((c) => (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={current === c.id}
            onClick={() => void pick(c.id)}
            className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-[15px] hover:bg-black/5"
          >
            <span
              className={cn(
                "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2",
                current === c.id ? "border-[#00A86B]" : "border-black/30",
              )}
            >
              {current === c.id && (
                <span className="h-2 w-2 rounded-full bg-[#00A86B]" />
              )}
            </span>
            {c.label}
          </button>
        ))}
      </div>
    </div>
  );
}

const LEVEL_CHOICES: { id: NotifyLevel; label: string }[] = [
  { id: "all", label: "All new messages, in every channel" },
  { id: "mentions", label: "DMs, @mentions and replies (recommended)" },
  { id: "nothing", label: "Nothing" },
];

/** Preferences "Notify me about", like Slack. Each channel can still choose its own in its settings. */
// Quiet hours: no phone or desktop alerts between two hours every day (like Slack's notification schedule).
// Uses app_my_notify_prefs / app_set_notify_prefs (20261204210000); alerts still land in Activity.
type NotifyPrefs = {
  muted: string[];
  quiet_from: number | null;
  quiet_to: number | null;
  utc_offset_min: number;
};
const hourLabel = (h: number) =>
  new Date(2000, 0, 1, h).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
    ...hourOpts(),
  });

function QuietHours() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["work", "notify-prefs"],
    queryFn: () => rpc<NotifyPrefs>("app_my_notify_prefs", {}),
  });
  const on = data?.quiet_from != null && data?.quiet_to != null;
  const from = data?.quiet_from ?? 22;
  const to = data?.quiet_to ?? 7;
  const save = async (f: number | null, t: number | null) => {
    try {
      await rpc("app_set_notify_prefs", {
        p_muted: data?.muted ?? [],
        p_quiet_from: f,
        p_quiet_to: t,
        p_utc_offset_min: -new Date().getTimezoneOffset(),
      });
      qc.invalidateQueries({ queryKey: ["work", "notify-prefs"] });
      toast.success(
        f === null
          ? "Quiet hours off"
          : `No notifications from ${hourLabel(f)} to ${hourLabel(t!)}`,
      );
    } catch (e) {
      toast.error(friendlyError(e));
    }
  };
  const select = (
    value: number,
    onChange: (h: number) => void,
    label: string,
  ) => (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="h-10 flex-1 rounded-lg border border-black/15 bg-white px-2 text-[14px]"
    >
      {Array.from({ length: 24 }, (_, h) => (
        <option key={h} value={h}>
          {hourLabel(h)}
        </option>
      ))}
    </select>
  );
  return (
    <div className="rounded-lg border border-black/10 p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[15px] font-bold">Quiet hours</p>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label="Quiet hours"
          disabled={!data}
          onClick={() => void (on ? save(null, null) : save(from, to))}
          className={cn(
            "relative h-6 w-11 shrink-0 rounded-full transition-colors",
            on ? "bg-[#00A86B]" : "bg-black/20",
          )}
        >
          <span
            className={cn(
              "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all",
              on ? "left-[22px]" : "left-0.5",
            )}
          />
        </button>
      </div>
      <p className="mt-1 text-[14px] text-[#616061]">
        No notifications during these hours, every day. Messages still wait for
        you in Activity.
      </p>
      {on && (
        <div className="mt-3 flex items-center gap-2 text-[14px]">
          {select(from, (h) => h !== to && void save(h, to), "Quiet from")}
          <span className="text-[#616061]">to</span>
          {select(to, (h) => h !== from && void save(from, h), "Quiet until")}
        </div>
      )}
    </div>
  );
}

function NotifyLevelChoices() {
  const qc = useQueryClient();
  const { data } = useNotify(null);
  const current = data?.level ?? "mentions";
  const pick = async (level: NotifyLevel) => {
    try {
      await setNotifyLevel(level);
      qc.invalidateQueries({ queryKey: ["work", "notify"] });
      toast.success("Notifications updated");
    } catch (e) {
      toast.error(friendlyError(e));
    }
  };
  return (
    <div className="rounded-lg border border-black/10 p-4">
      <p className="text-[15px] font-bold">Notify me about</p>
      <p className="mt-1 text-[14px] text-[#616061]">
        To change one channel or DM, open it, tap its name, then Settings.
      </p>
      <div className="mt-2 space-y-1" role="radiogroup">
        {LEVEL_CHOICES.map((c) => (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={current === c.id}
            onClick={() => void pick(c.id)}
            className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-[15px] hover:bg-black/5"
          >
            <span
              className={cn(
                "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2",
                current === c.id ? "border-[#00A86B]" : "border-black/30",
              )}
            >
              {current === c.id && (
                <span className="h-2 w-2 rounded-full bg-[#00A86B]" />
              )}
            </span>
            {c.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function SheetRow({
  icon,
  onClick,
  children,
  right,
}: {
  icon?: ReactNode;
  onClick?: () => void;
  children: ReactNode;
  right?: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-4 rounded-lg px-3 py-3 text-left text-[16px] hover:bg-black/[0.04] [&_svg]:h-5 [&_svg]:w-5"
    >
      {icon && <span className="text-[#616061]">{icon}</span>}
      <span className="min-w-0 flex-1">{children}</span>
      {right}
    </button>
  );
}

// ---- Workspace switcher (only Tech Faculty) ----------------------------------------------------

export function WorkspaceSheet({
  onClose,
  isMobile,
  onPrefs,
}: {
  onClose: () => void;
  isMobile?: boolean;
  onPrefs: () => void;
}) {
  const { isStaff } = useWork();
  const [admins, setAdmins] = useState(false);
  if (admins) return <AdminsDialog isMobile={isMobile} onClose={onClose} />;
  return (
    <Modal
      onClose={onClose}
      isMobile={isMobile}
      variant="drawer"
      title="Workspaces"
    >
      <div className="flex min-h-full flex-col px-3 pb-4">
        <div className="flex items-center gap-3 rounded-lg px-3 py-3">
          <Logo size={44} />
          <div className="min-w-0 flex-1">
            <p className="text-[16px] font-black">Tech Faculty</p>
            <p className="text-[13px] text-[#616061]">work.techfaculty.ng</p>
          </div>
          <Check className="h-5 w-5" style={{ color: C.green }} />
        </div>
        <div className="flex-1" />
        <div className="my-2 h-px bg-black/10" />
        <SheetRow
          icon={<Plus />}
          onClick={() =>
            toast("Tech Faculty Work has one workspace: Tech Faculty.")
          }
        >
          Add a Workspace
        </SheetRow>
        {isStaff && (
          <SheetRow icon={<ShieldCheck />} onClick={() => setAdmins(true)}>
            Workspace settings
          </SheetRow>
        )}
        <SheetRow
          icon={<Settings />}
          onClick={() => {
            onClose();
            onPrefs();
          }}
        >
          Preferences
        </SheetRow>
        <SheetRow
          icon={<HelpCircle />}
          onClick={() =>
            window.open("https://techfaculty.ng/contact", "_blank")
          }
        >
          Help
        </SheetRow>
      </div>
    </Modal>
  );
}

// ---- Workspace settings: who is an admin (HR, GM, team and anyone Bill adds by email) -----------

type AdminRow = {
  user_id: string;
  name: string | null;
  email: string | null;
  role: string;
  is_owner?: boolean;
};

function AdminsDialog({
  onClose,
  isMobile,
}: {
  onClose: () => void;
  isMobile?: boolean;
}) {
  const { userId } = useWork();
  const [rows, setRows] = useState<AdminRow[] | null>(null);
  const [missing, setMissing] = useState(false);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const load = () =>
    rpc<AdminRow[]>("app_work_admins").then(
      (r) => setRows(r ?? []),
      () => {
        setMissing(true);
        setRows([]);
      },
    );
  useEffect(() => {
    void load();
  }, []);
  const change = async (mail: string, on: boolean) => {
    setBusy(true);
    try {
      await rpc("app_work_set_admin", {
        p_email: mail.trim().toLowerCase(),
        p_on: on,
      });
      toast.success(
        on ? `${mail} is now an admin` : `${mail} is no longer an admin`,
      );
      setEmail("");
      await load();
    } catch (e) {
      toast.error(friendlyError(e));
    }
    setBusy(false);
  };
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  return (
    <Modal onClose={onClose} isMobile={isMobile} title="Workspace settings">
      <div className="px-6 pb-6">
        <p className="text-[15px] font-black">Admins</p>
        <p className="mt-0.5 text-[13px] text-[#616061]">
          Admins (HR, GM and the team) see every channel, get the Team badge and
          can manage channels. Add someone by the email they sign in with.
        </p>
        {missing ? (
          <p className="mt-4 rounded-lg bg-[#fef9ec] px-3 py-2.5 text-[14px]">
            Admin management is being switched on. Check back shortly.
          </p>
        ) : (
          <>
            <form
              className="mt-4 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (valid && !busy) void change(email, true);
              }}
            >
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="h-10 min-w-0 flex-1 rounded-lg border border-black/30 bg-transparent px-3 text-[15px] outline-none focus:border-[#00A86B]"
              />
              <button
                type="submit"
                disabled={!valid || busy}
                className="h-10 rounded-lg px-4 text-[14px] font-bold text-white disabled:opacity-50"
                style={{ background: C.green }}
              >
                Add admin
              </button>
            </form>
            <div className="mt-4 divide-y divide-black/10">
              {rows === null && (
                <p className="py-3 text-[14px] text-[#616061]">Loading…</p>
              )}
              {rows?.map((r) => (
                <div key={r.user_id} className="flex items-center gap-3 py-2.5">
                  <Avatar name={r.name || r.email || "?"} size={32} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-bold">
                      {r.name || r.email}
                      {r.is_owner && (
                        <span className="ml-1.5 rounded bg-black/[0.06] px-1.5 py-px text-[11px] font-bold text-[#616061]">
                          Workspace Owner
                        </span>
                      )}
                    </p>
                    <p className="truncate text-[13px] text-[#616061]">
                      {r.email} · {r.role === "admin" ? "Admin" : "Team"}
                    </p>
                  </div>
                  {!r.is_owner && r.user_id !== userId && r.email && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void change(r.email!, false)}
                      className="rounded-md border border-black/15 px-2.5 py-1 text-[13px] font-bold hover:bg-black/[0.04]"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
        <DeskKeys />
      </div>
    </Modal>
  );
}

// ---- Desk API keys: HR, GM and other desks reach TF Work through the API or the Claude connector ------

function DeskKeys() {
  const [rows, setRows] = useState<DeskKeyRow[] | null>(null);
  const [denied, setDenied] = useState(false);
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState<{ label: string; key: string } | null>(null);
  const load = () =>
    listDeskKeys().then(
      (r) => setRows(r),
      () => setDenied(true),
    );
  useEffect(() => {
    void load();
  }, []);
  if (denied) return null;
  const connector = made
    ? `https://techfaculty.ng/api/public/work-mcp/${made.key}`
    : "";
  const copy = (text: string, what: string) =>
    navigator.clipboard.writeText(text).then(
      () => toast.success(`${what} copied`),
      () => toast.error("Copy failed. Select the text and copy it."),
    );
  return (
    <div className="mt-6 border-t border-black/10 pt-5">
      <p className="text-[15px] font-black">Desk API keys</p>
      <p className="mt-0.5 text-[13px] text-[#616061]">
        Lets the HR desk, GM and other desks read and post in TF Work, the way
        they used Slack. Each key posts as Tech Faculty NG with the desk&apos;s
        name. A new key is shown only once.
      </p>
      {made ? (
        <div className="mt-3 rounded-lg bg-[#ecfdf5] px-3 py-3 text-[13px]">
          <p className="font-bold">{made.label}: Claude connector address</p>
          <p className="mt-1 break-all font-mono text-[12px]">{connector}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void copy(connector, "Connector address")}
              className="rounded-md px-3 py-1.5 text-[13px] font-bold text-white"
              style={{ background: C.green }}
            >
              Copy connector address
            </button>
            <button
              type="button"
              onClick={() => void copy(made.key, "Key")}
              className="rounded-md border border-black/15 px-3 py-1.5 text-[13px] font-bold"
            >
              Copy key only
            </button>
            <button
              type="button"
              onClick={() => setMade(null)}
              className="rounded-md px-3 py-1.5 text-[13px] font-bold text-[#616061]"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (label.trim().length < 2 || busy) return;
            setBusy(true);
            createDeskKey({ data: { label: label.trim() } })
              .then((r) => {
                setMade({ label: r.label, key: r.key });
                setLabel("");
                return load();
              })
              .catch((err) => toast.error(friendlyError(err)))
              .finally(() => setBusy(false));
          }}
        >
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Desk name, e.g. HR Desk"
            maxLength={60}
            className="h-10 min-w-0 flex-1 rounded-lg border border-black/30 bg-transparent px-3 text-[15px] outline-none focus:border-[#00A86B]"
          />
          <button
            type="submit"
            disabled={label.trim().length < 2 || busy}
            className="h-10 rounded-lg px-4 text-[14px] font-bold text-white disabled:opacity-50"
            style={{ background: C.green }}
          >
            New key
          </button>
        </form>
      )}
      <div className="mt-3 divide-y divide-black/10">
        {rows?.map((r) => (
          <div key={r.id} className="flex items-center gap-3 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-bold">
                {r.label}
                {r.revoked_at && (
                  <span className="ml-1.5 text-[12px] font-bold text-[#b42318]">
                    Revoked
                  </span>
                )}
              </p>
              <p className="truncate text-[13px] text-[#616061]">
                Ends …{r.key_hint} ·{" "}
                {r.last_used_at
                  ? `used ${shortAgo(r.last_used_at)}`
                  : "not used yet"}
              </p>
            </div>
            {!r.revoked_at && (
              <button
                type="button"
                onClick={() =>
                  void revokeDeskKey({ data: { id: r.id } }).then(load, (err) =>
                    toast.error(friendlyError(err)),
                  )
                }
                className="rounded-md border border-black/15 px-2.5 py-1 text-[13px] font-bold hover:bg-black/[0.04]"
              >
                Revoke
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ---- Avatar menu: status, away, pause notifications, preferences ----------------------------------

const AWAY_KEY = "tfwork.away";
export const isAway = () => {
  try {
    return localStorage.getItem(AWAY_KEY) === "1";
  } catch {
    return false;
  }
};

export function AvatarMenu({
  onClose,
  isMobile,
  onStatus,
  onPrefs,
}: {
  onClose: () => void;
  isMobile?: boolean;
  onStatus: () => void;
  onPrefs: () => void;
}) {
  const { userId, name, avatar } = useWork();
  const qc = useQueryClient();
  const { logout } = useUser();
  const { data: st } = useMyStatus(userId);
  const [away, setAway] = useState(st?.away ?? isAway());
  const [pause, setPause] = useState(false);
  const paused = st?.dnd_until && new Date(st.dnd_until) > new Date();

  const pauseFor = async (mins: number | null) => {
    const until =
      mins === null ? null : new Date(Date.now() + mins * 60_000).toISOString();
    try {
      try {
        await setPresence(
          mins === null ? { clearPause: true } : { pauseUntil: until },
        );
      } catch {
        // Older database without app_work_set_presence: keep the status row in step.
        await setStatus(
          st?.emoji ?? null,
          st?.text ?? null,
          st?.clear_at ?? null,
          until,
        );
      }
      qc.invalidateQueries({ queryKey: keys.status });
      toast.success(
        mins === null
          ? "Notifications resumed"
          : `Notifications paused until ${new Date(until!).toLocaleTimeString([], { hour: "numeric", minute: "2-digit", ...hourOpts() })}`,
      );
      onClose();
    } catch (e) {
      toast.error(friendlyError(e));
    }
  };

  return (
    <Modal onClose={onClose} isMobile={isMobile} variant="popover">
      <div className="p-5">
        <div className="flex items-center gap-3">
          <Avatar
            name={name}
            src={avatar}
            size={56}
            presence={away ? "away" : "active"}
          />
          <div className="min-w-0">
            <p className="truncate text-[20px] font-black">{name}</p>
            <p className="flex items-center gap-1.5 text-[14px] text-[#616061]">
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: away ? "#868686" : C.green }}
              />
              {away ? "Away" : "Active"}
              {paused && " · Notifications paused"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            onClose();
            onStatus();
          }}
          className="mt-4 flex w-full items-center gap-3 rounded-lg border border-black/20 px-3 py-2.5 text-left text-[15px] text-[#616061] hover:border-black/40"
        >
          <span className="text-[18px]">{st?.emoji || "🙂"}</span>
          <span className="flex-1 truncate">
            {st?.text || "What's your status?"}
          </span>
        </button>
      </div>
      <div className="h-px bg-black/10" />
      <div className="px-2 py-2">
        <SheetRow
          icon={<Moon />}
          onClick={() => {
            const next = !away;
            try {
              localStorage.setItem(AWAY_KEY, next ? "1" : "0");
            } catch {
              /* storage blocked */
            }
            setAway(next);
            void setPresence({ away: next })
              .then(() => qc.invalidateQueries({ queryKey: keys.status }))
              .catch(() => {
                /* the local flag still shows it on this device */
              });
            toast.success(next ? "You're set as away" : "You're active");
          }}
        >
          {away ? "Set yourself as active" : "Set yourself as away"}
        </SheetRow>
        <SheetRow
          icon={<BellOff />}
          onClick={() => setPause((v) => !v)}
          right={
            <ChevronRight
              className={cn(
                "h-4 w-4 text-[#616061] transition-transform",
                pause && "rotate-90",
              )}
            />
          }
        >
          {paused ? "Notifications paused" : "Pause notifications"}
        </SheetRow>
        {pause && (
          <div className="mb-1 ml-12 space-y-0.5">
            {paused && (
              <PauseOpt onClick={() => pauseFor(null)}>
                Resume notifications
              </PauseOpt>
            )}
            <PauseOpt onClick={() => pauseFor(30)}>For 30 minutes</PauseOpt>
            <PauseOpt onClick={() => pauseFor(60)}>For 1 hour</PauseOpt>
            <PauseOpt onClick={() => pauseFor(120)}>For 2 hours</PauseOpt>
            <PauseOpt
              onClick={() => {
                const t = new Date();
                t.setHours(24, 0, 0, 0);
                t.setHours(6);
                void pauseFor(Math.round((t.getTime() - Date.now()) / 60_000));
              }}
            >
              Until tomorrow morning
            </PauseOpt>
          </div>
        )}
        <SheetRow
          icon={<Settings />}
          onClick={() => {
            onClose();
            onPrefs();
          }}
        >
          Preferences
        </SheetRow>
        <div className="my-1 h-px bg-black/10" />
        <SheetRow
          icon={<LogOut />}
          onClick={async () => {
            await disablePush();
            await logout();
            window.location.href = workPath();
          }}
        >
          Sign out of Tech Faculty
        </SheetRow>
      </div>
    </Modal>
  );
}

const PauseOpt = ({
  onClick,
  children,
}: {
  onClick: () => void;
  children: ReactNode;
}) => (
  <button
    type="button"
    onClick={onClick}
    className="block w-full rounded-md px-3 py-2 text-left text-[15px] hover:bg-black/[0.04]"
  >
    {children}
  </button>
);

const STATUS_PRESETS = [
  { emoji: "📅", text: "In a meeting", mins: 60 },
  { emoji: "🚌", text: "Commuting", mins: 30 },
  { emoji: "🤒", text: "Out sick", mins: 24 * 60 },
  { emoji: "🌴", text: "On holiday", mins: null },
  { emoji: "🏡", text: "Working remotely", mins: 24 * 60 },
  { emoji: "📚", text: "In class", mins: 120 },
];

export function StatusDialog({
  onClose,
  isMobile,
}: {
  onClose: () => void;
  isMobile?: boolean;
}) {
  const { userId } = useWork();
  const qc = useQueryClient();
  const { data: st } = useMyStatus(userId);
  const [emoji, setEmoji] = useState(st?.emoji ?? "");
  const [text, setText] = useState(st?.text ?? "");
  const [mins, setMins] = useState<number | null>(null);
  const save = async (e: string | null, t: string | null, m: number | null) => {
    try {
      await setStatus(
        e,
        t,
        m === null ? null : new Date(Date.now() + m * 60_000).toISOString(),
        st?.dnd_until ?? null,
      );
      qc.invalidateQueries({ queryKey: keys.status });
      onClose();
    } catch (err) {
      toast.error(friendlyError(err));
    }
  };
  return (
    <Modal onClose={onClose} isMobile={isMobile} title="Set a status">
      <div className="px-6 pb-6">
        <div className="flex items-center gap-2 rounded-lg border border-black/30 px-3 focus-within:border-[#00A86B]">
          <input
            value={emoji}
            onChange={(e) => setEmoji(e.target.value.slice(0, 4))}
            placeholder="🙂"
            className="h-11 w-9 bg-transparent text-center text-[20px] outline-none"
            aria-label="Status emoji"
          />
          <input
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, 100))}
            placeholder="What's your status?"
            className="h-11 flex-1 bg-transparent text-[15px] outline-none"
          />
        </div>
        <p className="mb-1 mt-4 text-[13px] font-bold text-[#616061]">
          For Tech Faculty
        </p>
        {STATUS_PRESETS.map((p) => (
          <button
            key={p.text}
            type="button"
            onClick={() => {
              setEmoji(p.emoji);
              setText(p.text);
              setMins(p.mins);
            }}
            className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left text-[15px] hover:bg-black/[0.04]"
          >
            <span className="text-[18px]">{p.emoji}</span>
            <span className="font-bold">{p.text}</span>
            <span className="text-[#616061]">
              —{" "}
              {p.mins === null
                ? "Don't clear"
                : p.mins >= 1440
                  ? "Today"
                  : p.mins >= 60
                    ? `${p.mins / 60} hour${p.mins > 60 ? "s" : ""}`
                    : `${p.mins} minutes`}
            </span>
          </button>
        ))}
        <div className="mt-5 flex justify-end gap-2">
          {(st?.text || st?.emoji) && (
            <button
              type="button"
              onClick={() => save(null, null, null)}
              className="h-10 rounded-lg border border-black/20 px-4 text-[14px] font-bold"
            >
              Clear status
            </button>
          )}
          <button
            type="button"
            onClick={() => save(emoji || null, text.trim() || null, mins)}
            className="h-10 rounded-lg px-5 text-[14px] font-bold text-white"
            style={{ background: C.green }}
          >
            Save
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ---- Preferences --------------------------------------------------------------------------------

export function PrefsDialog({
  onClose,
  isMobile,
}: {
  onClose: () => void;
  isMobile?: boolean;
}) {
  const [state, setState] = useState<string>("…");
  const clock = useClock();
  useEffect(() => {
    setState(pushState());
  }, []);
  return (
    <Modal onClose={onClose} isMobile={isMobile} title="Preferences">
      <div className="space-y-4 px-6 pb-6">
        <div className="rounded-lg border border-black/10 p-4">
          <p className="text-[15px] font-bold">Notifications</p>
          <p className="mt-1 text-[14px] text-[#616061]">
            {state === "on"
              ? "Notifications are on for this device."
              : state === "denied"
                ? "Notifications are blocked for this site. Allow them in your browser settings, then try again."
                : state === "install"
                  ? "On iPhone, add Tech Faculty Work to your Home Screen first (Share, then Add to Home Screen), open it from there, then turn notifications on."
                  : "Get a notification for DMs, mentions and replies to your threads."}
          </p>
          {state !== "on" && pushSupported() && (
            <button
              type="button"
              onClick={async () => {
                const r = await enablePush();
                toast(r);
                setState(pushState());
              }}
              className="mt-3 h-10 rounded-lg px-4 text-[14px] font-bold text-white"
              style={{ background: C.green }}
            >
              Turn on notifications
            </button>
          )}
        </div>
        <NotifyLevelChoices />
        <QuietHours />
        <div className="rounded-lg border border-black/10 p-4">
          <p className="text-[15px] font-bold">Time format</p>
          <p className="mt-1 text-[14px] text-[#616061]">
            How message times show in chats, threads and DMs.
          </p>
          <div className="mt-3 flex gap-2">
            {(
              [
                ["12", "12-hour (9:36 PM)"],
                ["24", "24-hour (21:36)"],
              ] as const
            ).map(([v, label]) => (
              <button
                key={v}
                type="button"
                onClick={() => setClock(v)}
                className={cn(
                  "h-10 flex-1 rounded-lg border px-3 text-[14px] font-bold",
                  clock === v
                    ? "border-transparent text-white"
                    : "border-black/15",
                )}
                style={clock === v ? { background: C.green } : undefined}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="rounded-lg border border-black/10 p-4">
          <p className="text-[15px] font-bold">Install the app</p>
          <p className="mt-1 text-[14px] text-[#616061]">
            iPhone: tap Share, then “Add to Home Screen”. Android: tap ⋮, then
            “Install app”. Computer: use the install icon in your browser's
            address bar.
          </p>
        </div>
        <div className="rounded-lg border border-black/10 p-4">
          <p className="text-[15px] font-bold">Other ways we reach you</p>
          <p className="mt-1 text-[14px] text-[#616061]">
            WhatsApp and email stay as backup channels for anything important.
          </p>
        </div>
      </div>
    </Modal>
  );
}

// ---- History ------------------------------------------------------------------------------------

export function HistoryMenu({
  onClose,
  isMobile,
}: {
  onClose: () => void;
  isMobile?: boolean;
}) {
  const { chat, openChat } = useWork();
  const { data: threads = [] } = useThreads();
  const recent = useMemo(() => readRecent(), []);
  return (
    <Modal
      onClose={onClose}
      isMobile={isMobile}
      variant="popover"
      title="History"
    >
      <div className="px-3 pb-4">
        {recent.length === 0 && (
          <p className="px-3 py-6 text-center text-[15px] text-[#616061]">
            Chats and threads you open show up here.
          </p>
        )}
        {recent.map((r) => {
          const row = chat(r.conv);
          if (!row) return null;
          const th = r.thread
            ? threads.find((t) => t.root_id === r.thread)
            : null;
          return (
            <button
              key={`${r.conv}-${r.thread ?? ""}`}
              type="button"
              onClick={() => {
                onClose();
                openChat(r.conv, { thread: r.thread ?? null });
              }}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-black/[0.04]"
            >
              {r.thread ? (
                <MessageSquareText className="h-5 w-5 text-[#616061]" />
              ) : isChannel(row.kind) ? (
                <ChannelIcon
                  isPrivate={row.is_private}
                  className="h-5 w-5 text-[#616061]"
                />
              ) : (
                <Avatar name={row.name} size={24} rounded="rounded-md" />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-bold">
                  {r.thread
                    ? `Thread in ${isChannel(row.kind) ? "#" : ""}${row.name}`
                    : row.name}
                </span>
                {th && (
                  <span className="block truncate text-[13px] text-[#616061]">
                    {th.root_body}
                  </span>
                )}
              </span>
              <span className="flex items-center gap-1 text-[12px] text-[#616061]">
                <Clock className="h-3 w-3" />
                {shortAgo(new Date(r.at).toISOString())}
              </span>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}

// ---- New message (DM someone) -------------------------------------------------------------------

export function NewMessage({
  onClose,
  isMobile,
}: {
  onClose: () => void;
  isMobile?: boolean;
}) {
  const { openChat, userId } = useWork();
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [people, setPeople] = useState<WorkPerson[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (q.trim().length < 2) return setPeople([]);
    const t = setTimeout(() => {
      findWorkPeople(q.trim()).then(
        (r) => setPeople(r.filter((p) => p.user_id !== userId)),
        () => setPeople([]),
      );
    }, 250);
    return () => clearTimeout(t);
  }, [q, userId]);
  return (
    <Modal onClose={onClose} isMobile={isMobile} title="New message">
      <div className="px-6 pb-6">
        <div className="flex items-center gap-2 border-b border-black/10 pb-2">
          <span className="text-[15px] text-[#616061]">To:</span>
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Name, Slack name or email"
            className="h-9 flex-1 text-[15px] outline-none"
          />
        </div>
        {people.map((p) => (
          <button
            key={p.user_id ?? p.slack_user_id ?? p.name}
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                const id = await chatWithPerson(p);
                if (!id) {
                  toast(
                    `${p.name} hasn't signed in to TF Work yet. You can message them once they sign in with their Tech Faculty account.`,
                  );
                  return;
                }
                refreshAll(qc);
                onClose();
                openChat(id);
              } catch (e) {
                toast.error(friendlyError(e));
              } finally {
                setBusy(false);
              }
            }}
            className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-black/[0.04]"
          >
            <Avatar name={p.name} size={36} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-bold">
                {p.name}
              </span>
              {p.email && (
                <span className="block truncate text-[13px] text-[#616061]">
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
        {q.trim().length >= 2 && people.length === 0 && (
          <p className="py-6 text-center text-[14px] text-[#616061]">
            No one found yet. Try another name.
          </p>
        )}
      </div>
    </Modal>
  );
}

// ---- Browse / create channels -------------------------------------------------------------------

export function BrowseChannels({
  onClose,
  isMobile,
}: {
  onClose: () => void;
  isMobile?: boolean;
}) {
  const { openChat, isStaff } = useWork();
  const qc = useQueryClient();
  const { data = [], isLoading } = useDirectory(true);
  const [q, setQ] = useState("");
  const [creating, setCreating] = useState(false);
  const list = data.filter((c) =>
    `${c.slug ?? ""} ${c.title} ${c.description ?? ""}`
      .toLowerCase()
      .includes(q.toLowerCase()),
  );
  if (creating) return <CreateChannel onClose={onClose} isMobile={isMobile} />;
  return (
    <Modal onClose={onClose} isMobile={isMobile} wide title="Channels">
      <div className="px-6 pb-6">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#616061]" />
            <input
              autoFocus={!isMobile}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search for channels"
              className="h-10 w-full rounded-lg border border-black/20 pl-9 pr-3 text-[15px] outline-none focus:border-[#00A86B]"
            />
          </div>
          {isStaff && (
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="h-10 rounded-lg border border-black/20 px-3 text-[14px] font-bold"
            >
              Create
            </button>
          )}
        </div>
        {isLoading && (
          <p className="py-6 text-center text-[14px] text-[#616061]">
            Loading channels…
          </p>
        )}
        <div className="mt-2 divide-y divide-black/10">
          {list.map((c) => (
            <div key={c.id} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1 text-[15px] font-bold">
                  <Hash className="h-4 w-4" />
                  {c.slug || c.title}
                </p>
                <p className="truncate text-[13px] text-[#616061]">
                  {c.joined && (
                    <span className="font-bold" style={{ color: C.green }}>
                      ✓ Joined ·{" "}
                    </span>
                  )}
                  {c.members} members
                  {c.description ? ` · ${c.description}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  try {
                    if (!c.joined) await joinChannel(c.id, true);
                    refreshAll(qc);
                    qc.invalidateQueries({ queryKey: keys.directory });
                    onClose();
                    openChat(c.id);
                  } catch (e) {
                    toast.error(friendlyError(e));
                  }
                }}
                className={cn(
                  "h-8 rounded-md px-3 text-[13px] font-bold",
                  c.joined ? "border border-black/20" : "text-white",
                )}
                style={c.joined ? undefined : { background: C.green }}
              >
                {c.joined ? "View" : "Join"}
              </button>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}

function CreateChannel({
  onClose,
  isMobile,
}: {
  onClose: () => void;
  isMobile?: boolean;
}) {
  const { openChat } = useWork();
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [audience, setAudience] = useState("everyone");
  const [staffOnly, setStaffOnly] = useState(false);
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9\-_ ]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 80);
  return (
    <Modal onClose={onClose} isMobile={isMobile} title="Create a channel">
      <div className="space-y-4 px-6 pb-6">
        <label className="block">
          <span className="text-[15px] font-bold">Name</span>
          <div className="mt-1 flex items-center rounded-lg border border-black/30 px-3 focus-within:border-[#00A86B]">
            <Hash className="h-4 w-4 text-[#616061]" />
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. plan-budget"
              className="h-10 flex-1 pl-1 text-[15px] outline-none"
            />
          </div>
        </label>
        <label className="block">
          <span className="text-[15px] font-bold">
            Description{" "}
            <span className="font-normal text-[#616061]">(optional)</span>
          </span>
          <input
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            className="mt-1 h-10 w-full rounded-lg border border-black/30 px-3 text-[15px] outline-none focus:border-[#00A86B]"
          />
        </label>
        <label className="block">
          <span className="text-[15px] font-bold">Who can join</span>
          <select
            value={audience}
            onChange={(e) => setAudience(e.target.value)}
            className="mt-1 h-10 w-full rounded-lg border border-black/30 bg-white px-3 text-[15px]"
          >
            <option value="everyone">Everyone</option>
            <option value="talents">Talents</option>
            <option value="students">Students</option>
            <option value="businesses">Businesses</option>
            <option value="staff">Team only</option>
            <option value="custom">Only people I add</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-[15px]">
          <input
            type="checkbox"
            checked={staffOnly}
            onChange={(e) => setStaffOnly(e.target.checked)}
            className="h-4 w-4 accent-[#00A86B]"
          />
          Only the team can post (announcements)
        </label>
        <button
          type="button"
          disabled={!slug}
          onClick={async () => {
            try {
              const id = await createChannel(
                slug,
                desc.trim(),
                audience,
                staffOnly,
              );
              refreshAll(qc);
              onClose();
              openChat(id);
            } catch (e) {
              toast.error(friendlyError(e));
            }
          }}
          className="h-10 w-full rounded-lg text-[15px] font-bold text-white disabled:opacity-50"
          style={{ background: C.green }}
        >
          Create
        </button>
      </div>
    </Modal>
  );
}
