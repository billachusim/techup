import type { QueryClient } from "@tanstack/react-query";
import { HelpfulLinks } from "@/components/HelpfulLinks";
import { QueryClientProvider } from "@tanstack/react-query";
import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRouteWithContext,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { Suspense, lazy, useEffect, useState, type ReactNode } from "react";

import { TooltipProvider } from "@/components/ui/tooltip";
import { CurrencyProvider } from "@/contexts/CurrencyContext";
import { UserProvider } from "@/contexts/UserContext";
import { WelcomeChooserGate } from "@/components/WelcomeChooserGate";
import { installWhatsAppClickTracking } from "@/lib/analytics";
import { captureRefFromUrl } from "@/lib/ref-code";
import { reportLovableError } from "@/lib/lovable-error-reporting";
import { DEFAULT_OG_IMAGE, LOGO_URL } from "@/lib/seo";
import NotFound from "@/pages/NotFound";
import appCss from "../styles.css?url";

/** In-memory stand-in for blocked localStorage/sessionStorage (in-app browsers). */
const STORAGE_SHIM = `(function(){function mem(){var m={};return{getItem:function(k){return Object.prototype.hasOwnProperty.call(m,k)?m[k]:null},setItem:function(k,v){m[k]=String(v)},removeItem:function(k){delete m[k]},clear:function(){m={}},key:function(i){return Object.keys(m)[i]||null},get length(){return Object.keys(m).length}}}['localStorage','sessionStorage'].forEach(function(n){try{var s=window[n],t='__tf_probe';s.setItem(t,t);s.removeItem(t)}catch(e){try{Object.defineProperty(window,n,{value:mem(),configurable:true})}catch(e2){}}})})();`;

// Toast UIs are only needed once something calls toast(), so they load after
// hydration instead of shipping in the main bundle. Both toast stores keep
// toasts raised before the Toaster mounts and show them once it does.
const Toaster = lazy(() =>
  import("@/components/ui/toaster").then((m) => ({ default: m.Toaster })),
);
const Sonner = lazy(() =>
  import("@/components/ui/sonner").then((m) => ({ default: m.Toaster })),
);

function DeferredToasters() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return (
    <Suspense fallback={null}>
      <Toaster />
      <Sonner />
    </Suspense>
  );
}

const SITE_TITLE = "Tech Faculty NG — Nigerian Tech Bootcamps & Certification";
const SITE_DESCRIPTION =
  "Get trained, certified, and employed in software, AI, data and cybersecurity. Licensed institute with nationwide in-person bootcamps and online programs.";
const OG_IMAGE = DEFAULT_OG_IMAGE;

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": ["Organization", "EducationalOrganization", "LocalBusiness"],
  name: "Tech Faculty NG",
  alternateName: "Tech Faculty",
  legalName: "Tech Faculty Hub Concepts",
  url: "https://techfaculty.ng",
  logo: LOGO_URL,
  description:
    "Tech Faculty NG is a licensed Nigerian technology training institute delivering nationwide in-person bootcamps and online programs in Software Engineering, Data Science, Cybersecurity, AI, and more. We train, certify, and place graduates into tech careers.",
  foundingDate: "2022",
  // Administrative HQ and official address: the Technology Incubation Centre, Umudim.
  // The "Tech Faculty NG" Google profile at 27 G Achusim Drive (registered office) is listed in sameAs only.
  address: {
    "@type": "PostalAddress",
    streetAddress:
      "Technology Incubation Center, Onitsha-Okigwe Expressway, by Area Command, Umudim",
    addressLocality: "Nnewi",
    postalCode: "435101",
    addressRegion: "Anambra State",
    addressCountry: "NG",
  },
  geo: { "@type": "GeoCoordinates", latitude: 6.0089671, longitude: 6.9086291 },
  hasMap: "https://www.google.com/maps/place/?q=place_id:ChIJ5ZxSzmi9QxAR23OzR7YbAkM",
  contactPoint: {
    "@type": "ContactPoint",
    telephone: "+234-806-859-7140",
    contactType: "admissions",
    availableLanguage: "English",
  },
  sameAs: [
    "https://www.linkedin.com/company/techfaculty",
    "https://x.com/TechFacultyNG",
    "https://www.facebook.com/techfacultyng",
    "https://www.instagram.com/techfacultyng/",
    "https://www.tiktok.com/@thetechfaculty",
    "https://www.youtube.com/@TheTechFaculty",
    "https://www.google.com/maps/place/?q=place_id:ChIJ5ZxSzmi9QxAR23OzR7YbAkM",
    "https://www.google.com/maps/place/?q=place_id:ChIJodXXtba9QxARPM6Tyyb02a0",
    "https://wa.me/2348068597140",
    "https://www.wikidata.org/wiki/Q141702083",
  ],
  areaServed: { "@type": "Place", name: "Nigeria" },
  knowsAbout: [
    "Software Engineering",
    "Data Science",
    "Artificial Intelligence",
    "Cybersecurity",
    "Web Development",
    "Digital Marketing",
    "Machine Learning",
    "UI/UX Design",
  ],
  memberOf: {
    "@type": "Organization",
    name: "National Board for Technology Incubation (NBTI)",
    parentOrganization: {
      "@type": "GovernmentOrganization",
      name: "Federal Ministry of Science, Technology and Innovation",
    },
  },
  hasCredential: {
    "@type": "EducationalOccupationalCredential",
    credentialCategory: "Licensed Technology Training Center",
    recognizedBy: {
      "@type": "GovernmentOrganization",
      name: "Federal Ministry of Science, Technology and Innovation",
    },
  },
};

const webSiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Tech Faculty NG",
  url: "https://techfaculty.ng",
};

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "UTF-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1.0" },
      { name: "author", content: "Tech Faculty NG" },
      {
        name: "robots",
        content:
          "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
      },
      {
        name: "google-site-verification",
        content: "E02mOgO2uC7YKjc1KT8VMhZlxiDK3Tn-8-Q-w6DVOG8",
      },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Tech Faculty NG" },
      { property: "og:locale", content: "en_NG" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
      { rel: "shortcut icon", href: "/favicon.png", type: "image/png" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      {
        rel: "alternate",
        type: "application/rss+xml",
        title: "Tech Faculty NG Blog",
        href: "https://techfaculty.ng/rss.xml",
      },
    ],
    scripts: [
      // Some in-app browsers (often inside WhatsApp, Instagram or Facebook) block site storage,
      // and reading localStorage then throws, which crashed sign-in and the dashboards. This runs
      // first and swaps in an in-memory store for that visit only (Bill/GM, 27 Nov 2026).
      { children: STORAGE_SHIM },
      {
        src: "https://www.googletagmanager.com/gtag/js?id=G-1DG9P7LVRX",
        async: true,
      },
      {
        children:
          "window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', 'G-1DG9P7LVRX');",
      },
      {
        type: "application/ld+json",
        children: JSON.stringify(organizationSchema),
      },
      { type: "application/ld+json", children: JSON.stringify(webSiteSchema) },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFound,
  errorComponent: RootErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  useEffect(() => {
    installWhatsAppClickTracking();
    // Keep a rep's or graduate's ?ref= code from whichever page they land on.
    captureRefFromUrl();
  }, []);
  return (
    <QueryClientProvider client={queryClient}>
      <UserProvider>
        <CurrencyProvider>
          <TooltipProvider>
            <DeferredToasters />
            <Outlet />
            <WelcomeChooserGate />
          </TooltipProvider>
        </CurrencyProvider>
      </UserProvider>
    </QueryClientProvider>
  );
}

function RootErrorComponent({ error, reset }: ErrorComponentProps) {
  const router = useRouter();

  useEffect(() => {
    console.error(error);
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-muted/40 px-4 py-16 text-center text-foreground">
      <p className="text-sm font-semibold uppercase tracking-widest text-link">Tech Faculty</p>
      <h1 className="text-3xl font-bold">This page didn't load</h1>
      <p className="max-w-md text-muted-foreground">
        Something went wrong while loading this page. You can try again or head
        back home.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => {
            router.invalidate();
            reset();
          }}
          className="min-h-11 rounded-md bg-primary px-6 py-3 font-semibold text-primary-foreground transition-opacity hover:opacity-90"
        >
          Try again
        </button>
        <a
          href="/"
          className="min-h-11 rounded-md border border-border px-6 py-3 font-semibold transition-colors hover:bg-muted"
        >
          Go home
        </a>
      </div>
      <HelpfulLinks />
    </div>
  );
}
