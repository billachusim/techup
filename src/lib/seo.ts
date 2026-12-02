export const SITE_URL = "https://techfaculty.ng";

/** Social preview images live in public/og (see scripts/generate-og-images.py). */
export const ogImage = (file: string) => `${SITE_URL}/og/${file}`;

/** Sitewide/fallback share image: the same dark og-card as every page (29 Nov 2026). */
export const DEFAULT_OG_IMAGE = cardOgImage({
  title: "Train, certify and get employed in tech",
  category: "Licensed tech training",
  subtitle: "Online and campus tech courses across Nigeria, with certificates and job support.",
});

/**
 * A branded 1200x630 card drawn on demand by /api/public/og (see
 * src/lib/og-svg.ts), so any page gets a share image with its own title
 * without anyone designing or committing one. Keep the parameter order: the
 * URL is the cache key on the CDN and in WhatsApp/Facebook preview caches.
 */
export function cardOgImage(card: { title: string; category: string; subtitle: string }) {
  // v2 (29 Nov 2026): a JPEG at a plain .jpg path. WhatsApp showed the old PNG from
  // /api/public/og?... as a blurry stretched thumbnail.
  return `${SITE_URL}/og-card/${encodeOgKey(card)}.jpg`;
}

/** base64url of the card text, so the share image URL is a plain path. Decoded by /og-card/$file. */
export function encodeOgKey(card: { title: string; category: string; subtitle: string }) {
  const json = JSON.stringify({ v: 4, t: card.title.slice(0, 240), c: card.category.slice(0, 64), s: card.subtitle.slice(0, 320) });
  const bytes = new TextEncoder().encode(json);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeOgKey(key: string): { title: string; category: string; subtitle: string } | null {
  try {
    const b64 = key.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64 + "===".slice((b64.length + 3) % 4));
    const json = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
    if (typeof json?.t !== "string") return null;
    return { title: json.t, category: String(json.c ?? ""), subtitle: String(json.s ?? "") };
  } catch {
    return null;
  }
}

/** Card label by the first path segment; anything else gets the licence line. */
const OG_CATEGORIES: Record<string, string> = {
  blog: "Tech career blog",
  hubs: "Tech hubs in Nigeria",
  locations: "Campuses",
  departments: "Departments",
  events: "Tech events",
  careers: "Tech jobs",
  talent: "Talent pool · Paid tech work",
  "side-hustles": "Side hustles · Paid weekly",
  services: "Services for businesses",
  products: "Software products",
  hire: "Hire tech talent",
  "tech-store": "Tech store",
  certified: "Tech Faculty Certified",
  verify: "Certificate check",
  siwes: "SIWES & industrial training",
  "virtual-siwes": "Virtual SIWES",
  "siwes-success-kit": "SIWES Success Kit",
  dashboard: "Students",
  login: "Students",
  about: "About Tech Faculty NG",
  team: "Our team",
  outcomes: "Student outcomes",
  reports: "Research",
  "study-online-africa": "Study online",
  "school-collaborations": "Schools & universities",
  "business-partnerships": "Staff training",
  "build-in-public": "Student guide",
  "ai-data-services": "Tech Faculty AI Data",
};
const DEFAULT_OG_CATEGORY = "Licensed by FMSTI through NBTI";

export const LOGO_URL = `${SITE_URL}/logo.png`;

export const TITLE_SUFFIX = " | Tech Faculty NG";
const MAX_TITLE_LENGTH = 60;

/**
 * Every page title ends in the same brand suffix. Long names (job titles,
 * event names) are cut at a word boundary so the suffix still shows in
 * search results.
 */
