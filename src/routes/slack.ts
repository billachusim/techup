import { createFileRoute } from "@tanstack/react-router";
import { SLACK_JOIN_URL } from "@/data/coursePrograms";

// techfaculty.ng/slack: one short link to join our Slack (Bill, 30 Nov 2026).
// Slack invite links expire, so share this link instead; when Slack issues a new invite,
// only SLACK_JOIN_URL in src/data/coursePrograms.ts changes.
export const Route = createFileRoute("/slack")({
  server: {
    handlers: {
      GET: () =>
        new Response(null, {
          status: 302,
          headers: { Location: SLACK_JOIN_URL, "Cache-Control": "no-store" },
        }),
    },
  },
});
