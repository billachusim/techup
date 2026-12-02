import { ArrowRight, Smartphone } from "lucide-react";
import { Link } from "@/lib/router-compat";
import { Button } from "@/components/ui/button";
import { SERVICE_CATEGORIES, servicesInCategory } from "@/data/services";
import { familyShortLabel } from "@/lib/family-filter";
import { jobPlatforms } from "@/data/jobPlatforms";

// /careers (founder, 2 Dec 2026): our own jobs lead the page; below them, side hustle
// families as small cards (start from your phone, fast first pay); outside platforms last, as small links.

export function CareersSideHustles() {
  return (
    <section aria-labelledby="careers-hustles-heading">
      <div className="mb-6 max-w-3xl">
        <h2 id="careers-hustles-heading" className="text-xl font-bold md:text-2xl">Side hustles while you wait</h2>
        <p className="mt-2 flex gap-2 text-sm leading-relaxed text-muted-foreground">
          <Smartphone size={18} className="mt-0.5 shrink-0 text-link" />
          <span>
            Start today from your phone. Everyone begins with a free entry task, then paid tasks. Your first paid task is paid within 48 hours of approval, then every Friday. We never charge you to join, to get tasks or to withdraw your pay.
          </span>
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
      <p className="mt-4 text-sm">
        <Link to="/talent" className="font-medium text-link hover:underline">How paid tasks work and who got paid this week</Link>
      </p>
    </section>
  );
}

export function CareersPlatformLinks() {
  return (
    <section aria-labelledby="external-platforms-heading">
      <h2 id="external-platforms-heading" className="text-base font-semibold">Other remote work platforms</h2>
      <p className="mt-1 text-xs text-muted-foreground">Independent platforms for extra AI and remote work. These are not Tech Faculty roles.</p>
      <ul className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
        {jobPlatforms.map((p) => (
          <li key={p.slug}>
            <Link to={`/careers/platforms/${p.slug}`} className="inline-flex min-h-11 items-center gap-1 text-link hover:underline">
              {p.name} jobs <ArrowRight size={12} />
            </Link>
            <span className="text-xs text-muted-foreground"> · {p.blurb}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
