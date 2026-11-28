import { createFileRoute } from "@tanstack/react-router";
import Business from "@/pages/Business";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/business")({
  head: () =>
    pageHead({
      title: "Register Your Business Free",
      description:
        "Register your Nigerian business free in 2 minutes. Get matched to affordable services: flyers, videos, Google listing, websites, WhatsApp replies, staff and more.",
      path: "/business",
    }),
  component: Business,
});
