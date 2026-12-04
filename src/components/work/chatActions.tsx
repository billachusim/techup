import { useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  BellOff,
  CheckCheck,
  Copy,
  FolderInput,
  FolderMinus,
  LogOut,
  MailPlus,
  Plus,
  Star,
  StarOff,
} from "lucide-react";
import { toast } from "sonner";
import {
  friendlyError,
  joinChannel,
  refreshAll,
  setMuted,
  setRead,
  type SidebarRow,
} from "./api";
import { workPath } from "./host";
import {
  moveToSection,
  removeFromSections,
  toggleStar,
  useSections,
  useStarred,
} from "./starred";

export type ChatAction = {
  key: string;
  label: string;
  icon: React.ReactNode;
  danger?: boolean;
  /** A submenu (like Slack's "Copy…"). */
  children?: ChatAction[];
  run?: () => unknown;
};

/**
 * The press-and-hold (phone) / right-click (desktop) options for a chat, grouped like Slack:
 * read + mute | starred + sections | copy + leave.
 */
export function useChatActions(userId: string) {
  const qc = useQueryClient();
  const starred = useStarred();
  const sections = useSections();
  const wrap = (p: Promise<unknown>, ok: string) =>
    p.then(
      () => {
        refreshAll(qc);
        toast(ok);
      },
      (e) => toast.error(friendlyError(e)),
    );

  return (r: SidebarRow): ChatAction[][] => {
    const noun =
      r.kind === "channel" || r.kind === "project" ? "Channel" : "Conversation";
    const isStarred = starred.includes(r.id);
    const inSection = sections.find((s) => s.ids.includes(r.id));

    const first: ChatAction[] = [
      r.unread > 0
        ? {
            key: "read",
            label: "Mark as Read",
            icon: <CheckCheck />,
            run: () => wrap(setRead(r.id, true), "Marked as read"),
          }
        : {
            key: "unread",
            label: "Mark Unread",
            icon: <MailPlus />,
            run: () => wrap(setRead(r.id, false), "Marked as unread"),
          },
    ];
    if (r.kind !== "app")
      first.push({
        key: "mute",
        label: r.muted ? `Unmute ${noun}` : `Mute ${noun}`,
        icon: r.muted ? <Bell /> : <BellOff />,
        run: () =>
          wrap(
            setMuted(r.id, userId, !r.muted),
            r.muted ? "Unmuted" : "Muted. You won't get alerts from here.",
          ),
      });

    const second: ChatAction[] = [
      {
        key: "star",
        label: isStarred ? "Remove from Starred" : "Move to Starred",
        icon: isStarred ? <StarOff /> : <Star />,
        run: () =>
          toast(toggleStar(r.id) ? "Moved to Starred" : "Removed from Starred"),
      },
      ...sections
        .filter((s) => s.id !== inSection?.id)
        .map((s) => ({
          key: `sec-${s.id}`,
          label: `Move to ${s.name}`,
          icon: <FolderInput />,
          run: () => {
            moveToSection(r.id, s.name);
            toast(`Moved to ${s.name}`);
          },
        })),
      {
        key: "newsec",
        label: "Move to New Section",
        icon: <Plus />,
        run: () => {
          const name = prompt("Name the new section");
          if (!name?.trim()) return;
          moveToSection(r.id, name);
          toast(`Moved to ${name.trim()}`);
        },
      },
    ];
    if (inSection)
      second.push({
        key: "unsec",
        label: `Remove from ${inSection.name}`,
        icon: <FolderMinus />,
        run: () => {
          removeFromSections(r.id);
          toast(`Removed from ${inSection.name}`);
        },
      });

    const copy = (text: string, what: string) =>
      navigator.clipboard.writeText(text).then(
        () => toast(`${what} copied`),
        () => toast.error(`Couldn't copy the ${what.toLowerCase()}`),
      );
    const third: ChatAction[] = [
      {
        key: "copy",
        label: "Copy…",
        icon: <Copy />,
        children: [
          {
            key: "copylink",
            label: "Copy Link",
            icon: <Copy />,
            run: () =>
              copy(`${location.origin}${workPath()}?c=${r.id}`, "Link"),
          },
          {
            key: "copyname",
            label: noun === "Channel" ? "Copy Channel Name" : "Copy Name",
            icon: <Copy />,
            run: () => copy(noun === "Channel" ? `#${r.name}` : r.name, "Name"),
          },
        ],
      },
    ];
    if (r.kind === "channel")
      third.push({
        key: "leave",
        label: "Leave Channel",
        icon: <LogOut />,
        danger: true,
        run: () => {
          if (!confirm(`Leave #${r.name}?`)) return;
          return wrap(joinChannel(r.id, false), `You left #${r.name}`);
        },
      });

    return [first, second, third];
  };
}
