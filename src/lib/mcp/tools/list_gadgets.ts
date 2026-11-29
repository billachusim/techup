import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { SITE, publicClient } from "../_shared/publicClient";

type Row = { category: string; brand: string; brand_slug: string; model: string; slug: string; price_low: number; price_high: number; checked_at: string };

export default defineTool({
  name: "list_gadgets",
  title: "List gadget prices in Nigeria",
  description:
    "List phones, laptops, power banks or accessories with today's price range in Nigeria (NGN) and the date each price was checked at Computer Village or a trusted online store, from techfaculty.ng/gadgets. Only real, dated checks are returned.",
  inputSchema: {
    category: z.enum(["phones", "laptops", "power-banks", "accessories"]).optional().describe("Category slug."),
    brand: z.string().max(40).optional().describe("Brand, e.g. samsung, iphone, tecno."),
    limit: z.number().int().min(1).max(200).optional().describe("Max models (default 50)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ category, brand, limit }) => {
    const db = publicClient();
    if (!db) throw new Error("Gadget prices are not available right now.");
    let q = db.from("gadget_prices").select("category, brand, brand_slug, model, slug, price_low, price_high, checked_at").eq("active", true);
    if (category) q = q.eq("category", category);
    if (brand) q = q.eq("brand_slug", brand.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
    const { data, error } = await q.order("checked_at", { ascending: false }).limit(2000);
    if (error) throw new Error(error.message);
    const byModel = new Map<string, { brand: string; model: string; category: string; lowNGN: number; highNGN: number; lastChecked: string; url: string }>();
    for (const r of (data ?? []) as Row[]) {
      const key = `${r.category}/${r.brand_slug}/${r.slug}`;
      const m = byModel.get(key);
      if (!m) byModel.set(key, { brand: r.brand, model: r.model, category: r.category, lowNGN: r.price_low, highNGN: r.price_high, lastChecked: r.checked_at, url: `${SITE}/gadgets/${key}` });
      else {
        m.lowNGN = Math.min(m.lowNGN, r.price_low);
        m.highNGN = Math.max(m.highNGN, r.price_high);
        if (r.checked_at > m.lastChecked) m.lastChecked = r.checked_at;
      }
    }
    const models = [...byModel.values()].slice(0, limit ?? 50);
    const result = {
      returned: models.length,
      buyVerified: `${SITE}/gadgets/buy-verified`,
      note: "Prices change often in Nigeria; each range shows the date it was checked.",
      models,
    };
    return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }], structuredContent: result };
  },
});
