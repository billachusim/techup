// A person's profile, like Slack's: click a name or photo in a message. Shows the name everyone sees in
// TF Work (their Slack display name), then their full name, title and email as Slack shows them (website-only
// emails for staff). On your own card you can change the name others see (Bill, 5 Dec 2026).
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { MessageSquare, X } from "lucide-react";
import { refreshAll, setWorkName, startDirect, useWorkProfile } from "./api";
import { Avatar, C } from "./format";
import { useWork } from "./WorkApp";

type Who = { user_id?: string | null; slack_user_id?: string | null };
const EVENT = "tfw-open-profile";

/** Opens the profile card for a message author or person. */
export const openProfile = (who: Who) =>
  window.dispatchEvent(new CustomEvent<Who>(EVENT, { detail: who }));

export function ProfileCard() {
  const [who, setWho] = useState<Who | null>(null);
  useEffect(() => {
    const on = (e: Event) => setWho((e as CustomEvent<Who>).detail);
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  if (!who) return null;
  return <Card who={who} onClose={() => setWho(null)} />;
}

function Card({ who, onClose }: { who: Who; onClose: () => void }) {
  const { userId, openChat } = useWork();
  const qc = useQueryClient();
  const { data: p, isLoading } = useWorkProfile(who);
  const me = !!p?.user_id && p.user_id === userId;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const message = async () => {
    if (!p?.user_id) return;
    setBusy(true);
    try {
      const id = p.dm_id ?? (await startDirect(p.user_id));
      if (id) openChat(id);
      onClose();
    } finally {
      setBusy(false);
    }
  };
  const save = async () => {
    setBusy(true);
    setErr(null);
    try {
      await setWorkName(draft);
      setEditing(false);
      refreshAll(qc);
      qc.invalidateQueries({ queryKey: ["work", "profile"] });
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-black/40 sm:items-center"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-sm rounded-t-2xl bg-white p-6 pb-[max(24px,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-md text-[#616061] hover:bg-black/5"
        >
          <X className="h-5 w-5" />
        </button>
        {isLoading || !p ? (
          <p className="py-8 text-center text-[15px] text-[#616061]">
            {isLoading ? "Loading…" : "Profile not found"}
          </p>
        ) : (
          <>
            <Avatar
              name={p.name}
              src={p.avatar}
              size={96}
              rounded="rounded-xl"
            />
            {editing ? (
              <div className="mt-4">
                <label className="text-[13px] font-bold" htmlFor="tfw-name">
                  Display name
                </label>
                <input
                  id="tfw-name"
                  autoFocus
                  value={draft}
                  maxLength={40}
                  onChange={(e) => setDraft(e.target.value)}
                  className="mt-1 h-11 w-full rounded-lg border border-black/20 px-3 text-[16px] outline-none focus:border-[#00A86B]"
                />
                <p className="mt-1 text-[12px] text-[#616061]">
                  This is the name everyone sees. Leave it empty to use your
                  Slack name.
                </p>
                {err && (
                  <p className="mt-1 text-[13px] text-[#e01e5a]">{err}</p>
                )}
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="h-10 flex-1 rounded-lg border border-black/15 text-[14px] font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={save}
                    className="h-10 flex-1 rounded-lg text-[14px] font-bold text-white disabled:opacity-50"
                    style={{ background: C.green }}
                  >
                    Save
                  </button>
                </div>
              </div>
            ) : (
              <>
                <h2 className="mt-4 text-[22px] font-black leading-tight">
                  {p.name}
                </h2>
                {p.full_name && p.full_name !== p.name && (
                  <p className="text-[15px] text-[#1d1c1d]">{p.full_name}</p>
                )}
                {p.title && (
                  <p className="text-[14px] text-[#616061]">{p.title}</p>
                )}
                {p.is_staff && (
                  <span
                    className="mt-1 inline-block rounded px-1.5 text-[11px] font-bold uppercase tracking-wide"
                    style={{ background: "#00A86B1f", color: C.greenDark }}
                  >
                    Team
                  </span>
                )}
                {p.email && (
                  <p className="mt-3 text-[14px]">
                    <span className="text-[#616061]">Email </span>
                    <a
                      className="text-[#1264a3] hover:underline"
                      href={`mailto:${p.email}`}
                    >
                      {p.email}
                    </a>
                  </p>
                )}
                {!p.on_work && (
                  <p className="mt-3 text-[13px] text-[#616061]">
                    On Slack only. They haven't opened Tech Faculty Work yet.
                  </p>
                )}
                <div className="mt-5 flex gap-2">
                  {me ? (
                    <button
                      type="button"
                      onClick={() => {
                        setDraft(p.name);
                        setEditing(true);
                      }}
                      className="h-10 flex-1 rounded-lg border border-black/15 text-[14px] font-bold"
                    >
                      Edit display name
                    </button>
                  ) : (
                    p.user_id && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={message}
                        className="flex h-10 flex-1 items-center justify-center gap-2 rounded-lg text-[14px] font-bold text-white disabled:opacity-50"
                        style={{ background: C.green }}
                      >
                        <MessageSquare className="h-4 w-4" /> Message
                      </button>
                    )
                  )}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
