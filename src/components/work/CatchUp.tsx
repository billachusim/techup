// Catch Up: one card per unread chat. Swipe right or tap "Mark as Read"; swipe left or tap "Keep Unread".
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronRight, PartyPopper, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  friendlyError,
  refreshAll,
  setRead,
  useCatchUp,
  type CatchUpCard,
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
import { useWork } from "./WorkApp";

export function CatchUp({
  onClose,
  isMobile,
}: {
  onClose: () => void;
  isMobile?: boolean;
}) {
  const qc = useQueryClient();
  const { data, isLoading } = useCatchUp();
  // Freeze the deck when it opens, so cards don't reshuffle as the live feed refreshes.
  const [deck, setDeck] = useState<CatchUpCard[] | null>(null);
  const [i, setI] = useState(0);
  const [fly, setFly] = useState<"left" | "right" | null>(null);
  useEffect(() => {
    if (data && deck === null) setDeck(data);
  }, [data, deck]);

  const card = deck?.[i];
  const left = deck ? deck.length - i : 0;

  const decide = async (read: boolean) => {
    if (!card || fly) return;
    setFly(read ? "right" : "left");
    try {
      if (read) await setRead(card.conversation_id, true);
    } catch (e) {
      toast.error(friendlyError(e));
    }
    setTimeout(() => {
      setFly(null);
      setI((x) => x + 1);
      refreshAll(qc);
    }, 220);
  };

  return (
    <div
      className={cn(
        "flex h-full flex-col",
        isMobile ? "fixed inset-0 z-50" : "flex-1",
      )}
      style={{ background: "#f4f4f2" }}
    >
      <div
        className={cn(
          "flex shrink-0 items-center px-3",
          isMobile
            ? "pb-2 pt-[max(10px,env(safe-area-inset-top))]"
            : "h-[49px] border-b border-black/10 bg-white",
        )}
      >
        <button
          type="button"
          aria-label="Close Catch Up"
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-black/[0.06]"
        >
          <X className="h-6 w-6" />
        </button>
        <p className="flex-1 text-center text-[17px] font-black">
          {deck && left > 0 ? `${left} Left` : "Catch Up"}
        </p>
        <span className="w-10" />
      </div>

      <div className="relative flex min-h-0 flex-1 items-stretch justify-center px-3 pb-3 sm:px-6 sm:py-5">
        {(isLoading || !deck) && (
          <div className="m-auto h-8 w-8 animate-spin rounded-full border-4 border-black/10 border-t-[#00A86B]" />
        )}
        {deck && !card && (
          <div className="m-auto flex flex-col items-center text-center">
            <span
              className="flex h-20 w-20 items-center justify-center rounded-full text-white"
              style={{ background: C.green }}
            >
              <PartyPopper className="h-10 w-10" />
            </span>
            <p className="mt-4 text-[22px] font-black">You're all caught up</p>
            <p className="mt-1 text-[15px] text-[#616061]">
              Nice work. New messages will show up here.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 h-11 rounded-full px-6 text-[15px] font-bold text-white"
              style={{ background: C.ink }}
            >
              Done
            </button>
          </div>
        )}
        {/* Peek of the next card behind */}
        {deck?.[i + 1] && (
          <div className="absolute inset-x-6 bottom-1 top-3 rounded-[22px] bg-white/70 shadow-sm sm:inset-x-10" />
        )}
        {card && (
          <Card
            key={card.conversation_id}
            card={card}
            fly={fly}
            onDecide={decide}
            isMobile={isMobile}
          />
        )}
      </div>

      {card && (
        <div className="flex shrink-0 gap-3 px-4 pb-[max(14px,env(safe-area-inset-bottom))] pt-1 sm:mx-auto sm:w-[560px] sm:pb-6">
          <button
            type="button"
            onClick={() => decide(false)}
            className="h-12 flex-1 rounded-full text-[16px] font-bold text-white"
            style={{ background: C.ink }}
          >
            Keep Unread
          </button>
          <button
            type="button"
            onClick={() => decide(true)}
            className="h-12 flex-1 rounded-full text-[16px] font-bold text-white"
            style={{ background: C.green }}
          >
            Mark as Read
          </button>
        </div>
      )}
    </div>
  );
}