export function brandTitle(title: string) {
  if (title.endsWith(TITLE_SUFFIX)) return title;
  const room = MAX_TITLE_LENGTH - TITLE_SUFFIX.length;
  let base = title.trim();
  if (base.length > room) {
    const head = base.slice(0, room + 1);
    // Prefer a natural break ("Title: subtitle", "Role (stack)"), then a word.
    const breakAt = Math.max(...[":", " —", " –", " (", " |", ","].map((s) => head.lastIndexOf(s)));
    const spaceAt = head.lastIndexOf(" ");
    const cutAt = breakAt > room / 2 ? breakAt : spaceAt > room / 2 ? spaceAt : room;
    base = base
      .slice(0, cutAt)
      .replace(/(\s+(a|an|the|and|or|of|for|in|at|to|with|&))+$/i, "")
      .replace(/[\s,—–\-:|·(]+$/, "");
    const open = base.lastIndexOf("(");
    if (open > base.lastIndexOf(")")) base = base.slice(0, open).trimEnd();
  }
  return `${base}${TITLE_SUFFIX}`;
}

export interface PageHeadOptions {
  /** Page name; " | Tech Faculty NG" is appended by brandTitle(). */
  title: string;
  description: string;
  /** Path starting with "/" — used for canonical + og:url. */
  path: string;
  /**
   * Share image. Leave it out and the page gets a branded card with its own
   * title (see cardOgImage); missing pages fall back to DEFAULT_OG_IMAGE.
   */
  image?: string | undefined;
  /** Headline on the generated card when it should differ from `title`. */
  ogTitle?: string | undefined;
  /** Small label above the card headline; defaults by path section. */
  ogCategory?: string | undefined;
  /** Line under the card headline; defaults to `description`. */
  ogSubtitle?: string | undefined;
  /** "website" (default) or "article" etc. */
  type?: string;
  noindex?: boolean;
  /** With noindex: still let crawlers follow the page's links. */
  follow?: boolean;
  /** ISO dates for articles (article:published_time / modified_time). */
  publishedTime?: string;
  modifiedTime?: string;
}

/**
 * Server-rendered per-page metadata for TanStack route `head()`.
 * Tags here are emitted in the initial HTML, so social crawlers
 * (WhatsApp, Facebook, LinkedIn, X) see page-specific previews.
 */
export function pageHead(opts: PageHeadOptions) {
  const url = `${SITE_URL}${opts.path}`;
  const title = brandTitle(opts.title);
  const image = opts.image ?? pageCardImage(opts);
  return {
    meta: [
      { title },
      { name: "description", content: opts.description },
      ...(opts.noindex
        ? [
            {
              name: "robots",
              content: opts.follow ? "noindex, follow" : "noindex, nofollow",
            },
          ]
        : []),
      { property: "og:title", content: title },
      { property: "og:description", content: opts.description },
      { property: "og:type", content: opts.type ?? "website" },
      { property: "og:url", content: url },
      { property: "og:image", content: image },
      { property: "og:image:secure_url", content: image },
      { property: "og:image:type", content: image.endsWith(".png") ? "image/png" : "image/jpeg" },
      { property: "og:image:alt", content: title },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: opts.description },
      { name: "twitter:image", content: image },
      ...(opts.publishedTime
        ? [{ property: "article:published_time", content: opts.publishedTime }]
        : []),
      ...(opts.modifiedTime
        ? [{ property: "article:modified_time", content: opts.modifiedTime }]
        : []),
    ],
    links: [{ rel: "canonical", href: url }],
  };
}

const MISSING_PAGE = /not found|not available/i;

function pageCardImage(opts: PageHeadOptions) {
  if (opts.noindex && (MISSING_PAGE.test(opts.title) || MISSING_PAGE.test(opts.description))) {
    return DEFAULT_OG_IMAGE;
  }
  const section = opts.path.split("/")[1] ?? "";
  return cardOgImage({
    title: (opts.ogTitle ?? opts.title).replace(TITLE_SUFFIX, "").trim(),
    category: opts.ogCategory ?? OG_CATEGORIES[section] ?? DEFAULT_OG_CATEGORY,
    subtitle: opts.ogSubtitle ?? opts.description,
  });
}
