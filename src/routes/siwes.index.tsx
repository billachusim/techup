import { createFileRoute } from "@tanstack/react-router";
import SIWES from "@/pages/SIWES";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/siwes/")({
  head: () =>
    pageHead({
      title: "Free SIWES & IT Placement in Nigeria",
      description:
        "Do your SIWES/IT placement free with Tech Faculty NG, online or at a centre near you. Learn & Pay for mentored real-world experience or Tutor & Earn to teach and get paid.",
      path: "/siwes",
    }),
  component: SIWES,
});
