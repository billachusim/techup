import { createFileRoute } from "@tanstack/react-router";
import { WORK_URL } from "@/data/coursePrograms";

// techfaculty.ng/slack: the short link we shared everywhere for our Slack (Bill, 30 Nov 2026).
// We moved to Tech Faculty Work on 6 Dec 2026, so every old link now opens work.techfaculty.ng.
export const Route = createFileRoute("/slack")({
  server: {
    handlers: {
      GET: () =>
        new Response(null, {
          status: 302,
          headers: { Location: WORK_URL, "Cache-Control": "no-store" },
        }),
    },
  },
});
