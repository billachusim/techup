import { Link } from "@/lib/router-compat";
import { naira, niceDate, type GadgetSummary } from "@/lib/gadgets";
import { MessageCircle } from "lucide-react";
import { modelMessage, waLinkProps } from "@/lib/gadget-whatsapp";
import { SourceLink, VerificationBadge } from "./PriceVerification";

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
      className="relative max-w-full overflow-auto rounded-2xl border border-border bg-card shadow-sm lg:max-h-[560px]"
      tabIndex={0}
      aria-label="Gadget price ranges"
    >
      <table className="w-full min-w-[760px] text-sm">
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
              Source and last checked
            </th>
            <th
              scope="col"
              className="bg-secondary px-5 py-4 font-semibold lg:sticky lg:top-0 lg:z-10"
            >
              <span className="sr-only">Order on WhatsApp</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={r.path}
              className="border-t border-border transition-colors hover:bg-muted/40"
            >
              {showBrand && <td className="px-5 py-4 align-top">{r.brand}</td>}
              <td className="px-5 py-4 align-top font-medium">
                <Link
                  to={r.path}
                  className="inline-flex min-h-11 items-center text-link hover:underline"
                >
                  {r.model}
                </Link>
              </td>
              <td className="px-5 py-4 align-top">
                <div className="whitespace-nowrap font-medium">
                  {r.low === r.high
                    ? naira(r.low)
                    : `${naira(r.low)} – ${naira(r.high)}`}
                </div>
                <div className="mt-2">
                  <VerificationBadge status={r.verificationStatus} source={r.source} />
                </div>
              </td>
              <td className="px-5 py-4 align-top">
                <div className="flex flex-col items-start gap-1">
                  <SourceLink source={r.source} sourceUrl={r.sourceUrl} />
                  <span className="whitespace-nowrap text-xs text-muted-foreground">
                    Checked {niceDate(r.checkedAt)}
                  </span>
                </div>
              </td>
              <td className="px-3 py-4 align-top">
                <a
                  {...waLinkProps(modelMessage(r))}
                  aria-label={`Order ${r.model} on WhatsApp`}
                  title="Order this on WhatsApp"
                  className="inline-flex size-11 items-center justify-center rounded-full text-link hover:bg-link/10"
                >
                  <MessageCircle size={18} aria-hidden="true" />
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
