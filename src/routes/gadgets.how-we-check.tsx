import { createFileRoute } from "@tanstack/react-router";
import { HowWeCheck } from "@/pages/gadgets/GadgetPages";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/gadgets/how-we-check")({
  head: () =>
    pageHead({
      title: "How We Check Gadget Prices in Nigeria",
      description: "How Tech Faculty checks phone and laptop prices at Computer Village and online stores, with a source and date on every price. No paid placements.",
      path: "/gadgets/how-we-check",
      ogCategory: "Gadget prices in Nigeria",
    }),
  component: HowWeCheck,
});
