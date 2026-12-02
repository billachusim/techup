import { ArrowRight } from "lucide-react";
import { Link } from "@/lib/router-compat";
import { Button } from "@/components/ui/button";
import { SERVICE_CATEGORIES, servicesInCategory } from "@/data/services";
import { familyShortLabel } from "@/lib/family-filter";
import { jobPlatforms } from "@/data/jobPlatforms";

// /careers (founder, 2 Dec 2026): our own jobs lead the page; below them, side hustle
// families as small cards; outside platforms last, as smaller cards. No phone-start pitch here
// (founder: that wording lives only where tasks already exist).

type HustleProps = { title?: string; intro?: string; showTalentLink?: boolean };

// Also used on /talent (Bill, 2 Dec 2026) with its own heading and without the link back to /talent.
export function CareersSideHustles({
  title = "Side hustles while you wait",
  intro = "While you wait for a full-time role, pick a family and take on paid tasks.",
  showTalentLink = true,
}: HustleProps = {}) {
  return (
    <section aria-labelledby="careers-hustles-heading">
      <div className="mb-6 max-w-3xl">
        <h2 id="careers-hustles-heading" className="text-xl font-bold md:text-2xl">{title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {intro}
        </p>
      </div>
      <div className="grid auto-rows-fr grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {SERVICE_CATEGORIES.map((c) => {
          const hustles = servicesInCategory(c.slug);
          const examples = hustles.slice(0, 3).map((h) => h.hustleTitle).join(", ");
          return (
            <div key={c.slug} className="flex h-full flex-col rounded-lg border border-border bg-card p-4">
              <h3 className="font-semibold">{c.name}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {hustles.length} side hustles{examples ? `, e.g. ${examples}` : ""}.
              </p>
              <Button asChild variant="outline" size="sm" className="mt-auto min-h-11 w-full gap-1 whitespace-normal">
                <Link to={`/side-hustles?family=${c.slug}`} aria-label={`See ${c.name} side hustles`}>
                  See {familyShortLabel(c.slug, c.name)} side hustles <ArrowRight size={14} />
                </Link>
              </Button>
            </div>
          );
        })}
      </div>
      {showTalentLink && (
        <p className="mt-4 text-sm">
          <Link to="/talent" className="font-medium text-link hover:underline">How paid tasks work and who got paid this week</Link>
        </p>
      )}
    </section>
  );
}

export function CareersPlatformLinks() {
  return (
    <section aria-labelledby="external-platforms-heading">
      <h2 id="external-platforms-heading" className="text-base font-semibold">Other remote work platforms</h2>
      <p className="mt-1 text-xs text-muted-foreground">Independent platforms for extra AI and remote work. These are not Tech Faculty roles.</p>
      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {jobPlatforms.map((p) => (
          <li key={p.slug}>
            <Link to={`/careers/platforms/${p.slug}`} title={p.blurb} className="flex min-h-11 items-center justify-between gap-1 rounded-md border border-border bg-card px-3 py-2 text-xs font-medium hover:border-link">
              {p.name} jobs <ArrowRight size={12} className="shrink-0 text-link" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
