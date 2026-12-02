import { useMemo, useState } from "react";
import { Link, useParams } from "@/lib/router-compat";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink, Search, UserPlus } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import JobCard from "@/components/jobs/JobCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { platformBySlug } from "@/data/jobPlatforms";
import { fetchJobs } from "@/lib/jobs";

const ExternalPlatformJobs = () => {
  const { platformSlug } = useParams();
  const platform = platformBySlug(platformSlug);
  const [search, setSearch] = useState("");
  const { data: jobs = [], isLoading } = useQuery({
    queryKey: ["external-platform-jobs", platformSlug],
    queryFn: () => fetchJobs(),
    enabled: Boolean(platform),
    staleTime: 1000 * 60 * 30,
  });

  const platformJobs = useMemo(() => {
    if (!platform) return [];
    const sources = new Set(platform.match.map((item) => item.toLowerCase()));
    const query = search.trim().toLowerCase();
    return jobs.filter((job) => {
      if (!sources.has(job.source_platform.toLowerCase())) return false;
      if (!query) return true;
      return `${job.title} ${job.company} ${job.description} ${job.tags.join(" ")} ${job.location ?? ""}`
        .toLowerCase()
        .includes(query);
    });
  }, [jobs, platform, search]);

  if (!platform) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto max-w-3xl px-4 pb-20 pt-32 text-center">
          <h1 className="text-3xl font-bold">Platform not found</h1>
          <Link to="/careers"><Button className="mt-6">Return to Careers</Button></Link>
        </main>
        <Footer />
      </div>
    );
  }

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: platform.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };

  return (
    <div className="min-h-screen bg-background">
      <script type="application/ld+json">{JSON.stringify(faqSchema)}</script>
      <Header />
      <main className="px-4 pb-20 pt-24">
        <div className="container mx-auto max-w-6xl">
          <Link to="/careers" className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-link">
            <ArrowLeft size={14} /> Back to Tech Faculty Careers
          </Link>

          <section className="mb-12 max-w-3xl space-y-5">
            <p className="text-sm font-semibold text-primary">Independent work platform</p>
            <h1 className="text-3xl font-bold md:text-5xl">{platform.keyword} for African Talent</h1>
            <p className="text-base leading-relaxed text-muted-foreground md:text-lg">
              {platform.about} These listings are hosted and managed by {platform.name}, not Tech Faculty.
            </p>
            <a href={platform.signupUrl} target="_blank" rel="noopener noreferrer nofollow" className="inline-block">
              <Button size="lg" className="h-auto min-h-11 max-w-full whitespace-normal py-2.5 text-center"><UserPlus className="mr-2" size={18} /> Create a {platform.name} account <ExternalLink className="ml-2" size={16} /></Button>
            </a>
            <p className="text-sm text-muted-foreground">
              Waiting for approval there? <Link to="/talent" className="font-medium text-link hover:underline">Earn from Tech Faculty paid tasks</Link> in the meantime: a free entry task first, then weekly pay. We never charge you to join.
            </p>
          </section>

          <section aria-labelledby="platform-jobs-heading">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 id="platform-jobs-heading" className="text-2xl font-bold">Available listings</h2>
                <p className="mt-1 text-sm text-muted-foreground">Apply on {platform.name}. Availability can change without notice.</p>
              </div>
              <div className="relative w-full sm:w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
                <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search these jobs" className="pl-9" />
              </div>
            </div>

            {isLoading ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 3 }).map((_, index) => <div key={index} className="h-56 animate-pulse rounded-lg border border-border bg-card" />)}
              </div>
            ) : platformJobs.length ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {platformJobs.map((job) => <JobCard key={job.id} job={job} />)}
              </div>
            ) : (
              <div className="rounded-lg border border-border bg-card p-10 text-center text-muted-foreground">
                {search ? "No listings match your search." : `No ${platform.name} listings are open right now. New roles are added every week, and you can create your account now so you're ready.`}
              </div>
            )}
          </section>

          <section aria-labelledby="platform-faq-heading" className="mt-16 max-w-3xl">
            <h2 id="platform-faq-heading" className="mb-6 text-2xl font-bold">{platform.name} FAQ</h2>
            <div className="space-y-5">
              {platform.faqs.map((f) => (
                <div key={f.q}>
                  <h3 className="font-semibold">{f.q}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{f.a}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default ExternalPlatformJobs;