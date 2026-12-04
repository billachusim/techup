import { useQueryClient } from "@tanstack/react-query";
import {
  BellOff,
  Bell,
  CheckCheck,
  Link2,
  LogOut,
  Mail,
  Star,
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
import { isChannel } from "./format";
import { workPath } from "./host";
import { toggleStar, useStarred } from "./starred";

export type ChatAction = {
  key: string;
  label: string;
  icon: React.ReactNode;
  danger?: boolean;
  run: () => unknown;
};

/** The press-and-hold (phone) / right-click (desktop) options for a chat in the sidebar, like Slack. */
export function useChatActions(userId: string) {
  const qc = useQueryClient();
  const starred = useStarred();
  const wrap = (p: Promise<unknown>, ok: string) =>
    p.then(
      () => {
        refreshAll(qc);
        toast(ok);
      },
      (e) => toast.error(friendlyError(e)),
    );

  return (r: SidebarRow): ChatAction[] => {
    const on = starred.includes(r.id);
    const list: ChatAction[] = [
      {
        key: "star",
        label: on ? "Remove from Starred" : "Move to Starred",
        icon: <Star className="h-5 w-5" />,
        run: () => {
          const now = toggleStar(r.id);
          toast(now ? "Moved to Starred" : "Removed from Starred");
        },
      },
      r.unread > 0
        ? {
            key: "read",
            label: "Mark as read",
            icon: <CheckCheck className="h-5 w-5" />,
            run: () => wrap(setRead(r.id, true), "Marked as read"),
          }
        : {
            key: "unread",
            label: "Mark as unread",
            icon: <Mail className="h-5 w-5" />,
            run: () => wrap(setRead(r.id, false), "Marked as unread"),
          },
    ];
    if (r.kind === "app") return list;
    list.push(
      {
        key: "mute",
        label: r.muted ? "Unmute" : "Mute",
        icon: r.muted ? (
          <Bell className="h-5 w-5" />
        ) : (
          <BellOff className="h-5 w-5" />
        ),
        run: () =>
          wrap(
            setMuted(r.id, userId, !r.muted),
            r.muted ? "Unmuted" : "Muted. You won't get alerts from here.",
          ),
      },
      {
        key: "link",
        label: "Copy link",
        icon: <Link2 className="h-5 w-5" />,
        run: () =>
          navigator.clipboard
            .writeText(`${location.origin}${workPath()}?c=${r.id}`)
            .then(
              () => toast("Link copied"),
              () => toast.error("Couldn't copy the link"),
            ),
      },
    );
    if (r.kind === "channel")
      list.push({
        key: "leave",
        label: "Leave channel",
        icon: <LogOut className="h-5 w-5" />,
        danger: true,
        run: () => {
          if (!confirm(`Leave #${r.name}?`)) return;
          return wrap(joinChannel(r.id, false), `You left #${r.name}`);
        },
      });
    return list.filter((a) => a.key !== "leave" || isChannel(r.kind));
  };
}
