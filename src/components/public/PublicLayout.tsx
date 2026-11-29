import type { ReactNode } from "react";
import { ArrowRight, ChevronRight } from "lucide-react";
import { Link } from "@/lib/router-compat";
import { cn } from "@/lib/utils";

export const PUBLIC_CONTAINER = "mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8";
export const PUBLIC_CARD = "rounded-2xl border border-border bg-card shadow-sm";
export const PUBLIC_SECTION = "py-16 sm:py-20";

export type BreadcrumbItem = {
  label: string;
  href?: string;
};

export function Breadcrumbs({
  items,
  className,
}: {
  items: BreadcrumbItem[];
  className?: string;
}) {
  return (
    <nav
      aria-label="Breadcrumb"
      className={cn(
        "mb-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground",
        className,
      )}
    >
      {items.map((item, index) => (
        <span
          key={`${item.label}-${index}`}
          className="inline-flex min-w-0 items-center gap-2"
        >
          {index > 0 && (
            <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          )}
          {item.href ? (
            <Link to={item.href} className="transition-colors hover:text-link">
              {item.label}
            </Link>
          ) : (
            <span
              aria-current="page"
              className="max-w-[16rem] truncate text-foreground sm:max-w-md"
            >
              {item.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function PublicHero({
  eyebrow,
  title,
  description,
  children,
  align = "center",
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  align?: "center" | "left";
  className?: string;
}) {
  const centered = align === "center";
  return (
    <div
      className={cn(
        "overflow-hidden rounded-3xl border border-border bg-card shadow-sm",
        className,
      )}
    >
      <div
        className={cn(
          "px-4 py-10 sm:px-10 sm:py-14 lg:px-16",
          centered && "text-center",
        )}
      >
        {eyebrow && (
          <div
            className={cn(
              "mb-5 flex flex-wrap items-center gap-2",
              centered && "justify-center",
            )}
          >
            {eyebrow}
          </div>
        )}
        <h1
          className={cn(
            "text-balance text-3xl font-extrabold tracking-tight sm:text-5xl",
            centered && "mx-auto max-w-4xl",
          )}
        >
          {title}
        </h1>
        {description && (
          <div
            className={cn(
              "mt-5 text-base leading-relaxed text-muted-foreground sm:text-lg",
              centered ? "mx-auto max-w-3xl" : "max-w-3xl",
            )}
          >
            {description}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

export function PublicSectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
  id,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "center" | "left";
  id?: string;
}) {
  return (
    <div
      className={cn(
        "mb-8 max-w-2xl sm:mb-10",
        align === "center" && "mx-auto text-center",
      )}
    >
      {eyebrow && (
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-link">
          {eyebrow}
        </p>
      )}
      <h2 id={id} className="text-2xl font-bold tracking-tight sm:text-3xl">
        {title}
      </h2>
      {description && (
        <div className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
          {description}
        </div>
      )}
    </div>
  );
}

export type RelatedLinkItem = {
  href: string;
  title: string;
  meta?: string;
};

export function RelatedLinks({
  title,
  links,
}: {
  title: string;
  links: RelatedLinkItem[];
}) {
  if (links.length === 0) return null;
  return (
    <div
      role="group"
      aria-label={title}
      className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      {links.map((link) => (
        <Link
          key={link.href}
          to={link.href}
          className="group flex h-full items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-link"
        >
          <span className="min-w-0">
            <span className="block font-semibold leading-snug text-foreground group-hover:text-link">
              {link.title}
            </span>
            {link.meta && (
              <span className="mt-2 block text-sm text-muted-foreground">
                {link.meta}
              </span>
            )}
          </span>
          <ArrowRight className="h-[18px] w-[18px] shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-link" />
        </Link>
      ))}
    </div>
  );
}
