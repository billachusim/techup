import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ExternalLink, Smartphone } from "lucide-react";
import { Link } from "@/lib/router-compat";
import { Sparkles } from "lucide-react";
import {
  Breadcrumbs,
  PUBLIC_CARD,
  PUBLIC_CONTAINER,
  PUBLIC_SECTION,
  PublicHero,
} from "@/components/public/PublicLayout";
import {
  apps as products,
  isWebOnly,
  type AppProduct as Product,
} from "@/data/apps";

const mobileApps = products.filter((p) => !isWebOnly(p));
const webApps = products.filter((p) => isWebOnly(p));

const PlayStoreBadge = ({ href }: { href: string }) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className={`inline-block transition-opacity hover:opacity-80 ${href === "#" ? "opacity-50 pointer-events-none" : ""}`}
    aria-label="Get it on Google Play"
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
);

const AppStoreBadge = ({ href }: { href: string }) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className={`inline-block transition-opacity hover:opacity-80 ${href === "#" ? "opacity-50 pointer-events-none" : ""}`}
    aria-label="Download on the App Store"
  >
    <img
      src="https://developer.apple.com/assets/elements/badges/download-on-the-app-store.svg"
      alt="Download on the App Store"
      width={120}
      height={40}
      loading="lazy"
      decoding="async"
      className="mt-2 h-[34px] w-auto"
    />
  </a>
);

const ProductCard = ({ product }: { product: Product }) => (
  <Card className="group flex h-full flex-col overflow-hidden rounded-2xl border-border bg-card shadow-sm transition-colors hover:border-link">
    {/* Accent bar */}
    <div className={`h-1.5 bg-gradient-to-r ${product.accent}`} />

    {product.previewImage && (
      <div className="w-full aspect-[2/1] overflow-hidden bg-muted">
        <img
          src={product.previewImage}
          alt={`${product.name} preview`}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
          decoding="async"
          width={1200}
          height={600}
        />
      </div>
    )}

    <CardContent className="flex flex-1 flex-col space-y-4 p-5 sm:p-6">
      <div>
        <h3 className="text-xl font-bold">{product.name}</h3>
        <p className="text-sm text-primary font-medium">{product.tagline}</p>
        <p className="text-xs text-muted-foreground mt-0.5">
          by {product.developer}
        </p>
      </div>

      <p className="text-sm text-muted-foreground leading-relaxed">
        {product.description}
      </p>

      {(product.rating || product.downloads) && (
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          {product.rating && (
            <span className="bg-muted px-2 py-1 rounded">{product.rating}</span>
          )}
          {product.downloads && (
            <span className="bg-muted px-2 py-1 rounded">
              {product.downloads} downloads
            </span>
          )}
        </div>
      )}

      {/* Store badges */}
      <div className="flex flex-wrap items-center gap-2">
        {product.links.web && (
          <Button asChild size="sm" className="gap-1.5">
            <a
              href={product.links.web}
              target="_blank"
              rel="noopener noreferrer"
            >
              {isWebOnly(product)
                ? `Open ${product.name}`
                : "Use it on the web"}{" "}
              <ExternalLink size={14} />
            </a>
          </Button>
        )}
        {product.links.playstore && (
          <PlayStoreBadge href={product.links.playstore} />
        )}
        {product.links.appstore && (
          <AppStoreBadge href={product.links.appstore} />
        )}
      </div>

      <Link
        to={`/products/${product.slug}`}
        className="mt-auto inline-block border-t border-border pt-4 text-sm font-medium text-link hover:underline"
      >
        About {product.name}, features and FAQ →
      </Link>
    </CardContent>
  </Card>
);

