import { createFileRoute } from "@tanstack/react-router";
import CertifiedTake from "@/pages/CertifiedTake";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/certified/take")({
  head: () =>
    pageHead({
      title: "Take your Tech Faculty Certified test",
      description: "Your Tech Faculty Certified test.",
      path: "/certified/take",
      noindex: true,
    }),
  component: CertifiedTake,
});
