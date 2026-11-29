import { Link } from "@/lib/router-compat";
import { ArrowRight, GraduationCap, Store, Wallet } from "lucide-react";
import { useUser } from "@/contexts/UserContext";

const WhoWeServe = () => {
  const { isLoggedIn } = useUser();
  const learnHref = isLoggedIn ? "/dashboard" : "/login?next=/dashboard";
  const cols = [
    { icon: GraduationCap, title: "Students", line: "Learn a tech skill and get certified.", links: [{ label: "Start learning", href: learnHref }] },
    { icon: Wallet, title: "Talent", line: "Earn from paid tasks, side hustles and jobs.", links: [{ label: "Join the talent pool", href: "/talent" }] },
    {
      icon: Store,
      title: "Businesses",
      line: "Get work done for less by vetted talent.",
      links: [
        { label: "Register your business", href: "/business" },
        { label: "Browse 107 services", href: "/services" },
        { label: "Starter packs", href: "/services/bundles" },
      ],
    },
  ];
  return (
    <section aria-labelledby="who-we-serve" className="px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <h2 id="who-we-serve" className="text-center text-2xl font-bold tracking-tight sm:text-3xl">Who we serve</h2>
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {cols.map((c) => (
            <div key={c.title} className="flex h-full flex-col rounded-2xl border border-border bg-card p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-link">
                  <c.icon size={20} aria-hidden="true" />
                </span>
                <h3 className="text-lg font-bold">{c.title}</h3>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">{c.line}</p>
              <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-3">
                {c.links.map((l) => (
                  <Link key={l.href} to={l.href} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-link hover:underline">
                    {l.label} <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default WhoWeServe;
