import { createFileRoute } from "@tanstack/react-router";
import { BundleDetail } from "@/pages/Bundles";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/services/bundles/$slug")({
  loader: async ({ params }) => {
    const { getBundle, bundlePrice } = await import("@/data/bundles");
    const { naira } = await import("@/lib/fees");
    const b = getBundle(params.slug);
    return b ? { name: b.name, summary: b.summary, price: naira(bundlePrice(b)) } : null;
  },
  head: ({ loaderData, params }) =>
    pageHead({
      title: loaderData ? `${loaderData.name}, ${loaderData.price}` : "Starter Pack Not Found",
      description: loaderData ? `${loaderData.summary} One price: ${loaderData.price}. Pay online or order on WhatsApp.`.slice(0, 160) : "This pack is not available.",
      path: `/services/bundles/${params.slug}`,
      noindex: !loaderData,
    }),
  component: BundleDetail,
});
