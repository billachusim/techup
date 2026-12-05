// Message composer: Slack's formatting bar, @mentions, emoji, files and voice notes.
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  AtSign,
  Bold,
  Code,
  Italic,
  Link2,
  List,
  ListOrdered,
  Mic,
  Plus,
  Quote,
  SendHorizontal,
  Smile,
  SquareCode,
  Strikethrough,
  Type,
  X,
  Square,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  friendlyError,
  keys,
  refreshAll,
  sendMessage,
  uploadFile,
  useMembers,
  type Attachment,
  type Msg,
} from "./api";
import { Avatar, C } from "./format";
import { EmojiPicker, Sheet } from "./Message";
import { useWork } from "./WorkApp";

type Props = {
  conv: string;
  thread?: string | null;
  placeholder: string;
  canPost?: boolean;
  isMobile?: boolean;
  channelName?: string;
  compact?: boolean;
  onSent?: () => void;
};

// Drag files anywhere onto TF Work to attach them, like Slack. They go to the composer you used last
// (a thread's reply box once you click into it), else the main chat's. Without this, a dropped file made
// the browser open it and leave the app.
type DropTarget = { id: number; add: (f: File[]) => void; thread: boolean };
const dropTargets: DropTarget[] = [];
let lastUsed = 0;
let dropWired = false;
const wireDrop = () => {
  if (dropWired || typeof window === "undefined") return;
  dropWired = true;
  const hasFiles = (e: DragEvent) =>
    Array.from(e.dataTransfer?.types ?? []).includes("Files");
  window.addEventListener("dragover", (e) => {
    if (!hasFiles(e) || !dropTargets.length) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
  });
  window.addEventListener("drop", (e) => {
    if (!hasFiles(e) || !dropTargets.length) return;
    e.preventDefault();
    const files = Array.from(e.dataTransfer?.files ?? []);
    if (!files.length) return;
    const t =
      dropTargets.find((d) => d.id === lastUsed) ??
      dropTargets.find((d) => !d.thread) ??
      dropTargets[0];
    t.add(files);
  });
};
let nextDropId = 1;

const draftKey = (conv: string, thread?: string | null) =>
  `tfwork.draft.${conv}.${thread ?? ""}`;

