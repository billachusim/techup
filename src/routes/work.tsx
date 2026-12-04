import { createFileRoute } from "@tanstack/react-router";
import { WorkApp, type WorkSearch } from "@/components/work/WorkApp";

const VIEWS = [
  "home",
  "dms",
  "activity",
  "search",
  "later",
  "threads",
  "catchup",
  "people",
] as const;
const uuid = (v: unknown) =>
  typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v) ? v : undefined;

// Tech Faculty Work: Slack-style messaging for talents, students and businesses.
// Served at work.techfaculty.ng (src/server.ts sends that address here) and at techfaculty.ng/work.
export const Route = createFileRoute("/work")({
  validateSearch: (s: Record<string, unknown>): WorkSearch => ({
    v: VIEWS.includes(s.v as (typeof VIEWS)[number])
      ? (s.v as WorkSearch["v"])
      : undefined,
    c: uuid(s.c),
    t: uuid(s.t),
    m: uuid(s.m),
  }),
  head: () => ({
    meta: [
      { title: "Tech Faculty Work" },
      {
        name: "description",
        content:
          "Channels, direct messages and threads for Tech Faculty talents, students and businesses.",
      },
      { name: "robots", content: "noindex, nofollow" },
      {
        name: "viewport",
        content:
          "width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content",
      },
      { name: "theme-color", content: "#0b1510" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "TF Work" },
      {
        name: "apple-mobile-web-app-status-bar-style",
        // Solid bar: with "black-translucent" the Home Screen app on iPhone drew the page under a
        // blurred status bar and iOS sized it a status-bar height short (dark strip at the bottom).
        content: "black",
      },
    ],
    links: [
      { rel: "manifest", href: "/work.webmanifest" },
      { rel: "apple-touch-icon", href: "/work-icons/apple-touch-icon.png" },
    ],
  }),
  component: WorkApp,
});
