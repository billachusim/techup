import { ArrowRight } from "lucide-react";
import { Link } from "@/lib/router-compat";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import EventCard from "@/components/events/EventCard";
import { fetchEvents } from "@/lib/events";

const UpcomingEvents = () => {
  const { data: events = [], isLoading } = useQuery({
    queryKey: ["events"],
    queryFn: () => fetchEvents(),
    staleTime: 1000 * 60 * 30,
  });

  const featured = events.slice(0, 6);

  return (
    <section className="border-y border-border bg-muted/30 px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
      <div className="mx-auto w-full max-w-6xl space-y-8 sm:space-y-10">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Upcoming Tech Events in Nigeria &amp; Africa</h2>
          <p className="mx-auto mt-3 max-w-2xl leading-relaxed text-muted-foreground">
            AI and data conferences, developer meetups, hackathons, cybersecurity workshops and free online
            webinars — plus our own Nnewi Tech Meetup and holiday bootcamps. Updated twice a month.
          </p>
        </div>

        {isLoading ? (
          <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-56 rounded-lg border border-border bg-card animate-pulse" />
            ))}
          </div>
        ) : featured.length > 0 ? (
          <div className="grid auto-rows-fr gap-4 text-left sm:grid-cols-2 lg:grid-cols-3 [&>article]:h-full [&>article]:rounded-2xl [&>article]:shadow-sm">
            {featured.map((event) => <EventCard key={event.id} event={event} />)}
          </div>
        ) : null}

        <div className="text-center">
          <Link to="/events">
            <Button className="h-12 gap-2 bg-gradient-green hover:opacity-90">
              See all tech events <ArrowRight size={16} />
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default UpcomingEvents;
