import { Gift, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CHRISTMAS_BOXES, christmasOrdersOpen, type ChristmasBox } from "@/data/christmasBoxes";
import { formatNaira, storeWhatsAppUrl } from "@/data/storeProducts";
import { SITE_URL } from "@/lib/seo";

const orderUrl = (b: ChristmasBox) =>
  storeWhatsAppUrl(
    `Hello Tech Faculty, I want to pre-order the ${b.name} (${formatNaira(b.price)}). How many: 1. Delivery to: . Referred by (name, if any): `,
  );

/** Christmas box pre-orders on /tech-store (29 Nov 2026). Hidden after orders close on 20 Dec. */
export default function ChristmasBoxes() {
  if (!christmasOrdersOpen()) return null;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "OfferCatalog",
    name: "Christmas gift boxes (pre-order)",
    itemListElement: CHRISTMAS_BOXES.map((b) => ({
      "@type": "Offer",
      name: b.name,
      price: b.price,
      priceCurrency: "NGN",
      availability: "https://schema.org/PreOrder",
      url: `${SITE_URL}/tech-store#christmas-boxes`,
    })),
  };
  return (
    <section id="christmas-boxes" className="mx-auto w-full max-w-6xl scroll-mt-24 px-4 sm:px-6 lg:px-8" aria-labelledby="christmas-boxes-heading">
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-link">
          <Gift size={16} /> Christmas pre-order
        </p>
        <h2 id="christmas-boxes-heading" className="mt-2 text-2xl font-bold">Christmas gift boxes</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Pay in full to order. Orders close 20 December, delivery 21-23 December (nationwide by GUO, Lagos by rider). Delivery is extra, at cost. Ordering 10 or more for staff? Ask for a company quote on WhatsApp.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {CHRISTMAS_BOXES.map((b) => (
            <div key={b.slug} className="flex h-full flex-col rounded-xl border border-border bg-background p-4">
              <p className="text-sm font-semibold">{b.name}</p>
              <p className="mt-1 text-xl font-bold">{formatNaira(b.price)}</p>
              <ul className="mt-3 flex-1 space-y-1 text-xs text-muted-foreground">
                {b.contents.map((c) => (
                  <li key={c}>• {c}</li>
                ))}
              </ul>
              <Button asChild size="sm" className="mt-4 w-full">
                <a href={orderUrl(b)} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="mr-1.5" size={14} /> Pre-order
                </a>
              </Button>
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs text-muted-foreground">Final contents may vary slightly with market prices; the value stays the same.</p>
      </div>
    </section>
  );
}
