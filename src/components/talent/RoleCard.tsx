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

const RoleCard = ({ role }: { role: TalentRole }) => (
  <article className="relative flex flex-col justify-between rounded-xl border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-1.5">
        {roleBadges(role).map((badge) => (
          <span
            key={badge}
            className={
              badge === "Paid training" || badge === "New"
                ? "rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground"
                : "rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground"
            }
          >
            {badge}
          </span>
        ))}
      </div>
      <div className="flex items-start gap-3">
        <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-sm font-bold text-primary">
          {(role.company || "T").trim().charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <h3 className="text-lg font-semibold leading-snug tracking-tight">{displayRoleTitle(role.title, role.slug)}</h3>
          <p className="text-xs text-muted-foreground">{role.company}</p>
        </div>
      </div>
      <p className="text-sm text-muted-foreground line-clamp-3">{role.summary}</p>
      <div className="space-y-1 text-xs text-muted-foreground">
        <p className="line-clamp-2 text-sm text-foreground/80" title={formatBudget(role)}>{formatBudget(role).replace(/\bN(\d)/g, "₦$1")}</p>
        <p className="flex items-center gap-1.5"><MapPin size={12} /> {roleLocationLabel(role)}</p>
        <p className="flex items-center gap-1.5 font-medium text-foreground"><Users size={12} /> {openingsLabel(role.openings)}</p>
      </div>
      {role.required_skills.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {role.required_skills.slice(0, 4).map((skill) => (
            <span key={skill} className="rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground">
              {skill}
            </span>
          ))}
        </div>
      )}
    </div>
    <Link
      to={`/talent/roles/${role.slug}`}
      className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-link hover:underline after:absolute after:inset-0 after:content-['']"
    >
      View role and apply <ArrowRight size={14} />
    </Link>
  </article>
);

export default RoleCard;