function Card({
  card,
  fly,
  onDecide,
  isMobile,
}: {
  card: CatchUpCard;
  fly: "left" | "right" | null;
  onDecide: (read: boolean) => void;
  isMobile?: boolean;
}) {
  const { openChat } = useWork();
  const [dx, setDx] = useState(0);
  const start = useRef<{ x: number; y: number } | null>(null);
  const axis = useRef<"x" | "y" | null>(null);
  const msgs = [...card.messages].sort((a, b) =>
    a.created_at.localeCompare(b.created_at),
  );
  const channel = isChannel(card.kind);
  const tx = fly === "left" ? -700 : fly === "right" ? 700 : dx;

  return (
    <div
      className="relative z-10 flex w-full max-w-[560px] flex-col overflow-hidden rounded-[22px] bg-white shadow-[0_6px_24px_rgba(0,0,0,0.10)]"
      style={{
        transform: `translateX(${tx}px) rotate(${tx / 40}deg)`,
        transition: start.current ? "none" : "transform 220ms ease",
      }}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest("textarea,button,input,a"))
          return;
        start.current = { x: e.clientX, y: e.clientY };
        axis.current = null;
      }}
      onPointerMove={(e) => {
        if (!start.current) return;
        const x = e.clientX - start.current.x;
        const y = e.clientY - start.current.y;
        if (!axis.current && (Math.abs(x) > 10 || Math.abs(y) > 10))
          axis.current = Math.abs(x) > Math.abs(y) ? "x" : "y";
        if (axis.current === "x") setDx(x);
      }}
      onPointerUp={() => {
        if (dx > 90) onDecide(true);
        else if (dx < -90) onDecide(false);
        start.current = null;
        setDx(0);
      }}
      onPointerCancel={() => {
        start.current = null;
        setDx(0);
      }}
    >
      {Math.abs(dx) > 20 && (
        <span
          className="absolute left-1/2 top-4 z-20 -translate-x-1/2 rounded-full px-4 py-1.5 text-[14px] font-black text-white"
          style={{
            background: dx > 0 ? C.green : C.ink,
            opacity: Math.min(1, Math.abs(dx) / 90),
          }}
        >
          {dx > 0 ? "Mark as Read" : "Keep Unread"}
        </span>
      )}
      <button
        type="button"
        onClick={() => openChat(card.conversation_id)}
        className="flex shrink-0 items-center gap-2 border-b border-black/10 px-4 py-3.5 text-left"
      >
        {channel ? (
          <ChannelIcon
            isPrivate={card.is_private}
            className="h-[18px] w-[18px]"
          />
        ) : (
          <Avatar name={card.name} size={26} rounded="rounded-md" />
        )}
        <span className="flex-1 truncate text-[18px] font-black">
          {card.name}
        </span>
        <span className="text-[13px] text-[#616061]">{card.unread} new</span>
        <ChevronRight className="h-5 w-5 text-[#616061]" />
      </button>
      <div
        className="min-h-0 flex-1 overflow-y-auto py-2"
        style={{ touchAction: "pan-y" }}
      >
        {msgs.map((m, idx) => {
          const showDay =
            idx === 0 ||
            new Date(m.created_at).toDateString() !==
              new Date(msgs[idx - 1]!.created_at).toDateString();
          return (
            <div key={m.id}>
              {showDay && (
                <div className="mb-1 mt-2 flex items-center gap-2 px-4">
                  <span className="text-[13px] font-bold">
                    {dayLabel(m.created_at)}
                  </span>
                  {idx === 0 && (
                    <>
                      <span className="h-px flex-1 bg-[#e01e5a]" />
                      <span className="text-[12px] font-bold text-[#e01e5a]">
                        NEW
                      </span>
                    </>
                  )}
                </div>
              )}
              <div className="flex gap-2 px-4 py-1.5">
                <Avatar author={m.author} size={36} />
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-black">
                    {m.author.name}{" "}
                    <span className="text-[12px] font-normal text-[#616061]">
                      {time(m.created_at)}
                    </span>
                  </p>
                  <Rich text={m.body} />
                  {m.reply_count > 0 && (
                    <p className="mt-0.5 text-[13px] font-bold text-[#1264a3]">
                      {m.reply_count}{" "}
                      {m.reply_count === 1 ? "reply" : "replies"}
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div className="shrink-0 border-t border-black/10 p-2">
        <Composer
          conv={card.conversation_id}
          placeholder={
            channel ? `Message #${card.name}` : `Message ${card.name}`
          }
          isMobile={isMobile}
          compact
        />
      </div>
    </div>
  );
}
