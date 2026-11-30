import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { activeFamily, familyShortLabel } from "@/lib/family-filter";

/** Reads/writes ?family=<slug> in place (no new history entry, no scroll jump). */
export function useFamilyParam(validSlugs: readonly string[]) {
  const search = useSearch({ strict: false }) as Record<string, unknown>;
  const navigate = useNavigate();
  const family = activeFamily(search["family"], validSlugs);
  const setFamily = useCallback((slug: string | null) => {
    void navigate({
      to: ".",
      search: ((prev: Record<string, unknown>) => {
        const next = { ...prev };
        if (slug) next["family"] = slug; else delete next["family"];
        return next;
      }) as never,
      replace: true,
      resetScroll: false,
    });
  }, [navigate]);
  return [family, setFamily] as const;
}

type Props = {
  families: { slug: string; name: string; count: number }[];
  total: number;
  value: string | null;
  onChange: (slug: string | null) => void;
  query: string;
  onQuery: (q: string) => void;
  placeholder: string;
  label: string;
};

/** Sticky family chip strip (3-column grid on phones, one row on desktop) plus search. */
export default function FamilyFilterBar({ families, total, value, onChange, query, onQuery, placeholder, label }: Props) {
  const barRef = useRef<HTMLDivElement>(null);
  const slimRef = useRef<HTMLDivElement>(null);
  const [gridGone, setGridGone] = useState(false);
  // The site header hides on scroll down, so pinned bars follow its real bottom edge instead of a fixed offset.
  useEffect(() => {
    let frame = 0;
    const place = () => {
      frame = 0;
      const header = document.querySelector("header");
      const top = `${Math.max(0, header ? header.getBoundingClientRect().bottom : 0)}px`;
      if (barRef.current) barRef.current.style.setProperty("--filter-top", top);
      if (slimRef.current) slimRef.current.style.top = top;
      const bar = barRef.current;
      if (bar) setGridGone(bar.getBoundingClientRect().bottom < (header ? header.getBoundingClientRect().bottom : 0));
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(place); };
    place();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    // Header slides in/out over 300ms; re-place after it settles.
    const timer = window.setInterval(onScroll, 350);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); window.clearInterval(timer); if (frame) cancelAnimationFrame(frame); };
  }, []);
  const active = families.find((f) => f.slug === value);
  const backToGrid = () => {
    const bar = barRef.current;
    if (!bar) return;
    window.scrollTo({ top: window.scrollY + bar.getBoundingClientRect().top - 72, behavior: "smooth" });
  };
  const pick = (slug: string | null) => {
    const bar = barRef.current;
    const anchor = bar?.parentElement;
    onChange(slug);
    // Keep the reader at the chips: if the list was scrolled past, bring its top back under the sticky bar.
    requestAnimationFrame(() => {
      if (!bar || !anchor) return;
      const stuck = anchor.getBoundingClientRect().top < 0;
      if (stuck) window.scrollTo({ top: window.scrollY + anchor.getBoundingClientRect().top - 64, behavior: "instant" as ScrollBehavior });
    });
  };
  const chip = (slug: string | null, short: string, full: string, count: number) => {
    const on = value === slug;
    return (
      <button
        key={slug ?? "all"}
        type="button"
        aria-pressed={on}
        aria-label={`${full} (${count})`}
        title={full}
        onClick={() => pick(slug)}
        className={`inline-flex min-h-11 min-w-0 items-center justify-center gap-1 rounded-full border px-1.5 text-xs font-semibold leading-tight transition-colors sm:px-3 sm:text-sm lg:shrink-0 lg:px-2.5 lg:text-[13px] ${
          on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:border-primary/50 hover:bg-muted"
        }`}
      >
        <span className="max-w-full truncate">{short}</span>
        <span
          aria-hidden="true"
          className={`rounded-full px-1 text-[10px] font-medium tabular-nums sm:text-xs ${on ? "bg-primary-foreground/20" : "bg-muted text-muted-foreground"}`}
        >
          {count}
        </span>
      </button>
    );
  };
  return (
    <>
    <div ref={barRef} role="group" aria-label={label} className="relative z-30 -mx-4 border-b border-border bg-background px-4 py-2.5 sm:-mx-6 sm:px-6 lg:sticky lg:top-(--filter-top,4rem) lg:-mx-8 lg:px-8 lg:shadow-sm">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:gap-4">
        <div className="relative grid min-w-0 grid-cols-3 gap-1.5 sm:flex sm:flex-wrap lg:flex-1 lg:flex-nowrap lg:gap-1">
          {chip(null, "All", "All", total)}
          {families.map((f) => chip(f.slug, familyShortLabel(f.slug, f.name), f.name, f.count))}
        </div>
        <div className="relative w-full lg:w-52 lg:shrink-0">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            aria-label={placeholder}
            className="h-11 rounded-full bg-card pl-9 text-sm shadow-xs"
            placeholder={placeholder}
            value={query}
            onChange={(e) => onQuery(e.target.value)}
          />
        </div>
      </div>
    </div>
    {gridGone && (
      <div
        ref={slimRef}
        className="fixed inset-x-0 z-40 flex h-12 items-center gap-2 border-b border-border bg-background px-4 shadow-sm lg:hidden"
        style={{ top: "4rem" }}
      >
        <span className="inline-flex h-9 min-w-0 items-center gap-1.5 truncate rounded-full bg-primary px-3 text-xs font-semibold text-primary-foreground" title={active?.name ?? "All"}>
          <span className="truncate">{active ? familyShortLabel(active.slug, active.name) : "All"} · {active ? active.count : total}</span>
        </span>
        {query.trim() && <span className="min-w-0 truncate text-xs text-muted-foreground">“{query.trim()}”</span>}
        <button type="button" onClick={backToGrid} className="ml-auto inline-flex min-h-11 shrink-0 items-center rounded-full border border-border bg-card px-4 text-xs font-semibold hover:bg-muted">
          Change
        </button>
      </div>
    )}
    </>
  );
}
