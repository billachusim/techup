import { Link } from "@/lib/router-compat";
import { naira, niceDate, type GadgetSummary } from "@/lib/gadgets";

/** Plain, fast table of models with price ranges and last-checked dates. */
export default function PriceTable({
  rows,
  showBrand = true,
}: {
  rows: GadgetSummary[];
  showBrand?: boolean;
}) {
  if (!rows.length) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 leading-relaxed shadow-sm text-sm text-muted-foreground">
        Prices for this section are being checked now. We only show a model once
        we have a real, dated price.
      </div>
    );
  }
  return (
    <div
      className="max-w-full overflow-auto rounded-2xl border border-border bg-card shadow-sm lg:max-h-[560px]"
      tabIndex={0}
      aria-label="Gadget price ranges"
    >
      <table className="w-full min-w-[520px] text-sm">
        <thead className="text-left text-xs uppercase text-muted-foreground">
          <tr>
            {showBrand && (
              <th
                scope="col"
                className="bg-secondary px-5 py-4 font-semibold lg:sticky lg:top-0 lg:z-10"
              >
                Brand
              </th>
            )}
            <th
              scope="col"
              className="bg-secondary px-5 py-4 font-semibold lg:sticky lg:top-0 lg:z-10"
            >
              Model
            </th>
            <th
              scope="col"
              className="bg-secondary px-5 py-4 font-semibold lg:sticky lg:top-0 lg:z-10"
            >
              Price range
            </th>
            <th
              scope="col"
              className="bg-secondary px-5 py-4 font-semibold lg:sticky lg:top-0 lg:z-10"
            >
              Last checked
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={r.path}
              className="border-t border-border transition-colors hover:bg-muted/40"
            >
              {showBrand && <td className="px-5 py-4">{r.brand}</td>}
              <td className="px-5 py-4 font-medium">
                <Link
                  to={r.path}
                  className="inline-flex min-h-11 items-center text-link hover:underline"
                >
                  {r.model}
                </Link>
              </td>
              <td className="px-5 py-4 whitespace-nowrap">
                {r.low === r.high
                  ? naira(r.low)
                  : `${naira(r.low)} – ${naira(r.high)}`}
              </td>
              <td className="px-5 py-4 whitespace-nowrap text-muted-foreground">
                {niceDate(r.checkedAt)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
