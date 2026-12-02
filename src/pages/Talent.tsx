import { Link } from "@/lib/router-compat";
import LeaderboardLink from "@/components/talent/LeaderboardLink";
import TalentBoard from "@/components/TalentBoard";
import { TalentFirstPay, TalentNoFees } from "@/components/talent/TalentTrust";
import ProofStrip from "@/components/ProofStrip";
import JoinSlackCard from "@/components/talent/JoinSlackCard";
import { useQuery } from "@tanstack/react-query";
import { UserCheck, Sparkles, Briefcase, Building2, ArrowRight, ShieldCheck } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import TalentNav from "@/components/talent/TalentNav";
import { Button } from "@/components/ui/button";
import RoleCard from "@/components/talent/RoleCard";
import { CareersSideHustles } from "@/components/careers/CareersSideHustles";
import { fetchPublishedRoles, isSideHustleRole } from "@/lib/talent";
import { useUser } from "@/contexts/UserContext";

const PAGE_CONTAINER = "mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8";

const steps = [
  {
    icon: UserCheck,
    title: "Create your profile",
    body: "Sign up, then add your skills, CV, LinkedIn, availability and expected rate. It takes about five minutes and you can keep improving it.",
  },
  {
    icon: Sparkles,
    title: "Get matched",
    body: "Our matching engine scores your profile against every open role. A human reviews each suggestion before it reaches you, so the matches you see are real.",
  },
  {
    icon: Briefcase,
    title: "Do paid work",
    body: "Take on Tech Faculty roles and client projects — mostly remote, for businesses across Nigeria and Africa.",
  },
];

const Talent = () => {
  const { isLoggedIn } = useUser();
  const { data: roles = [], isLoading } = useQuery({
    queryKey: ["talent-roles-published", "jobs-only"],
    // Bill, 2 Dec 2026: real Tech Faculty jobs only; side hustles live on /side-hustles.
    queryFn: () => fetchPublishedRoles().then((list) => list.filter((role) => !isSideHustleRole(role.slug))),
    staleTime: 1000 * 60 * 10,
  });

  const joinHref = isLoggedIn ? "/talent/profile" : "/login?next=/talent/profile";

  return (
    <div className="min-h-screen bg-background">
      <>
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: "Tech Faculty Talent Pool",
          url: "https://techfaculty.ng/talent",
          description:
            "A vetted pool of Nigerian and African tech talent matched to paid remote and on-site work for local and international businesses.",
          provider: { "@type": "Organization", name: "Tech Faculty NG", url: "https://techfaculty.ng" },
        })}</script>
      </>
      <Header />

      <main className="pt-20">
        <TalentNav />
        <section className={`${PAGE_CONTAINER} pb-16 pt-6 sm:pb-20 sm:pt-10`}>
          <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
            <div className="px-4 py-10 text-center sm:px-10 sm:py-14 lg:px-16">
              <h1 className="mx-auto max-w-4xl text-balance text-3xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
                Get paid for your skills. <span className="text-gradient">One profile, real projects.</span>
              </h1>
              <p className="mx-auto mt-5 max-w-3xl text-balance text-base leading-relaxed text-muted-foreground sm:text-lg">
                Tech Faculty Talent connects trained Nigerian and African talent with businesses that need real work
                done — websites, data, design, marketing, support and AI work. Build your profile once, and we match you
                to openings as they come in.
              </p>
              <div className="mt-8"><TalentBoard variant="full" /></div>
              <div className="mx-auto mt-6 max-w-5xl"><ProofStrip compact /></div>
              <div className="mx-auto mt-8 grid max-w-xl grid-cols-2 gap-3">
                <Button asChild size="lg" className="h-12 w-full px-2 text-xs sm:px-4 sm:text-sm">
                  <Link to={joinHref}>Join the talent pool</Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="h-12 w-full gap-2 bg-background px-2 text-xs hover:bg-secondary sm:px-4 sm:text-sm">
                  <Link to="/hire">
                    <Building2 size={18} /> I'm a company hiring
                  </Link>
                </Button>
              </div>
              <div className="mt-8 flex flex-col items-center gap-4 border-t border-border pt-6">
                <LeaderboardLink />
                <TalentNoFees />
                <p className="flex items-center justify-center gap-2 text-center text-xs text-muted-foreground sm:text-sm">
                  <ShieldCheck className="shrink-0 text-link" size={16} /> Free to join. Your CV and contact details are never public.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className={`${PAGE_CONTAINER} pb-16 sm:pb-20`}>
          <div className="mx-auto max-w-4xl">
            <p className="text-sm leading-relaxed text-muted-foreground">Everyone starts with a free entry task. Pick one and do it at your own pace, then move on to paid tasks.</p>
            <TalentFirstPay />
            <div className="mt-6"><JoinSlackCard /></div>
          </div>
        </section>

        <section className="border-y border-border bg-muted/30 py-16 sm:py-20">
          <div className={`${PAGE_CONTAINER} max-w-5xl`}>
            <div className="mx-auto mb-8 max-w-2xl text-center sm:mb-10">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">How it works</h2>
            </div>
            <ol className="grid auto-rows-fr gap-4 md:grid-cols-3">
              {steps.map((step, i) => (
                <li key={step.title} className="h-full rounded-2xl border border-border bg-card p-6 shadow-sm">
                  <div className="mb-5 flex items-center justify-between gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-link">
                      <step.icon size={20} />
                    </span>
                    <span className="inline-flex h-9 min-w-9 items-center justify-center rounded-full bg-secondary px-3 text-xs font-bold text-link">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold tracking-tight">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="py-16 sm:py-20">
          <div className={PAGE_CONTAINER}>
            <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Open roles</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Current Tech Faculty openings and approved client projects.
                </p>
              </div>
              <Link to="/careers" className="inline-flex items-center gap-1.5 text-sm font-medium text-link hover:text-link-hover hover:underline">
                Browse all openings <ArrowRight size={14} />
              </Link>
            </div>

            {isLoading ? (
              <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-64 animate-pulse rounded-2xl border border-border bg-card" />
                ))}
              </div>
            ) : roles.length ? (
              <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {roles.map((role) => <RoleCard key={role.id} role={role} />)}
              </div>
            ) : (
              <div className="rounded-2xl border border-border bg-card p-10 text-center text-muted-foreground shadow-sm">
                New roles are added every week. Create your profile now so you are matched the moment one opens.
              </div>
            )}
          </div>
        </section>

        <section className="pb-16 sm:pb-20">
          <div className={PAGE_CONTAINER}>
            <CareersSideHustles
              title="Side hustles: paid tasks open now"
              intro="Pick a family and start earning from paid tasks, paid weekly."
              showTalentLink={false}
            />
          </div>
        </section>

        <section className="border-t border-border bg-muted/30 py-16 sm:py-20">
          <div className={`${PAGE_CONTAINER} max-w-4xl`}>
            <div className="rounded-3xl border border-border bg-card px-5 py-10 text-center shadow-sm sm:px-10 sm:py-12">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Already trained with us?</h2>
              <p className="mx-auto mt-4 max-w-2xl leading-relaxed text-muted-foreground">
                Sign in with the account tied to your Faculty ID and your profile starts half-filled.
              </p>
              <Button asChild size="lg" className="mt-7 h-12 w-full sm:w-auto">
                <Link to={joinHref}>Build my talent profile</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Talent;
