import { createFileRoute } from "@tanstack/react-router";
import { GadgetsHome } from "@/pages/gadgets/GadgetPages";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/gadgets/")({
  loader: async () => {
    try {
      const { fetchGadgetRows, summarise } = await import("@/lib/gadgets");
      return { summaries: summarise(await fetchGadgetRows()) };
    } catch {
      return { summaries: [] };
    }
  },
  head: () =>
    pageHead({
      title: "Gadget Prices in Nigeria Today: Phones, Laptops, Power Banks",
      description:
        "Real, dated prices for phones, laptops, power banks and accessories in Nigeria, checked at Computer Village and trusted online stores. Buy verified with a live video check.",
      path: "/gadgets",
      ogCategory: "Gadget prices in Nigeria",
    }),
  component: function GadgetsIndexRoute() {
    const { summaries } = Route.useLoaderData();
    return <GadgetsHome summaries={summaries} />;
  },
});
