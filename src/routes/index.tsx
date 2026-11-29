import { createFileRoute } from "@tanstack/react-router";
import Index from "@/pages/Index";
import { pageHead } from "@/lib/seo";
import { talentBoardQuery } from "@/lib/talent-board.query";

export const Route = createFileRoute("/")({
  loader: async ({ context }) => { await context.queryClient.ensureQueryData(talentBoardQuery); },
  errorComponent: () => <p role="alert">This page could not load. Please try again.</p>,
  notFoundComponent: () => <p>Page not found.</p>,
  head: () =>
    pageHead({
      title: "Tech Training in Nigeria",
      description:
        "Licensed by FMSTI through NBTI. Coding, data, AI and cybersecurity from ₦50,000; 6,000+ trained, 75% employed. 22 campuses or online, free on-site SIWES.",
      path: "/",
      ogTitle: "Get trained, certified and employed in tech",
      ogSubtitle:
        "Coding, data, AI and cybersecurity from ₦50,000. 6,000+ trained, 75% employed. 22 campuses across Nigeria or online.",
    }),
  component: Index,
});
