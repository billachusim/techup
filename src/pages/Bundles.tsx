import { Link, useParams } from "@/lib/router-compat";
import { CheckCircle2, MessageCircle, Package } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import ServiceBriefForm from "@/components/services/ServiceBriefForm";
import { BUNDLES, bundlePrice, bundleServices, getBundle, type Bundle } from "@/data/bundles";
import { businessPrice } from "@/data/services";
import { naira } from "@/lib/fees";
import { talentWhatsAppUrl } from "@/lib/talent";
import { SITE_URL } from "@/lib/seo";

const waOrder = (b: Bundle) =>
  talentWhatsAppUrl(`Hello Tech Faculty, I want the ${b.name} (${naira(bundlePrice(b))}). I'd like to use code FIRST20 for 20% off my first order.`);

function BundleCard({ b }: { b: Bundle }) {
  return (
    <div className="flex h-full flex-col rounded-xl border border-border bg-card p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-primary">{b.forWho}</p>
      <h2 className="mt-2 text-lg font-bold">{b.name}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{b.summary}</p>
      <ul className="mt-4 flex-1 space-y-2 text-sm">
        {bundleServices(b).map((s) => (
          <li key={s.slug} className="flex items-start gap-2">
            <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-primary" />
            <span>{s.name}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-2xl font-bold">{naira(bundlePrice(b))}</p>
      <p className="text-xs text-muted-foreground">One price for all three. First order 20% off with FIRST20.</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Link to={`/services/bundles/${b.slug}`}>
          <Button className="w-full">Pay now</Button>
        </Link>
        <a href={waOrder(b)} target="_blank" rel="noopener noreferrer">
          <Button variant="outline" className="w-full">
            <MessageCircle className="mr-1.5" size={15} /> WhatsApp
          </Button>
        </a>
      </div>
    </div>
  );
}

/** /services/bundles: pay-to-start bundles by business type (29 Nov 2026). */
export function BundlesIndex() {
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Services", item: `${SITE_URL}/services` },
        { "@type": "ListItem", position: 2, name: "Starter packs", item: `${SITE_URL}/services/bundles` },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "OfferCatalog",
      name: "Business starter packs",
      itemListElement: BUNDLES.map((b) => ({
        "@type": "Offer",
        name: b.name,
        price: bundlePrice(b),
        priceCurrency: "NGN",
        url: `${SITE_URL}/services/bundles/${b.slug}`,
      })),
    },
  ];
  return (
    <div className="min-h-screen bg-background">
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      <Header />
      <main className="pt-20">
        <section className="px-4 py-12">
          <div className="container mx-auto max-w-6xl">
            <p className="flex items-center gap-2 text-sm font-semibold text-primary">
              <Package size={16} /> Starter packs for businesses
            </p>
            <h1 className="mt-2 text-3xl font-bold md:text-4xl">Pay once, get started this week</h1>
            <p className="mt-3 max-w-2xl text-muted-foreground">
              Three services most businesses in your line need first, done by vetted Tech Faculty talent. One price, pay online or order on WhatsApp.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {BUNDLES.map((b) => (
                <BundleCard key={b.slug} b={b} />
              ))}
            </div>
            <p className="mt-8 text-sm text-muted-foreground">
              Need something else? <Link to="/services" className="font-medium text-link hover:underline">See all 107 services</Link> or{" "}
              <Link to="/business" className="font-medium text-link hover:underline">register your business</Link> to see what fits you.
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

/** /services/bundles/$slug: one bundle with its Pay now form. */
export function BundleDetail() {
  const { slug } = useParams<{ slug: string }>();
  const b = slug ? getBundle(slug) : undefined;
  if (!b) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto max-w-3xl px-4 pt-28 text-center">
          <h1 className="text-2xl font-bold">Pack not found</h1>
          <Link to="/services/bundles" className="mt-4 inline-block text-link hover:underline">See all starter packs</Link>
        </main>
        <Footer />
      </div>
    );
  }
  const items = bundleServices(b);
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Services", item: `${SITE_URL}/services` },
        { "@type": "ListItem", position: 2, name: "Starter packs", item: `${SITE_URL}/services/bundles` },
        { "@type": "ListItem", position: 3, name: b.name, item: `${SITE_URL}/services/bundles/${b.slug}` },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "Service",
      name: b.name,
      description: b.summary,
      provider: { "@type": "Organization", name: "Tech Faculty NG", url: SITE_URL },
      areaServed: { "@type": "Country", name: "Nigeria" },
      offers: { "@type": "Offer", price: bundlePrice(b), priceCurrency: "NGN", url: `${SITE_URL}/services/bundles/${b.slug}` },
    },
  ];
  return (
    <div className="min-h-screen bg-background">
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      <Header />
      <main className="pt-20">
        <section className="px-4 py-12">
          <div className="container mx-auto grid max-w-6xl gap-10 lg:grid-cols-2">
            <div className="space-y-5">
              <Link to="/services/bundles" className="text-sm text-muted-foreground hover:text-foreground">← All starter packs</Link>
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">{b.forWho}</p>
              <h1 className="text-3xl font-bold md:text-4xl">{b.name}</h1>
              <p className="text-muted-foreground">{b.summary}</p>
              <div className="space-y-2">
                {items.map((s) => (
                  <Link key={s.slug} to={`/services/${s.slug}`} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-4 hover:bg-accent">
                    <span className="flex items-center gap-2 text-sm font-medium">
                      <CheckCircle2 size={16} className="shrink-0 text-primary" /> {s.name}
                    </span>
                    <span className="text-xs text-muted-foreground">{naira(businessPrice(s))}</span>
                  </Link>
                ))}
              </div>
              <p className="text-2xl font-bold">{naira(bundlePrice(b))} <span className="text-sm font-normal text-muted-foreground">for all three</span></p>
              <a href={waOrder(b)} target="_blank" rel="noopener noreferrer">
                <Button variant="outline"><MessageCircle className="mr-2" size={16} /> Order on WhatsApp</Button>
              </a>
            </div>
            <div>
              <ServiceBriefForm slug={b.slug} serviceName={b.name} priceFrom={bundlePrice(b)} unit="per pack" />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
