import { ListSkeleton } from "@/components/PageSkeletons";
import { lazy, Suspense, useEffect, useState } from "react";

const BusinessReferralCard = lazy(() => import("@/components/talent/BusinessReferralCard"));
const AmbassadorCard = lazy(() => import("@/components/talent/AmbassadorCard"));
import { Link } from "@/lib/router-compat";
import { Check, Copy, MessageCircle, Users } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import TalentNav from "@/components/talent/TalentNav";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

type Invites = { total: number; last_7_days: number; has_profile: boolean; my_name?: string | null };
const JOIN_URL = "https://techfaculty.ng/talent/profile";

/** /talent/referrals: invite friends as talent; N1,000 per 10 real signups. */
const TalentReferrals = () => {
  const [data, setData] = useState<Invites | null>(null);
  const [signedIn, setSignedIn] = useState(true);
  const [name, setName] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) {
        setSignedIn(false);
        setData({ total: 0, last_7_days: 0, has_profile: false });
        return;
      }
      const [{ data: inv }, { data: prof }] = await Promise.all([
        supabase.rpc("get_my_talent_invites"),
        supabase.from("talent_profiles").select("full_name").eq("user_id", auth.user.id).maybeSingle(),
      ]);
      setData((inv as Invites) ?? { total: 0, last_7_days: 0, has_profile: false });
      setName(prof?.full_name ?? "");
    })();
  }, []);

  const total = data?.total ?? 0;
  const toNext = 10 - (total % 10);
  const earned = Math.floor(total / 10) * 1000;
  const message = `Join me on Tech Faculty and earn from small paid tasks (posting, video, research, sales and more).\n\nSign up here: ${JOIN_URL}\n\nIn the "Who invited you?" box, type: ${name || "my full name"}`;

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
    <div className="min-h-screen bg-background">
      <Header />
      <main className="pt-20">
        <TalentNav />
        <section className="px-4 py-6 sm:py-10">
          <div className="mx-auto w-full max-w-3xl space-y-6">
            <div>
              <h1 className="text-2xl font-bold sm:text-3xl">Referrals</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Earn <strong className="text-foreground">₦1,000 for every 10 real talent signups</strong> you bring in.
              </p>
            </div>

            {data === null && <ListSkeleton rows={2} />}

            {!signedIn && (
              <div className="rounded-2xl border border-border bg-card p-8 text-center">
                <p className="font-medium">Sign in to see your referrals.</p>
                <Button asChild className="mt-4"><Link to="/login?next=/talent/referrals">Sign in</Link></Button>
              </div>
            )}

            {data && signedIn && (
              <>
                <div className="grid auto-rows-fr grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="h-full rounded-2xl border border-border bg-card p-5 shadow-sm">
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><Users size={14} /> People you invited</p>
                    <p className="mt-1 text-2xl font-bold">{total}</p>
                    <p className="text-xs text-muted-foreground">{data.last_7_days} in the last 7 days</p>
                  </div>
                  <div className="h-full rounded-2xl border border-border bg-card p-5 shadow-sm">
                    <p className="text-xs text-muted-foreground">Next ₦1,000</p>
                    <p className="mt-1 text-2xl font-bold">{toNext} to go</p>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                      <div className="h-full bg-primary" style={{ width: `${((total % 10) / 10) * 100}%` }} />
                    </div>
                  </div>
                  <div className="h-full rounded-2xl border border-border bg-card p-5 shadow-sm">
                    <p className="text-xs text-muted-foreground">Earned from referrals</p>
                    <p className="mt-1 text-2xl font-bold">₦{earned.toLocaleString("en-NG")}</p>
                    <p className="text-xs text-muted-foreground">Paid after HR checks the signups</p>
                  </div>
                </div>

                {!data.has_profile && (
                  <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
                    Finish <Link to="/talent/profile" className="font-medium text-link hover:underline">your talent profile</Link> first so we can credit your invites.
                  </p>
                )}

                <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
                  <p className="font-semibold">Share this message</p>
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
                </div>

                <div className="rounded-2xl border border-border bg-card p-4 text-sm sm:p-6">
                  <p className="font-semibold">How it works</p>
                  <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted-foreground">
                    <li>Your friend signs up as talent at techfaculty.ng/talent/profile.</li>
                    <li>In the "Who invited you?" box they type your full name or your phone number.</li>
                    <li>A signup counts when it is a real person with a phone number and at least one skill.</li>
                    <li>Every 10 real signups earns ₦1,000, paid with your weekly task pay.</li>
                  </ol>
                </div>

                <Suspense fallback={null}>
                  <BusinessReferralCard />
                  <AmbassadorCard />
                </Suspense>
              </>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default TalentReferrals;
