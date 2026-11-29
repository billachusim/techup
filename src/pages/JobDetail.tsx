import { Link, useParams } from "@/lib/router-compat";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Building2,
  Globe,
  MapPin,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ApplySteps from "@/components/jobs/ApplySteps";
import {
  Breadcrumbs,
  PUBLIC_CARD,
  PUBLIC_CONTAINER,
  PUBLIC_SECTION,
  PublicSectionHeading,
} from "@/components/public/PublicLayout";
import { platformFor } from "@/data/jobPlatforms";
import {
  fetchJobBySlug,
  employmentLabel,
  locationLabel,
  salaryLabel,
  jobPostingSchema,
} from "@/lib/jobs";

const JobDetail = () => {
  const { slug = "" } = useParams();

  const { data: job, isLoading } = useQuery({
    queryKey: ["job", slug],
    queryFn: () => fetchJobBySlug(slug),
    enabled: !!slug,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className={`${PUBLIC_CONTAINER} max-w-3xl pb-20 pt-28`}>
          <div className="mb-4 h-8 w-2/3 animate-pulse rounded-xl border border-border bg-card" />
          <div className="h-48 animate-pulse rounded-2xl border border-border bg-card" />
        </main>
        <Footer />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main
          className={`${PUBLIC_CONTAINER} max-w-3xl space-y-6 pb-20 pt-32 text-center`}
        >
          <h1 className="text-2xl font-bold md:text-3xl">
            This role is no longer listed
          </h1>
          <p className="text-muted-foreground">
            It may have been filled or removed from the source platform.
          </p>
          <Link to="/careers">
            <Button>Browse open roles</Button>
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const pay = salaryLabel(job);
  const platform = platformFor(job.source_platform);
  const title = `${job.title} at ${job.company}`;

  return (
    <div className="min-h-screen bg-background">
      <>
        <script type="application/ld+json">
          {JSON.stringify(jobPostingSchema(job))}
        </script>
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "Home",
                item: "https://techfaculty.ng/",
              },
              {
                "@type": "ListItem",
                position: 2,
                name: "Careers",
                item: "https://techfaculty.ng/careers",
              },
              {
                "@type": "ListItem",
                position: 3,
                name: title,
                item: `https://techfaculty.ng/careers/jobs/${job.slug}`,
              },
            ],
          })}
        </script>
      </>
      <Header />
      <main className="pt-20">
        <article
          className={`${PUBLIC_CONTAINER} max-w-4xl pb-16 pt-6 sm:pb-20 sm:pt-10`}
        >
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Careers", href: "/careers" },
              { label: job.title },
            ]}
          />
          <Link
            to={platform ? `/careers/platforms/${platform.slug}` : "/careers"}
            className="mb-5 inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground hover:text-link"
          >
            <ArrowLeft size={14} /> Back to{" "}
            {platform ? `${platform.name} jobs` : "Careers"}
          </Link>

          <header className={`${PUBLIC_CARD} p-5 sm:p-8`}>
            <Badge
              variant="secondary"
              className="mb-5 px-3 py-1 text-xs font-medium"
            >
              Sourced from {job.source_platform}
            </Badge>
            <h1 className="text-balance text-3xl font-extrabold tracking-tight sm:text-4xl">
              {job.title}
            </h1>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Building2 size={15} /> {job.company}
              </span>
              <span className="flex items-center gap-1.5">
                {job.is_remote ? <Globe size={15} /> : <MapPin size={15} />}{" "}
                {locationLabel(job)}
              </span>
              <Badge
                variant="outline"
                className="bg-primary/10 text-foreground"
              >
                {employmentLabel(job.employment_type)}
              </Badge>
              {pay && (
                <Badge
                  variant="outline"
                  className="border-primary/30 bg-primary/10 px-3 py-1 text-foreground"
                >
                  {pay}
                </Badge>
              )}
            </div>
          </header>

          <section className={`${PUBLIC_SECTION} pb-0`}>
            <PublicSectionHeading title="About this role" align="left" />
            <div className="whitespace-pre-line leading-8 text-muted-foreground">
              {job.description}
            </div>
          </section>

          {job.tags?.length > 0 && (
            <section className="mt-10">
              <PublicSectionHeading title="Skills mentioned" align="left" />
              <div className="flex flex-wrap gap-2">
                {job.tags.map((t) => (
                  <Badge
                    key={t}
                    variant="outline"
                    className="px-3 py-1.5 text-xs text-muted-foreground"
                  >
                    {t}
                  </Badge>
                ))}
              </div>
            </section>
          )}

          <section className={`${PUBLIC_CARD} mt-12 space-y-4 p-5 sm:p-8`}>
            <h2 className="text-xl font-semibold tracking-tight">
              Apply for this role
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Applications are handled on {job.source_platform}. Follow the
              steps below to apply.
            </p>

            {platform ? (
              <ApplySteps
                platform={platform}
                jobUrl={job.source_url}
                jobTitle={job.title}
              />
            ) : (
              <a
                href={job.source_url}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="block"
              >
                <Button className="h-12 w-full rounded-xl sm:w-auto">
                  Apply on {job.source_platform}{" "}
                  <ExternalLink size={14} className="ml-2" />
                </Button>
              </a>
            )}

            <p className="border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
              This is an independent third-party listing. Tech Faculty does not
              manage its hiring process.
            </p>
          </section>
        </article>
      </main>
      <Footer />
    </div>
  );
};

export default JobDetail;
