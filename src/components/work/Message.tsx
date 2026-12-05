// One message, Slack style: avatar, bold name, time, body, files, reactions and thread summary.
import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { openProfile } from "./ProfileCard";
import { ImageViewer, type ViewerImage } from "./ImageViewer";
import { useQueryClient } from "@tanstack/react-query";
import {
  Bookmark,
  BookmarkCheck,
  Copy,
  Download,
  EyeOff,
  FileText,
  Flag,
  MessageSquareText,
  MoreVertical,
  Pencil,
  Pin,
  SmilePlus,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  deleteMessage,
  editMessage,
  fileUrl,
  friendlyError,
  pinMessage,
  react,
  refreshAll,
  reportMessage,
  saveMessage,
  setRead,
  keys,
  type Attachment,
  type Msg,
} from "./api";
import {
  Avatar,
  C,
  emojiFor,
  PICKER,
  QUICK_REACTIONS,
  Rich,
  shortAgo,
  time,
  useClock,
} from "./format";
import { useWork } from "./WorkApp";
import { workPath } from "./host";

type Props = {
  m: Msg;
  conv: string;
  compact: boolean;
  inThread?: boolean;
  highlight?: boolean;
  isMobile?: boolean;
};

export const MessageRow = memo(function MessageRow({
  m,
  conv,
  compact,
  inThread,
  highlight,
  isMobile,
}: Props) {
  const { userId, openThread, isStaff } = useWork();
  const qc = useQueryClient();
  const [hover, setHover] = useState(false);
  useClock(); // re-render times when the 12/24-hour preference changes
  const [picker, setPicker] = useState(false);
  const [menu, setMenu] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [editing, setEditing] = useState(false);
  const mine = !!m.author.user_id && m.author.user_id === userId;
  const refresh = () => refreshAll(qc, conv);

  const run = async (p: Promise<unknown>, ok?: string) => {
    try {
      await p;
      if (ok) toast.success(ok);
      refresh();
      qc.invalidateQueries({ queryKey: keys.saved });
    } catch (e) {
      toast.error(friendlyError(e));
    }
  };

  // Swipe left on a phone opens the message as a thread (Bill: replies go in the thread).
  const swipe = useSwipe({
    enabled: !!isMobile && !inThread && !m.pending,
    onLeft: () => openThread(conv, m.id),
    onLong: () => setSheet(true),
  });

  if (m.deleted) {
    return (
      <div
        className={cn(
          "flex gap-2 px-5 py-1 text-[14px] italic text-[#616061]",
          compact ? "pl-[68px]" : "",
        )}
      >
        {!compact && (
          <span className="h-9 w-9 shrink-0 rounded-lg bg-black/5" />
        )}
        This message was deleted.
      </div>
    );
  }

  const actions = {
    react: (e: string) => run(react(m.id, e)),
    save: () =>
      run(
        saveMessage(m.id, !m.saved),
        m.saved ? "Removed from Later" : "Saved for later",
      ),
    pin: () =>
      run(
        pinMessage(m.id, !m.pinned),
        m.pinned ? "Unpinned" : "Pinned to this conversation",
      ),
    unread: () => run(setRead(conv, false, m.id), "Marked unread"),
    copy: () => {
      const url = `${location.origin}${workPath()}?c=${conv}${m.thread_root ? `&t=${m.thread_root}` : ""}&m=${m.id}`;
      void navigator.clipboard
        ?.writeText(url)
        .then(() => toast.success("Link copied"));
    },
    copyText: () =>
      void navigator.clipboard
        ?.writeText(m.body)
        .then(() => toast.success("Text copied")),
    del: () => {
      if (confirm("Delete this message? This can't be undone."))
        void run(deleteMessage(m.id), "Message deleted");
    },
    report: () => {
      const reason = prompt("Why are you reporting this message?");
      if (reason?.trim())
        void run(
          reportMessage(m.id, reason.trim()),
          "Thanks. Our team will review it.",
        );
    },
  };

  return (
    <div
      id={`msg-${m.id}`}
      {...swipe.handlers}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => {
        setHover(false);
        setMenu(false);
      }}
      className={cn(
        "group relative flex gap-2 px-4 transition-colors sm:px-5",
        compact ? "py-0.5" : "pt-2 pb-1",
        m.saved && "bg-[#fef9ec]",
        m.pinned && !m.saved && "bg-[#f2fbf7]",
        highlight && "bg-[#fff7d6]",
        !isMobile && "hover:bg-[#f8f8f8]",
        m.pending && "opacity-60",
      )}
      style={swipe.style}
    >
      {swipe.reveal > 0 && (
        <span
          className="pointer-events-none absolute right-0 top-1/2 flex -translate-y-1/2 translate-x-full items-center pr-3 text-[#616061]"
          style={{ opacity: Math.min(1, swipe.reveal / 60) }}
        >
          <MessageSquareText className="h-5 w-5" />
        </span>
      )}

      <div className="w-9 shrink-0">
        {compact ? (
          <span className="invisible mt-[3px] block text-right text-[11px] leading-5 text-[#616061] group-hover:visible">
            {time(m.created_at).replace(/\s?[AP]M$/i, "")}
          </span>
        ) : (
          <button
            type="button"
            aria-label={`${m.author.name}'s profile`}
            onClick={(e) => {
              e.stopPropagation();
              openProfile(m.author);
            }}
          >
            <Avatar author={m.author} size={36} />
          </button>
        )}
      </div>

      <div className="min-w-0 flex-1">
        {(m.saved || m.pinned) && (
          <div className="-mb-0.5 flex items-center gap-1 text-[12px] font-semibold text-[#616061]">
            {m.saved ? (
              <Bookmark className="h-3 w-3 fill-current text-[#e8912d]" />
            ) : (
              <Pin className="h-3 w-3" style={{ color: C.green }} />
            )}
            {m.saved ? "Saved for later" : "Pinned"}
          </div>
        )}
        {!compact && (
          <div className="flex items-baseline gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openProfile(m.author);
              }}
              className="truncate text-left text-[15px] font-black text-[#1d1c1d] hover:underline"
            >
              {m.author.name}
            </button>
            {m.author.is_staff && m.author.user_id && (
              <span
                className="rounded px-1 text-[10px] font-bold uppercase tracking-wide"
                style={{ background: "#00A86B1f", color: C.greenDark }}
              >
                Team
              </span>
            )}
            <span
              className="text-[12px] text-[#616061] hover:underline"
              title={new Date(m.created_at).toLocaleString()}
            >
              {time(m.created_at)}
            </span>
          </div>
        )}

        {editing ? (
          <EditBox
            initial={m.body}
            onCancel={() => setEditing(false)}
            onSave={async (b) => {
              await run(editMessage(m.id, b));
              setEditing(false);
            }}
          />
        ) : (
          <>
            {!(m.attachments?.length && m.body && isAutoLabel(m.body)) && (
              <Rich text={m.body} />
            )}
            {m.edited_at && (
              <span className="text-[12px] text-[#616061]"> (edited)</span>
            )}
          </>
        )}

        {!!m.attachments?.length && <Files files={m.attachments} />}

        <Reactions
          m={m}
          onReact={actions.react}
          onPick={() => setPicker(true)}
        />

        {!inThread && (m.reply_count ?? 0) > 0 && (
          <button
            type="button"
            onClick={() => openThread(conv, m.id)}
            className="mt-1 flex w-full max-w-[600px] items-center gap-2 rounded-md border border-transparent p-1 text-left hover:border-black/10 hover:bg-white"
          >
            <span className="flex -space-x-1">
              {(m.reply_people ?? []).slice(0, 5).map((p, i) => (
                <Avatar key={i} author={p} size={24} rounded="rounded-md" />
              ))}
            </span>
            <span className="text-[13px] font-bold text-[#1264a3]">
              {m.reply_count} {m.reply_count === 1 ? "reply" : "replies"}
            </span>
            <span className="text-[13px] text-[#616061]">
              Last reply {shortAgo(m.last_reply_at)}
            </span>
          </button>
        )}
      </div>

      {/* Desktop hover toolbar */}
      {!isMobile && !m.pending && (hover || picker || menu) && !editing && (
        <div className="absolute -top-4 right-5 z-20 flex items-center rounded-lg border border-black/15 bg-white p-0.5 shadow-sm">
          {["✅", "👀", "🙌"].map((e) => (
            <ToolBtn
              key={e}
              label={`React ${e}`}
              onClick={() => actions.react(e)}
            >
              <span className="text-[16px] leading-none">{e}</span>
            </ToolBtn>
          ))}
          <ToolBtn
            label="Find another reaction"
            onClick={() => setPicker((v) => !v)}
          >
            <SmilePlus className="h-[18px] w-[18px]" />
          </ToolBtn>
          {!inThread && (
            <ToolBtn
              label="Reply in thread"
              onClick={() => openThread(conv, m.id)}
            >
              <MessageSquareText className="h-[18px] w-[18px]" />
            </ToolBtn>
          )}
          <ToolBtn
            label={m.saved ? "Remove from Later" : "Save for later"}
            onClick={actions.save}
          >
            {m.saved ? (
              <BookmarkCheck className="h-[18px] w-[18px] text-[#e8912d]" />
            ) : (
              <Bookmark className="h-[18px] w-[18px]" />
            )}
          </ToolBtn>
          <ToolBtn label="More actions" onClick={() => setMenu((v) => !v)}>
            <MoreVertical className="h-[18px] w-[18px]" />
          </ToolBtn>
          {picker && (
            <div className="absolute right-0 top-9">
              <EmojiPicker
                onPick={(e) => {
                  setPicker(false);
                  actions.react(e);
                }}
                onClose={() => setPicker(false)}
              />
            </div>
          )}
          {menu && (
            <div className="absolute right-0 top-9 w-60 overflow-hidden rounded-lg border border-black/15 bg-white py-1.5 text-[15px] shadow-xl">
              <MenuItem
                onClick={actions.unread}
                icon={<EyeOff className="h-4 w-4" />}
              >
                Mark unread
              </MenuItem>
              <MenuItem
                onClick={actions.copy}
                icon={<Copy className="h-4 w-4" />}
              >
                Copy link
              </MenuItem>
              <MenuItem
                onClick={actions.pin}
                icon={<Pin className="h-4 w-4" />}
              >
                {m.pinned
                  ? "Unpin from conversation"
                  : "Pin to this conversation"}
              </MenuItem>
              {mine && (
                <MenuItem
                  onClick={() => {
                    setMenu(false);
                    setEditing(true);
                  }}
                  icon={<Pencil className="h-4 w-4" />}
                >
                  Edit message
                </MenuItem>
              )}
              {(mine || isStaff) && (
                <MenuItem
                  danger
                  onClick={actions.del}
                  icon={<Trash2 className="h-4 w-4" />}
                >
                  Delete message…
                </MenuItem>
              )}
              {!mine && (
                <MenuItem
                  onClick={actions.report}
                  icon={<Flag className="h-4 w-4" />}
                >
                  Report message
                </MenuItem>
              )}
            </div>
          )}
        </div>
      )}

      {/* Phone: long-press sheet */}
      {sheet && (
        <Sheet onClose={() => setSheet(false)}>
          <div className="flex justify-around px-2 pb-3">
            {QUICK_REACTIONS.slice(0, 6).map((e) => (
              <button
                key={e}
                type="button"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-black/[0.05] text-[22px]"
                onClick={() => {
                  setSheet(false);
                  actions.react(e);
                }}
              >
                {e}
              </button>
            ))}
            <button
              type="button"
              aria-label="More reactions"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-black/[0.05]"
              onClick={() => {
                setSheet(false);
                setPicker(true);
              }}
            >
              <SmilePlus className="h-5 w-5" />
            </button>
          </div>
          {!inThread && (
            <SheetItem
              icon={<MessageSquareText />}
              onClick={() => {
                setSheet(false);
                openThread(conv, m.id);
              }}
            >
              Reply in thread
            </SheetItem>
          )}
          <SheetItem
            icon={<Bookmark />}
            onClick={() => {
              setSheet(false);
              actions.save();
            }}
          >
            {m.saved ? "Remove from Later" : "Save for later"}
          </SheetItem>
          <SheetItem
            icon={<EyeOff />}
            onClick={() => {
              setSheet(false);
              actions.unread();
            }}
          >
            Mark unread
          </SheetItem>
          <SheetItem
            icon={<Copy />}
            onClick={() => {
              setSheet(false);
              actions.copyText();
            }}
          >
            Copy text
          </SheetItem>
          <SheetItem
            icon={<Copy />}
            onClick={() => {
              setSheet(false);
              actions.copy();
            }}
          >
            Copy link
          </SheetItem>
          <SheetItem
            icon={<Pin />}
            onClick={() => {
              setSheet(false);
              actions.pin();
            }}
          >
            {m.pinned ? "Unpin" : "Pin to conversation"}
          </SheetItem>
          {mine && (
            <SheetItem
              icon={<Pencil />}
              onClick={() => {
                setSheet(false);
                setEditing(true);
              }}
            >
              Edit message
            </SheetItem>
          )}
          {(mine || isStaff) && (
            <SheetItem
              danger
              icon={<Trash2 />}
              onClick={() => {
                setSheet(false);
                actions.del();
              }}
            >
              Delete message
            </SheetItem>
          )}
          {!mine && (
            <SheetItem
              icon={<Flag />}
              onClick={() => {
                setSheet(false);
                actions.report();
              }}
            >
              Report message
            </SheetItem>
          )}
        </Sheet>
      )}
      {isMobile && picker && (
        <Sheet onClose={() => setPicker(false)}>
          <EmojiPicker
            flat
            onPick={(e) => {
              setPicker(false);
              actions.react(e);
            }}
            onClose={() => setPicker(false)}
          />
        </Sheet>
      )}
    </div>
  );
});

