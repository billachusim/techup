import { Link } from "@tanstack/react-router";
import { Briefcase, GraduationCap, Home, Users } from "lucide-react";

const LINKS = [
  { to: "/" as const, label: "Home", icon: Home },
  { to: "/services" as const, label: "Services", icon: Briefcase },
  { to: "/talent" as const, label: "Talent", icon: Users },
  { to: "/departments" as const, label: "Courses", icon: GraduationCap },
];

/** Branded shortcuts shown on the 404 and error pages. */
export function HelpfulLinks() {
  return (
    <nav aria-label="Helpful links" className="grid w-full max-w-md grid-cols-2 gap-3">
      {LINKS.map(({ to, label, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:bg-muted/50"
        >
          <Icon size={18} aria-hidden="true" className="text-link" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
