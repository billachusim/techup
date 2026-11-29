import type { ReactNode } from "react";
import { Link } from "@/lib/router-compat";
import { ChevronRight } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { SITE_URL } from "@/lib/seo";

export type Crumb = { name: string; path: string };

/** Shared frame for /gadgets pages: header, visible breadcrumbs + BreadcrumbList JSON-LD, footer. */
export default function GadgetShell({
  crumbs,
  jsonLd = [],
  children,
}: {
  crumbs: Crumb[];
  jsonLd?: object[];
  children: ReactNode;
}) {
  const all = [{ name: "Gadget prices", path: "/gadgets" }, ...crumbs];
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: all.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: `${SITE_URL}${c.path}`,
    })),
  };
  return (
    <div className="min-h-screen bg-background">
      <script type="application/ld+json">
        {JSON.stringify([breadcrumbLd, ...jsonLd])}
      </script>
      <Header />
      <main className="min-w-0 pt-20">
        <div className="container mx-auto min-w-0 max-w-6xl px-4 pb-16 pt-6 sm:pb-20 sm:pt-10">
          <nav
            aria-label="Breadcrumb"
            className="mb-8 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground"
          >
            {all.map((c, i) => (
              <span key={c.path} className="flex items-center gap-1">
                {i > 0 && <ChevronRight size={14} />}
                {i < all.length - 1 ? (
                  <Link
                    to={c.path}
                    className="inline-flex min-h-11 items-center hover:text-link hover:underline"
                  >
                    {c.name}
                  </Link>
                ) : (
                  <span className="text-foreground">{c.name}</span>
                )}
              </span>
            ))}
          </nav>
          {children}
        </div>
      </main>
      <Footer />
    </div>
  );
}
