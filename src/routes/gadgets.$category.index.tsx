import { createFileRoute } from "@tanstack/react-router";
import { GadgetCategory } from "@/pages/gadgets/GadgetPages";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/gadgets/$category/")({
  loader: async ({ params }) => {
    const { fetchGadgetRows, summarise, isGadgetCategory } = await import("@/lib/gadgets");
    if (!isGadgetCategory(params.category)) return null;
    try {
      return { summaries: summarise(await fetchGadgetRows({ category: params.category })) };
    } catch {
      return { summaries: [] };
    }
  },
  head: ({ loaderData, params }) => {
    const label = { phones: "Phone", laptops: "Laptop", "power-banks": "Power Bank", accessories: "Accessory" }[params.category] ?? "Gadget";
    return pageHead({
      title: loaderData ? `${label} Prices in Nigeria Today` : "Category Not Found",
      description: loaderData
        ? `Today's ${label.toLowerCase()} prices in Nigeria by brand and model, new and UK-used, with the date each price was checked at Computer Village and online stores.`
        : "This category is not available.",
      path: `/gadgets/${params.category}`,
      ogCategory: "Gadget prices in Nigeria",
      noindex: !loaderData,
    });
  },
  component: function GadgetCategoryRoute() {
    const data = Route.useLoaderData();
    const { category } = Route.useParams();
    if (!data) return <GadgetCategory category={category} summaries={[]} />;
    return <GadgetCategory category={category} summaries={data.summaries} />;
  },
});
