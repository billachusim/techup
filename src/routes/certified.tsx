import { createFileRoute } from "@tanstack/react-router";
import Certified from "@/pages/Certified";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/certified")({
  head: () =>
    pageHead({
      title: "Tech Faculty Certified: Online Skills Test & Certificate",
      description:
        "Prove your skills with a 20-question online test in AI productivity, programming, digital marketing or cybersecurity. Pass and get a verifiable Tech Faculty certificate for ₦3,500.",
      path: "/certified",
    }),
  component: Certified,
});