export function Composer({
  conv,
  thread,
  placeholder,
  canPost = true,
  isMobile,
  channelName,
  compact,
  onSent,
}: Props) {
  const { userId, name, avatar } = useWork();
  const qc = useQueryClient();
  const ta = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [showFormat, setShowFormat] = useState(!isMobile);
  const [emoji, setEmoji] = useState(false);
  const [also, setAlso] = useState(false);
  const [mention, setMention] = useState<{ q: string; start: number } | null>(
    null,
  );
  const [picked, setPicked] = useState<Map<string, string>>(new Map());
  const [rec, setRec] = useState<{ r: MediaRecorder; started: number } | null>(
    null,
  );
  const [recTick, setRecTick] = useState(0);

  const dropId = useRef(0);
  useEffect(() => {
    wireDrop();
    const id = nextDropId++;
    dropId.current = id;
    const t: DropTarget = {
      id,
      thread: !!thread,
      add: (f) => {
        setFiles((cur) => [...cur, ...f]);
        ta.current?.focus();
      },
    };
    dropTargets.push(t);
    return () => {
      const i = dropTargets.indexOf(t);
      if (i >= 0) dropTargets.splice(i, 1);
      if (lastUsed === id) lastUsed = 0;
    };
  }, [thread]);

  // Drafts survive switching chats, like Slack.
  useEffect(() => {
    try {
      setText(localStorage.getItem(draftKey(conv, thread)) ?? "");
    } catch {
      setText("");
    }
    setFiles([]);
    setPicked(new Map());
  }, [conv, thread]);
  useEffect(() => {
    try {
      if (text) localStorage.setItem(draftKey(conv, thread), text);
      else localStorage.removeItem(draftKey(conv, thread));
    } catch {
      /* storage blocked */
    }
  }, [text, conv, thread]);

  useEffect(() => {
    const el = ta.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${Math.min(isMobile ? 140 : 280, el.scrollHeight)}px`;
  }, [text, isMobile]);

  useEffect(() => {
    if (!rec) return;
    const t = setInterval(() => setRecTick((x) => x + 1), 500);
    return () => clearInterval(t);
  }, [rec]);

  const { data: people = [] } = useMembers(conv, mention?.q ?? "", !!mention);
  const candidates = [
    ...(mention && "channel".startsWith(mention.q.toLowerCase())
      ? [
          {
            user_id: "channel",
            name: "channel",
            title: "Notify everyone in this channel",
            avatar: null,
            has_account: true,
            slack_user_id: null,
            role: "",
          },
        ]
      : []),
    ...people.filter((p) => p.has_account && p.user_id && p.user_id !== userId),
  ].slice(0, 8);
  const [sel, setSel] = useState(0);

  const onChange = (v: string) => {
    setText(v);
    const pos = ta.current?.selectionStart ?? v.length;
    const before = v.slice(0, pos);
    const m = before.match(/(^|\s)@([\w.-]{0,30})$/);
    setMention(m ? { q: m[2]!, start: pos - m[2]!.length - 1 } : null);
    setSel(0);
  };

  const insertMention = (p: { user_id: string | null; name: string }) => {
    if (!mention || !p.user_id) return;
    const pos = ta.current?.selectionStart ?? text.length;
    const label = p.name.replace(/\s+/g, " ").trim();
    const next = `${text.slice(0, mention.start)}@${label} ${text.slice(pos)}`;
    setText(next);
    if (p.user_id !== "channel")
      setPicked((m) => new Map(m).set(p.user_id!, label));
    setMention(null);
    requestAnimationFrame(() => {
      const c = mention.start + label.length + 2;
      ta.current?.focus();
      ta.current?.setSelectionRange(c, c);
    });
  };

  const wrap = (before: string, after = before, linePrefix = false) => {
    const el = ta.current;
    if (!el) return;
    const s = el.selectionStart;
    const e = el.selectionEnd;
    const sel = text.slice(s, e);
    let next: string;
    let caret: number;
    if (linePrefix) {
      const lines = (sel || "")
        .split("\n")
        .map((l, i) => (before === "1. " ? `${i + 1}. ` : before) + l);
      next = text.slice(0, s) + lines.join("\n") + text.slice(e);
      caret = s + lines.join("\n").length;
    } else {
      next = text.slice(0, s) + before + sel + after + text.slice(e);
      caret = sel
        ? s + before.length + sel.length + after.length
        : s + before.length;
    }
    setText(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(caret, caret);
    });
  };

  const addLink = () => {
    const url = prompt("Link address (https://…)");
    if (!url) return;
    const el = ta.current;
    const s = el?.selectionStart ?? text.length;
    const e = el?.selectionEnd ?? text.length;
    const label = text.slice(s, e);
    setText(
      text.slice(0, s) + (label ? `${label} (${url})` : url) + text.slice(e),
    );
  };

  const send = async (extraFiles: File[] = []) => {
    const body = text.trim();
    const all = [...files, ...extraFiles];
    if ((!body && all.length === 0) || busy || !canPost) return;
    setBusy(true);
    const mentions = [...picked.entries()]
      .filter(([, label]) => body.includes(`@${label}`))
      .map(([id]) => id);
    const mentionAll = /(^|\s)@(channel|everyone|here)\b/.test(body);
    // Show it straight away; the live feed replaces it with the saved message.
    const temp: Msg = {
      id: `pending-${Date.now()}`,
      author: {
        user_id: userId,
        slack_user_id: null,
        name,
        avatar,
        is_staff: false,
      },
      body: body || all.map((f) => f.name).join(", "),
      created_at: new Date().toISOString(),
      edited_at: null,
      deleted: false,
      source: "work",
      attachments: null,
      pinned: false,
      reactions: [],
      slack_reactions: [],
      thread_root: thread ?? null,
      reply_count: 0,
      last_reply_at: null,
      reply_people: [],
      also_in_channel: also,
      mentions,
      saved: false,
      pending: true,
    };
    const key = keys.messages(conv, thread);
    qc.setQueryData<Msg[]>(key, (old) => [...(old ?? []), temp]);
    setText("");
    setFiles([]);
    setMention(null);
    try {
      const uploaded: Attachment[] = [];
      for (const f of all) uploaded.push(await uploadFile(conv, f));
      await sendMessage({
        conv,
        body: body || (uploaded.length ? labelFor(uploaded) : ""),
        thread,
        alsoInChannel: also,
        mentions,
        mentionAll,
        attachments: uploaded,
      });
      setPicked(new Map());
      setAlso(false);
      onSent?.();
    } catch (e) {
      setText(body);
      setFiles(all.filter((f) => !extraFiles.includes(f)));
      toast.error(friendlyError(e));
    } finally {
      qc.setQueryData<Msg[]>(key, (old) =>
        (old ?? []).filter((m) => m.id !== temp.id),
      );
      refreshAll(qc, conv);
      setBusy(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "audio/mp4";
      const r = new MediaRecorder(stream, { mimeType: mime });
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const cancelled = (r as MediaRecorder & { cancelled?: boolean })
          .cancelled;
        if (cancelled || chunks.length === 0) return;
        const blob = new Blob(chunks, { type: mime });
        const file = new File(
          [blob],
          `Voice note ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.${mime === "audio/webm" ? "webm" : "m4a"}`,
          { type: mime },
        );
        void send([file]);
      };
      r.start();
      setRec({ r, started: Date.now() });
    } catch {
      toast.error("Allow the microphone to record a voice note.");
    }
  };
  const stopRecording = (cancel: boolean) => {
    if (!rec) return;
    (rec.r as MediaRecorder & { cancelled?: boolean }).cancelled = cancel;
    rec.r.stop();
    setRec(null);
  };

  if (!canPost) {
    return (
      <div
        className={cn(
          "px-4 pb-4",
          isMobile && "pb-[max(16px,env(safe-area-inset-bottom))]",
        )}
      >
        <div className="rounded-lg border border-black/10 bg-[#f8f8f8] px-4 py-3 text-center text-[14px] text-[#616061]">
          Only the Tech Faculty team can post in this channel.
        </div>
      </div>
    );
  }

  const hasContent = !!text.trim() || files.length > 0;
  const secs = rec
    ? Math.floor((Date.now() - rec.started) / 1000) + recTick * 0
    : 0;

  return (
    <div
      className={cn(
        "relative",
        compact ? "px-0 pb-0" : "px-4 pb-4 sm:px-5 sm:pb-5",
        isMobile && !compact && "pb-[max(10px,env(safe-area-inset-bottom))]",
      )}
    >
      {mention && candidates.length > 0 && (
        <div className="absolute bottom-full left-4 right-4 z-30 mb-1 max-h-72 overflow-y-auto rounded-lg border border-black/15 bg-white py-1 shadow-xl sm:left-5 sm:right-auto sm:w-96">
          {candidates.map((p, i) => (
            <button
              key={p.user_id}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                insertMention(p);
              }}
              className={cn(
                "flex w-full items-center gap-2.5 px-3 py-1.5 text-left",
                i === sel ? "bg-[#00A86B] text-white" : "",
              )}
            >
              {p.user_id === "channel" ? (
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-black/10 text-[13px] font-bold">
                  @
                </span>
              ) : (
                <Avatar
                  name={p.name}
                  src={p.avatar}
                  size={24}
                  rounded="rounded-md"
                />
              )}
              <span className="truncate text-[15px] font-bold">{p.name}</span>
              {p.title && (
                <span
                  className={cn(
                    "truncate text-[13px]",
                    i === sel ? "text-white/80" : "text-[#616061]",
                  )}
                >
                  {p.title}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      <div
        className={cn(
          "rounded-lg border bg-white transition-shadow",
          isMobile
            ? "border-black/15 rounded-[22px]"
            : "border-black/30 focus-within:border-black/50 focus-within:shadow-[0_0_0_1px_rgba(0,0,0,0.2)]",
        )}
      >
        {showFormat && !isMobile && (
          <div className="flex items-center gap-0.5 rounded-t-lg bg-[#f8f8f8] px-1.5 py-1 text-[#616061]">
            <Fmt label="Bold" onClick={() => wrap("*")}>
              <Bold />
            </Fmt>
            <Fmt label="Italic" onClick={() => wrap("_")}>
              <Italic />
            </Fmt>
            <Fmt label="Strikethrough" onClick={() => wrap("~")}>
              <Strikethrough />
            </Fmt>
            <Sep />
            <Fmt label="Link" onClick={addLink}>
              <Link2 />
            </Fmt>
            <Sep />
            <Fmt label="Ordered list" onClick={() => wrap("1. ", "", true)}>
              <ListOrdered />
            </Fmt>
            <Fmt label="Bulleted list" onClick={() => wrap("• ", "", true)}>
              <List />
            </Fmt>
            <Sep />
            <Fmt label="Blockquote" onClick={() => wrap("> ", "", true)}>
              <Quote />
            </Fmt>
            <Fmt label="Code" onClick={() => wrap("`")}>
              <Code />
            </Fmt>
            <Fmt label="Code block" onClick={() => wrap("```\n", "\n```")}>
              <SquareCode />
            </Fmt>
          </div>
        )}

        {files.length > 0 && (
          <div className="flex flex-wrap gap-2 px-3 pt-3">
            {files.map((f, i) => (
              <span
                key={i}
                className="relative flex max-w-[220px] items-center gap-2 rounded-lg border border-black/15 bg-white py-1.5 pl-2 pr-7 text-[13px] font-semibold"
              >
                {f.type.startsWith("image/") ? (
                  <img
                    src={URL.createObjectURL(f)}
                    alt=""
                    className="h-9 w-9 rounded object-cover"
                  />
                ) : (
                  <span
                    className="flex h-9 w-9 items-center justify-center rounded text-white"
                    style={{ background: C.green }}
                  >
                    📎
                  </span>
                )}
                <span className="truncate">{f.name}</span>
                <button
                  type="button"
                  aria-label="Remove file"
                  onClick={() => setFiles(files.filter((_, j) => j !== i))}
                  className="absolute right-1.5 top-1.5 rounded-full bg-black/70 p-0.5 text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        {rec ? (
          <div className="flex items-center gap-3 px-3 py-3">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#e01e5a]" />
            <span className="flex-1 text-[15px] font-semibold">
              Recording {Math.floor(secs / 60)}:
              {String(secs % 60).padStart(2, "0")}
            </span>
            <button
              type="button"
              onClick={() => stopRecording(true)}
              className="text-[14px] font-semibold text-[#616061]"
            >
              Cancel
            </button>
            <button
              type="button"
              aria-label="Send voice note"
              onClick={() => stopRecording(false)}
              className="flex h-9 w-9 items-center justify-center rounded-full text-white"
              style={{ background: C.green }}
            >
              <Square className="h-4 w-4 fill-current" />
            </button>
          </div>
        ) : (
          <div
            className={cn(
              "flex items-end gap-1",
              isMobile ? "px-1.5 py-1" : "flex-col items-stretch",
            )}
          >
            {isMobile && (
              <IconBtn
                label="Add files"
                onClick={() => fileInput.current?.click()}
                className="mb-0.5 bg-black/[0.06]"
              >
                <Plus className="h-5 w-5" />
              </IconBtn>
            )}
            <textarea
              ref={ta}
              value={text}
              rows={1}
              onChange={(e) => onChange(e.target.value)}
              onFocus={() => {
                lastUsed = dropId.current;
              }}
              onPaste={(e) => {
                const pasted = [...e.clipboardData.files];
                if (pasted.length) {
                  e.preventDefault();
                  setFiles((f) => [...f, ...pasted]);
                }
              }}
              onKeyDown={(e) => {
                if (mention && candidates.length) {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setSel((s) => (s + 1) % candidates.length);
                    return;
                  }
                  if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setSel(
                      (s) => (s - 1 + candidates.length) % candidates.length,
                    );
                    return;
                  }
                  if (e.key === "Enter" || e.key === "Tab") {
                    e.preventDefault();
                    insertMention(candidates[sel]!);
                    return;
                  }
                  if (e.key === "Escape") {
                    setMention(null);
                    return;
                  }
                }
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !isMobile &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  void send();
                }
                if ((e.metaKey || e.ctrlKey) && e.key === "b") {
                  e.preventDefault();
                  wrap("*");
                }
                if ((e.metaKey || e.ctrlKey) && e.key === "i") {
                  e.preventDefault();
                  wrap("_");
                }
              }}
              placeholder={placeholder}
              className={cn(
                "max-h-[280px] min-h-[22px] w-full resize-none bg-transparent text-[15px] leading-[22px] outline-none placeholder:text-[#868686]",
                isMobile ? "flex-1 px-2 py-2" : "px-3 pt-2.5 pb-1",
              )}
            />
            {isMobile ? (
              hasContent ? (
                <IconBtn
                  label="Send"
                  onClick={() => void send()}
                  className="mb-0.5 text-white"
                  style={{ background: C.green }}
                >
                  <SendHorizontal className="h-[18px] w-[18px]" />
                </IconBtn>
              ) : (
                <IconBtn
                  label="Record a voice note"
                  onClick={startRecording}
                  className="mb-0.5"
                >
                  <Mic className="h-5 w-5" />
                </IconBtn>
              )
            ) : (
              <div className="flex items-center gap-0.5 px-1.5 pb-1.5 text-[#616061]">
                <IconBtn
                  label="Attach files"
                  onClick={() => fileInput.current?.click()}
                  className="bg-black/[0.06]"
                >
                  <Plus className="h-[18px] w-[18px]" />
                </IconBtn>
                <IconBtn
                  label={showFormat ? "Hide formatting" : "Show formatting"}
                  onClick={() => setShowFormat((v) => !v)}
                >
                  <Type className="h-[18px] w-[18px]" />
                </IconBtn>
                <span className="relative">
                  <IconBtn label="Emoji" onClick={() => setEmoji((v) => !v)}>
                    <Smile className="h-[18px] w-[18px]" />
                  </IconBtn>
                  {emoji && (
                    <div className="absolute bottom-10 left-0 z-30">
                      <EmojiPicker
                        onPick={(e) => {
                          setEmoji(false);
                          setText((t) => t + e);
                          ta.current?.focus();
                        }}
                        onClose={() => setEmoji(false)}
                      />
                    </div>
                  )}
                </span>
                <IconBtn
                  label="Mention someone"
                  onClick={() => {
                    const t = text + (text && !/\s$/.test(text) ? " @" : "@");
                    onChange(t);
                    ta.current?.focus();
                  }}
                >
                  <AtSign className="h-[18px] w-[18px]" />
                </IconBtn>
                <IconBtn label="Record a voice note" onClick={startRecording}>
                  <Mic className="h-[18px] w-[18px]" />
                </IconBtn>
                <span className="flex-1" />
                <button
                  type="button"
                  aria-label="Send now"
                  disabled={!hasContent || busy}
                  onClick={() => void send()}
                  className={cn(
                    "flex h-8 items-center gap-1 rounded-md px-2.5",
                    hasContent ? "text-white" : "text-[#b4b4b4]",
                  )}
                  style={hasContent ? { background: C.green } : undefined}
                >
                  <SendHorizontal className="h-[18px] w-[18px]" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {thread && (
        <label className="mt-2 flex items-center gap-2 text-[13px] text-[#616061]">
          <input
            type="checkbox"
            checked={also}
            onChange={(e) => setAlso(e.target.checked)}
            className="h-4 w-4 accent-[#00A86B]"
          />
          Also send to {channelName ? `#${channelName}` : "the conversation"}
        </label>
      )}

      <input
        ref={fileInput}
        type="file"
        multiple
        hidden
        onChange={(e) => {
          setFiles((f) => [...f, ...Array.from(e.target.files ?? [])]);
          e.target.value = "";
        }}
      />
      {isMobile && emoji && (
        <Sheet onClose={() => setEmoji(false)}>
          <EmojiPicker
            flat
            onPick={(e) => {
              setEmoji(false);
              setText((t) => t + e);
            }}
            onClose={() => setEmoji(false)}
          />
        </Sheet>
      )}
    </div>
  );
}

const labelFor = (a: Attachment[]) => {
  const k = a[0]?.kind;
  const n = a.length;
  if (k === "image") return n > 1 ? `📷 ${n} photos` : "📷 Photo";
  if (k === "video") return n > 1 ? `🎥 ${n} videos` : "🎥 Video";
  if (k === "audio") return "🎤 Voice note";
  return n > 1 ? `📎 ${n} files` : `📎 ${a[0]?.name ?? "File"}`;
};

function Fmt({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className="flex h-7 w-7 items-center justify-center rounded hover:bg-black/[0.07] hover:text-[#1d1c1d] [&_svg]:h-4 [&_svg]:w-4"
    >
      {children}
    </button>
  );
}
const Sep = () => <span className="mx-1 h-5 w-px bg-black/15" />;

function IconBtn({
  label,
  onClick,
  children,
  className,
  style,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      style={style}
      className={cn(
        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full hover:bg-black/[0.08] sm:rounded-md",
        className,
      )}
    >
      {children}
    </button>
  );
}