const Products = () => {
  return (
    <>
      <>
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: "Software Products — Tech Faculty NG",
            description:
              "Portfolio of mobile and web apps built by Tech Faculty NG, including Dear Claire, Alter Ego, Eavesdrop, AI Clopedia, ExamsAi.ng, SkillFlow, UnilagLife, Pet Care Card, Baby Care Cards, Plant Care Cards and AutoPR.",
            url: "https://techfaculty.ng/products",
            hasPart: products.map((p) => ({
              "@type": "SoftwareApplication",
              name: p.name,
              description: p.description,
              applicationCategory: p.category,
              operatingSystem: isWebOnly(p)
                ? "Web browser"
                : p.links.web
                  ? "Web, Android"
                  : "iOS, Android",
              url: `https://techfaculty.ng/products/${p.slug}`,
            })),
          })}
        </script>
      </>

      <Header />

      <main className="pt-20">
        {/* Hero */}
        <section className={`${PUBLIC_CONTAINER} pb-16 pt-6 sm:pt-10`}>
          <Breadcrumbs
            items={[{ label: "Home", href: "/" }, { label: "Products" }]}
          />
          <PublicHero
            eyebrow={
              <span className="inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-1.5 text-sm font-medium text-foreground">
                <Smartphone size={14} /> Software Portfolio
              </span>
            }
            title="Our Software Products"
            description="Mobile and web apps built by Tech Faculty, Social Faculty and PR Faculty: social, AI, learning and self-discovery apps on the App Store, Google Play and the web."
          />
        </section>

        {/* Product Grid */}
        <section className={PUBLIC_CONTAINER} aria-labelledby="our-apps">
          <h2 id="our-apps" className="text-2xl md:text-3xl font-bold mb-6">
            Mobile apps
          </h2>
          <div className="grid auto-rows-fr grid-cols-1 gap-4 md:grid-cols-2">
            {mobileApps.map((product) => (
              <ProductCard key={product.name} product={product} />
            ))}
          </div>

          <h2
            id="web-apps"
            className="text-2xl md:text-3xl font-bold mb-6 mt-16"
          >
            Web apps
          </h2>
          <div className="grid auto-rows-fr grid-cols-1 gap-4 md:grid-cols-2">
            {webApps.map((product) => (
              <ProductCard key={product.name} product={product} />
            ))}
          </div>

          <p className="text-center text-sm text-muted-foreground mt-12">
            More products coming soon.
          </p>
        </section>

        {/* Our Partners */}
        <section className={`${PUBLIC_CONTAINER} ${PUBLIC_SECTION}`}>
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 text-sm text-primary font-medium bg-primary/10 px-4 py-1.5 rounded-full mb-4">
              <Sparkles size={14} /> Our Partners
            </div>
            <h2 className="text-3xl md:text-4xl font-bold">
              Tools we partner with
            </h2>
            <p className="text-muted-foreground mt-2 max-w-2xl mx-auto">
              World-class platforms we've teamed up with to bring more value to
              our community.
            </p>
          </div>

          <div className="grid auto-rows-fr gap-4 md:grid-cols-2">
            <Card className={`${PUBLIC_CARD} group h-full overflow-hidden`}>
              <div className="h-1.5 bg-gradient-to-r from-cyan-500 to-teal-600" />
              <CardContent className="flex flex-1 flex-col space-y-4 p-5 sm:p-6">
                <div>
                  <h3 className="text-xl font-bold">Tiny People AI</h3>
                  <p className="text-sm text-primary font-medium">
                    Your personal AI agent on WhatsApp, Telegram & iMessage
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    by Natura Inc · Partnered with Tech Faculty
                  </p>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  We've partnered with Natura Inc to bring Tiny People AI to
                  users across Nigeria and Africa — a powerful AI agent you talk
                  to from the apps you already use.
                </p>
                <Button asChild size="sm" className="gap-1.5">
                  <Link to="/tinypeople">
                    Learn more about Tiny People AI <ExternalLink size={14} />
                  </Link>
                </Button>
              </CardContent>
            </Card>

            <Card className={`${PUBLIC_CARD} group h-full overflow-hidden`}>
              <div className="h-1.5 bg-gradient-to-r from-pink-500 to-fuchsia-600" />
              <CardContent className="flex flex-1 flex-col space-y-4 p-5 sm:p-6">
                <div>
                  <h3 className="text-xl font-bold">Lovable</h3>
                  <p className="text-sm text-primary font-medium">
                    Build production apps with AI
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Recommended by Tech Faculty
                  </p>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Lovable is the AI platform we use to ship real production
                  apps. Describe what you want, iterate in plain English, and
                  publish in minutes.
                </p>
                <Button asChild size="sm" className="gap-1.5">
                  <Link to="/lovable">
                    Learn more about Lovable <ExternalLink size={14} />
                  </Link>
                </Button>
              </CardContent>
            </Card>

            {/* Bill, 6 Dec 2026: we run on Claude Ultra. Plain link until we have a referral link to use. */}
            <Card className={`${PUBLIC_CARD} group h-full overflow-hidden`}>
              <div className="h-1.5 bg-gradient-to-r from-orange-400 to-amber-600" />
              <CardContent className="flex flex-1 flex-col space-y-4 p-5 sm:p-6">
                <div>
                  <h3 className="text-xl font-bold">Claude (Anthropic)</h3>
                  <p className="text-sm text-primary font-medium">
                    The AI that helps run and automate our systems
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Recommended by Tech Faculty · we use the Ultra plan
                  </p>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Claude by Anthropic is the subscription we use every day to
                  write code, review work, answer messages and automate our
                  operations. The Ultra plan gives the most usage for teams that
                  lean on it all day.
                </p>
                <Button asChild size="sm" className="gap-1.5">
                  <a href="https://claude.com/pricing" target="_blank" rel="noopener noreferrer">
                    See Claude plans <ExternalLink size={14} />
                  </a>
                </Button>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
};

export default Products;
