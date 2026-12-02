import { useMemo, useState } from "react";
import {
  MapPin,
  Search,
  Navigation,
  Building2,
  ArrowRight,
} from "lucide-react";
import { Link } from "@/lib/router-compat";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CredibilityBanner from "@/components/CredibilityBanner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import CampusMap from "@/components/locations/CampusMap";
import {
  campuses,
  zones,
  directionsUrl,
  type CampusZone,
} from "@/data/campuses";
import FindNearestCentre from "@/components/FindNearestCentre";
import { naira, PHYSICAL_FROM } from "@/data/physicalClasses";
import { useDeviceLocation } from "@/hooks/use-device-location";
import {
  Breadcrumbs,
  PUBLIC_CARD,
  PUBLIC_CONTAINER,
  PublicHero,
} from "@/components/public/PublicLayout";

const Locations = () => {
  const [query, setQuery] = useState("");
  const [zone, setZone] = useState<CampusZone | "All">("All");
  const [activeId, setActiveId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return campuses.filter((c) => {
      if (zone !== "All" && c.zone !== zone) return false;
      if (!q) return true;
      return (
        c.city.toLowerCase().includes(q) ||
        c.state.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q)
      );
    });
  }, [query, zone]);

  const hq = campuses.find((c) => c.isHeadquarters)!;
  // After the visitor shares their location, their state's centres are shown first.
  const device = useDeviceLocation();
  const stateName =
    device?.state === "Abuja" ? "Federal Capital Territory" : device?.state;
  const inYourState = stateName
    ? campuses.filter((c) => c.state === stateName)
    : [];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Tech Faculty Campuses in Nigeria",
    itemListElement: campuses.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "EducationalOrganization",
        name: `Tech Faculty — ${c.name}`,
        address: {
          "@type": "PostalAddress",
          streetAddress: c.address,
          addressLocality: c.city,
          addressRegion: c.state,
          addressCountry: "NG",
        },
        geo: { "@type": "GeoCoordinates", latitude: c.lat, longitude: c.lng },
      },
    })),
  };

  return (
    <div className="min-h-screen bg-background">
      <>
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      </>

      <Header />

      <main className="pb-16 pt-20">
        {/* Hero */}
        <section className={`${PUBLIC_CONTAINER} pt-6 sm:pt-10`}>
          <Breadcrumbs
            items={[{ label: "Home", href: "/" }, { label: "Locations" }]}
          />
          <PublicHero
            eyebrow={
              <Badge variant="secondary" className="px-3 py-1">
                Nationwide presence
              </Badge>
            }
            title="A Tech Faculty campus in every city that matters."
            description={
              <>
                Through our partnership with the{" "}
                <span className="font-semibold text-foreground">
                  National Board for Technology Incubation
                </span>
                , under the{" "}
                <span className="font-semibold text-foreground">
                  Federal Ministry of Science, Technology and Innovation
                </span>
                , Tech Faculty operates physically inside Technology Incubation
                Centres across Nigeria — giving students in-person labs, mentors
                and exam venues in their own city, not just online.
              </>
            }
          />
        </section>

        <section className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 mt-8">
          <FindNearestCentre className="max-w-2xl" />
          {inYourState.length > 0 && (
            <div className="mt-6">
              <h2 className="text-lg font-semibold mb-3">
                {inYourState.length === 1 ? "Our centre" : "Our centres"} in{" "}
                {device?.state}
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {inYourState.map((c) => (
                  <Link
                    key={c.slug}
                    to={`/locations/${c.slug}`}
                    className="rounded-lg border border-border bg-card p-4 hover:border-link"
                  >
                    <div className="font-medium text-link">{c.name}</div>
                    <div className="text-sm text-muted-foreground">
                      {c.address}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* HQ callout */}
        <section className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 mt-10">
          <Card className={`${PUBLIC_CARD} border-primary/30`}>
            <CardContent className="p-6 md:p-8 flex flex-col md:flex-row items-start gap-6">
              <div className="shrink-0 w-14 h-14 rounded-xl bg-primary/15 flex items-center justify-center">
                <Building2 className="w-7 h-7 text-primary" />
              </div>
              <div className="flex-1">
                <div className="text-xs uppercase tracking-wider text-primary font-semibold mb-1">
                  Main Campus / Headquarters
                </div>
                <h2 className="text-xl md:text-2xl font-bold mb-2">
                  Technology Incubation Centre, Nnewi
                </h2>
                <p className="text-muted-foreground mb-4">
                  {hq.address}. Our Nnewi campus also serves as the South-East
                  zonal headquarters for the Technology Incubation Centre
                  network.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Button asChild size="sm">
                    <a
                      href={directionsUrl(hq)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Navigation className="w-4 h-4" /> Get directions
                    </a>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Locator */}
        <section className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 mt-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold">Physical classes near you</h2>
              <p className="text-muted-foreground text-sm mt-1">
                Physical classes start from {naira(PHYSICAL_FROM)} (prices may vary slightly by centre). Open a centre to pre-register. Search by city or state, or filter by geopolitical zone.
              </p>
            </div>
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search e.g. Owerri, Anambra…"
                className="pl-9"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mb-6">
            <Button
              size="sm"
              variant={zone === "All" ? "default" : "outline"}
              onClick={() => setZone("All")}
            >
              All zones
            </Button>
            {zones.map((z) => (
              <Button
                key={z}
                size="sm"
                variant={zone === z ? "default" : "outline"}
                onClick={() => setZone(z)}
              >
                {z}
              </Button>
            ))}
          </div>

          <div className="grid lg:grid-cols-[1fr,1.2fr] gap-6">
            {/* List */}
            <div className="space-y-3 lg:max-h-[480px] lg:overflow-y-auto lg:pr-2">
              {filtered.length === 0 && (
                <p className="text-sm text-muted-foreground py-8 text-center">
                  No campuses match that search.
                </p>
              )}
              {filtered.map((c) => (
                <Card
                  key={c.id}
                  onClick={() => setActiveId(c.id)}
                  className={`${PUBLIC_CARD} cursor-pointer transition-colors ${
                    activeId === c.id
                      ? "border-primary ring-1 ring-primary/40"
                      : "hover:border-primary/40"
                  }`}
                >
                  <CardContent className="p-4 flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-sm md:text-base leading-tight">
                          {c.name}
                        </h3>
                        {c.isHeadquarters && (
                          <Badge variant="default" className="text-[10px]">
                            HQ
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {c.address}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1.5">
                        {c.tagline}
                      </p>
                      <div className="flex items-center gap-3 mt-2 flex-wrap">
                        <Badge variant="secondary" className="text-[10px]">
                          {c.zone}
                        </Badge>
                        <Link
                          to={`/locations/${c.slug}`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-xs font-semibold text-link hover:underline inline-flex items-center gap-1"
                        >
                          Tech Faculty {c.city} details{" "}
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                        <a
                          href={directionsUrl(c)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-xs font-semibold text-link hover:underline inline-flex items-center gap-1"
                        >
                          <Navigation className="w-3 h-3" /> Directions
                        </a>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Map */}
            <div className="min-h-[480px]">
              <CampusMap activeId={activeId} onSelect={setActiveId} />
            </div>
          </div>
        </section>

        {/* A-Z directory */}
        <section className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 mt-16">
          <h2 className="text-2xl md:text-3xl font-bold mb-3">
            Browse every campus page A–Z
          </h2>
          <p className="text-muted-foreground mb-5 max-w-3xl">
            Each city has its own page covering the courses, SIWES placement,
            teen holiday bootcamps and events available there.
          </p>
          <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
            {[...campuses]
              .sort((a, b) => a.city.localeCompare(b.city))
              .map((c) => (
                <Link
                  key={c.slug}
                  to={`/locations/${c.slug}`}
                  className="inline-flex min-h-11 items-center justify-between gap-2 rounded-xl border border-border bg-card p-3 text-sm text-muted-foreground shadow-sm transition-colors hover:border-link hover:text-link"
                >
                  Tech training in {c.city} <ArrowRight className="w-3 h-3" />
                </Link>
              ))}
          </div>
        </section>

        {/* Partnership */}
        <section className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 mt-16">
          <div className="max-w-3xl mx-auto text-center mb-6">
            <h2 className="text-2xl md:text-3xl font-bold mb-3">
              How we're everywhere at once
            </h2>
            <p className="text-muted-foreground">
              Our partnership with the National Board for Technology Incubation,
              an agency of the Federal Ministry of Science, Technology and
              Innovation, lets Tech Faculty operate inside the same
              federally-run Technology Incubation Centres that host Nigeria's
              innovation ecosystem — so wherever the government has built a
              centre, our students already have a campus.
            </p>
          </div>
          <CredibilityBanner />
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Locations;
