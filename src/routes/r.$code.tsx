import { createFileRoute, redirect } from "@tanstack/react-router";
import { normalizeRef } from "@/lib/ref-code";

// Short share link for field reps' QR cards: /r/CODE → /?ref=CODE#free-bootcamp,
// where the root route saves the code and the free-course sign-up pop-up opens
// straight away (the long homepage made scrolling to the form unreliable).
export const Route = createFileRoute("/r/$code")({
  beforeLoad: ({ params }) => {
    const code = normalizeRef(params.code);
    throw redirect({
      href: code ? `/?ref=${encodeURIComponent(code)}#free-bootcamp` : "/",
      statusCode: 302,
    });
  },
});
