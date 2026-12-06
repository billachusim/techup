import { createFileRoute, redirect } from "@tanstack/react-router";
import ExternalPlatformJobs from "@/pages/ExternalPlatformJobs";
import { platformBySlug, REMOVED_PLATFORM_SLUGS } from "@/data/jobPlatforms";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/careers/platforms/$platformSlug")({
  beforeLoad: ({ params }) => {
    if (REMOVED_PLATFORM_SLUGS.has(params.platformSlug)) throw redirect({ to: "/careers", statusCode: 301 });
  },
  head: ({ params }) => {
    const platform = platformBySlug(params.platformSlug);
    return pageHead({
      title: platform
        ? platform.seoTitle ?? `${platform.keyword} for Nigerians & Africans (Remote)`
        : "Platform Not Found",
      description: platform
        ? platform.seoDescription ?? `Latest ${platform.keyword.toLowerCase()} open to Nigerian and African talent: ${platform.blurb} Pay, eligibility and how to apply.`
        : "This job platform page is not available.",
      path: `/careers/platforms/${params.platformSlug}`,
      noindex: !platform,
    });
  },
  component: ExternalPlatformJobs,
});
