import { ArrowLeft, CheckCircle2, ExternalLink } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import NotFound from "@/pages/NotFound";
import { Link, useParams } from "@/lib/router-compat";
import { apps, getApp, isWebOnly } from "@/data/apps";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SITE_URL } from "@/lib/seo";
import {
  Breadcrumbs,
  PUBLIC_CARD,
  PUBLIC_CONTAINER,
  PUBLIC_SECTION,
  PublicSectionHeading,
} from "@/components/public/PublicLayout";

const ProductDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const app = slug ? getApp(slug) : undefined;
  if (!app) return <NotFound />;

  const others = apps.filter((a) => a.slug !== app.slug);
  const pageUrl = `${SITE_URL}/products/${app.slug}`;
  const appLd = {
    "@context": "https://schema.org",
    "@type": isWebOnly(app) ? "WebApplication" : "MobileApplication",
    name: app.name,
    alternateName: `${app.name}: ${app.tagline}`,
    description: app.summary,
    url: pageUrl,
    operatingSystem: isWebOnly(app)
      ? "Web browser"
      : [
          app.links.web && "Web",
          app.links.playstore && "Android",
          app.links.appstore && "iOS",
        ]
          .filter(Boolean)
          .join(", "),
    applicationCategory: app.category,
    image: app.previewImage ? `${SITE_URL}${app.previewImage}` : undefined,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    installUrl: app.links.playstore ?? app.links.web,
    sameAs: [app.links.web, app.links.playstore, app.links.appstore].filter(
      Boolean,
    ),
    publisher: { "@type": "Organization", name: "Tech Faculty", url: SITE_URL },
    author: { "@type": "Organization", name: app.developer },
  };
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: app.faq.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <div className="min-h-screen bg-background">
      <script type="application/ld+json">{JSON.stringify(appLd)}</script>
      <script type="application/ld+json">{JSON.stringify(faqLd)}</script>
      <Header />
      <main className="pt-20">
        <section
          className={`${PUBLIC_CONTAINER} max-w-4xl pb-16 pt-6 sm:pt-10`}
        >
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Products", href: "/products" },
              { label: app.name },
            ]}
          />
          <Link
            to="/products"
            className="mb-5 inline-flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground hover:text-link"
          >
            <ArrowLeft size={14} /> All products
          </Link>

          <div className={`${PUBLIC_CARD} overflow-hidden rounded-3xl`}>
            <div className={`h-1.5 bg-gradient-to-r ${app.accent}`} />
            {app.previewImage && (
              <div className="aspect-[2/1] w-full overflow-hidden bg-muted">
                <img
                  src={app.previewImage}
                  alt={`${app.name} preview`}
                  width={1200}
                  height={600}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </div>
            )}
            <div className="space-y-5 p-5 sm:p-8">
              <div>
                <Badge variant="secondary" className="mb-4 px-3 py-1">
                  {app.category}
                </Badge>
                <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                  {app.name}
                </h1>
                <p className="mt-2 text-lg font-medium text-link">
                  {app.tagline}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  by {app.developer}
                </p>
              </div>
              <p className="leading-relaxed text-muted-foreground">
                {app.summary}
              </p>

              {(app.rating || app.downloads) && (
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  {app.rating && (
                    <span className="rounded bg-muted px-2 py-1">
                      {app.rating}
                    </span>
                  )}
                  {app.downloads && (
                    <span className="rounded bg-muted px-2 py-1">
                      {app.downloads} downloads
                    </span>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 border-t border-border pt-5">
                {app.links.web && (
                  <Button asChild className="h-12 rounded-xl">
                    <a
                      href={app.links.web}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {isWebOnly(app)
                        ? `Open ${app.name}`
                        : "Use it on the web"}{" "}
                      <ExternalLink size={16} />
                    </a>
                  </Button>
                )}
                {app.links.playstore && (
                  <a
                    href={app.links.playstore}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Get ${app.name} on Google Play`}
                    className="inline-block hover:opacity-80"
                  >
                    <img
                      src="https://play.google.com/intl/en_us/badges/static/images/badges/en_badge_web_generic.png"
                      alt="Get it on Google Play"
                      width={646}
                      height={250}
                      loading="lazy"
                      decoding="async"
                      className="h-[50px] w-auto"
                    />
                  </a>
                )}
                {app.links.appstore && (
                  <a
                    href={app.links.appstore}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Download ${app.name} on the App Store`}
                    className="inline-block hover:opacity-80"
                  >
                    <img
                      src="https://developer.apple.com/assets/elements/badges/download-on-the-app-store.svg"
                      alt="Download on the App Store"
                      width={120}
                      height={40}
                      loading="lazy"
                      decoding="async"
                      className="h-[50px] w-auto"
                    />
                  </a>
                )}
              </div>
            </div>
          </div>
        </section>

        <section
          className={`${PUBLIC_CONTAINER} max-w-4xl pb-12`}
          aria-labelledby="features"
        >
          <PublicSectionHeading
            id="features"
            title={`What you can do with ${app.name}`}
            align="left"
          />
          <ul className="grid auto-rows-fr gap-3 sm:grid-cols-2">
            {app.features.map((f) => (
              <li
                key={f}
                className={`${PUBLIC_CARD} flex items-start gap-2 p-4 text-sm leading-relaxed text-muted-foreground`}
              >
                <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-link" />{" "}
                {f}
              </li>
            ))}
          </ul>
        </section>

        <section
          className={`${PUBLIC_CONTAINER} max-w-4xl ${PUBLIC_SECTION}`}
          aria-labelledby="faq"
        >
          <PublicSectionHeading
            id="faq"
            title="Frequently asked questions"
            align="left"
          />
          <div className="space-y-3">
            {app.faq.map((f) => (
              <details key={f.q} className={`${PUBLIC_CARD} px-5 py-4`}>
                <summary className="min-h-8 cursor-pointer font-semibold">
                  {f.q}
                </summary>
                <p className="mt-3 leading-relaxed text-muted-foreground">
                  {f.a}
                </p>
              </details>
            ))}
          </div>
        </section>

        <section
          className={`${PUBLIC_CONTAINER} border-t border-border py-16 sm:py-20`}
        >
          <PublicSectionHeading title="More products from us" align="left" />
          <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((o) => (
              <Link
                key={o.slug}
                to={`/products/${o.slug}`}
                className={`${PUBLIC_CARD} h-full p-5 font-semibold leading-relaxed transition-colors hover:border-link hover:text-link`}
              >
                {o.name}:{" "}
                <span className="block mt-2 text-sm font-normal text-muted-foreground">
                  {o.tagline}
                </span>
              </Link>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default ProductDetail;
