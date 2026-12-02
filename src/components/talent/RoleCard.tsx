import { Link } from "@/lib/router-compat";
import { MapPin, ArrowRight, Users } from "lucide-react";
import {
  displayRoleTitle,
  formatBudget,
  openingsLabel,
  roleBadges,
  roleLocationLabel,
  type TalentRole,
} from "@/lib/talent";

// Bill, 2 Dec 2026: a card is only as tall as its content; thin green top edge to match the task cards.
const RoleCard = ({ role }: { role: TalentRole }) => (
  <article className="group relative flex flex-col rounded-2xl border border-border border-t-2 border-t-primary bg-card p-5 shadow-sm transition-colors hover:border-link">
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-1.5">
        {roleBadges(role).map((badge) => (
          <span
            key={badge}
            className={
              badge === "Paid training" || badge === "New"
                ? "rounded-full bg-primary px-3 py-1 text-[11px] font-medium text-primary-foreground"
                : "rounded-full bg-secondary px-3 py-1 text-[11px] font-medium text-secondary-foreground"
            }
          >
            {badge}
          </span>
        ))}
      </div>
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-sm font-bold text-primary"
        >
          {(role.company || "T").trim().charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <h3 className="text-lg font-semibold leading-snug tracking-tight group-hover:text-link">
            {displayRoleTitle(role.title, role.slug)}
          </h3>
          <p className="text-xs text-muted-foreground">{role.company}</p>
        </div>
      </div>
      <p className="text-sm text-muted-foreground line-clamp-3">
        {role.summary}
      </p>
      <div className="space-y-1 text-xs text-muted-foreground">
        <p
          className="line-clamp-2 text-sm text-foreground/80"
          title={formatBudget(role)}
        >
          {formatBudget(role).replace(/\bN(\d)/g, "₦$1")}
        </p>
        <p className="flex items-center gap-1.5">
          <MapPin size={12} /> {roleLocationLabel(role)}
        </p>
        <p className="flex items-center gap-1.5 font-medium text-foreground">
          <Users size={12} /> {openingsLabel(role.openings)}
        </p>
      </div>
      {role.required_skills.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {role.required_skills.slice(0, 3).map((skill) => (
            <span
              key={skill}
              className="rounded-full border border-border px-2.5 py-1 text-[11px] text-muted-foreground"
            >
              {skill}
            </span>
          ))}
        </div>
      )}
    </div>
    <Link
      to={`/talent/roles/${role.slug}`}
      className="mt-5 inline-flex items-center justify-between gap-1.5 border-t border-border pt-4 text-sm font-medium text-link after:absolute after:inset-0 after:content-['']"
    >
      View role and apply <ArrowRight size={14} />
    </Link>
  </article>
);

export default RoleCard;
