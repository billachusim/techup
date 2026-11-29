import { useMemo, useState } from "react";
import { Link } from "@/lib/router-compat";
import { ArrowUpRight, Gift, Search, Zap } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import GadgetShell from "./GadgetShell";
import PriceTable from "./PriceTable";
import { SourceLink, VerificationBadge } from "./PriceVerification";
import BuyVerifiedCard from "./BuyVerifiedCard";
import { modelMessage, rowMessage, waLinkProps } from "@/lib/gadget-whatsapp";
import { MessageCircle as WaIcon } from "lucide-react";
import {
  CONDITION_LABEL,
  GADGET_CATEGORIES,
  VERIFIED_FEES,
  addDays,
  categoryLabel,
  gadgetDisplayName,
  naira,
  niceDate,
  summarise,
  type GadgetRow,
  type GadgetSummary,
} from "@/lib/gadgets";
import { SITE_URL } from "@/lib/seo";

const card =
  "h-full rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6";

/** /gadgets */
export function GadgetsHome({ summaries }: { summaries: GadgetSummary[] }) {
  const initial =
    typeof window !== "undefined"
      ? (new URLSearchParams(window.location.search).get("q") ?? "")
      : "";
  const [q, setQ] = useState(initial);
  const found = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t
      ? summaries.filter((s) =>
          `${s.brand} ${s.model}`.toLowerCase().includes(t),
        )
      : [];
  }, [q, summaries]);
  const recent = [...summaries]
    .sort((a, b) => b.checkedAt.localeCompare(a.checkedAt))
    .slice(0, 12);
  const websiteLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Tech Faculty gadget prices",
    url: `${SITE_URL}/gadgets`,
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE_URL}/gadgets?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
  return (
    <GadgetShell crumbs={[]} jsonLd={[websiteLd]}>
      <h1 className="mx-auto max-w-4xl text-balance text-center text-3xl font-extrabold sm:text-5xl lg:text-6xl">
        Gadget prices in Nigeria today
      </h1>
      <p className="mx-auto mt-5 max-w-2xl text-balance text-center leading-relaxed text-muted-foreground sm:text-lg">
        Real prices for phones, laptops, power banks and accessories, checked at
        Computer Village and trusted online stores. Every price shows when we
        last checked it.
      </p>
      <div className="relative mx-auto mt-7 max-w-2xl">
        <Search
          size={20}
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-link"
        />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search a model, e.g. Galaxy A15 or iPhone 13"
          aria-label="Search gadget prices"
          className="h-14 rounded-xl border-border bg-card pl-12 pr-4 text-sm shadow-sm sm:text-base"
        />
      </div>
      {q.trim() && (
        <div className="mt-4">
          <PriceTable rows={found} />
        </div>
      )}
      <div className="mt-10 grid auto-rows-fr gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        {GADGET_CATEGORIES.map((c) => (
          <Link
            key={c.slug}
            to={`/gadgets/${c.slug}`}
            className={`${card} flex flex-col transition-colors hover:border-primary/50 hover:bg-accent`}
          >
            <p className="flex items-center justify-between gap-3 text-lg font-semibold">
              {c.label}
              <ArrowUpRight
                size={20}
                aria-hidden="true"
                className="shrink-0 text-link"
              />
            </p>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {summaries.filter((s) => s.category === c.slug).length} models
              priced
            </p>
          </Link>
        ))}
      </div>
      <h2 className="mt-12 text-2xl font-bold sm:mt-16 sm:text-3xl">
        Checked recently
      </h2>
      <div className="mt-3">
        <PriceTable rows={recent} />
      </div>
      <div className="mt-12 grid auto-rows-fr gap-4 sm:mt-16 lg:grid-cols-3">
        <BuyVerifiedCard />
        <Link
          to="/tech-store"
          className={`${card} flex flex-col transition-colors hover:border-primary/50 hover:bg-accent`}
        >
          <p className="flex items-center gap-2 font-semibold">
            <Zap size={18} className="text-link" /> Our own power bank
          </p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            20,000mAh with replaceable batteries, made in Nigeria. ₦20,000 with
            free delivery.
          </p>
        </Link>
        <Link
          to="/tech-store#christmas-boxes"
          className={`${card} flex flex-col transition-colors hover:border-primary/50 hover:bg-accent`}
        >
          <p className="flex items-center gap-2 font-semibold">
            <Gift size={18} className="text-link" /> Christmas gift boxes
          </p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Power and family boxes from ₦25,000. Pre-order before 20 December.
          </p>
        </Link>
      </div>
      <p className="mt-8 text-sm text-muted-foreground">
        <Link
          to="/gadgets/how-we-check"
          className="font-medium text-link hover:underline"
        >
          How we check prices
        </Link>
      </p>
    </GadgetShell>
  );
}