const isAutoLabel = (b: string) =>
  /^(📷|🎥|🎤|📎|\[Shared a file)/.test(b) ||
  /^(Photo|Video|Voice note|File)s?\b/.test(b);

function Reactions({
  m,
  onReact,
  onPick,
}: {
  m: Msg;
  onReact: (e: string) => void;
  onPick: () => void;
}) {
  const merged = new Map<string, { count: number; mine: boolean }>();
  for (const r of m.slack_reactions ?? []) {
    const e = emojiFor(r.name);
    const cur = merged.get(e) ?? { count: 0, mine: false };
    merged.set(e, { count: cur.count + r.count, mine: cur.mine });
  }
  for (const r of m.reactions ?? []) {
    const cur = merged.get(r.emoji) ?? { count: 0, mine: false };
    merged.set(r.emoji, {
      count: cur.count + r.count,
      mine: cur.mine || r.mine,
    });
  }
  if (merged.size === 0) return null;
  return (
    <div className="mt-1 flex flex-wrap items-center gap-1">
      {[...merged.entries()].map(([e, r]) => (
        <button
          key={e}
          type="button"
          onClick={() => onReact(e)}
          className={cn(
            "flex h-6 items-center gap-1 rounded-full border px-2 text-[12px] font-semibold",
            r.mine
              ? "border-[#00A86B] bg-[#00A86B]/10 text-[#007a4d]"
              : "border-transparent bg-black/[0.06] text-[#1d1c1d] hover:border-black/20 hover:bg-white",
          )}
        >
          <span className="text-[14px] leading-none">
            {e.startsWith(":") ? e : e}
          </span>
          {r.count}
        </button>
      ))}
      <button
        type="button"
        aria-label="Add reaction"
        onClick={onPick}
        className="flex h-6 w-8 items-center justify-center rounded-full bg-black/[0.06] text-[#616061] hover:bg-white hover:ring-1 hover:ring-black/20"
      >
        <SmilePlus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function Files({ files }: { files: Attachment[] }) {
  // Image links as they load, so the viewer can move between all the images of this message.
  const [urls, setUrls] = useState<Record<number, string>>({});
  const [view, setView] = useState<number | null>(null);
  const images: (ViewerImage & { i: number })[] = files.flatMap((f, i) =>
    urls[i] ? [{ url: urls[i]!, name: f.name, i }] : [],
  );
  return (
    <div className="mt-1.5 flex flex-wrap gap-2">
      {files.map((f, i) => (
        <FileCard
          key={i}
          f={f}
          onImage={(u) => setUrls((m) => (m[i] === u ? m : { ...m, [i]: u }))}
          onOpen={() => setView(i)}
        />
      ))}
      {view != null && images.length > 0 && (
        <ImageViewer
          images={images}
          start={Math.max(
            0,
            images.findIndex((x) => x.i === view),
          )}
          onClose={() => setView(null)}
        />
      )}
    </div>
  );
}

function FileCard({
  f,
  onImage,
  onOpen,
}: {
  f: Attachment;
  onImage?: (url: string) => void;
  onOpen?: () => void;
}) {
  const [url, setUrl] = useState<string | null>(
    f.path ? null : (f.url ?? null),
  );
  useEffect(() => {
    if (f.path) fileUrl(f.path).then(setUrl, () => setUrl(null));
  }, [f.path]);
  const kind = f.kind ?? (f.mime?.split("/")[0] || "file");
  const isImage = !!(f.path && url && kind === "image");
  useEffect(() => {
    if (isImage && url) onImage?.(url);
  }, [isImage, url, onImage]);
  if (isImage && url)
    return (
      <button
        type="button"
        onClick={onOpen}
        aria-label={`View ${f.name}`}
        className="block cursor-zoom-in overflow-hidden rounded-lg border border-black/10"
      >
        <img
          src={url}
          alt={f.name}
          className="max-h-[300px] max-w-[360px] object-contain"
        />
      </button>
    );
  if (f.path && url && kind === "video")
    return (
      <video
        src={url}
        controls
        className="max-h-[300px] max-w-[360px] rounded-lg border border-black/10"
      />
    );
  if (f.path && url && kind === "audio")
    return <audio src={url} controls className="max-w-[320px]" />;
  return (
    <a
      href={url ?? undefined}
      target="_blank"
      rel="noreferrer"
      className="flex w-[300px] max-w-full items-center gap-3 rounded-lg border border-black/15 bg-white p-2.5 hover:bg-[#f8f8f8]"
    >
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white"
        style={{ background: C.green }}
      >
        <FileText className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-bold">{f.name}</span>
        <span className="block text-[12px] text-[#616061]">
          {f.source === "slack" && !f.path
            ? "Shared on Slack"
            : [
                f.mime?.split("/")[1]?.toUpperCase(),
                f.size ? fmtSize(f.size) : null,
              ]
                .filter(Boolean)
                .join(" · ")}
        </span>
      </span>
      {url && <Download className="h-4 w-4 shrink-0 text-[#616061]" />}
    </a>
  );
}

const fmtSize = (n: number) =>
  n > 1e6
    ? `${(n / 1e6).toFixed(1)} MB`
    : `${Math.max(1, Math.round(n / 1e3))} KB`;

function EditBox({
  initial,
  onSave,
  onCancel,
}: {
  initial: string;
  onSave: (b: string) => Promise<void>;
  onCancel: () => void;
}) {
  const [v, setV] = useState(initial);
  return (
    <div className="mt-1 rounded-lg border border-black/30 bg-white p-2">
      <textarea
        autoFocus
        value={v}
        onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") onCancel();
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            if (v.trim()) void onSave(v.trim());
          }
        }}
        rows={Math.min(8, v.split("\n").length + 1)}
        className="w-full resize-none bg-transparent text-[15px] outline-none"
      />
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="h-8 rounded-md border border-black/20 px-3 text-[13px] font-bold"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => v.trim() && onSave(v.trim())}
          className="h-8 rounded-md px-3 text-[13px] font-bold text-white"
          style={{ background: C.green }}
        >
          Save
        </button>
      </div>
    </div>
  );
}

