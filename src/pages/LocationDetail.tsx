import { useMemo } from "react";
import { Link, Navigate, useParams } from "@/lib/router-compat";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CampusMap from "@/components/locations/CampusMap";
import JoinWhatsAppButton from "@/components/JoinWhatsAppButton";
import { COMMUNITY_WHATSAPP_URL } from "@/lib/whatsapp";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Star,
} from "lucide-react";
import {
  CAMPUS_PHONE,
  campuses,
  directionsUrl,
  getCampusBySlug,
  googleMapsUrl,
  googleReviewUrl,
} from "@/data/campuses";
import {
  campusFaqs,
  campusKeywords,
  campusMetaDescription,
  campusMetaTitle,
  campusProgrammes,
} from "@/data/campusContent";
import { getCityGuidesForCampus, getHubsForCampus } from "@/data/internalLinks";
import LeadCaptureForm from "@/components/leads/LeadCaptureForm";
import { PHYSICAL_CLASSES, naira } from "@/data/physicalClasses";
import {
  Breadcrumbs,
  PUBLIC_CARD,
  PUBLIC_CONTAINER,
  PublicHero,
} from "@/components/public/PublicLayout";

const LocationDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const campus = slug ? getCampusBySlug(slug) : undefined;

  const items = useMemo(() => (campus ? [campus] : []), [campus]);

  if (!campus) return <Navigate to="/locations" replace />;

  const url = `https://techfaculty.ng/locations/${campus.slug}`;
  const faqs = campusFaqs(campus);
  const programmes = campusProgrammes(campus);
  const cityGuides = getCityGuidesForCampus(campus.slug);
  const hubs = getHubsForCampus(campus);
  const nearby = campuses
    .filter((c) => c.zone === campus.zone && c.slug !== campus.slug)
    .slice(0, 4);

  const mapsUrl = googleMapsUrl(campus);
  const reviewUrl = googleReviewUrl(campus);
  const sameAs = [mapsUrl, ...(campus.profiles ?? [])].filter(Boolean);

  const orgSchema = {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: campus.name,
    alternateName: `Tech Faculty ${campus.city}`,
    telephone: CAMPUS_PHONE,
    description: campusMetaDescription(campus),
    url,
    parentOrganization: {
      "@type": "EducationalOrganization",
      name: "Tech Faculty NG",
      url: "https://techfaculty.ng/",
    },
    address: {
      "@type": "PostalAddress",
      streetAddress: campus.address,
      addressLocality: campus.city,
      addressRegion: campus.state,
      addressCountry: "NG",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: campus.lat,
      longitude: campus.lng,
    },
    areaServed: {
      "@type": "AdministrativeArea",
      name: `${campus.state} State, Nigeria`,
    },
    keywords: campusKeywords(campus).join(", "),
    ...(mapsUrl ? { hasMap: mapsUrl } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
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
      {
        "@type": "ListItem",
        position: 2,
        name: "Locations",
        item: "https://techfaculty.ng/locations",
      },
      {
        "@type": "ListItem",
        position: 3,
        name: `${campus.city} campus`,
        item: url,
      },
    ],
  };

  return (
    <div className="min-h-screen bg-background">
      <>
        <script type="application/ld+json">{JSON.stringify(orgSchema)}</script>
        <script type="application/ld+json">{JSON.stringify(faqSchema)}</script>
        <script type="application/ld+json">
          {JSON.stringify(breadcrumbSchema)}
        </script>
      </>

      <Header />

      <main className="pb-16 pt-20">
        <section className={`${PUBLIC_CONTAINER} pt-6 sm:pt-10`}>
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Locations", href: "/locations" },
              { label: campus.city },
            ]}
          />
          <Link to="/locations" className="mb-4 inline-flex">
            <Button variant="ghost" className="min-h-11">
              <ArrowLeft size={16} /> All campuses
            </Button>
          </Link>
          <PublicHero
            eyebrow={
              <>
                {campus.isHeadquarters && <Badge>Headquarters</Badge>}
                <Badge variant="secondary">{campus.zone}</Badge>
                <Badge variant="outline">{campus.state} State</Badge>
              </>
            }
            title={`Tech Faculty ${campus.city} — Tech Training at ${campus.shortVenue}`}
            description={campus.intro}
          >
            <div className="mx-auto mt-8 grid max-w-xl gap-3 sm:grid-cols-2">
              <JoinWhatsAppButton
                url={COMMUNITY_WHATSAPP_URL}
                groupName="the Tech Faculty WhatsApp community"
                captureSource={`location:${campus.slug}`}
                captureContext={`${campus.city} campus`}
              >
                <span className="flex min-h-12 items-center justify-center gap-2">
                  Join the {campus.city} community <MessageCircle size={16} />
                </span>
              </JoinWhatsAppButton>
              <Button
                asChild
                variant="outline"
                className="h-12 rounded-xl bg-background"
              >
                <a
                  href={directionsUrl(campus)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Navigation className="h-4 w-4" /> Get directions to{" "}
                  {campus.city}
                </a>
              </Button>
            </div>
          </PublicHero>
        </section>

        {/* Address + map */}
        <section className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 mt-12">
          <h2 className="text-2xl md:text-3xl font-bold mb-4">
            Where to find us in {campus.city}
          </h2>
          <div className="grid lg:grid-cols-[1fr,1.2fr] gap-6 items-start">
            <Card className={PUBLIC_CARD}>
              <CardContent className="p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">{campus.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {campus.address}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <a
                    href={`tel:${CAMPUS_PHONE.replace(/-/g, "")}`}
                    className="text-sm text-muted-foreground hover:text-link"
                  >
                    {CAMPUS_PHONE.replace(/-/g, " ")}
                  </a>
                </div>
                {mapsUrl && reviewUrl && (
                  <div className="flex flex-wrap gap-2">
                    <Button asChild size="sm" variant="outline">
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <MapPin className="w-4 h-4 mr-1" /> View on Google Maps
                      </a>
                    </Button>
                    <Button asChild size="sm" variant="outline">
                      <a
                        href={reviewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Star className="w-4 h-4 mr-1" /> Review us on Google
                      </a>
                    </Button>
                  </div>
                )}
                <div className="flex items-start gap-3">
                  <Building2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <p className="text-sm text-muted-foreground">
                    {["onitsha", "awka"].includes(campus.slug)
                      ? "A standalone Tech Faculty centre, operated directly by us."
                      : "Hosted inside the Technology Incubation Centre network of the National Board for Technology Incubation, an agency of the Federal Ministry of Science, Technology and Innovation."}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-semibold mb-2">
                    Sectors our {campus.city} graduates work in
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {campus.sectors.map((s) => (
                      <Badge
                        key={s}
                        variant="secondary"
                        className="text-xs capitalize"
                      >
                        {s}
                      </Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
            <CampusMap
              items={items}
              activeId={campus.id}
              center={{ lat: campus.lat, lng: campus.lng }}
              zoom={13}
              className="w-full h-[380px] rounded-xl border border-border bg-muted overflow-hidden"
              ariaLabel={`Map of the Tech Faculty campus in ${campus.city}, ${campus.state} State`}
            />
          </div>
        </section>

        {/* Physical classes (Bill, 1 Dec 2026): prices shown here, pre-register here, no online payment. */}
        <section id="physical-classes" className="mx-auto w-full max-w-6xl scroll-mt-24 px-4 sm:px-6 lg:px-8 mt-14">
          <h2 className="text-2xl md:text-3xl font-bold mb-2">Physical classes in {campus.city}</h2>
          <p className="text-muted-foreground mb-6 max-w-3xl">
            Learn in person at {campus.shortVenue} with a tutor: on-site labs, a class group and one-on-one help when you need it.
            Prefer to learn on your own time? Online classes start from {naira(50_000)} on the course pages.
          </p>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
            <div className="min-w-0">
              <div className="relative overflow-x-auto rounded-xl border border-border">
                <table className="w-full text-left text-sm">
                  <caption className="sr-only">Physical class prices in {campus.city}</caption>
                  <thead className="bg-muted/50">
                    <tr><th className="p-3 font-semibold">Course</th><th className="p-3 font-semibold">Length</th><th className="p-3 font-semibold text-right">Price</th></tr>
                  </thead>
                  <tbody>
                    {PHYSICAL_CLASSES.map((c) => (
                      <tr key={c.course} className="border-t border-border">
                        <td className="p-3">{c.course}</td>
                        <td className="p-3 whitespace-nowrap">{c.months} months</td>
                        <td className="p-3 text-right font-semibold whitespace-nowrap">{naira(c.priceNGN)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                Pay in two parts if you like: half to start, half within 30 days. Every graduate gets a certificate anyone can verify.
              </p>
            </div>
            <Card className={PUBLIC_CARD}>
              <CardContent className="p-5">
                <h3 className="font-bold mb-1">Pre-register for physical classes</h3>
                <p className="text-sm text-muted-foreground mb-4">No payment now. The {campus.city} team contacts you with class days and the start date.</p>
                <LeadCaptureForm
                  interest="physical_class"
                  source={`location:${campus.slug}#physical-classes`}
                  submitLabel="Pre-register"
                  compact
                  extraFields={[
                    { id: "course", label: "Course", required: true, options: PHYSICAL_CLASSES.map((c) => c.course) },
                    { id: "centre", label: "Centre", required: true, options: [`${campus.city} (${campus.shortVenue})`] },
                  ]}
                  initialExtras={{ centre: `${campus.city} (${campus.shortVenue})` }}
                  whatsappMessage={`Hello Tech Faculty, I just pre-registered for physical classes in ${campus.city}.`}
                />
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Courses and programmes */}
        <section className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 mt-14">
          <h2 className="text-2xl md:text-3xl font-bold mb-2">
            Courses and programmes available in {campus.city}
          </h2>
          <p className="text-muted-foreground mb-6 max-w-3xl">
            Every Tech Faculty department is open to {campus.city} students — in
            person at the centre, hybrid, or fully online. Graduates receive a
            certificate anyone can confirm on our public verification portal.
          </p>
          <div className="grid auto-rows-fr gap-4 md:grid-cols-2">
            {programmes.map((p) => (
              <Card key={p.title} className={`${PUBLIC_CARD} h-full`}>
                <CardContent className="p-6 flex flex-col h-full">
                  <h3 className="font-bold mb-2">{p.title}</h3>
                  <p className="text-sm text-muted-foreground flex-1">
                    {p.body}
                  </p>
                  <Link
                    to={p.href}
                    className="text-sm font-semibold text-link hover:underline inline-flex items-center gap-1 mt-4"
                  >
                    See the {p.title} curriculum <ArrowRight size={14} />
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="mt-6">
            <Link to="/departments">
              <Button variant="outline">
                Browse all ten departments{" "}
                <ArrowRight size={16} className="ml-2" />
              </Button>
            </Link>
          </div>
        </section>

        {/* SIWES */}
        <section
          id="siwes"
          className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 mt-14 scroll-mt-24"
        >
          <h2 className="text-2xl md:text-3xl font-bold mb-4">
            SIWES and industrial training in {campus.city}
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-3 text-sm text-muted-foreground">
              <p>
                We accept SIWES and industrial training students at{" "}
                {campus.shortVenue} every session, on two tracks:
                <strong className="text-foreground"> Learn & Pay</strong>, where
                you train while completing your attachment, and{" "}
                <strong className="text-foreground"> Tutor & Earn</strong>,
                where stronger students assist in delivery and earn while they
                train. There is no separate placement fee on site.
              </p>
              <p>
                Placement includes supervised project work, weekly reviews,
                logbook guidance and documentation your institution accepts.
                Students leave with a portfolio, not photocopies.
              </p>
              <Link
                to="/siwes"
                className="text-link font-semibold hover:underline inline-flex items-center gap-1"
              >
                Read the full SIWES programme details <ArrowRight size={14} />
              </Link>
              <Link
                to="/siwes/courses"
                className="text-link font-semibold hover:underline inline-flex items-center gap-1"
              >
                See what you would do for your course <ArrowRight size={14} />
              </Link>
            </div>
            <Card className={PUBLIC_CARD}>
              <CardContent className="p-6">
                <p className="text-sm font-semibold mb-3">
                  Institutions we commonly host from in and around {campus.city}
                </p>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  {campus.nearbyInstitutions.map((i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                      <span>{i}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-muted-foreground mt-4">
                  Students from any accredited institution are welcome — this
                  list reflects where most of our {campus.city} placements come
                  from.
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Teens + free AI course */}
        <section className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 mt-14">
          <h2 className="text-2xl md:text-3xl font-bold mb-4">
            Holiday tech bootcamps for kids and teenagers in {campus.city}
          </h2>
          <div className="grid auto-rows-fr gap-4 md:grid-cols-2">
            <Card className={PUBLIC_CARD}>
              <CardContent className="p-6">
                <h3 className="font-bold mb-2">Teen holiday tracks</h3>
                <p className="text-sm text-muted-foreground">
                  During every school holiday we run supervised, project-based
                  tracks for JSS and SSS students in {campus.city}: Digital
                  Creation, Coding, Artificial Intelligence and Cybersecurity.
                  Each student presents something they built at the end of the
                  session, and parents receive a progress summary.
                </p>
              </CardContent>
            </Card>
            <Card className={PUBLIC_CARD}>
              <CardContent className="p-6">
                <h3 className="font-bold mb-2">Free AI Course</h3>
                <p className="text-sm text-muted-foreground">
                  Our no-fee starter programme is open to everyone in{" "}
                  {campus.city} — students, traders, teachers, civil servants
                  and career switchers. It covers computer confidence, internet
                  safety and practical AI tools, comes with a free Certificate
                  of Completion, and it is the entry point to every paid
                  department.
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* City guides and hubs */}
        <section className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 mt-14">
          <h2 className="text-2xl md:text-3xl font-bold mb-3">
            Tech hubs and local guides for {campus.city}
          </h2>
          <div className="max-w-3xl space-y-3 text-muted-foreground">
            {cityGuides.length > 0 ? (
              <p>
                For the wider local picture, read{" "}
                {cityGuides.map((g, i) => (
                  <span key={g.slug}>
                    {i > 0 && (i === cityGuides.length - 1 ? " and " : ", ")}
                    <Link
                      to={`/blog/${g.slug}`}
                      className="text-link hover:underline"
                    >
                      our guide to the {g.city} tech scene
                    </Link>
                  </span>
                ))}
                , which covers the courses, hubs and first projects that suit
                the area.
              </p>
            ) : (
              <p>
                See{" "}
                <Link
                  to="/blog/best-tech-hubs-and-training-institutes-in-nigeria-by-city-2026"
                  className="text-link hover:underline"
                >
                  the best tech hubs and training institutes in Nigeria by city
                </Link>{" "}
                for how {campus.city} compares with other cities.
              </p>
            )}
            {hubs.length > 0 && (
              <ul className="space-y-2">
                {hubs.map((h) => (
                  <li key={h.slug} className="flex items-start gap-2 text-sm">
                    <CheckCircle2 className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                    <span>
                      <Link
                        to={`/hubs/${h.slug}`}
                        className="text-foreground font-medium hover:text-link hover:underline"
                      >
                        {h.name}
                      </Link>{" "}
                      — {h.focus}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p>
              Compare every listing in{" "}
              <Link to="/hubs" className="text-link hover:underline">
                our directory of tech hubs in Nigeria and Africa
              </Link>
              .
            </p>
          </div>
        </section>

        {/* Events */}
        <section className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 mt-14">
          <h2 className="text-2xl md:text-3xl font-bold mb-3">
            Events and community in {campus.city}
          </h2>
          <p className="text-muted-foreground max-w-3xl mb-4">
            Learning does not stop at the classroom. Our {campus.city} learners
            join workshops, hackathons, career clinics and the Nnewi Tech Meetup
            series, and the WhatsApp community is where cohort announcements,
            job alerts and study groups happen daily.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link to="/events">
              <Button variant="outline">See upcoming events</Button>
            </Link>
            <Link to="/careers">
              <Button variant="outline">Browse live tech jobs</Button>
            </Link>
            <Link to="/verify">
              <Button variant="outline">Verify a certificate</Button>
            </Link>
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 mt-14">
          <h2 className="text-2xl md:text-3xl font-bold mb-4">
            Tech Faculty {campus.city} — frequently asked questions
          </h2>
          <div className="space-y-4 max-w-3xl">
            {faqs.map((f) => (
              <Card key={f.q} className={PUBLIC_CARD}>
                <CardContent className="p-5">
                  <h3 className="font-semibold mb-2">{f.q}</h3>
                  <p className="text-sm text-muted-foreground">{f.a}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Nearby */}
        {nearby.length > 0 && (
          <section className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 mt-14">
            <h2 className="text-2xl md:text-3xl font-bold mb-4">
              Other Tech Faculty campuses in the {campus.zone}
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {nearby.map((c) => (
                <Link key={c.slug} to={`/locations/${c.slug}`}>
                  <Card className="h-full rounded-2xl shadow-sm transition-colors hover:border-link">
                    <CardContent className="p-5">
                      <p className="font-semibold mb-1">
                        Tech Faculty {c.city}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {c.tagline}
                      </p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default LocationDetail;