/** /gadgets/$category */
export function GadgetCategory({
  category,
  summaries,
}: {
  category: string;
  summaries: GadgetSummary[];
}) {
  const brands = [
    ...new Map(summaries.map((s) => [s.brandSlug, s.brand])).entries(),
  ];
  return (
    <GadgetShell
      crumbs={[{ name: categoryLabel(category), path: `/gadgets/${category}` }]}
    >
      <h1 className="max-w-4xl text-balance text-3xl font-extrabold sm:text-5xl">
        {categoryLabel(category)} prices in Nigeria today
      </h1>
      <p className="mt-4 max-w-2xl leading-relaxed text-muted-foreground sm:text-lg">
        Price ranges by model, with the date we last checked each one.
      </p>
      {brands.length > 1 && (
        <div className="mt-5 flex flex-wrap gap-2">
          {brands.map(([slug, name]) => (
            <Link
              key={slug}
              to={`/gadgets/${category}/${slug}`}
              className="inline-flex min-h-11 items-center rounded-full border border-border bg-card px-4 py-2 text-sm font-medium transition-colors hover:border-primary/50 hover:bg-accent"
            >
              {name}
            </Link>
          ))}
        </div>
      )}
      <div className="mt-8">
        <PriceTable rows={summaries} />
      </div>
      <div className="mt-8">
        <BuyVerifiedCard />
      </div>
    </GadgetShell>
  );
}

/** /gadgets/$category/$brand */
export function GadgetBrand({
  category,
  brandSlug,
  summaries,
}: {
  category: string;
  brandSlug: string;
  summaries: GadgetSummary[];
}) {
  const brand = summaries[0]?.brand ?? brandSlug;
  return (
    <GadgetShell
      crumbs={[
        { name: categoryLabel(category), path: `/gadgets/${category}` },
        { name: brand, path: `/gadgets/${category}/${brandSlug}` },
      ]}
    >
      <h1 className="max-w-4xl text-balance text-3xl font-extrabold sm:text-5xl">
        {brand} {categoryLabel(category).toLowerCase()} prices in Nigeria today
      </h1>
      <div className="mt-8">
        <PriceTable rows={summaries} showBrand={false} />
      </div>
      <div className="mt-8">
        <BuyVerifiedCard />
      </div>
    </GadgetShell>
  );
}

