import { useState } from "react";
import { Link } from "@/lib/router-compat";
import {
  MapPin,
  Globe,
  Building2,
  ExternalLink,
  ArrowRight,
} from "lucide-react";
import { Job, employmentLabel, locationLabel, salaryLabel } from "@/lib/jobs";
import { platformFor } from "@/data/jobPlatforms";
import ApplyDialog from "@/components/jobs/ApplyDialog";
import { Badge } from "@/components/ui/badge";

const JobCard = ({ job }: { job: Job }) => {
  const pay = salaryLabel(job);
  const platform = platformFor(job.source_platform);
  const [applyOpen, setApplyOpen] = useState(false);
  return (
    <article className="group flex h-full flex-col rounded-2xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-link">
      <div className="mb-4 flex items-start justify-between gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          {job.source_platform}
        </span>
        <Badge
          variant="secondary"
          className="whitespace-nowrap text-[11px] font-medium"
        >
          {employmentLabel(job.employment_type)}
        </Badge>
      </div>

      <div className="space-y-1.5">
        <h3 className="text-lg font-semibold leading-snug tracking-tight group-hover:text-link">
          <Link to={`/careers/jobs/${job.slug}`}>{job.title}</Link>
        </h3>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Building2 size={13} /> {job.company}
        </p>
      </div>

      <p className="mb-5 mt-3 line-clamp-3 flex-1 text-sm leading-relaxed text-muted-foreground">
        {job.description}
      </p>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          {job.is_remote ? <Globe size={13} /> : <MapPin size={13} />}
          {locationLabel(job)}
        </span>
        {pay && <span className="font-medium text-foreground">{pay}</span>}
      </div>

      <div className="mt-5 flex min-h-11 items-center justify-between gap-3 border-t border-border pt-4">
        <Link
          to={`/careers/jobs/${job.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-link"
          aria-label={`View details for ${job.title} at ${job.company}`}
        >
          View role <ArrowRight size={14} />
        </Link>
        {platform ? (
          <button
            type="button"
            onClick={() => setApplyOpen(true)}
            className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-muted-foreground transition-colors hover:text-link"
            aria-label={`Apply for ${job.title} at ${job.company}`}
          >
            Apply
          </button>
        ) : (
          <a
            href={job.source_url}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="inline-flex min-h-11 items-center gap-1 px-2 text-sm font-medium text-muted-foreground transition-colors hover:text-link"
            aria-label={`Apply for ${job.title} on ${job.source_platform}`}
          >
            Apply <ExternalLink size={12} />
          </a>
        )}
      </div>

      {platform && (
        <ApplyDialog
          open={applyOpen}
          onOpenChange={setApplyOpen}
          platform={platform}
          jobTitle={job.title}
          jobUrl={job.source_url}
        />
      )}
    </article>
  );
};

export default JobCard;
