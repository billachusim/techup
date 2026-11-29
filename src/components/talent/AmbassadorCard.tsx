import { useEffect, useState } from "react";
import { Check, Copy, MessageCircle, Smartphone } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

// get_my_ambassador_stats is new and not in the generated types yet.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

type Stats = { code: string | null; installs: number; kept: number; active: number; weeks: { week_start: string; installs: number; kept: number; active: number }[] };

export const playLink = (code: string) =>
  `https://play.google.com/store/apps/details?id=com.mobymagic.clairediary&referrer=${encodeURIComponent(`utm_source=ambassador&utm_content=${code}`)}`;

/**
 * Referrals > App Ambassador (28 Nov 2026): the talent's own Dear Claire Play Store link.
 * Installs through it carry their code; Apps Manager's weekly counts (Finance Master
 * "Ambassador installs" tab) show here. Pay follows tasks COM-03/COM-04: only installs that
 * are kept and used count. Real phones only, no self-installs, no reviews asked.
 */
export default function AmbassadorCard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    void db.rpc("get_my_ambassador_stats").then(({ data }: { data: Stats | null }) => {
      if (data?.code) setStats(data);
    });
  }, []);

  if (!stats?.code) return null;
  const link = playLink(stats.code);
  const message = `I use Dear Claire, a free app for your daily journal and wellbeing. Try it here:\n\n${link}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the text is visible to copy by hand */
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
      <p className="flex items-center gap-2 font-semibold">
        <Smartphone size={18} className="text-primary" /> App Ambassador: Dear Claire
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        Share your own link. Installs through it are counted for you (your Talent ID: <span className="font-mono font-medium text-foreground">{stats.code}</span>).
        Only installs that are kept and used count, from real phones of people you know.
      </p>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        {[
          ["Installs", stats.installs],
          ["Kept 3 days", stats.kept],
          ["Active 4 of 7 days", stats.active],
        ].map(([label, n]) => (
          <div key={label as string} className="rounded-lg bg-muted/50 p-2">
            <p className="text-xl font-bold">{n as number}</p>
            <p className="text-xs text-muted-foreground">{label as string}</p>
          </div>
        ))}
      </div>
      {stats.weeks.length > 0 && (
        <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
          {stats.weeks.map((w) => (
            <li key={w.week_start}>
              Week of {new Date(w.week_start).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}: {w.installs} installs, {w.kept} kept, {w.active} active
            </li>
          ))}
        </ul>
      )}
      <pre className="mt-3 whitespace-pre-wrap break-all rounded-lg bg-muted/50 p-3 font-sans text-sm">{message}</pre>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <Button onClick={copy} variant="outline" className="min-h-11 w-full">
          {copied ? <Check size={16} className="mr-1.5" /> : <Copy size={16} className="mr-1.5" />}
          {copied ? "Copied" : "Copy message"}
        </Button>
        <Button asChild className="min-h-11 w-full">
          <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">
            <MessageCircle size={16} className="mr-1.5" /> Share on WhatsApp
          </a>
        </Button>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Counts update weekly. No self-installs, and never ask anyone for a review.</p>
    </div>
  );
}
