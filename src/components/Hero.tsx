import { Link } from "@/lib/router-compat";
import { ArrowRight, GraduationCap, Wallet } from "lucide-react";
import { useUser } from "@/contexts/UserContext";
import { useState, useEffect } from "react";
import JoinWhatsAppButton from "@/components/JoinWhatsAppButton";
import { Button } from "@/components/ui/button";
import { COMMUNITY_WHATSAPP_URL } from "@/lib/whatsapp";
import { departments } from "@/data/departments";
import { AFRICAN_COUNTRIES, countryName } from "@/lib/visitor-state";
import { useVisitorLocation } from "@/hooks/use-visitor-location";
import { useDeviceLocation } from "@/hooks/use-device-location";

const taglines = [
  "Learn Today. Earn Tomorrow.",
  "Train. Certify. Get Hired.",
  "Your Future in Tech Starts Here.",
  "Build Skills. Build Wealth.",
  "From Student to Professional.",
];

const Hero = () => {
  const [currentTagline, setCurrentTagline] = useState(0);
  const { isLoggedIn } = useUser();
  // Signed-out visitors sign in (or create an account) first, then land on the dashboard.
  const earnHref = isLoggedIn ? "/talent/dashboard" : "/login?next=/talent/dashboard";
  const learnHref = isLoggedIn ? "/dashboard" : "/login?next=/dashboard";
  // Visitors outside Nigeria get an "online from <country>" line; Nigeria sees none.
  const { country: visitorCountry } = useVisitorLocation();
  // State only after the visitor shared their location ("Find my nearest centre").
  const device = useDeviceLocation();

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTagline((prev) => (prev + 1) % taglines.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <section id="hero" className="relative overflow-hidden px-4 pb-16 pt-28 sm:px-6 sm:pb-20 sm:pt-32 lg:px-8">
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
        {/* White grid pattern background */}
        <div className="absolute inset-0" aria-hidden="true">
          <div className="absolute inset-0 opacity-50" style={{
            backgroundImage: `
              linear-gradient(to right, hsl(var(--border)) 1px, transparent 1px),
              linear-gradient(to bottom, hsl(var(--border)) 1px, transparent 1px)
            `,
            backgroundSize: "40px 40px",
          }} />
        </div>

        {/* Animated gradient overlay */}
        <div className="absolute inset-0 opacity-30" aria-hidden="true">
          <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="grid-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.2">
                  <animate attributeName="stop-opacity" values="0.2;0.4;0.2" dur="4s" repeatCount="indefinite" />
                </stop>
                <stop offset="100%" stopColor="hsl(var(--accent))" stopOpacity="0.2">
                  <animate attributeName="stop-opacity" values="0.2;0.4;0.2" dur="4s" repeatCount="indefinite" begin="2s" />
                </stop>
              </linearGradient>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid-gradient)" />
          </svg>
        </div>

        <div className="relative z-10 mx-auto max-w-4xl px-4 py-10 text-center sm:px-10 sm:py-14 lg:px-16">
          {/* SEO-optimized static H1 */}
          <h1 className="text-balance text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            Tech Training in Nigeria: Get{" "}
            <span className="text-gradient">Trained, Certified & Employed</span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-balance text-base font-medium leading-relaxed text-foreground sm:text-xl">
            Learn a tech skill, or start earning today from paid tasks and jobs.
          </p>

          {/* CTAs: earn first, learn second */}
          <div className="mx-auto mt-8 grid max-w-xl grid-cols-2 gap-3">
            <Button asChild size="lg" className="h-auto min-h-20 w-full justify-start gap-3 px-3 py-3 text-left sm:px-5">
              <Link to={earnHref} className="group">
                <Wallet className="shrink-0" size={26} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold leading-tight sm:text-lg">Start earning</span>
                  <span className="mt-1 block whitespace-normal text-[11px] font-medium leading-tight opacity-90 sm:text-xs">Paid tasks, side hustles and jobs</span>
                </span>
                <ArrowRight className="hidden shrink-0 transition-transform group-hover:translate-x-0.5 sm:block" size={20} />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-auto min-h-20 w-full justify-start gap-3 bg-background px-3 py-3 text-left hover:bg-secondary sm:px-5">
              <Link to={learnHref} className="group">
                <GraduationCap className="shrink-0 text-link" size={26} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold leading-tight sm:text-lg">Start learning</span>
                  <span className="mt-1 block whitespace-normal text-[11px] leading-tight text-muted-foreground sm:text-xs">Courses, classes and certificates</span>
                </span>
                <ArrowRight className="hidden shrink-0 transition-transform group-hover:translate-x-0.5 sm:block" size={20} />
              </Link>
            </Button>
          </div>

          {/* Businesses (Bill, 29 Nov 2026): one small line, the hero design stays as is. */}
          <p className="mt-4 text-sm">
            <Link to="/business" className="font-semibold text-link hover:underline">
              Own a business? Get work done for less →
            </Link>
          </p>

          <div className="mt-6 flex flex-col items-center gap-1">
            <JoinWhatsAppButton
              size="sm"
              variant="link"
              url={COMMUNITY_WHATSAPP_URL}
              groupName="the Tech Faculty WhatsApp community"
              captureSource="home-hero"
              captureContext="Homepage hero"
              label="Or join our free WhatsApp community"
              className="h-auto whitespace-normal px-2 text-center text-muted-foreground"
            />
            <p className="text-xs text-muted-foreground">Get job alerts, paid tasks and class updates first.</p>
          </div>

          <p className="mt-5 min-h-[1.5em] text-sm font-medium text-muted-foreground md:text-base">
            {device ? (
              `Tech training in ${device.state}`
            ) : visitorCountry && countryName(visitorCountry) ? (
              <Link
                to={AFRICAN_COUNTRIES.has(visitorCountry) ? "/study-online-africa" : "/departments"}
                className="text-link hover:underline"
              >
                Learn online from {countryName(visitorCountry)}
              </Link>
            ) : (
              ""
            )}
          </p>

          <div className="mt-8">
            {/* Animated taglines */}
            <p className="flex min-h-[32px] items-center justify-center text-lg font-semibold text-muted-foreground sm:min-h-[40px] sm:text-2xl">
              <span key={currentTagline} className="animate-fade-in">
                {taglines[currentTagline]}
              </span>
            </p>

            {/* Subheading */}
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Over 6,000 students trained across {departments.length} departments since 2022.
              75% of graduates secure tech roles within six months (<Link to="/outcomes" className="underline hover:text-link">how we count</Link>).
              Our top students start earning through internships as early as month 3.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
