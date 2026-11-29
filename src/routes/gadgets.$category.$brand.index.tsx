import { createFileRoute } from "@tanstack/react-router";
import { GadgetBrand } from "@/pages/gadgets/GadgetPages";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/gadgets/$category/$brand/")({
  loader: async ({ params }) => {
    const { fetchGadgetRows, summarise, isGadgetCategory } = await import("@/lib/gadgets");
    if (!isGadgetCategory(params.category)) return null;
    try {
      const summaries = summarise(await fetchGadgetRows({ category: params.category, brand: params.brand }));
      return summaries.length ? { summaries } : null;
    } catch {
      return undefined;
    }
  },
  head: ({ loaderData, params }) => {
    const brand = loaderData?.summaries[0]?.brand ?? params.brand;
    return pageHead({
      title: loaderData ? `${brand} Prices in Nigeria Today` : "Brand Not Found",
      description: loaderData
        ? `${brand} prices in Nigeria today by model and condition, each with its source, check date and verification status.`
        : "No prices for this brand yet.",
      path: `/gadgets/${params.category}/${params.brand}`,
      ogCategory: "Gadget prices in Nigeria",
      noindex: !loaderData,
    });
  },
  component: function GadgetBrandRoute() {
    const data = Route.useLoaderData();
    const { category, brand } = Route.useParams();
    return <GadgetBrand category={category} brandSlug={brand} summaries={data?.summaries ?? []} />;
  },
});
