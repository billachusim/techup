import { useState } from "react";
import { Link, useParams } from "@/lib/router-compat";
import FamilyFilterBar, { useFamilyParam } from "@/components/FamilyFilterBar";
import { familyCounts, itemMatches } from "@/lib/family-filter";
import LeaderboardLink from "@/components/talent/LeaderboardLink";
import TalentBoard from "@/components/TalentBoard";
import { TalentNoFees } from "@/components/talent/TalentTrust";
import { TALENT_PHONE_START } from "@/lib/talent-trust";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  CreditCard,
  MessageCircle,
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import NotFound from "@/pages/NotFound";
import { Button } from "@/components/ui/button";
import VisitorStateLine from "@/components/VisitorStateLine";
import { Badge } from "@/components/ui/badge";
import { HUSTLE_STEPS } from "@/components/services/serviceCopy";
import ProofStrip from "@/components/ProofStrip";
import TrustFacts, { talentFaqJsonLd } from "@/components/TrustFacts";
import {
  Breadcrumbs,
  PublicSectionHeading,
  RelatedLinks,
} from "@/components/public/PublicLayout";
import { SITE_URL } from "@/lib/seo";
import { naira } from "@/lib/fees";
import { talentWhatsAppUrl } from "@/lib/talent";
import {
  OPENINGS_PER_SERVICE,
  SERVICE_CATEGORIES,
  businessPrice,
  getService,
  getServiceCategory,
  servicesInCategory,
  sideHustleRolePath,
  talentPay,
  PUBLIC_SERVICE_COUNT,
  type Service,
} from "@/data/services";

const PAGE_CONTAINER = "mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8";

/** Date the side hustles were first listed; used for JobPosting.datePosted. */
const LISTED_ON = "2026-11-15";

const HustleCard = ({ service }: { service: Service }) => {
  const category = getServiceCategory(service.category);

  return (
    <Link
      to={`/side-hustles/${service.slug}`}
      className="group flex h-full flex-col rounded-2xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-link"
    >
      <Badge
        variant="secondary"
        className="mb-4 w-fit px-3 py-1 text-[11px] font-medium"
      >
        {category?.name}
      </Badge>
      <span className="mb-6 text-lg font-semibold tracking-tight text-foreground group-hover:text-link">
        {service.hustleTitle}
      </span>
      <span className="mt-auto flex items-end justify-between gap-3 border-t border-border pt-4">
        <span className="text-sm font-medium leading-relaxed text-foreground">
          Trial up to {naira(5_000)}/week · Contractor{" "}
          {naira(talentPay(service))}/task
        </span>
        <ArrowRight
          className="shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-link"
          size={18}
        />
      </span>
    </Link>
  );
};

