import { useMemo, useState } from "react";
import { Link } from "@/lib/router-compat";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ChristmasBoxes from "@/components/store/ChristmasBoxes";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import ProductCard from "@/components/store/ProductCard";
import ProductDialog from "@/components/store/ProductDialog";
import {
  storeProducts,
  STORE_CATEGORIES,
  storeWhatsAppUrl,
  formatNaira,
  type StoreProduct,
  type StoreCategory,
} from "@/data/storeProducts";
import {
  MessageCircle,
  Truck,
  MapPin,
  Banknote,
  Search,
  ShieldCheck,
} from "lucide-react";
import {
  Breadcrumbs,
  PUBLIC_CARD,
  PUBLIC_CONTAINER,
  PublicHero,
} from "@/components/public/PublicLayout";

const CANONICAL = "https://techfaculty.ng/tech-store";

const priceOf = (slug: string) =>
  formatNaira(storeProducts.find((p) => p.slug === slug)?.price ?? 0);

const faqs = [
  {
    q: "How do I buy from the Tech Faculty tech store?",
    a: "Tap “Order on WhatsApp” on any product. That opens a chat with the product and its naira price already written in the message. We confirm availability, take your delivery address, agree payment and dispatch the order. You do not need an account or an online checkout to buy from us.",
  },
  {
    q: "Do you deliver nationwide in Nigeria?",
    a: "Yes. We deliver to every state in Nigeria through trusted courier partners. Delivery usually takes 1–2 working days within the South East and Lagos, and 2–4 working days to other states. The fee depends on your location and the item's size, and we tell you the exact amount before you pay.",
  },
  {
    q: "Is pay on delivery available?",
    a: "Yes, pay on delivery is available for most locations and most items. For high-value items such as laptops, we may ask for a part payment to cover logistics, and you pay the balance when the item reaches you. We confirm on WhatsApp which option applies to your order before dispatch.",
  },
  {
    q: "Can I pick up my order instead of paying for delivery?",
    a: "Yes, and pickup is free. Collect your order at our Nnewi headquarters or at any Technology Incubation Centre where we operate, including Onitsha, Awka, Enugu, Owerri, Aba, Abakaliki, Abuja, Lagos and other major cities. Tell us your preferred centre in the WhatsApp chat and we confirm when it is ready.",
  },
  {
    q: "What is the Tech Faculty power bank and why is it different?",
    a: `It is a ${priceOf("battery-bank-replaceable-power-bank")} 20,000mAh power bank assembled by our Hardware & Robotics Department in Nnewi. Instead of a sealed battery that dies and becomes waste, you open it and replace the 18650 or AA batteries yourself, so one casing lasts for years. It comes with a one-year battery replacement guarantee.`,
  },
  {
    q: "Are the laptops new or used?",
    a: `Our student laptops are tested, refurbished business-class machines, commonly called UK-used, from ${priceOf("student-business-laptop-core-i5")} for a Core i5 with 8GB RAM and a 256GB SSD. Each one is cleaned, battery-checked and set up with Windows, VS Code, Python and Chrome, and comes with three months of hardware support.`,
  },
  {
    q: "Do Tech Faculty students get a discount?",
    a: "Yes. Send your Faculty ID in the WhatsApp chat and we apply the current student price on accessories and learning kits before you pay. You receive a Faculty ID when you create your Tech Faculty account, so new students can claim the discount from their first order onwards.",
  },
  {
    q: "Can I order in bulk for a school, church or company?",
    a: "Yes. We handle bulk orders of custom phone cases, robotics kits, headsets and laptops for schools, churches, companies and NGOs, with bulk pricing and proper invoices. Message us on WhatsApp with the product and quantity you need, and we send a written quote in naira before you commit to anything.",
  },
  {
    q: "Do the products have a warranty?",
    a: "Yes. Accessories carry a 7-day replacement window for defects, laptops carry three months of hardware support, and the power bank carries a one-year battery replacement guarantee at our centres. Keep your receipt or your WhatsApp order chat as proof of purchase when you bring an item back.",
  },
];