function ToolBtn({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className="flex h-8 w-8 items-center justify-center rounded-md text-[#616061] hover:bg-black/[0.06] hover:text-[#1d1c1d]"
    >
      {children}
    </button>
  );
}

export function MenuItem({
  onClick,
  icon,
  children,
  danger,
}: {
  onClick: () => void;
  icon?: ReactNode;
  children: ReactNode;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-3 px-4 py-1.5 text-left hover:text-white",
        danger ? "text-[#e01e5a] hover:bg-[#e01e5a]" : "hover:bg-[#00A86B]",
      )}
    >
      {icon}
      {children}
    </button>
  );
}

export function EmojiPicker({
  onPick,
  onClose,
  flat,
}: {
  onPick: (e: string) => void;
  onClose: () => void;
  flat?: boolean;
}) {
  const [q, setQ] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (flat) return;
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    setTimeout(() => document.addEventListener("mousedown", h), 0);
    return () => document.removeEventListener("mousedown", h);
  }, [onClose, flat]);
  const list = q
    ? PICKER.filter((p) => p.name.includes(q.toLowerCase().replace(/:/g, "")))
    : PICKER;
  return (
    <div
      ref={ref}
      className={cn(
        "flex flex-col bg-white",
        flat
          ? "h-[50vh]"
          : "h-[340px] w-[340px] rounded-xl border border-black/15 shadow-xl",
      )}
    >
      <div className="flex items-center gap-2 border-b border-black/10 p-2">
        <input
          autoFocus={!flat}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search all emoji"
          className="h-9 flex-1 rounded-md border border-black/20 px-3 text-[14px] outline-none focus:border-[#00A86B]"
        />
        {!flat && (
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="p-1 text-[#616061]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      <div className="grid flex-1 grid-cols-8 content-start gap-0.5 overflow-y-auto p-2">
        {list.map((p) => (
          <button
            key={p.name}
            type="button"
            title={`:${p.name}:`}
            onClick={() => onPick(p.emoji)}
            className="flex h-9 w-9 items-center justify-center rounded-md text-[22px] hover:bg-black/[0.06]"
          >
            {p.emoji}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Sheet({
  onClose,
  children,
  title,
}: {
  onClose: () => void;
  children: ReactNode;
  title?: string;
}) {
  return (
    <div
      className="fixed inset-0 z-[70] flex items-end bg-black/40"
      onClick={onClose}
    >
      <div
        className="max-h-[85vh] w-full overflow-y-auto rounded-t-2xl bg-white pb-[max(12px,env(safe-area-inset-bottom))] pt-2 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-black/20" />
        {title && <p className="px-5 pb-2 text-[17px] font-black">{title}</p>}
        {children}
      </div>
    </div>
  );
}

export function SheetItem({
  icon,
  onClick,
  children,
  danger,
  right,
}: {
  icon?: ReactNode;
  onClick: () => void;
  children: ReactNode;
  danger?: boolean;
  right?: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-4 px-5 py-3 text-left text-[16px] active:bg-black/5 [&_svg]:h-5 [&_svg]:w-5",
        danger ? "text-[#e01e5a]" : "text-[#1d1c1d]",
      )}
    >
      {icon && <span className="text-[#616061]">{icon}</span>}
      <span className="flex-1">{children}</span>
      {right}
    </button>
  );
}

/** Horizontal swipe + long-press on touch screens. */
export function useSwipe({
  enabled,
  onLeft,
  onRight,
  onLong,
  threshold = 70,
}: {
  enabled: boolean;
  onLeft?: () => void;
  onRight?: () => void;
  onLong?: () => void;
  threshold?: number;
}) {
  const start = useRef<{ x: number; y: number; t: number } | null>(null);
  const long = useRef<ReturnType<typeof setTimeout> | null>(null);
  const locked = useRef<"x" | "y" | null>(null);
  const [dx, setDx] = useState(0);
  const clear = () => {
    if (long.current) clearTimeout(long.current);
    long.current = null;
  };
  if (!enabled) return { handlers: {}, style: undefined, reveal: 0 };
  return {
    reveal: Math.max(0, onLeft ? -dx : dx),
    style: dx
      ? { transform: `translateX(${dx}px)`, transition: "none" }
      : { transition: "transform 180ms ease" },
    handlers: {
      onTouchStart: (e: React.TouchEvent) => {
        const t = e.touches[0]!;
        start.current = { x: t.clientX, y: t.clientY, t: Date.now() };
        locked.current = null;
        clear();
        if (onLong)
          long.current = setTimeout(() => {
            start.current = null;
            setDx(0);
            navigator.vibrate?.(10);
            onLong();
          }, 450);
      },
      onTouchMove: (e: React.TouchEvent) => {
        if (!start.current) return;
        const t = e.touches[0]!;
        const x = t.clientX - start.current.x;
        const y = t.clientY - start.current.y;
        if (Math.abs(x) > 8 || Math.abs(y) > 8) clear();
        if (!locked.current && (Math.abs(x) > 10 || Math.abs(y) > 10))
          locked.current = Math.abs(x) > Math.abs(y) ? "x" : "y";
        if (locked.current !== "x") return;
        if ((x < 0 && !onLeft) || (x > 0 && !onRight)) return setDx(0);
        setDx(Math.max(-140, Math.min(140, x)));
      },
      onTouchEnd: () => {
        clear();
        if (dx <= -threshold) onLeft?.();
        else if (dx >= threshold) onRight?.();
        start.current = null;
        setDx(0);
      },
      onTouchCancel: () => {
        clear();
        start.current = null;
        setDx(0);
      },
    },
  };
}
