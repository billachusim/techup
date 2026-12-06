import { useMemo, useState } from "react";
import FamilyFilterBar, { useFamilyParam } from "@/components/FamilyFilterBar";
import { familyCounts, itemMatches } from "@/lib/family-filter";
import { Link, useParams } from "@/lib/router-compat";
import { ArrowRight, CheckCircle2, Search } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import TalentBoard from "@/components/TalentBoard";
import NotFound from "@/pages/NotFound";
import ServiceBriefForm from "@/components/services/ServiceBriefForm";
import VisitorStateLine from "@/components/VisitorStateLine";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { HOW_IT_WORKS } from "@/components/services/serviceCopy";
import { SITE_URL } from "@/lib/seo";
import { naira } from "@/lib/fees";
import { Breadcrumbs } from "@/components/public/PublicLayout";
import {
  SERVICES,
  SERVICE_CATEGORIES,
  PRICE_TIERS,
  businessPrice,
  getServiceCategory,
  servicesInCategory,
  type Service,
} from "@/data/services";

const FAMILY_SLUGS = SERVICE_CATEGORIES.map((c) => c.slug);
const COUNTS = familyCounts(SERVICES);

const PAGE_CONTAINER = "mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8";

const ServiceCard = ({ s }: { s: Service }) => {
  const category = getServiceCategory(s.category);

  return (
    <Link
      to={`/services/${s.slug}`}
      className="group flex h-full flex-col rounded-2xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-link"
    >
      <Badge
        variant="secondary"
        className="mb-4 w-fit px-3 py-1 text-[11px] font-medium"
      >
        {category?.name}
      </Badge>
      <span className="text-lg font-semibold tracking-tight text-foreground group-hover:text-link">
        {s.name}
      </span>
      <span className="mb-6 mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
        {s.summary}
      </span>
      <span className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4">
        <span className="text-sm font-semibold text-foreground">
          From {naira(businessPrice(s))} {s.unit}
        </span>
        <ArrowRight
          className="shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-link"
          size={18}
        />
      </span>
    </Link>
  );
};

/**
 * /services (all categories) and /services/category/$slug (one category hub).
 * The category comes from the route param when present.
 */
