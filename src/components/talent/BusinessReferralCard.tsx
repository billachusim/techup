import { useEffect, useState } from "react";
import { Check, Copy, MessageCircle, Store } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

// get_my_business_signups is new and not in the generated types yet.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

/**
 * Referrals > Businesses (Bill, 28 Nov 2026): the tasker's own business sign-up link.
 * Every business that registers through it is tagged to them (task SAL-06): ₦300 per verified
 * business plus a one-time bonus when it buys (Bill, 29 Nov 2026: flat pay, no commission).
 * Numbers already in our list never count.
 */
export default function BusinessReferralCard() {
  const [link, setLink] = useState<string | null>(null);
  const [stats, setStats] = useState<{ total: number; verified: number; paid: number } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    void (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return;
      const [{ data: p }, { data: s }] = await Promise.all([
        supabase.from("talent_profiles").select("id").eq("user_id", auth.user.id).maybeSingle(),
        db.rpc("get_my_business_signups"),
      ]);
      if (p?.id) setLink(`https://techfaculty.ng/business?by=${p.id}`);
      if (s) setStats(s);
    })();
  }, []);

  if (!link) return null;
  // Bill, 6 Dec 2026: outreach names Tech Faculty and leaves our official contacts, never "message me".
  const message = `Hello, I'm reaching out for Tech Faculty. Do you run a business? Register it free in 2 minutes and see affordable services for it: flyers, videos, Google listing, website, WhatsApp replies and more. Use code FIRST20 for 20% off your first order.\n\n${link}\n\nTech Faculty will reach you from our official contacts: WhatsApp 0806 859 7140, thetechfaculty@gmail.com. All our services and prices: techfaculty.ng/services`;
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
        <Store size={18} className="text-primary" /> Sign up businesses
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        Earn <strong className="text-foreground">₦300 for every verified business</strong> that registers through your link, plus a one-time bonus of up to ₦10,000 when it buys a service.
      </p>
      {stats && (
        <p className="mt-2 text-sm">
          {stats.total} signed up · {stats.verified} verified · {stats.paid} ordered
        </p>
      )}
      <pre className="mt-3 whitespace-pre-wrap break-words rounded-xl bg-muted/50 p-4 font-sans text-sm leading-relaxed">{message}</pre>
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
      <p className="mt-3 text-xs text-muted-foreground">
        A business counts once we confirm it on WhatsApp and it has told us what it needs. Numbers already in our list don't count.
      </p>
    </div>
  );
}