const HustleDetail = ({ slug }: { slug: string }) => {
  const svc = getService(slug);
  if (!svc) return <NotFound />;
  const cat = getServiceCategory(svc.category)!;
  const pay = talentPay(svc);
  const price = businessPrice(svc);
  const related = servicesInCategory(svc.category)
    .filter((item) => item.slug !== svc.slug)
    .slice(0, 6);
  const waMessage = `Hello Tech Faculty, I want to apply for the ${svc.hustleTitle} side hustle (pay per task).`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: `${svc.hustleTitle} (Pay per Task)`,
    description: `<p>Start as a ${svc.hustleTitle} on paid trial tasks (up to ${naira(5_000)} a week), then earn ${naira(pay)} per task as a Tech Faculty Contractor. Businesses order "${svc.name}" (${svc.unit}); you deliver and get paid weekly.</p><p>What you need:</p><ul>${svc.hustleNeeds
      .map((n) => `<li>${n}</li>`)
      .join("")}</ul>`,
    datePosted: LISTED_ON,
    employmentType: ["CONTRACTOR", "PART_TIME"],
    hiringOrganization: {
      "@type": "Organization",
      name: "Tech Faculty NG",
      sameAs: SITE_URL,
      logo: `${SITE_URL}/logo.png`,
    },
    jobLocationType: "TELECOMMUTE",
    applicantLocationRequirements: { "@type": "Country", name: "Nigeria" },
    totalJobOpenings: OPENINGS_PER_SERVICE,
    directApply: true,
    url: `${SITE_URL}/side-hustles/${svc.slug}`,
  };

  return (
    <>
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      <section className={`${PAGE_CONTAINER} pb-16 pt-6 sm:pb-20 sm:pt-10`}>
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-2 text-sm text-muted-foreground"
        >
          <Link to="/side-hustles" className="hover:text-link">
            Side hustles
          </Link>
          <span aria-hidden="true">/</span>
          <span>{cat.name}</span>
        </nav>

        <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
          <div className="px-4 py-10 text-center sm:px-10 sm:py-14 lg:px-16">
            <Badge
              variant="secondary"
              className="mb-5 px-3 py-1 text-xs font-medium"
            >
              {cat.name}
            </Badge>
            <h1 className="mx-auto max-w-4xl text-balance text-3xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
              {svc.hustleTitle}: pay-per-task side hustle in Nigeria
            </h1>
            <div className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              <VisitorStateLine>
                {(st) =>
                  `Open to talent in ${st}: remote tasks plus field work in your area`
                }
              </VisitorStateLine>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Badge
                variant="outline"
                className="border-primary/30 bg-primary/10 px-4 py-2 text-sm text-foreground"
              >
                Contractor: {naira(pay)} per task
              </Badge>
              <Badge
                variant="outline"
                className="bg-background px-4 py-2 text-sm font-medium"
              >
                {OPENINGS_PER_SERVICE} openings
              </Badge>
            </div>

            <div className="mx-auto mt-8 grid max-w-xl grid-cols-2 gap-3">
              <Button
                asChild
                size="lg"
                className="h-12 w-full gap-2 px-2 text-xs sm:px-4 sm:text-sm"
              >
                <Link to={sideHustleRolePath(svc.category)}>
                  Join as talent
                  <ArrowRight size={18} />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 w-full gap-2 bg-background px-2 text-xs hover:bg-secondary sm:px-4 sm:text-sm"
              >
                <a
                  href={talentWhatsAppUrl(waMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle size={18} />
                  Apply on WhatsApp
                </a>
              </Button>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 border-t border-border pt-6 text-xs text-muted-foreground sm:text-sm">
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="shrink-0 text-link" size={17} />
                Trial: up to {naira(5_000)} a week
              </span>
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="shrink-0 text-link" size={17} />
                First pay within 48 hours
              </span>
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="shrink-0 text-link" size={17} />
                Remote or in your city
              </span>
            </div>
          </div>
        </div>

        <div className="mt-6 rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-8">
          <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:justify-between sm:text-left">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-link">
                For businesses
              </p>
              <h2 className="text-2xl font-bold tracking-tight">
                Need this done for your business?
              </h2>
              <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                {svc.name}
              </p>
            </div>
            <Badge
              variant="outline"
              className="shrink-0 border-primary/30 bg-primary/10 px-4 py-2 text-sm text-foreground"
            >
              From {naira(price)} {svc.unit}
            </Badge>
          </div>
          <div className="mx-auto mt-6 grid max-w-xl grid-cols-2 gap-3">
            <Button
              asChild
              size="lg"
              className="h-12 w-full gap-2 px-2 text-xs sm:px-4 sm:text-sm"
            >
              <Link to={`/services/${svc.slug}#brief`}>
                <CreditCard size={18} />
                Pay now
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-12 w-full gap-2 bg-background px-2 text-xs hover:bg-secondary sm:px-4 sm:text-sm"
            >
              <Link to={`/services/${svc.slug}`}>
                See the service
                <ArrowRight size={18} />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <div className={`${PAGE_CONTAINER} pb-12 sm:pb-16`}>
        <TalentBoard variant="filtered" filter={svc.slug} />
      </div>

      <section className="border-t border-border py-16 sm:py-20">
        <div className={PAGE_CONTAINER}>
          <p className="mx-auto mb-12 max-w-4xl text-center leading-relaxed text-muted-foreground">
            Small businesses order{" "}
            <Link
              to={`/services/${svc.slug}`}
              className="text-link hover:text-link-hover hover:underline"
            >
              {svc.name.toLowerCase()}
            </Link>{" "}
            from Tech Faculty ({svc.unit}). You do the work, a Tech Faculty
            manager checks it, and you are paid for every approved task. Take as
            tasks around school, work or business. You start on small paid trial
            tasks (up to {naira(5_000)} a week) and move up to{" "}
            <Link
              to="/talent/leaderboard"
              className="text-link hover:text-link-hover hover:underline"
            >
              Contractor
            </Link>{" "}
            pay of {naira(pay)} per task as you deliver.
          </p>

          <div className="mx-auto mb-8 max-w-2xl text-center sm:mb-10">
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-link">
              Your work
            </p>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              A typical task
            </h2>
          </div>
          <ul className="grid auto-rows-fr grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
            {svc.deliverables.map((deliverable) => (
              <li
                key={deliverable}
                className="h-full rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5"
              >
                <span className="mb-4 flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-link">
                  <Check size={18} strokeWidth={2.5} />
                </span>
                <p className="text-sm font-medium leading-snug sm:text-base">
                  {deliverable}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-y border-border bg-muted/30 py-16 sm:py-20">
        <div className={PAGE_CONTAINER}>
          <div className="mx-auto mb-8 max-w-2xl text-center sm:mb-10">
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-link">
              Get ready
            </p>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              What you need
            </h2>
          </div>
          <ul className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {svc.hustleNeeds.map((need) => (
              <li
                key={need}
                className="flex h-full gap-3 rounded-2xl border border-border bg-card p-5 text-sm leading-relaxed shadow-sm"
              >
                <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-link" />
                {need}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="py-16 sm:py-20">
        <div className={PAGE_CONTAINER}>
          <div className="mx-auto mb-8 max-w-2xl text-center sm:mb-10">
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-link">
              Start earning
            </p>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              How to start
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">On your phone? {TALENT_PHONE_START}</p>
          </div>
          <ol className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {HUSTLE_STEPS.map((step, index) => (
              <li
                key={step}
                className="h-full rounded-2xl border border-border bg-card p-6 shadow-sm"
              >
                <span className="mb-5 inline-flex h-9 min-w-9 items-center justify-center rounded-full bg-secondary px-3 text-xs font-bold text-link">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {step}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-y border-border bg-muted/30 py-16 sm:py-20">
        <div className={`${PAGE_CONTAINER} max-w-4xl`}>
          <div className="[&>div]:rounded-2xl [&>div]:shadow-sm">
            <TrustFacts />
          </div>
          <div className="mt-6 rounded-2xl border border-border bg-card p-6 text-center shadow-sm">
            <LeaderboardLink />
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              No skills yet? Learn them first with a{" "}
              <Link
                to="/departments"
                className="text-link hover:text-link-hover hover:underline"
              >
                Tech Faculty course
              </Link>
              , then start earning.
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-20">
        <div className={PAGE_CONTAINER}>
          <PublicSectionHeading
            eyebrow="Explore more"
            title={`More ${cat.name.toLowerCase()} side hustles`}
            align="left"
          />
          <RelatedLinks
            title={`More ${cat.name.toLowerCase()} side hustles`}
            links={related.map((item) => ({
              href: `/side-hustles/${item.slug}`,
              title: item.hustleTitle,
              meta: `Contractor ${naira(talentPay(item))}/task`,
            }))}
          />
        </div>
      </section>
    </>
  );
};

const HUSTLE_FAMILY_SLUGS = SERVICE_CATEGORIES.map((c) => c.slug);

const HustleIndex = () => {
  const [q, setQ] = useState("");
  const [family, setFamily] = useFamilyParam(HUSTLE_FAMILY_SLUGS);
  const listed = SERVICE_CATEGORIES.flatMap((c) => servicesInCategory(c.slug));
  const counts = familyCounts(listed);
  const visible = new Set(listed.filter((x) => itemMatches({ ...x, name: `${x.name} ${x.hustleTitle}` }, family, q)).map((x) => x.slug));
  return (
  <>
    <script type="application/ld+json">
      {JSON.stringify(talentFaqJsonLd())}
    </script>
    <section className={`${PAGE_CONTAINER} pb-16 pt-6 sm:pb-20 sm:pt-10`}>
      <Breadcrumbs
        items={[{ label: "Home", href: "/" }, { label: "Side hustles" }]}
      />
      <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
        <div className="px-4 py-10 text-center sm:px-10 sm:py-14 lg:px-16">
          <Badge
            variant="secondary"
            className="mb-5 px-3 py-1 text-xs font-medium"
          >
            Pay per task
          </Badge>
          <h1 className="mx-auto max-w-4xl text-balance text-3xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
            Pay-per-task side hustles in Nigeria
          </h1>
          <div className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            <VisitorStateLine>
              {(st) =>
                `Open to talent in ${st}: remote tasks plus field work in your area`
              }
            </VisitorStateLine>
          </div>
          <p className="mx-auto mt-5 max-w-3xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            {PUBLIC_SERVICE_COUNT} ways to earn from small tasks for real
            businesses: video editing, social media, flyer distribution, app
            testing, data entry, cybersecurity and more. Start with small paid
            tasks, up to {naira(5_000)} a week, then move up to {naira(5_000)}{" "}
            to {naira(10_000)} per task as a Contractor (up to {naira(20_000)} a week) once your approved work hits {naira(20_000)}. Your first paid task is paid within 48 hours of approval, then weekly, with{" "}
            {OPENINGS_PER_SERVICE} openings per side hustle.
          </p>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Pick a side hustle below, then tap Apply on its page. Your
            application goes straight to our team.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Badge
              variant="outline"
              className="border-primary/30 bg-primary/10 px-4 py-2 text-sm text-foreground"
            >
              Trial: up to {naira(5_000)} a week
            </Badge>
            <Badge
              variant="outline"
              className="bg-background px-4 py-2 text-sm font-medium"
            >
              {OPENINGS_PER_SERVICE} openings per side hustle
            </Badge>
          </div>
          <div className="mt-8 border-t border-border pt-6">
            <div className="mb-4"><TalentNoFees /></div>
            <p className="mb-4 text-sm leading-relaxed text-muted-foreground">On your phone? {TALENT_PHONE_START}</p>
            <LeaderboardLink />
          </div>
        </div>
      </div>
    </section>

    <div className={`${PAGE_CONTAINER} pb-12 sm:pb-16`}><TalentBoard variant="full" /></div>

    <section className="border-y border-border bg-muted/30 py-16 sm:py-20">
      <div className={PAGE_CONTAINER}>
        <ProofStrip compact />
        <div className="mx-auto mt-8 max-w-4xl [&>div]:rounded-2xl [&>div]:shadow-sm">
          <TrustFacts />
        </div>
      </div>
    </section>

    <section id="side-hustle-list" className="scroll-mt-24 py-16 sm:py-20">
      <div className={`${PAGE_CONTAINER} space-y-12`}>
        <FamilyFilterBar
          label="Filter side hustles by family"
          families={SERVICE_CATEGORIES.map((c) => ({ slug: c.slug, name: c.name, count: counts[c.slug] ?? 0 }))}
          total={listed.length}
          value={family}
          onChange={setFamily}
          query={q}
          onQuery={setQ}
          placeholder="Search side hustles: video, flyers, testing…"
        />
        {visible.size === 0 && (
          <p className="text-sm text-muted-foreground">No side hustle matches that search yet. Try another word.</p>
        )}
        {SERVICE_CATEGORIES.map((category) => (
          <div key={`${category.slug}|${family ?? ""}`} className="animate-in fade-in duration-200" hidden={!servicesInCategory(category.slug).some((x) => visible.has(x.slug))}>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-bold tracking-tight">
                {category.name}
              </h2>
              <Link
                to={sideHustleRolePath(category.slug)}
                className="inline-flex items-center gap-1 text-sm font-medium text-link hover:text-link-hover hover:underline"
              >
                Apply: {category.name} <ArrowRight size={14} />
              </Link>
            </div>
            <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {servicesInCategory(category.slug).map((service) => (
                <div key={service.slug} className="contents" hidden={!visible.has(service.slug)}>
                  <HustleCard service={service} />
                </div>
              ))}
            </div>
          </div>
        ))}
        <div className="rounded-2xl border border-border bg-muted/30 p-6 text-center text-sm leading-relaxed shadow-sm">
          Running a business?{" "}
          <Link
            to="/services"
            className="font-medium text-link hover:text-link-hover hover:underline"
          >
            Order any of these as a service
          </Link>
          .
        </div>
      </div>
    </section>
  </>
  );
};

/** /side-hustles and /side-hustles/$slug. */
const SideHustles = () => {
  const { slug } = useParams<{ slug?: string }>();
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="pt-20">
        {slug ? <HustleDetail slug={slug} /> : <HustleIndex />}
      </main>
      <Footer />
    </div>
  );
};

export default SideHustles;