const TechStore = () => {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<StoreCategory | "All">("All");
  const [active, setActive] = useState<StoreProduct | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return storeProducts.filter((product) => {
      const matchesCategory =
        category === "All" || product.category === category;
      const matchesQuery =
        !q ||
        product.name.toLowerCase().includes(q) ||
        product.shortDescription.toLowerCase().includes(q) ||
        product.keywords.some((keyword) => keyword.toLowerCase().includes(q));
      return matchesCategory && matchesQuery;
    });
  }, [query, category]);

  const cheapest = Math.min(...storeProducts.map((p) => p.price));

  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Tech Faculty NG Tech Store — Affordable Tech Products in Nigeria",
    numberOfItems: storeProducts.length,
    itemListElement: storeProducts.map((product, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "Product",
        name: product.name,
        description: product.shortDescription,
        category: product.category,
        brand: { "@type": "Brand", name: "Tech Faculty NG" },
        image: product.images.map((image) =>
          image.src.startsWith("http")
            ? image.src
            : `https://techfaculty.ng${image.src}`,
        ),
        offers: {
          "@type": "Offer",
          price: product.price,
          priceCurrency: "NGN",
          availability: product.inStock
            ? "https://schema.org/InStock"
            : "https://schema.org/OutOfStock",
          url: CANONICAL,
          areaServed: { "@type": "Country", name: "Nigeria" },
          seller: {
            "@type": "Organization",
            name: "Tech Faculty NG",
            url: "https://techfaculty.ng",
          },
        },
      },
    })),
  };

  const storeSchema = {
    "@context": "https://schema.org",
    "@type": "Store",
    name: "Tech Faculty NG Tech Store",
    description:
      "Affordable tech products in Nigeria — locally assembled power banks, student laptops, laptop accessories, custom phone cases and robotics kits. Order on WhatsApp with nationwide delivery and pay on delivery.",
    url: CANONICAL,
    telephone: "+2348068597140",
    currenciesAccepted: "NGN",
    paymentAccepted: "Cash on delivery, Bank transfer",
    priceRange: `${formatNaira(cheapest)}+`,
    address: {
      "@type": "PostalAddress",
      streetAddress:
        "Technology Incubation Centre, NBTI South-East Zonal Office",
      addressLocality: "Nnewi",
      addressRegion: "Anambra",
      postalCode: "435101",
      addressCountry: "NG",
    },
    areaServed: { "@type": "Country", name: "Nigeria" },
    parentOrganization: {
      "@type": "Organization",
      name: "Tech Faculty NG",
      url: "https://techfaculty.ng",
    },
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.q,
      acceptedAnswer: { "@type": "Answer", text: faq.a },
    })),
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: "https://techfaculty.ng",
      },
      { "@type": "ListItem", position: 2, name: "Tech Store", item: CANONICAL },
    ],
  };

  return (
    <div className="min-h-screen bg-background">
      <>
        <script type="application/ld+json">
          {JSON.stringify(storeSchema)}
        </script>
        <script type="application/ld+json">
          {JSON.stringify(itemListSchema)}
        </script>
        <script type="application/ld+json">{JSON.stringify(faqSchema)}</script>
        <script type="application/ld+json">
          {JSON.stringify(breadcrumbSchema)}
        </script>
      </>

      <Header />

      <main className="pb-20 pt-20">
        {/* Hero */}
        <section className={`${PUBLIC_CONTAINER} pb-16 pt-6 sm:pt-10`}>
          <Breadcrumbs
            items={[{ label: "Home", href: "/" }, { label: "Tech Store" }]}
          />
          <PublicHero
            eyebrow={
              <Badge variant="secondary" className="px-3 py-1">
                Prices in Naira · Order on WhatsApp
              </Badge>
            }
            title="Tech Store — Affordable Tech Gear in Nigeria"
            description="The everyday tech Nigerians actually search for: our locally assembled 20,000mAh power bank, tested student laptops, laptop accessories, custom phone cases printed in Nigeria, and robotics kits from our Hardware & Robotics department. Pick what you need, message us on WhatsApp, and we deliver."
          >
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 border-t border-border pt-6 text-xs text-muted-foreground sm:text-sm">
              <span className="flex items-center gap-2">
                <Truck size={16} className="text-link" /> Nationwide delivery
              </span>
              <span className="flex items-center gap-2">
                <Banknote size={16} className="text-link" /> Pay on delivery
                available
              </span>
              <span className="flex items-center gap-2">
                <MapPin size={16} className="text-link" /> Pickup at Technology
                Incubation Centres
              </span>
              <span className="flex items-center gap-2">
                <ShieldCheck size={16} className="text-link" /> Tested before
                dispatch
              </span>
            </div>
            <div className="mx-auto mt-8 grid max-w-xl gap-3 sm:grid-cols-2">
              <Button asChild size="lg" className="h-12 rounded-xl">
                <a
                  href={storeWhatsAppUrl(
                    "Hello Tech Faculty, I want to buy from your tech store. Please send me what is currently available and prices.",
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle size={18} /> Chat with a sales rep
                </a>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 rounded-xl bg-background"
              >
                <Link to="/locations">Find a pickup centre</Link>
              </Button>
            </div>
          </PublicHero>
        </section>

        <ChristmasBoxes />

        <section className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          <Link to="/gadgets" className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 text-sm transition-colors hover:bg-accent">
            <span><span className="font-semibold">Gadget prices in Nigeria today</span> <span className="text-muted-foreground">· phones, laptops and power banks, checked at Computer Village</span></span>
            <span className="font-semibold text-link">See prices →</span>
          </Link>
        </section>

        {/* Search & filter */}
        <section
          className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8"
          aria-label="Search and filter products"
        >
          <div className={`${PUBLIC_CARD} p-4 sm:p-5`}>
            <div className="relative">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search power bank, laptop, phone case, headset…"
                aria-label="Search products"
                className="pl-9"
              />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {(["All", ...STORE_CATEGORIES] as const).map((option) => (
                <Button
                  key={option}
                  size="sm"
                  variant={category === option ? "default" : "outline"}
                  onClick={() => setCategory(option)}
                >
                  {option}
                </Button>
              ))}
            </div>
          </div>
        </section>

        {/* Products */}
        <section
          className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-10"
          aria-label="Products"
        >
          <h2 className="mb-6 text-2xl font-bold">
            {category === "All" ? "All products" : category}{" "}
            <span className="text-base font-normal text-muted-foreground">
              ({filtered.length})
            </span>
          </h2>

          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-10 text-center">
              <p className="text-muted-foreground">
                Nothing matches that search. Tell us what you need on WhatsApp
                and we will source it for you.
              </p>
              <Button asChild className="mt-4">
                <a
                  href={storeWhatsAppUrl(
                    `Hello Tech Faculty, I am looking for: ${query || "a specific tech product"}. Can you source it for me?`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle className="mr-2" size={18} /> Request it on
                  WhatsApp
                </a>
              </Button>
            </div>
          ) : (
            <div className="grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((product) => (
                <ProductCard
                  key={product.slug}
                  product={product}
                  onOpenDetails={setActive}
                />
              ))}
            </div>
          )}
        </section>

        {/* How ordering works */}
        <section
          className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-10"
          aria-label="How ordering works"
        >
          <h2 className="text-2xl font-bold">How ordering works</h2>
          <div className="mt-6 grid auto-rows-fr gap-4 md:grid-cols-3">
            {[
              {
                step: "1",
                title: "Message us on WhatsApp",
                body: "Tap “Order on WhatsApp” on any product. The product name and price are already in the message — just hit send.",
              },
              {
                step: "2",
                title: "Confirm details & payment",
                body: "We confirm stock, delivery cost to your location, and how you want to pay: bank transfer, or pay on delivery where available.",
              },
              {
                step: "3",
                title: "Delivery or free pickup",
                body: "We dispatch nationwide within 1–4 working days, or you collect free at any Technology Incubation Centre near you.",
              },
            ].map((item) => (
              <div key={item.step} className={`${PUBLIC_CARD} h-full p-6`}>
                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 font-bold text-primary">
                  {item.step}
                </div>
                <h3 className="font-semibold">{item.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Delivery & pickup */}
        <section
          className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-10"
          aria-label="Delivery, payment and pickup"
        >
          <div className="rounded-2xl border border-border bg-muted/30 p-5 shadow-sm sm:p-8">
            <h2 className="text-2xl font-bold">
              Delivery, payment &amp; pickup
            </h2>
            <div className="mt-5 grid gap-6 md:grid-cols-3">
              <div>
                <h3 className="flex items-center gap-2 font-semibold">
                  <Truck size={18} className="text-primary" /> Nationwide
                  delivery
                </h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  We ship to all 36 states and the FCT. 1–2 working days across
                  the South East and Lagos, 2–4 working days elsewhere. You get
                  the exact delivery fee before you pay anything.
                </p>
              </div>
              <div>
                <h3 className="flex items-center gap-2 font-semibold">
                  <Banknote size={18} className="text-primary" /> Pay on
                  delivery
                </h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  Pay on delivery is available for most locations and items. For
                  high-value items like laptops we may take a part payment for
                  logistics, and you settle the balance on arrival.
                </p>
              </div>
              <div>
                <h3 className="flex items-center gap-2 font-semibold">
                  <MapPin size={18} className="text-primary" /> Free centre
                  pickup
                </h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  Collect free from our Nnewi headquarters or any Technology
                  Incubation Centre we operate from — Onitsha, Awka, Enugu,
                  Owerri, Aba, Abakaliki, Abuja, Lagos and more.{" "}
                  <Link to="/locations" className="text-link underline">
                    See all centres
                  </Link>
                  .
                </p>
              </div>
            </div>
            <p className="mt-6 text-sm text-muted-foreground">
              Studying with us? Send your Faculty ID in the chat to get the
              current student price on accessories and learning kits.
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section
          className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-10"
          aria-label="Frequently asked questions"
        >
          <h2 className="text-2xl font-bold">Frequently asked questions</h2>
          <Accordion
            type="single"
            collapsible
            className={`${PUBLIC_CARD} mt-6 px-5 sm:px-6`}
          >
            {faqs.map((faq, index) => (
              <AccordionItem key={faq.q} value={`faq-${index}`}>
                <AccordionTrigger className="text-left">
                  {faq.q}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground">
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>

        {/* Final CTA */}
        <section className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-10">
          <div className={`${PUBLIC_CARD} rounded-3xl p-6 text-center sm:p-10`}>
            <h2 className="text-2xl font-bold md:text-3xl">Ready to order?</h2>
            <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
              Send one message and we handle the rest — availability, delivery
              to your address or free pickup, and payment on delivery where
              available.
            </p>
            <Button asChild size="lg" className="mt-6">
              <a
                href={storeWhatsAppUrl(
                  "Hello Tech Faculty, I want to place an order from your tech store. Please help me.",
                )}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle className="mr-2" size={18} /> Order on WhatsApp
              </a>
            </Button>
          </div>
        </section>
      </main>

      <ProductDialog
        product={active}
        onOpenChange={(open) => !open && setActive(null)}
      />
      <Footer />
    </div>
  );
};

export default TechStore;
