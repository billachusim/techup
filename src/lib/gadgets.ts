import { getSupabase } from "@/integrations/supabase/lazy";

/**
 * Gadget price mirror (techfaculty.ng/gadgets, Bill 29 Nov 2026). Prices come only from real,
 * dated checks in public.gadget_prices (Computer Village runner or online stores). A model
 * appears only once it has at least one active check: no invented prices.
 */
export const GADGET_CATEGORIES = [
  { slug: "phones", label: "Phones" },
  { slug: "laptops", label: "Laptops" },
  { slug: "power-banks", label: "Power banks" },
  { slug: "accessories", label: "Accessories" },
] as const;
export type GadgetCategory = (typeof GADGET_CATEGORIES)[number]["slug"];
export const categoryLabel = (slug: string) => GADGET_CATEGORIES.find((c) => c.slug === slug)?.label ?? slug;
export const isGadgetCategory = (slug: string): slug is GadgetCategory => GADGET_CATEGORIES.some((c) => c.slug === slug);

export const CONDITION_LABEL: Record<string, string> = {
  new: "New",
  uk_used: "UK-used",
  ng_used: "Nigerian-used",
  refurbished: "Refurbished",
};

export type GadgetVerificationStatus = "online_unverified" | "verified";
export type GadgetCondition = "new" | "uk_used" | "ng_used" | "refurbished";

export type GadgetRow = {
  id: string;
  category: GadgetCategory;
  brand: string;
  brand_slug: string;
  model: string;
  slug: string;
  variant: string | null;
  condition: GadgetCondition;
  price_low: number;
  price_high: number;
  checked_at: string;
  checked_by: string | null;
  source: string;
  source_url: string | null;
  verification_status: GadgetVerificationStatus;
  specs: string[];
  notes: string | null;
};

export type GadgetSummary = {
  category: GadgetCategory;
  brand: string;
  brandSlug: string;
  model: string;
  slug: string;
  low: number;
  high: number;
  checkedAt: string;
  offers: number;
  path: string;
  source: string;
  sourceUrl: string | null;
  verificationStatus: GadgetVerificationStatus;
  variants: string[];
  conditions: GadgetCondition[];
};

/** Service fee for verified buying: ₦5,000 under ₦300k, ₦10,000 from ₦300k to ₦1M. */
export const VERIFIED_FEES = [
  { upTo: 300_000, fee: 5_000, label: "Items under ₦300,000" },
  { upTo: 1_000_000, fee: 10_000, label: "Items from ₦300,000 to ₦1,000,000" },
];

export const gadgetPath = (r: { category: string; brand_slug?: string; brandSlug?: string; slug: string }) =>
  `/gadgets/${r.category}/${r.brand_slug ?? r.brandSlug}/${r.slug}`;

export const gadgetDisplayName = (r: { brand: string; model: string }) =>
  r.model.toLowerCase().startsWith(`${r.brand.toLowerCase()} `) ? r.model : `${r.brand} ${r.model}`;

export const gadgetSourceLabel = (source: string) => {
  if (source === "computer_village") return "Computer Village";
  const store = source.replace(/^online:/, "");
  return store ? store.charAt(0).toUpperCase() + store.slice(1) : source;
};

export const gadgetVerificationLabel = (status: GadgetVerificationStatus, source: string) => {
  if (status === "online_unverified") return "Online price, not yet verified";
  return source === "computer_village" ? "Verified at Computer Village" : "Verified";
};

const COLUMNS = "id, category, brand, brand_slug, model, slug, variant, condition, price_low, price_high, checked_at, checked_by, source, source_url, verification_status, specs, notes";

export async function fetchGadgetRows(filter: { category?: string; brand?: string; slug?: string } = {}): Promise<GadgetRow[]> {
  const supabase = await getSupabase();
  // gadget_prices is new and not in the generated types yet.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let q = (supabase as any).from("gadget_prices").select(COLUMNS).eq("active", true);
  if (filter.category) q = q.eq("category", filter.category);
  if (filter.brand) q = q.eq("brand_slug", filter.brand);
  if (filter.slug) q = q.eq("slug", filter.slug);
  const { data, error } = await q.order("checked_at", { ascending: false }).limit(2000);
  if (error) throw new Error(error.message);
  return (data ?? []) as GadgetRow[];
}

/** One line per model: overall low/high, latest check date and number of price checks. */
export function summarise(rows: GadgetRow[]): GadgetSummary[] {
  const byKey = new Map<string, GadgetSummary>();
  for (const r of rows) {
    const key = `${r.category}/${r.brand_slug}/${r.slug}`;
    const s = byKey.get(key);
    if (!s) {
      byKey.set(key, {
        category: r.category,
        brand: r.brand,
        brandSlug: r.brand_slug,
        model: r.model,
        slug: r.slug,
        low: r.price_low,
        high: r.price_high,
        checkedAt: r.checked_at,
        offers: 1,
        path: gadgetPath(r),
        source: r.source,
        sourceUrl: r.source_url,
        verificationStatus: r.verification_status,
        variants: r.variant?.trim() ? [r.variant.trim()] : [],
        conditions: [r.condition],
      });
    } else {
      s.low = Math.min(s.low, r.price_low);
      s.high = Math.max(s.high, r.price_high);
      if (r.checked_at > s.checkedAt) {
        s.checkedAt = r.checked_at;
        s.source = r.source;
        s.sourceUrl = r.source_url;
      }
      if (r.verification_status === "online_unverified") s.verificationStatus = "online_unverified";
      s.offers++;
      if (r.variant?.trim() && !s.variants.includes(r.variant.trim())) s.variants.push(r.variant.trim());
      if (!s.conditions.includes(r.condition)) s.conditions.push(r.condition);
    }
  }
  return [...byKey.values()].sort((a, b) => a.brand.localeCompare(b.brand) || a.model.localeCompare(b.model));
}

export const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;
export const niceDate = (iso: string) =>
  new Date(iso + (iso.length === 10 ? "T12:00:00" : "")).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
export const addDays = (iso: string, days: number) => {
  const d = new Date(iso + (iso.length === 10 ? "T12:00:00Z" : ""));
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};
