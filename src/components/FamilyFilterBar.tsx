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
  const [stuck, setStuck] = useState(false);
  // Follow the auto-hiding site header: stick under it while it shows, flush at the top while it hides,
  // animating `top` with the header's own 300ms timing. `top` only moves a stuck bar, so nothing shifts in flow.
  useEffect(() => {
    const bar = barRef.current;
    const header = document.querySelector("header");
    if (!bar) return;
    const sync = () => {
      const shown = !header || !header.classList.contains("-translate-y-full");
      bar.style.top = shown && header ? `${header.offsetHeight}px` : "0px";
    };
    sync();
    const mo = header ? new MutationObserver(sync) : null;
    if (header) mo?.observe(header, { attributes: true, attributeFilter: ["class"] });
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        setStuck(bar.getBoundingClientRect().top <= parseFloat(bar.style.top || "0") + 1 && window.scrollY > 0);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { mo?.disconnect(); window.removeEventListener("scroll", onScroll); if (frame) cancelAnimationFrame(frame); };
  }, []);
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
    <div ref={barRef} role="group" aria-label={label} className={`sticky top-16 z-40 -mx-4 border-b border-border bg-background px-4 py-2 transition-[top,box-shadow] duration-300 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 ${stuck ? "shadow-sm" : ""}`}>
      <div className="flex flex-col gap-1.5 lg:flex-row lg:items-center lg:gap-4">
        <div className="relative grid min-w-0 grid-cols-3 gap-1 sm:flex sm:flex-wrap lg:flex-1 lg:flex-nowrap lg:gap-1">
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
  );
}