const Services = () => {
  const { slug } = useParams<{ slug?: string }>();
  const cat = slug ? getServiceCategory(slug) : undefined;
  const [q, setQ] = useState("");

  const [family, setFamily] = useFamilyParam(FAMILY_SLUGS);
  const visible = useMemo(
    () => new Set(SERVICES.filter((s) => itemMatches(s, family, q)).map((s) => s.slug)),
    [family, q],
  );

  if (slug && !cat) return <NotFound />;

  const list = cat ? servicesInCategory(cat.slug) : SERVICES;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: cat
      ? `${cat.name} services`
      : "Pay-per-task services for small businesses",
    itemListElement: list.map((s, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `${SITE_URL}/services/${s.slug}`,
      name: s.name,
    })),
  };

  return (
    <div className="min-h-screen bg-background">
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      <Header />
      <main className="pt-20">
        <section className={`${PAGE_CONTAINER} pb-16 pt-6 sm:pb-20 sm:pt-10`}>
          <Breadcrumbs
            items={
              cat
                ? [
                    { label: "Home", href: "/" },
                    { label: "Services", href: "/services" },
                    { label: cat.name },
                  ]
                : [{ label: "Home", href: "/" }, { label: "Services" }]
            }
          />

          <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
            <div className="px-4 py-10 text-center sm:px-10 sm:py-14 lg:px-16">
              <Badge
                variant="secondary"
                className="mb-5 px-3 py-1 text-xs font-medium"
              >
                {cat ? cat.name : "Business services"}
              </Badge>
              <h1 className="mx-auto max-w-4xl text-balance text-3xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
                {cat
                  ? `${cat.name} services for small businesses`
                  : "Get work done without hiring anyone"}
              </h1>
              {cat?.slug === "field-sales" && (
                <div className="mt-4 text-sm text-muted-foreground">
                  <VisitorStateLine>
                    {(st) => `Field reps available in ${st}`}
                  </VisitorStateLine>
                </div>
              )}
              <p className="mx-auto mt-5 max-w-2xl text-balance text-base leading-relaxed text-muted-foreground sm:text-lg">
                {cat
                  ? cat.intro
                  : `${SERVICES.length}+ pay-per-task services for Nigerian small businesses: videos, social media, field reps, websites, app testing and cybersecurity. Tell us what you need, we assign vetted Tech Faculty talent, and you pay per task delivered.`}
              </p>

              <div className="mx-auto mt-8 grid max-w-xl grid-cols-2 gap-3">
                <Button
                  asChild
                  size="lg"
                  className="h-12 w-full gap-2 px-2 text-xs sm:px-4 sm:text-sm"
                >
                  <a href="#service-list">
                    <Search size={18} />
                    Browse services
                  </a>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-12 w-full gap-2 bg-background px-2 text-xs hover:bg-secondary sm:px-4 sm:text-sm"
                >
                  <a href="#brief">
                    Send a brief
                    <ArrowRight size={18} />
                  </a>
                </Button>
              </div>

              <ul className="mt-8 grid gap-x-6 gap-y-4 border-t border-border pt-6 text-left sm:grid-cols-2">
                {HOW_IT_WORKS.map((step) => (
                  <li
                    key={step}
                    className="flex gap-2 text-xs leading-relaxed text-muted-foreground sm:text-sm"
                  >
                    <CheckCircle2
                      size={17}
                      className="mt-0.5 shrink-0 text-link"
                    />
                    {step}
                  </li>
                ))}
              </ul>

              {cat && (
                <Link
                  to={`/blog/${cat.blogSlug}`}
                  className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-link hover:text-link-hover hover:underline"
                >
                  Read the guide <ArrowRight size={14} />
                </Link>
              )}
            </div>
          </div>

          {!cat && (
            <Link
              to="/services/bundles"
              className="group mt-4 flex items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 text-sm shadow-sm transition-colors hover:border-link"
            >
              <span className="leading-relaxed text-muted-foreground">
                <strong className="font-semibold text-foreground">New:</strong>{" "}
                Starter packs for salons, shops, restaurants, schools and
                clinics, one price
              </span>
              <ArrowRight
                className="shrink-0 text-link transition-transform group-hover:translate-x-1"
                size={18}
              />
            </Link>
          )}
          {!cat && (
            <Link
              to="/services/social-media-engagement"
              className="group mt-3 flex items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 text-sm shadow-sm transition-colors hover:border-link"
            >
              <span className="min-w-0 leading-relaxed text-muted-foreground">
                <strong className="font-semibold text-foreground">Free with every paid order:</strong>{" "}
                10 real engagements on your socials. Want it every week? Engagement from {naira(PRICE_TIERS.small.businessFrom)} a week, all socials
              </span>
              <ArrowRight
                className="shrink-0 text-link transition-transform group-hover:translate-x-1"
                size={18}
              />
            </Link>
          )}
          {!cat && (
            <Link
              to="/ai-data-services"
              className="group mt-3 flex items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 text-sm shadow-sm transition-colors hover:border-link"
            >
              <span className="min-w-0 leading-relaxed text-muted-foreground">
                <strong className="font-semibold text-foreground">New: AI Data Services.</strong>{" "}
                Vetted Nigerian teams for transcription, chatbot rating and labelling. Request a pilot
              </span>
              <ArrowRight
                className="shrink-0 text-link transition-transform group-hover:translate-x-1"
                size={18}
              />
            </Link>
          )}
        </section>

        <div className={`${PAGE_CONTAINER} pb-12 sm:pb-16`}>
          <TalentBoard variant="filtered" {...(cat ? { filter: `family:${cat.slug}` } : {})} />
        </div>

        <section
          id="service-list"
          className="scroll-mt-24 border-t border-border py-16 sm:py-20"
        >
          <div className={`${PAGE_CONTAINER} space-y-12`}>
            {!cat && (
              <FamilyFilterBar
                label="Filter services by family"
                families={SERVICE_CATEGORIES.map((c) => ({ slug: c.slug, name: c.name, count: COUNTS[c.slug] ?? 0 }))}
                total={SERVICES.length}
                value={family}
                onChange={setFamily}
                query={q}
                onQuery={setQ}
                placeholder="Search services: video, flyers, pen test…"
              />
            )}

            {!cat && visible.size === 0 && (
              <p className="text-sm text-muted-foreground">
                No match. Send a brief anyway and we will tell you if we can
                do it.
              </p>
            )}
            {(cat ? [cat] : SERVICE_CATEGORIES).map((c) => {
                const shown = cat ? servicesInCategory(c.slug) : servicesInCategory(c.slug).filter((s) => visible.has(s.slug));
                return (
                <div key={`${c.slug}|${family ?? ""}`} className="animate-in fade-in duration-200" hidden={!cat && shown.length === 0}>
                  <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
                    <h2 className="text-2xl font-bold tracking-tight">
                      {c.name}
                    </h2>
                    {!cat && (
                      <Link
                        to={`/services/category/${c.slug}`}
                        className="shrink-0 text-sm font-medium text-link hover:text-link-hover hover:underline"
                      >
                        All {c.name.toLowerCase()} →
                      </Link>
                    )}
                  </div>
                  {!cat && (
                    <p className="mb-5 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                      {c.tagline}
                    </p>
                  )}
                  <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {servicesInCategory(c.slug).map((s) => (
                      <div key={s.slug} className="contents" hidden={!cat && !visible.has(s.slug)}>
                        <ServiceCard s={s} />
                      </div>
                    ))}
                  </div>
                </div>
                );
              })}

            <div className="rounded-2xl border border-border bg-muted/30 p-6 text-center text-sm leading-relaxed shadow-sm">
              Looking for paid work instead? Every service here is also a{" "}
              <Link
                to="/side-hustles"
                className="font-medium text-link hover:text-link-hover hover:underline"
              >
                pay-per-task side hustle
              </Link>
              , paid weekly. Need someone full time?{" "}
              <Link
                to="/hire"
                className="font-medium text-link hover:text-link-hover hover:underline"
              >
                Hire talent
              </Link>
              .
            </div>
          </div>
        </section>

        <section className="border-y border-border bg-muted/30 py-16 sm:py-20">
          <div className={PAGE_CONTAINER}>
            <div className="mx-auto mb-8 max-w-2xl text-center">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-link">
                Tell us what you need
              </p>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Send a business brief
              </h2>
            </div>
            <div className="mx-auto max-w-3xl rounded-3xl border border-border bg-background p-3 shadow-sm sm:p-6 [&_form]:scroll-mt-24">
              <ServiceBriefForm />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Services;
