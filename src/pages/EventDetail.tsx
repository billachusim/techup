import { Link, useParams } from "@/lib/router-compat";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  ExternalLink,
  Globe,
  MapPin,
  Ticket,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import {
  fetchEventBySlug,
  fetchEvents,
  categoryLabel,
  dateLabel,
  formatLabel,
  locationLabel,
  priceLabel,
  eventSchema,
  eventUrl,
} from "@/lib/events";
import EventCard from "@/components/events/EventCard";
import LeadCaptureForm from "@/components/leads/LeadCaptureForm";
import {
  Breadcrumbs,
  PUBLIC_CARD,
  PUBLIC_CONTAINER,
  PublicSectionHeading,
} from "@/components/public/PublicLayout";

const EventDetail = () => {
  const { slug = "" } = useParams();

  const { data: event, isLoading } = useQuery({
    queryKey: ["event", slug],
    queryFn: () => fetchEventBySlug(slug),
    enabled: !!slug,
  });

  const { data: all = [] } = useQuery({
    queryKey: ["events"],
    queryFn: () => fetchEvents(),
    staleTime: 1000 * 60 * 30,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="pt-32 px-4 container mx-auto max-w-3xl">
          <div className="h-8 w-2/3 bg-card border border-border rounded animate-pulse mb-4" />
          <div className="h-48 bg-card border border-border rounded animate-pulse" />
        </main>
        <Footer />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="pt-32 px-4 container mx-auto max-w-3xl text-center space-y-6">
          <h1 className="text-2xl md:text-3xl font-bold">
            This event is no longer listed
          </h1>
          <p className="text-muted-foreground">
            It may have ended or been removed by the organiser.
          </p>
          <Link to="/events">
            <Button>Browse upcoming tech events</Button>
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  // Our own events (Nnewi Tech Meetup etc.) point back at this page, so register here instead (bug report 5 Dec).
  const ownEvent = event.is_featured || /^https?:\/\/(www\.)?techfaculty\.ng\//.test(event.source_url ?? "");

  const price = priceLabel(event);
  const online = event.format === "VIRTUAL";
  const place = locationLabel(event);
  const title = `${event.title} — ${place} | Tech Events`;
  const description =
    `${event.title}: ${categoryLabel(event.category).toLowerCase()} in ${place}, ${dateLabel(event)}. ${event.description}`
      .replace(/\s+/g, " ")
      .slice(0, 158);

  const related = all
    .filter((e) => e.slug !== event.slug)
    .filter(
      (e) =>
        e.city === event.city ||
        e.category === event.category ||
        e.format === event.format,
    )
    .slice(0, 3);

  return (
    <div className="min-h-screen bg-background">
      <>
        {(() => {
          const schema = eventSchema(event);
          return schema ? (
            <script type="application/ld+json">{JSON.stringify(schema)}</script>
          ) : null;
        })()}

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
                name: "Tech Events",
                item: "https://techfaculty.ng/events",
              },
              {
                "@type": "ListItem",
                position: 3,
                name: event.title,
                item: eventUrl(event),
              },
            ],
          })}
        </script>
      </>
      <Header />
      <main className="pb-20 pt-20">
        <div
          className={`${PUBLIC_CONTAINER} max-w-4xl space-y-8 pt-6 sm:pt-10`}
        >
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Tech Events", href: "/events" },
              { label: categoryLabel(event.category) },
            ]}
          />

          <header className={`${PUBLIC_CARD} p-5 sm:p-8`}>
            <span className="mb-5 inline-flex rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
              {categoryLabel(event.category)} · {formatLabel(event.format)}
            </span>
            <h1 className="text-balance text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
              {event.title}
            </h1>
            <p className="mt-4 flex items-center gap-2 text-muted-foreground">
              <Building2 size={15} /> Organised by {event.organizer}
            </p>
          </header>

          {event.image_url && (
            <img
              src={event.image_url}
              alt={`${event.title} event cover`}
              loading="lazy"
              decoding="async"
              width={1200}
              height={630}
              className="max-h-80 w-full rounded-2xl border border-border object-cover shadow-sm"
            />
          )}

          <dl
            className={`${PUBLIC_CARD} grid grid-cols-1 gap-5 p-5 text-sm sm:grid-cols-2 sm:p-6`}
          >
            <div>
              <dt className="text-muted-foreground flex items-center gap-1 mb-1">
                <CalendarDays size={14} /> Date &amp; time
              </dt>
              <dd className="font-medium">{dateLabel(event)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground flex items-center gap-1 mb-1">
                {online ? <Globe size={14} /> : <MapPin size={14} />} Location
              </dt>
              <dd className="font-medium">
                {event.venue_name ? `${event.venue_name}, ` : ""}
                {place}
                {event.address && (
                  <span className="block text-muted-foreground font-normal">
                    {event.address}
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground flex items-center gap-1 mb-1">
                <Ticket size={14} /> Admission
              </dt>
              <dd className="font-medium">{price ?? "See organiser's page"}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground mb-1">Listed via</dt>
              <dd className="font-medium">
                {event.is_featured ? "Tech Faculty NG" : event.source_platform}
              </dd>
            </div>
          </dl>

          <section>
            <PublicSectionHeading title="About this event" align="left" />
            {event.description.split(/\n{2,}/).map((para, i) => (
              <p key={i} className="text-muted-foreground leading-relaxed">
                {para}
              </p>
            ))}
          </section>

          {event.tags.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-3">
                Topics
              </h2>
              <ul className="flex flex-wrap gap-2">
                {event.tags.map((tag) => (
                  <li
                    key={tag}
                    className="text-xs bg-muted px-2 py-1 rounded-full text-muted-foreground"
                  >
                    {tag}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className={`${PUBLIC_CARD} space-y-4 p-5 sm:p-8`}>
            <h2 className="text-xl font-bold">How to attend</h2>
            <p className="text-sm text-muted-foreground">
              {ownEvent
                ? "Tech Faculty NG hosts this event. Register below and we'll send you the date, time and joining details."
                : `Registration is handled by the organiser on ${event.source_platform}. Open the official page to reserve a place, confirm the final date, and check any joining instructions.`}
            </p>
            {ownEvent && (
              <LeadCaptureForm
                interest="event_registration"
                source={`event:${event.slug}`}
                submitLabel="Register for this event"
                hint="Leave your name and WhatsApp number or email. We save your place and send the joining details."
                whatsappMessage={`Hello, I just registered for ${event.title}.`}
                compact
              />
            )}
            <div className="flex flex-col sm:flex-row gap-3">
              {!ownEvent && (
              <Button asChild className="h-12 rounded-xl">
                <a
                  href={event.source_url}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  aria-label={`Register for ${event.title} on the organiser's website`}
                >
                  Register for this event{" "}
                  <ExternalLink size={16} className="ml-2" />
                </a>
              </Button>
              )}
              <Button variant="outline" asChild>
                <a
                  href={`https://wa.me/2348068597140?text=${encodeURIComponent(`Hello, I have a question about this event: ${event.title}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Ask us about it
                </a>
              </Button>
            </div>
          </section>

          {related.length > 0 && (
            <section className="space-y-5">
              <h2 className="text-xl font-bold">Related tech events</h2>
              <div className="grid auto-rows-fr grid-cols-1 gap-4 md:grid-cols-2">
                {related.map((e) => (
                  <EventCard key={e.id} event={e} />
                ))}
              </div>
            </section>
          )}

          <div className="flex flex-wrap gap-3 pt-4">
            <Button variant="outline" asChild>
              <Link to="/events">
                <ArrowLeft size={16} className="mr-2" /> All tech events
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link to="/locations">Campuses near you</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link to="/careers">AI &amp; remote jobs</Link>
            </Button>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default EventDetail;
