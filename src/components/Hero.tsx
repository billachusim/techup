import { Link } from "@/lib/router-compat";
import { ArrowRight, GraduationCap, Wallet } from "lucide-react";
import { useUser } from "@/contexts/UserContext";
import { useState, useEffect } from "react";
import JoinWhatsAppButton from "@/components/JoinWhatsAppButton";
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
    <section
      id="hero"
      className="min-h-screen flex items-center justify-center py-20 px-4 relative overflow-hidden"
    >
      {/* White grid pattern background */}
      <div className="absolute inset-0">
        <div className="absolute inset-0" style={{
          backgroundImage: `
            linear-gradient(to right, rgba(0, 0, 0, 0.05) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(0, 0, 0, 0.05) 1px, transparent 1px)
          `,
          backgroundSize: '40px 40px'
        }} />
      </div>

      {/* Animated gradient overlay */}
      <div className="absolute inset-0 opacity-40">
        <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="grid-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="hsl(158, 100%, 50%)" stopOpacity="0.2">
                <animate attributeName="stop-opacity" values="0.2;0.4;0.2" dur="4s" repeatCount="indefinite" />
              </stop>
              <stop offset="100%" stopColor="hsl(180, 100%, 45%)" stopOpacity="0.2">
                <animate attributeName="stop-opacity" values="0.2;0.4;0.2" dur="4s" repeatCount="indefinite" begin="2s" />
              </stop>
            </linearGradient>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid-gradient)" />
        </svg>
      </div>

      <div className="container mx-auto max-w-4xl text-center space-y-8 relative z-10">
        {/* SEO-optimized static H1 */}
        <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold leading-tight">
          Tech Training in Nigeria: Get{" "}
          <span className="bg-gradient-to-r from-primary via-[hsl(170,100%,47%)] to-[hsl(180,100%,45%)] bg-clip-text text-transparent">
            Trained, Certified & Employed
          </span>
        </h1>

        <p className="text-lg md:text-xl font-medium text-foreground max-w-2xl mx-auto">
          Learn a tech skill, or start earning today from paid tasks and jobs.
        </p>

        {/* CTAs: earn first, learn second */}
        <div className="mx-auto grid max-w-xl gap-3 pt-2 sm:grid-cols-2">
          <Link
            to={earnHref}
            className="group flex items-center gap-3 rounded-xl bg-gradient-to-r from-primary to-[hsl(180,100%,45%)] px-5 py-4 text-left text-primary-foreground shadow-lg transition-opacity hover:opacity-90"
          >
            <Wallet className="shrink-0" size={26} />
            <span className="flex-1">
              <span className="block text-lg font-bold leading-tight">Start earning</span>
              <span className="block text-xs font-medium opacity-90">Paid tasks, side hustles and jobs</span>
            </span>
            <ArrowRight className="shrink-0 transition-transform group-hover:translate-x-0.5" size={20} />
          </Link>
          <Link
            to={learnHref}
            className="group flex items-center gap-3 rounded-xl border-2 border-border bg-background px-5 py-4 text-left transition-colors hover:border-primary/50"
          >
            <GraduationCap className="shrink-0 text-primary" size={26} />
            <span className="flex-1">
              <span className="block text-lg font-bold leading-tight">Start learning</span>
              <span className="block text-xs text-muted-foreground">Courses, classes and certificates</span>
            </span>
            <ArrowRight className="shrink-0 transition-transform group-hover:translate-x-0.5" size={20} />
          </Link>
        </div>

        <div className="flex flex-col items-center gap-1">
          <JoinWhatsAppButton
            size="sm"
            variant="link"
            url={COMMUNITY_WHATSAPP_URL}
            groupName="the Tech Faculty WhatsApp community"
            captureSource="home-hero"
            captureContext="Homepage hero"
            label="Or join our free WhatsApp community"
            className="text-muted-foreground"
          />
          <p className="text-xs text-muted-foreground">Get job alerts, paid tasks and class updates first.</p>
        </div>

        <p className="text-sm md:text-base text-muted-foreground font-medium min-h-[1.5em]">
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

        {/* Animated taglines */}
        <p className="text-xl md:text-2xl lg:text-3xl font-semibold min-h-[40px] md:min-h-[48px] flex items-center justify-center text-muted-foreground">
          <span key={currentTagline} className="animate-fade-in">
            {taglines[currentTagline]}
          </span>
        </p>

        {/* Subheading */}
        <p className="text-base md:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
          Over 6,000 students trained across {departments.length} departments since 2022.
          75% of graduates secure tech roles within six months (<Link to="/outcomes" className="underline hover:text-link">how we count</Link>).
          Our top students start earning through internships as early as month 3.
        </p>

      </div>
    </section>
  );
};

export default Hero;
