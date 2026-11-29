import { createFileRoute } from "@tanstack/react-router";
import { BuyVerified } from "@/pages/gadgets/GadgetPages";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/gadgets/buy-verified")({
  head: () =>
    pageHead({
      title: "Buy a Phone or Laptop from Computer Village, Verified",
      description:
        "We buy your phone or laptop from Computer Village for you and check it live on video (IMEI, locks, battery, seal) before we pay the shop. Fee from ₦5,000, delivery anywhere in Nigeria.",
      path: "/gadgets/buy-verified",
      ogCategory: "Gadget prices in Nigeria",
    }),
  component: BuyVerified,
});
