import { createFileRoute } from "@tanstack/react-router";
import { BundlesIndex } from "@/pages/Bundles";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/services/bundles/")({
  head: () =>
    pageHead({
      title: "Business Starter Packs in Nigeria",
      description:
        "Pay-to-start packs for Nigerian businesses: three services your business needs first (Google listing, WhatsApp, flyers, videos), one price, done by vetted Tech Faculty talent.",
      path: "/services/bundles",
    }),
  component: BundlesIndex,
});
