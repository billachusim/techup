import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { SITE, publicClient } from "../_shared/publicClient";

type Row = { category: string; brand: string; brand_slug: string; model: string; slug: string; variant: string | null; condition: string; price_low: number; price_high: number; checked_at: string; source: string; source_url: string | null; verification_status: "online_unverified" | "verified" };
const CONDITION: Record<string, string> = { new: "new", uk_used: "UK-used", ng_used: "Nigerian-used", refurbished: "Refurbished" };

export default defineTool({
  name: "get_gadget_price",
  title: "Get a gadget's price in Nigeria today",
  description:
    "Today's price in Nigeria (NGN) for one phone, laptop, power bank or accessory model, by condition (new, UK-used, Nigerian-used or refurbished) and storage, with the source, check date and online/runner verification status, from techfaculty.ng/gadgets.",
  inputSchema: {
    model: z.string().min(2).max(80).describe("Model name, e.g. 'Galaxy A15', 'iPhone 13' or 'Spark 20'."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ model }) => {
    const db = publicClient();
    if (!db) throw new Error("Gadget prices are not available right now.");
    const words = model.trim().replace(/[%_,()]/g, " ").split(/\s+/).filter(Boolean).slice(0, 4);
    let q = db.from("gadget_prices").select("category, brand, brand_slug, model, slug, variant, condition, price_low, price_high, checked_at, source, source_url, verification_status").eq("active", true);
    for (const w of words) q = q.ilike("model", `%${w}%`);
    const { data, error } = await q.order("checked_at", { ascending: false }).limit(50);
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as Row[];
    if (!rows.length) {
      const result = { found: false, message: `No checked price for "${model}" yet.`, browse: `${SITE}/gadgets` };
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }], structuredContent: result };
    }
    const first = rows[0];
    const result = {
      found: true,
      brand: first.brand,
      model: first.model,
      url: `${SITE}/gadgets/${first.category}/${first.brand_slug}/${first.slug}`,
      prices: rows
        .filter((r) => r.slug === first.slug)
        .map((r) => ({
          condition: CONDITION[r.condition] ?? r.condition,
          variant: r.variant,
          lowNGN: r.price_low,
          highNGN: r.price_high,
          checked: r.checked_at,
          source: r.source,
          sourceUrl: r.source_url,
          verificationStatus: r.verification_status,
          verificationLabel: r.verification_status === "online_unverified"
            ? "Online price, not yet verified"
            : r.source === "computer_village" ? "Verified at Computer Village" : "Verified",
        })),
      buyVerified: `${SITE}/gadgets/buy-verified`,
    };
    return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }], structuredContent: result };
  },
});