/** /gadgets/$category/$brand/$model */
export function GadgetModel({
  rows,
  related,
}: {
  rows: GadgetRow[];
  related: GadgetSummary[];
}) {
  const s = summarise(rows)[0];
  const first = rows[0];
  const latest = s.checkedAt;
  const displayName = gadgetDisplayName(s);
  const faqs = [
    {
      q: `How much is the ${s.brand} ${s.model} in Nigeria today?`,
      a: `As of ${niceDate(latest)}, the ${s.model} sells for ${naira(s.low)} to ${naira(s.high)} depending on condition and storage. New, UK-used, Nigerian-used and refurbished prices are listed above with the source, verification status and date each was checked.`,
    },
    {
      q: `Where can I buy a genuine ${s.model} in Lagos?`,
      a: `Computer Village in Ikeja has the widest choice. To avoid fakes and "used as new" units, you can buy it verified through Tech Faculty: our runner checks the exact unit with you on video (IMEI, locks, battery, seal) before we pay the shop, then we deliver anywhere in Nigeria.`,
    },
    {
      q: `Is a UK-used ${s.model} a good idea?`,
      a: `A UK-used unit is cheaper and often in good condition, but check battery health, the IMEI against the box and that iCloud or Google lock is off before you pay. Our verified-buy service does these checks for you.`,
    },
    {
      q: "How do you check these prices?",
      a: "A Tech Faculty runner checks shops at Computer Village and our team checks trusted online stores. Each price shows its source and the date it was checked. We do not take paid placements.",
    },
  ];
  const productLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: displayName,
    brand: { "@type": "Brand", name: s.brand },
    category: categoryLabel(s.category),
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "NGN",
      lowPrice: s.low,
      highPrice: s.high,
      offerCount: rows.length,
      priceValidUntil: addDays(latest, 7),
      itemCondition: rows.some((r) => r.condition === "new")
        ? "https://schema.org/NewCondition"
        : "https://schema.org/UsedCondition",
      url: `${SITE_URL}${s.path}`,
    },
  };
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
  return (
    <GadgetShell
      crumbs={[
        { name: categoryLabel(s.category), path: `/gadgets/${s.category}` },
        { name: s.brand, path: `/gadgets/${s.category}/${s.brandSlug}` },
        { name: s.model, path: s.path },
      ]}
      jsonLd={[productLd, faqLd]}
    >
      <h1 className="max-w-4xl text-balance text-3xl font-extrabold sm:text-5xl">
        {displayName} price in Nigeria today
      </h1>
      <div className="mt-7 rounded-2xl border border-primary/30 bg-primary/5 p-5 sm:p-8">
        <p className="text-xl font-bold leading-relaxed sm:text-3xl">
          <span className="block">
            {naira(s.low)} – {naira(s.high)}
          </span>
          <span className="mt-2 block text-sm font-normal text-muted-foreground">
            Last checked {niceDate(latest)}
          </span>
        </p>
        <div className="mt-4 flex flex-col items-start gap-2">
          <VerificationBadge status={s.verificationStatus} source={s.source} />
          <SourceLink source={s.source} sourceUrl={s.sourceUrl} />
        </div>
      </div>
      <div
        className="relative mt-8 max-w-full overflow-auto rounded-2xl border border-border bg-card shadow-sm lg:max-h-[560px]"
        tabIndex={0}
        aria-label={`${s.model} prices`}
      >
        <table className="w-full min-w-[760px] text-sm">
          <thead className="text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th
                scope="col"
                className="bg-secondary px-5 py-4 font-semibold lg:sticky lg:top-0 lg:z-10"
              >
                Condition
              </th>
              <th
                scope="col"
                className="bg-secondary px-5 py-4 font-semibold lg:sticky lg:top-0 lg:z-10"
              >
                Variant
              </th>
              <th
                scope="col"
                className="bg-secondary px-5 py-4 font-semibold lg:sticky lg:top-0 lg:z-10"
              >
                Price
              </th>
              <th
                scope="col"
                className="bg-secondary px-5 py-4 font-semibold lg:sticky lg:top-0 lg:z-10"
              >
                Checked
              </th>
              <th
                scope="col"
                className="bg-secondary px-5 py-4 font-semibold lg:sticky lg:top-0 lg:z-10"
              >
                Source
              </th>
              <th
                scope="col"
                className="bg-secondary px-5 py-4 font-semibold lg:sticky lg:top-0 lg:z-10"
              >
                <span className="sr-only">Order</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.id}
                className="border-t border-border transition-colors hover:bg-muted/40"
              >
                <td className="px-5 py-4">
                  {CONDITION_LABEL[r.condition] ?? r.condition}
                </td>
                <td className="px-5 py-4">{r.variant ?? "—"}</td>
                <td className="px-5 py-4 align-top font-medium">
                  <div className="whitespace-nowrap">
                    {r.price_low === r.price_high
                      ? naira(r.price_low)
                      : `${naira(r.price_low)} – ${naira(r.price_high)}`}
                  </div>
                  <div className="mt-2">
                    <VerificationBadge status={r.verification_status} source={r.source} />
                  </div>
                </td>
                <td className="px-5 py-4 whitespace-nowrap text-muted-foreground">
                  {niceDate(r.checked_at)}
                </td>
                <td className="px-5 py-4 align-top text-muted-foreground">
                  <SourceLink source={r.source} sourceUrl={r.source_url} />
                </td>
                <td className="px-5 py-4 align-top">
                  <a
                    {...waLinkProps(rowMessage(r))}
                    className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap text-sm font-medium text-link hover:underline"
                  >
                    <WaIcon size={15} aria-hidden="true" /> Order this on WhatsApp
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 max-w-4xl text-sm leading-relaxed text-muted-foreground">
        Online prices are copied from public store listings on the date shown. Our Lagos runner and price checkers confirm them in shops; confirmed prices show a green Verified badge.
      </p>
      <div className="mt-10 grid auto-rows-fr gap-4 lg:grid-cols-2">
        {first.specs?.length > 0 && (
          <div className={card}>
            <h2 className="font-semibold">Key specs</h2>
            <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground">
              {first.specs.slice(0, 5).map((x) => (
                <li key={x}>• {x}</li>
              ))}
            </ul>
          </div>
        )}
        <BuyVerifiedCard message={modelMessage(s)} />
      </div>
      <h2 className="mt-12 text-2xl font-bold sm:mt-16 sm:text-3xl">
        Questions
      </h2>
      <Accordion
        type="single"
        collapsible
        className="mt-6 border-t border-border"
      >
        {faqs.map((f, i) => (
          <AccordionItem
            key={f.q}
            value={`question-${i}`}
            className="border-border"
          >
            <AccordionTrigger className="min-h-14 gap-4 py-5 text-left text-base font-semibold hover:no-underline">
              {f.q}
            </AccordionTrigger>
            <AccordionContent className="max-w-3xl pb-6 text-sm leading-relaxed text-muted-foreground sm:text-base">
              {f.a}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
      {related.length > 0 && (
        <>
          <h2 className="mt-12 text-2xl font-bold sm:mt-16 sm:text-3xl">
            Related models
          </h2>
          <div className="mt-3">
            <PriceTable rows={related} />
          </div>
        </>
      )}
    </GadgetShell>
  );
}

/** /gadgets/buy-verified */
export function BuyVerified() {
  const steps = [
    [
      "Tell us what you want",
      "Model, storage, new or UK-used, and your budget. We confirm the price and send an order ID.",
    ],
    [
      "Pay the item + service fee",
      "You pay Tech Faculty, not a stranger. Delivery is at cost.",
    ],
    [
      "Live video check",
      "Our runner checks the exact unit with you on video: IMEI against the box, iCloud/Google lock, battery health, seal and condition.",
    ],
    [
      "We pay the shop and deliver",
      "Only after you approve. If you reject the unit, we refund the item money within 24 hours (a ₦2,000 check fee applies).",
    ],
  ];
  return (
    <GadgetShell
      crumbs={[{ name: "Buy verified", path: "/gadgets/buy-verified" }]}
    >
      <h1 className="max-w-4xl text-balance text-3xl font-extrabold sm:text-5xl">
        Buy a phone or laptop from Computer Village, verified
      </h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        Get Computer Village prices without the risk of fakes or "used as new"
        units. We check it with you before anyone gets paid.
      </p>
      <div className="mt-10 grid auto-rows-fr gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        {steps.map(([t, d], i) => (
          <div key={t} className={card}>
            <p className="text-xs font-semibold text-link">Step {i + 1}</p>
            <p className="mt-1 font-semibold">{t}</p>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {d}
            </p>
          </div>
        ))}
      </div>
      <h2 className="mt-12 text-2xl font-bold sm:mt-16 sm:text-3xl">
        Service fee
      </h2>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        {VERIFIED_FEES.map((f) => (
          <div key={f.label} className={card}>
            <p className="text-sm text-muted-foreground">{f.label}</p>
            <p className="mt-1 text-2xl font-bold">{naira(f.fee)}</p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        Delivery anywhere in Nigeria at cost. Items above ₦1,000,000: ask us on
        WhatsApp.
      </p>
      <Button asChild className="mt-7 h-12 w-full px-6 font-semibold sm:w-auto">
        <a
          {...waLinkProps()}
        >
          Order on WhatsApp
        </a>
      </Button>
    </GadgetShell>
  );
}

/** /gadgets/how-we-check */
export function HowWeCheck() {
  return (
    <GadgetShell
      crumbs={[{ name: "How we check prices", path: "/gadgets/how-we-check" }]}
    >
      <h1 className="max-w-4xl text-balance text-3xl font-extrabold sm:text-5xl">
        How we check gadget prices
      </h1>
      <div className="mt-8 max-w-3xl space-y-6 text-base leading-relaxed text-muted-foreground sm:text-lg">
        <p>
          A Tech Faculty runner visits shops at Computer Village, Ikeja and
          records the asking price for each model, storage and condition (new,
          UK-used, Nigerian-used or refurbished).
        </p>
        <p>
          Our team also checks trusted online stores such as Jumia, Slot and
          others. Every price on this site shows its source and the date it was
          checked. Online prices stay labelled “Online price, not yet verified”
          until our runner or price checkers confirm them in shops.
        </p>
        <p>
          We only list a model after at least one real check, and we never take
          payment to show or rank a product. Prices change often in Nigeria, so
          always confirm before you pay, or buy verified through us.
        </p>
      </div>
    </GadgetShell>
  );
}
