import { businessPrice, getService, type Service } from "@/data/services";

/**
 * Business onboarding (Bill, 28 Nov 2026): every business gets a "starter pack" of our
 * services matched to its sector and the needs it ticks, shown at our normal prices.
 * Slugs are from src/data/services.ts (all services).
 */

export const BUSINESS_SECTORS: { id: string; label: string; pack: string[] }[] = [
  { id: "beauty", label: "Salon, spa, beauty or fashion", pack: ["google-business-profile-setup", "whatsapp-status-videos", "whatsapp-ai-agent", "menu-price-list-design", "facebook-instagram-ads"] },
  { id: "food", label: "Restaurant, food or drinks", pack: ["menu-price-list-design", "google-business-profile-setup", "product-photography", "whatsapp-business-catalogue-setup", "flyer-distribution"] },
  { id: "retail", label: "Shop, supermarket or online seller", pack: ["whatsapp-business-catalogue-setup", "product-photo-editing", "ecommerce-store-setup", "whatsapp-ai-agent", "facebook-instagram-ads"] },
  { id: "school", label: "School, tutoring or training", pack: ["business-website-build", "school-outreach", "ai-customer-service-chatbot", "social-media-management", "website-security-scan"] },
  { id: "health", label: "Clinic, pharmacy or health", pack: ["google-business-profile-setup", "business-website-build", "whatsapp-ai-agent", "data-backup-setup", "ndpr-privacy-review"] },
  { id: "church", label: "Church, NGO or community", pack: ["whatsapp-status-videos", "youtube-video-editing", "event-photography", "social-media-management", "business-website-build"] },
  { id: "property", label: "Real estate, hotel or shortlet", pack: ["business-website-build", "product-photography", "facebook-instagram-ads", "google-business-profile-setup", "whatsapp-ai-agent"] },
  { id: "services", label: "Professional services (law, finance, consulting)", pack: ["business-website-build", "linkedin-profile-optimisation", "business-email-security", "domain-email-setup", "copywriting"] },
  { id: "tech", label: "Tech, startup or app", pack: ["mobile-app-testing", "penetration-testing", "website-usability-testing", "app-store-publishing", "ugc-video-ads"] },
  { id: "other", label: "Something else", pack: ["google-business-profile-setup", "business-website-build", "whatsapp-ai-agent", "flyer-graphic-design", "social-media-management"] },
];

/** The needs a business can tick in one tap, each tied to the services that answer it. */
export const BUSINESS_NEEDS: { id: string; label: string; services: string[] }[] = [
  { id: "customers", label: "More customers", services: ["google-business-profile-setup", "facebook-instagram-ads", "lead-generation", "flyer-distribution"] },
  { id: "online", label: "Be found on Google", services: ["google-business-profile-setup", "local-seo-citations", "seo-audit"] },
  { id: "website", label: "A website or online store", services: ["business-website-build", "landing-page-build", "ecommerce-store-setup"] },
  { id: "social", label: "Social media and videos", services: ["social-media-management", "whatsapp-status-videos", "short-form-video-editing", "ugc-video-ads"] },
  { id: "design", label: "Flyers, logo or price list", services: ["flyer-graphic-design", "logo-brand-kit-design", "menu-price-list-design"] },
  { id: "replies", label: "Reply customers faster (WhatsApp)", services: ["whatsapp-ai-agent", "whatsapp-business-catalogue-setup", "customer-support-replies"] },
  { id: "staff", label: "Staff or interns", services: ["cv-screening", "virtual-assistant-hourly"] },
  { id: "records", label: "Records, accounts or data", services: ["google-sheets-crm", "bookkeeping-entries", "data-entry-spreadsheet"] },
  { id: "security", label: "Security (hacked accounts, website)", services: ["social-account-security", "website-security-scan", "penetration-testing"] },
  { id: "ai", label: "Use AI in my business", services: ["ai-training-for-staff", "workflow-automation", "ai-customer-service-chatbot"] },
];

export type MatchedService = { slug: string; name: string; price: number; unit: string };

const toMatched = (svc: Service): MatchedService => ({
  slug: svc.slug,
  name: svc.name,
  price: businessPrice(svc),
  unit: svc.unit,
});

/** Up to `limit` services: needs first (in the order ticked), then the sector pack. */
export function matchServices(sector: string | null | undefined, needs: string[], limit = 6): MatchedService[] {
  const fromNeeds = needs.flatMap((n) => BUSINESS_NEEDS.find((x) => x.id === n || x.label === n)?.services ?? []);
  const pack = (BUSINESS_SECTORS.find((s) => s.id === sector) ?? BUSINESS_SECTORS[BUSINESS_SECTORS.length - 1]).pack;
  const seen = new Set<string>();
  const out: MatchedService[] = [];
  for (const slug of [...fromNeeds, ...pack]) {
    if (seen.has(slug)) continue;
    seen.add(slug);
    const svc = getService(slug);
    if (svc) out.push(toMatched(svc));
    if (out.length >= limit) break;
  }
  return out;
}

/** Business ID (Bill, 29 Nov 2026): BZ + the first 8 characters of the business record id. */
export const businessIdFor = (id: string) => "BZ" + id.replace(/-/g, "").slice(0, 8).toUpperCase();

/** Same rule as the database's business_phone_key(): digits only, Nigerian numbers as 234... */
export function phoneKey(phone: string): string {
  const d = phone.replace(/\D/g, "");
  if (/^0[789][01]\d{8}$/.test(d)) return "234" + d.slice(1);
  if (/^[789][01]\d{8}$/.test(d)) return "234" + d;
  return d;
}
