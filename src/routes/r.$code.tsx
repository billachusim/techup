import { createFileRoute, redirect } from "@tanstack/react-router";
import { normalizeRef } from "@/lib/ref-code";

// Short share link for field reps' QR cards: /r/CODE → /?ref=CODE#get-started,
// where the root route saves the code and the page opens on the Sign Up form.
export const Route = createFileRoute("/r/$code")({
  beforeLoad: ({ params }) => {
    const code = normalizeRef(params.code);
    throw redirect({
      href: code ? `/?ref=${encodeURIComponent(code)}#get-started` : "/",
      statusCode: 302,
    });
  },
});
