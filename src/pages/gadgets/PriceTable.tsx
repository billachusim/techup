import { Link } from "@/lib/router-compat";
import { naira, niceDate, type GadgetSummary } from "@/lib/gadgets";

/** Plain, fast table of models with price ranges and last-checked dates. */
export default function PriceTable({ rows, showBrand = true }: { rows: GadgetSummary[]; showBrand?: boolean }) {
  if (!rows.length) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
        Prices for this section are being checked now. We only show a model once we have a real, dated price.
      </div>
    );
  }
  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full min-w-[520px] text-sm">
        <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
          <tr>
            {showBrand && <th className="px-4 py-3">Brand</th>}
            <th className="px-4 py-3">Model</th>
            <th className="px-4 py-3">Price range</th>
            <th className="px-4 py-3">Last checked</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.path} className="border-t border-border">
              {showBrand && <td className="px-4 py-3">{r.brand}</td>}
              <td className="px-4 py-3 font-medium">
                <Link to={r.path} className="text-link hover:underline">{r.model}</Link>
              </td>
              <td className="px-4 py-3 whitespace-nowrap">{r.low === r.high ? naira(r.low) : `${naira(r.low)} – ${naira(r.high)}`}</td>
              <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{niceDate(r.checkedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
