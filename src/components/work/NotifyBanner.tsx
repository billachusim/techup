import { useEffect, useState } from "react";
import { BellRing, Share, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { C } from "./format";
import { enablePush, pushState, pushSupported } from "./pwa";

const SNOOZE_KEY = "tfwork.notify-banner-snooze";
const SNOOZE_DAYS = 3;

function snoozed() {
  try {
    const until = Number(localStorage.getItem(SNOOZE_KEY) ?? 0);
    return until > Date.now();
  } catch {
    return false;
  }
}

/**
 * Like Slack's "Turn on notifications" prompt: shown until this device has notifications on.
 * iPhone needs a tap inside the Home Screen app to allow them, so this gives everyone that tap.
 */
export function NotifyBanner({ dark }: { dark?: boolean }) {
  const [state, setState] = useState<ReturnType<typeof pushState> | null>(null);
  const [hidden, setHidden] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setState(pushState());
    setHidden(snoozed());
  }, []);

  if (!state || hidden || state === "on" || !pushSupported()) return null;

  const close = () => {
    try {
      localStorage.setItem(
        SNOOZE_KEY,
        String(Date.now() + SNOOZE_DAYS * 864e5),
      );
    } catch {
      /* storage blocked */
    }
    setHidden(true);
  };

  const text =
    state === "install"
      ? "Add Tech Faculty Work to your Home Screen to get notifications: tap Share, then Add to Home Screen, and open it from there."
      : state === "denied"
        ? "Notifications are blocked. Allow them for Tech Faculty Work in your phone or browser settings."
        : "Turn on notifications so you never miss DMs, mentions and replies.";

  return (
    <div
      className={cn(
        "relative flex items-start gap-3 rounded-xl p-3 pr-9",
        dark
          ? "mx-2 mt-2 bg-white/10 text-white"
          : "tfw-pop mx-4 mt-2 border border-black/10 bg-white text-[#1d1c1d] shadow-[0_1px_3px_rgba(0,0,0,0.06)]",
      )}
    >
      <span
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white"
        style={{ background: C.green }}
      >
        {state === "install" ? (
          <Share className="h-4 w-4" />
        ) : (
          <BellRing className="h-4 w-4" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] leading-snug">{text}</p>
        {state === "off" && (
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              const r = await enablePush();
              setBusy(false);
              toast(r);
              setState(pushState());
            }}
            className="mt-2 h-8 rounded-lg px-3 text-[13px] font-bold text-white disabled:opacity-60"
            style={{ background: C.green }}
          >
            {busy ? "Turning on…" : "Turn on notifications"}
          </button>
        )}
      </div>
      <button
        type="button"
        aria-label="Not now"
        onClick={close}
        className={cn(
          "absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full",
          dark ? "text-white/60 hover:bg-white/10" : "text-[#616061]",
        )}
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
