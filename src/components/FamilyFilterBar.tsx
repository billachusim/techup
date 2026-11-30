import { useCallback } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { activeFamily } from "@/lib/family-filter";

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

/** Sticky family chips (scroll inside themselves) plus a small search box. */
export default function FamilyFilterBar({ families, total, value, onChange, query, onQuery, placeholder, label }: Props) {
  const chip = (slug: string | null, text: string, count: number) => {
    const on = value === slug;
    return (
      <button
        key={slug ?? "all"}
        type="button"
        aria-pressed={on}
        onClick={() => onChange(slug)}
        className={`inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full border px-4 text-sm font-medium transition-colors ${
          on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:bg-muted"
        }`}
      >
        {text} ({count})
      </button>
    );
  };
  return (
    <div role="group" aria-label={label} className="sticky top-16 z-20 -mx-4 border-b border-border bg-background/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
      <div className="relative mx-auto mb-3 max-w-md">
        <Search size={17} className="pointer-events-none absolute left-4 top-3.5 text-muted-foreground" aria-hidden="true" />
        <Input
          type="search"
          aria-label={placeholder}
          className="h-11 rounded-xl bg-card pl-11 shadow-sm"
          placeholder={placeholder}
          value={query}
          onChange={(e) => onQuery(e.target.value)}
        />
      </div>
      <div className="relative min-w-0 overflow-x-auto">
        <div className="flex w-max gap-2 pb-1">
          {chip(null, "All", total)}
          {families.map((f) => chip(f.slug, f.name, f.count))}
        </div>
      </div>
    </div>
  );
}
