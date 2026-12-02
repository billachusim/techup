import { ArrowRight, BriefcaseBusiness } from "lucide-react";
import LeaderboardLink from "@/components/talent/LeaderboardLink";
import { Link } from "@/lib/router-compat";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import RoleCard from "@/components/talent/RoleCard";
import { fetchPublishedRoles, isSideHustleRole } from "@/lib/talent";
import JobCard from "@/components/jobs/JobCard";
import { fetchJobs } from "@/lib/jobs";
import { pickGlobalJobs, pickMarketplaceRoles } from "@/lib/home-roles";

const LatestJobs = () => {
  const { data: roles = [], isLoading } = useQuery({
    queryKey: ["talent-roles-home", "jobs-only"],
    // Bill, 2 Dec 2026: real Tech Faculty jobs only; side hustles live on /side-hustles.
    queryFn: () => fetchPublishedRoles().then((list) => list.filter((role) => !isSideHustleRole(role.slug))),
    staleTime: 1000 * 60 * 10,
  });
  const { data: jobs = [] } = useQuery({
    queryKey: ["jobs-home-top"],
    queryFn: () => fetchJobs(300),
    staleTime: 1000 * 60 * 10,
  });
  const featured = pickMarketplaceRoles(roles, 3);
  const global = pickGlobalJobs(jobs, 6 - featured.length);

  return (
    <section className="border-y border-border bg-muted/30 px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
      <div className="mx-auto w-full max-w-6xl space-y-8 sm:space-y-10">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Open roles for African talent</h2>
          <p className="mx-auto mt-3 max-w-2xl leading-relaxed text-muted-foreground">
            Paid Tech Faculty roles plus selected global remote AI and software contracts open to African talent.
          </p>
        </div>

        {isLoading ? (
          <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => <div key={index} className="h-56 animate-pulse rounded-2xl border border-border bg-card" />)}
          </div>
        ) : featured.length + global.length > 0 ? (
          <div className="grid items-start gap-4 text-left sm:grid-cols-2 lg:grid-cols-3 [&>article]:rounded-2xl [&>article]:shadow-sm">
            {featured.map((role) => <RoleCard key={role.id} role={role} />)}
            {global.map((job) => <JobCard key={job.id} job={job} />)}
          </div>
        ) : (
          <div className="rounded-2xl border border-border bg-card p-8 text-center text-muted-foreground shadow-sm">
            New openings are added as businesses submit approved work.
          </div>
        )}

        <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild className="h-12 w-full gap-2 bg-gradient-green hover:opacity-90 sm:w-auto"><Link to="/careers">Browse Careers <ArrowRight size={16} /></Link></Button>
          <Button asChild variant="outline" className="h-12 w-full gap-2 bg-background sm:w-auto"><Link to="/hire"><BriefcaseBusiness size={16} /> Companies: hire talent</Link></Button>
        </div>
        <div className="mt-4 text-center">
          <LeaderboardLink />
        </div>
      </div>
    </section>
  );
};

export default LatestJobs;