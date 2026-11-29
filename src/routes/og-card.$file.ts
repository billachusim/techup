import { createFileRoute } from "@tanstack/react-router";
import { OG_CACHE_CONTROL, ogInputSchema } from "@/lib/og-image";
import { decodeOgKey } from "@/lib/seo";

// Social share images as plain JPEG files: /og-card/<base64url card text>.jpg (29 Nov 2026).
// Same card design as /api/public/og, but JPEG at a .jpg path so WhatsApp shows it sharp.
export const Route = createFileRoute("/og-card/$file")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const key = String(params.file ?? "").replace(/\.jpe?g$/i, "");
        const card = decodeOgKey(key);
        const parsed = card ? ogInputSchema.safeParse({ ...card, subtitle: card.subtitle || undefined, format: "jpg" }) : null;
        if (!parsed?.success) return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
        const { renderOgImage } = await import("@/lib/og-render.server");
        const image = await renderOgImage(parsed.data);
        return new Response(image.body, {
          headers: {
            "Content-Type": image.contentType,
            "Cache-Control": OG_CACHE_CONTROL,
            "X-Content-Type-Options": "nosniff",
          },
        });
      },
    },
  },
});
