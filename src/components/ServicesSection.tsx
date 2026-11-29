import { Link } from "@/lib/router-compat";
import { Building2, GraduationCap, Calendar, Briefcase, ArrowRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const services = [
  {
    title: "Business Partnerships",
    description: "Corporate training, AI workshops, and business digitization programs for organizations.",
    icon: Building2,
    href: "/business-partnerships",
    gradient: "from-blue-500/10 to-indigo-500/10",
    iconColor: "hsl(217 91% 60%)",
  },
  {
    title: "School Collaborations",
    description: "University bootcamps, curriculum integration, and student certification programs.",
    icon: GraduationCap,
    href: "/school-collaborations",
    gradient: "from-purple-500/10 to-pink-500/10",
    iconColor: "hsl(280 100% 70%)",
  },
  {
    title: "Events",
    description: "Community tech workshops, hackathons, speaker sessions, and networking events.",
    icon: Calendar,
    href: "/events",
    gradient: "from-orange-500/10 to-yellow-500/10",
    iconColor: "hsl(25 95% 53%)",
  },
  {
    title: "SIWES / Industrial Training",
    description: "IT placements for university students — Learn & Pay or Tutor & Earn tracks.",
    icon: Briefcase,
    href: "/siwes",
    gradient: "from-green-500/10 to-emerald-500/10",
    iconColor: "hsl(158 100% 50%)",
  },
];

const ServicesSection = () => {
  return (
    <section className="px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
      <div className="mx-auto w-full max-w-6xl">
        <div className="mx-auto mb-8 max-w-2xl text-center sm:mb-10">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Beyond <span className="text-gradient">Training</span>
          </h2>
          <p className="mx-auto mt-3 max-w-2xl leading-relaxed text-muted-foreground">
            Tech Faculty NG partners with businesses, schools, and communities to bring technology education and innovation to every level.
          </p>
        </div>

        <div className="grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((service) => {
            const Icon = service.icon;
            return (
              <Link key={service.href} to={service.href} className="group h-full">
                <Card className="h-full rounded-2xl border-border bg-card shadow-sm transition-colors group-hover:border-link">
                  <CardContent className="flex h-full flex-col p-6">
                    <div className="mb-5 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                      <Icon className="h-5 w-5 text-link" />
                    </div>
                    <h3 className="text-lg font-bold mb-2">{service.title}</h3>
                    <p className="text-sm text-muted-foreground flex-1">{service.description}</p>
                    <div className="flex items-center gap-1 text-sm font-medium text-link mt-4 group-hover:gap-2 transition-all">
                      Explore {service.title} <ArrowRight size={14} />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default ServicesSection;
