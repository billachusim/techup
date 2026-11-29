import { Link } from "@/lib/router-compat";
import {
  CalendarDays,
  MapPin,
  Globe,
  Ticket,
  Building2,
  ArrowRight,
} from "lucide-react";
import {
  TechEvent,
  categoryLabel,
  dateLabel,
  formatLabel,
  locationLabel,
  priceLabel,
} from "@/lib/events";
import { Badge } from "@/components/ui/badge";

const EventCard = ({ event }: { event: TechEvent }) => {
  const price = priceLabel(event);
  const online = event.format === "VIRTUAL";
  return (
    <article
      id={event.slug}
      className="group flex h-full scroll-mt-28 flex-col rounded-2xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-link"
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          {event.is_featured ? "Tech Faculty" : event.source_platform}
        </span>
        <Badge
          variant="secondary"
          className="whitespace-nowrap text-[11px] font-medium"
        >
          {categoryLabel(event.category)}
        </Badge>
      </div>

      <div className="space-y-1.5">
        <h3 className="text-lg font-semibold leading-snug tracking-tight group-hover:text-link">
          <Link to={`/events/${event.slug}`}>{event.title}</Link>
        </h3>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Building2 size={13} /> {event.organizer}
        </p>
      </div>

      <p className="mb-5 mt-3 line-clamp-3 flex-1 text-sm leading-relaxed text-muted-foreground">
        {event.description}
      </p>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <CalendarDays size={13} /> {dateLabel(event)}
        </span>
        <span className="flex items-center gap-1.5">
          {online ? <Globe size={13} /> : <MapPin size={13} />}
          {locationLabel(event)} · {formatLabel(event.format)}
        </span>
        {price && (
          <span className="flex items-center gap-1.5 font-medium text-foreground">
            <Ticket size={13} /> {price}
          </span>
        )}
      </div>

      <div className="mt-5 flex min-h-11 items-center justify-between gap-3 border-t border-border pt-4">
        <Link
          to={`/events/${event.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-link"
          aria-label={`Full details for ${event.title}`}
        >
          Event details <ArrowRight size={14} />
        </Link>
        <a
          href={event.source_url}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-muted-foreground transition-colors hover:text-link"
          aria-label={`Register for ${event.title} on ${event.source_platform}`}
        >
          Register
        </a>
      </div>
    </article>
  );
};

export default EventCard;
