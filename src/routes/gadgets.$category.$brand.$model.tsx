import { createFileRoute } from "@tanstack/react-router";
import { GadgetModel } from "@/pages/gadgets/GadgetPages";
import NotFound from "@/pages/NotFound";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/gadgets/$category/$brand/$model")({
  loader: async ({ params }) => {
    const { fetchGadgetRows, gadgetDisplayName, summarise } = await import("@/lib/gadgets");
    try {
      const rows = await fetchGadgetRows({ category: params.category, brand: params.brand, slug: params.model });
      if (!rows.length) return null;
      const s = summarise(rows)[0];
      const related = summarise(await fetchGadgetRows({ category: params.category, brand: params.brand }))
        .filter((x) => x.slug !== params.model)
        .slice(0, 6);
      return { rows, related, title: gadgetDisplayName(s), low: s.low, high: s.high, checkedAt: s.checkedAt };
    } catch {
      return undefined;
    }
  },
  head: ({ loaderData, params }) => {
    const { naira, niceDate } = { naira: (n: number) => `₦${n.toLocaleString("en-NG")}`, niceDate: (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) };
    return pageHead({
      title: loaderData ? `${loaderData.title} Price in Nigeria Today (${niceDate(loaderData.checkedAt)})` : "Gadget Not Found",
      description: loaderData
        ? `${loaderData.title} price in Nigeria: ${naira(loaderData.low)} to ${naira(loaderData.high)} by condition and storage, checked ${niceDate(loaderData.checkedAt)}. See the source and verification status.`.slice(0, 160)
        : "We don't have a checked price for this model yet.",
      path: `/gadgets/${params.category}/${params.brand}/${params.model}`,
      ogCategory: "Gadget prices in Nigeria",
      type: "article",
      noindex: !loaderData,
    });
  },
  component: function GadgetModelRoute() {
    const data = Route.useLoaderData();
    if (!data) return <NotFound />;
    return <GadgetModel rows={data.rows} related={data.related} />;
  },
});
