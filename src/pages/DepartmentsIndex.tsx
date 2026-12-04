import { Link } from "@/lib/router-compat";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Clock, Users } from "lucide-react";
import { departments } from "@/data/departments";
import {
  Breadcrumbs,
  PUBLIC_CONTAINER,
  PUBLIC_SECTION,
  PublicHero,
} from "@/components/public/PublicLayout";

const url = "https://techfaculty.ng/departments";

const DepartmentsIndex = () => {
  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Tech Faculty NG Departments",
    numberOfItems: departments.length,
    itemListElement: departments.map((d, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: `${d.title} Department`,
      url: `${url}/${d.slug}`,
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
        item: "https://techfaculty.ng/",
      },
      { "@type": "ListItem", position: 2, name: "Departments", item: url },
    ],
  };

  return (
    <div className="min-h-screen bg-background">
      <>
        <script type="application/ld+json">
          {JSON.stringify(itemListSchema)}
        </script>
        <script type="application/ld+json">
          {JSON.stringify(breadcrumbSchema)}
        </script>
      </>
      <Header />
      <main className="pt-20">
        <section className={`${PUBLIC_CONTAINER} pb-12 pt-6 sm:pt-10`}>
          <Breadcrumbs
            items={[{ label: "Home", href: "/" }, { label: "Departments" }]}
          />
          <PublicHero
            title={
              <>
                Our <span className="text-gradient">Departments</span>
              </>
            }
            description="Eleven departments, one philosophy: AI for everything. Every programme runs online, hybrid, or on campus inside a Technology Incubation Centre, and every graduate leaves with projects, a verifiable certificate, and access to our jobs board. Pick a department to see the full curriculum, tools, salaries, and how to join."
          />
        </section>

        <section className={`${PUBLIC_CONTAINER} ${PUBLIC_SECTION} pt-4`}>
          <div className="grid auto-rows-fr gap-4 md:grid-cols-2 lg:grid-cols-3">
            {departments.map((d) => (
              <Link
                key={d.slug}
                to={`/departments/${d.slug}`}
                className="group flex h-full flex-col rounded-2xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-link sm:p-6"
              >
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <Badge variant="secondary" className="px-3 py-1 text-[11px]">
                    {d.difficulty}
                  </Badge>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock size={12} /> {d.duration}
                  </span>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Users size={12} /> {d.enrollment}
                  </span>
                </div>
                <h2 className="text-lg font-semibold tracking-tight group-hover:text-link">
                  {d.title}
                </h2>
                <p className="mb-6 mt-3 flex-1 text-sm leading-relaxed text-muted-foreground">
                  {d.tagline}
                </p>
                <span className="mt-auto inline-flex items-center justify-between gap-1 border-t border-border pt-4 text-sm font-medium text-link">
                  Enter department <ArrowRight size={14} />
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

export default DepartmentsIndex;
