import { useState } from "react";
import { Share2, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  isNewMoment,
  markMomentSeen,
  shareCard,
  type ShareCard,
} from "@/lib/share-rank-image";

export type ShareMoment = { id: string; label: string; card: ShareCard };

/**
 * A row of shareable cards (badges, earnings, monthly recap). The newest moment the
 * viewer hasn't shared yet gets a "New! Share it" banner, so people are nudged to post
 * each time they earn something.
 */
const ShareCards = ({
  moments,
  title = "Share your progress",
}: {
  moments: ShareMoment[];
  title?: string;
}) => {
  const [busy, setBusy] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);
  if (!moments.length) return null;
  const fresh = !dismissed ? moments.find((m) => isNewMoment(m.id)) : undefined;

  const go = async (m: ShareMoment) => {
    setBusy(m.id);
    await shareCard(m.card);
    markMomentSeen(m.id);
    setBusy(null);
  };

  return (
    <div className="min-w-0 space-y-3">
      {fresh && (
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-primary/40 bg-primary/10 p-4 shadow-sm">
          <Sparkles className="shrink-0 text-primary" size={22} />
          <p className="min-w-0 flex-1 text-sm">
            <strong>New: {fresh.label}!</strong> Share it on WhatsApp status or
            social media and inspire your friends.
          </p>
          <Button
            className="col-span-2 min-h-11 sm:col-span-1"
            onClick={() => go(fresh)}
            disabled={busy === fresh.id}
          >
            <Share2 className="mr-1.5" size={14} /> Share it
          </Button>
          <button
            type="button"
            aria-label="Not now"
            className="flex h-11 w-11 items-center justify-center justify-self-end rounded-xl text-muted-foreground hover:bg-accent hover:text-foreground"
            onClick={() => {
              markMomentSeen(fresh.id);
              setDismissed(true);
            }}
          >
            <X size={16} />
          </button>
        </div>
      )}
      <div>
        <p className="mb-2 text-sm font-semibold">{title}</p>
        <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {moments.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => go(m)}
              disabled={busy === m.id}
              className="flex min-h-11 w-36 shrink-0 flex-col items-center gap-1 rounded-2xl border border-border bg-card p-3 text-center shadow-sm transition-colors hover:border-primary/50"
            >
              <span className="text-2xl font-bold leading-none">
                {m.card.big}
              </span>
              <span className="line-clamp-2 text-xs font-medium">
                {m.label}
              </span>
              <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-link">
                <Share2 size={11} /> Share
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ShareCards;
