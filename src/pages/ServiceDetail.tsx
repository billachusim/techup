import { Link, useParams } from "@/lib/router-compat";
import {
  ArrowRight,
  BadgePercent,
  Check,
  CheckCircle2,
  Clock3,
  CreditCard,
  MessageCircle,
  ShieldCheck,
  Users,
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import TalentBoard from "@/components/TalentBoard";
import NotFound from "@/pages/NotFound";
import ServiceBriefForm from "@/components/services/ServiceBriefForm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { HOW_IT_WORKS, SERVICE_FAQS } from "@/components/services/serviceCopy";
import { SITE_URL } from "@/lib/seo";
import { naira } from "@/lib/fees";
import { talentWhatsAppUrl } from "@/lib/talent";
import { BUNDLES, bundlePrice } from "@/data/bundles";
import {
  businessPrice,
  getService,
  getServiceCategory,
  servicesInCategory,
  NO_DISCOUNT_SERVICES,
} from "@/data/services";

const PAGE_CONTAINER = "mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8";
const STEP_TITLES = [
  "Order",
  "We assign vetted talent",
  "You get it delivered",
];

const ServiceDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const svc = slug ? getService(slug) : undefined;
  if (!svc) return <NotFound />;
  const cat = getServiceCategory(svc.category)!;
  const price = businessPrice(svc);
  const related = servicesInCategory(svc.category)
    .filter((x) => x.slug !== svc.slug)
    .slice(0, 6);
  const faqs = [...svc.faqs, ...SERVICE_FAQS];
  const url = `${SITE_URL}/services/${svc.slug}`;
  const whatsAppUrl = talentWhatsAppUrl(
    `Hello Tech Faculty, I want to order ${svc.name}.`,
  );

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Service",
      name: svc.name,
      serviceType: cat.name,
      description: svc.summary,
      url,
      provider: {
        "@type": "Organization",
        name: "Tech Faculty NG",
        url: SITE_URL,
      },
      areaServed: { "@type": "Country", name: "Nigeria" },
      offers: {
        "@type": "Offer",
        priceCurrency: "NGN",
        price,
        description: `From ${naira(price)} ${svc.unit}`,
        url,
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Services",
          item: `${SITE_URL}/services`,
        },
        {
          "@type": "ListItem",
          position: 2,
          name: cat.name,
          item: `${SITE_URL}/services/category/${cat.slug}`,
        },
        { "@type": "ListItem", position: 3, name: svc.name, item: url },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      <Header />
      <main className="pt-20">
        <section className={`${PAGE_CONTAINER} pb-16 pt-6 sm:pb-20 sm:pt-10`}>
          <nav
            aria-label="Breadcrumb"
            className="mb-6 flex flex-wrap items-center gap-2 text-sm text-muted-foreground"
          >
            <Link to="/services" className="hover:text-link">
              Services
            </Link>
            <span aria-hidden="true">/</span>
            <Link
              to={`/services/category/${cat.slug}`}
              className="hover:text-link"
            >
              {cat.name}
            </Link>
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
                {svc.name} in Nigeria
              </h1>
              <p className="mx-auto mt-5 max-w-2xl text-balance text-base leading-relaxed text-muted-foreground sm:text-lg">
                {svc.summary}
              </p>

              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <Badge
                  variant="outline"
                  className="border-primary/30 bg-primary/10 px-4 py-2 text-sm text-foreground"
                >
                  From {naira(price)} {svc.unit}
                </Badge>
                <Badge
                  variant="outline"
                  className="gap-2 bg-background px-4 py-2 text-sm font-medium"
                >
                  <Clock3 className="text-link" size={16} />
                  {svc.turnaround}
                </Badge>
              </div>

              <div className="mx-auto mt-8 grid max-w-xl grid-cols-2 gap-3">
                <Button
                  asChild
                  size="lg"
                  className="h-12 w-full gap-2 px-2 text-xs sm:px-4 sm:text-sm"
                >
                  <a href="#brief">
                    <CreditCard size={18} />
                    Pay now
                  </a>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-12 w-full gap-2 bg-background px-2 text-xs hover:bg-secondary sm:px-4 sm:text-sm"
                >
                  <a
                    href={whatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle size={18} />
                    Order on WhatsApp
                  </a>
                </Button>
              </div>

              <p className="mx-auto mt-6 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                <strong className="font-medium text-foreground">
                  Good for:
                </strong>{" "}
                {svc.forWho}
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 border-t border-border pt-6 text-xs text-muted-foreground sm:text-sm">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="shrink-0 text-link" size={17} />
                  Done by vetted Tech Faculty talent
                </span>
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="shrink-0 text-link" size={17} />
                  Pay per task, no contract
                </span>
                {!NO_DISCOUNT_SERVICES.has(svc.slug) && (
                  <span className="inline-flex items-center gap-2">
                    <BadgePercent className="shrink-0 text-link" size={17} />
                    First order 20% off with{" "}
                    <strong className="text-foreground">FIRST20</strong>
                  </span>
                )}
              </div>
            </div>
          </div>
        </section>

        <div className={`${PAGE_CONTAINER} pb-12 sm:pb-16`}>
          <TalentBoard variant="filtered" filter={svc.slug} />
        </div>

        <section className="border-t border-border py-16 sm:py-20">
          <div className={PAGE_CONTAINER}>
            <div className="mx-auto mb-8 max-w-2xl text-center sm:mb-10">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-link">
                Included in your order
              </p>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                What you get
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

        {BUNDLES.some((b) => b.services.includes(svc.slug)) && (
          <section className="pb-12">
            <div className={PAGE_CONTAINER}>
              <div className="grid gap-3 sm:grid-cols-2">
                {BUNDLES.filter((b) => b.services.includes(svc.slug)).slice(0, 2).map((b) => (
                  <Link
                    key={b.slug}
                    to={`/services/bundles/${b.slug}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:bg-accent"
                  >
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold uppercase tracking-wide text-link">Also in a starter pack</span>
                      <span className="block text-sm font-semibold">{b.name}</span>
                    </span>
                    <span className="shrink-0 text-sm font-bold">{naira(bundlePrice(b))}</span>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className="border-y border-border bg-muted/30 py-16 sm:py-20">
          <div className={PAGE_CONTAINER}>
            <div className="mx-auto mb-8 max-w-2xl text-center sm:mb-10">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-link">
                Simple from start to finish
              </p>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                How it works
              </h2>
            </div>
            <ol className="grid auto-rows-fr gap-4 md:grid-cols-3">
              {HOW_IT_WORKS.slice(0, 3).map((step, index) => (
                <li
                  key={step}
                  className="h-full rounded-2xl border border-border bg-card p-6 shadow-sm"
                >
                  <span className="mb-5 inline-flex h-9 min-w-9 items-center justify-center rounded-full bg-secondary px-3 text-xs font-bold text-link">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h3 className="text-lg font-semibold tracking-tight">
                    {STEP_TITLES[index]}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {step}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="py-16 sm:py-20">
          <div className={`${PAGE_CONTAINER} max-w-4xl`}>
            <div className="mx-auto mb-8 max-w-2xl text-center sm:mb-10">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-link">
                Before you order
              </p>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Frequently asked questions
              </h2>
            </div>
            <Accordion
              type="single"
              collapsible
              className="rounded-2xl border border-border bg-card px-5 shadow-sm sm:px-6"
            >
              {faqs.map((faq) => (
                <AccordionItem
                  key={faq.q}
                  value={faq.q}
                  className="border-border last:border-b-0"
                >
                  <AccordionTrigger className="gap-4 py-5 text-left text-sm hover:no-underline sm:text-base">
                    {faq.q}
                  </AccordionTrigger>
                  <AccordionContent className="pb-5 pr-6 leading-relaxed text-muted-foreground">
                    {faq.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>

        <section className="border-y border-border bg-muted/30 py-16 sm:py-20">
          <div className={PAGE_CONTAINER}>
            <div className="mx-auto mb-8 max-w-2xl text-center">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-link">
                Your order
              </p>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Order {svc.name}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                Pay now at the listed price, request a custom quote, or continue
                on WhatsApp.
              </p>
            </div>

            <div className="mx-auto max-w-3xl rounded-3xl border border-border bg-background p-3 shadow-sm sm:p-6 [&_form]:scroll-mt-24">
              <ServiceBriefForm
                slug={svc.slug}
                serviceName={svc.name}
                priceFrom={price}
                unit={svc.unit}
              />
            </div>

            <div className="mx-auto mt-8 flex max-w-3xl flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div>
                <h2 className="flex items-center gap-2 font-semibold">
                  <Users className="text-link" size={18} />
                  Want to earn doing this?
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  We are taking on {svc.hustleTitle.toLowerCase()}s across
                  Nigeria. Pay per task, paid weekly.
                </p>
              </div>
              <Button
                asChild
                variant="outline"
                className="shrink-0 bg-background"
              >
                <Link to={`/side-hustles/${svc.slug}`}>
                  See the side hustle
                  <ArrowRight size={16} />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {related.length > 0 && (
          <section className="py-16 sm:py-20">
            <div className={PAGE_CONTAINER}>
              <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-link">
                    Explore more
                  </p>
                  <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                    More {cat.name.toLowerCase()} services
                  </h2>
                </div>
                <Link
                  to={`/blog/${cat.blogSlug}`}
                  className="text-sm font-medium text-link hover:text-link-hover hover:underline"
                >
                  Read our business guide →
                </Link>
              </div>
              <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {related.map((relatedService) => (
                  <Link
                    key={relatedService.slug}
                    to={`/services/${relatedService.slug}`}
                    className="group flex h-full items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-link"
                  >
                    <div>
                      <div className="font-semibold text-foreground group-hover:text-link">
                        {relatedService.name}
                      </div>
                      <div className="mt-2 text-sm text-muted-foreground">
                        From {naira(businessPrice(relatedService))}{" "}
                        {relatedService.unit}
                      </div>
                    </div>
                    <ArrowRight
                      className="shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-link"
                      size={18}
                    />
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default ServiceDetail;
