import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Admin only (Bill, 1 Dec 2026): which services bring businesses, so we double down on them.
// Counts website orders and custom requests per service from business_briefs.
// WhatsApp-only orders are not in this table; they are logged in the client folders.

export type ServiceDemandRow = {
  service: string;
  slug: string | null;
  orders30: number;
  orders90: number;
  total: number;
  paid: number;
  paidNGN: number;
  last: string;
};

export const getServicesDemand = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: isAdmin } = await (context.supabase as any).rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("Admins only");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { SERVICES } = await import("@/data/services");
    const bySlugName = new Map(SERVICES.map((s) => [s.name.toLowerCase(), s.slug]));
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabaseAdmin as any)
      .from("business_briefs")
      .select("project_title, created_at, paid_at, quote_amount")
      .or("project_title.ilike.Service order:%,project_title.ilike.Custom request:%")
      .order("created_at", { ascending: false })
      .limit(5000);
    if (error) throw new Error(error.message);
    const now = Date.now();
    const DAY = 86_400_000;
    const rows = new Map<string, ServiceDemandRow>();
    for (const b of data ?? []) {
      const name = String(b.project_title).replace(/^(Service order|Custom request):\s*/i, "").trim() || "Unknown";
      const key = name.toLowerCase();
      const r = rows.get(key) ?? { service: name, slug: bySlugName.get(key) ?? null, orders30: 0, orders90: 0, total: 0, paid: 0, paidNGN: 0, last: "" };
      const age = now - Date.parse(b.created_at);
      r.total++;
      if (age <= 30 * DAY) r.orders30++;
      if (age <= 90 * DAY) r.orders90++;
      if (b.paid_at) {
        r.paid++;
        r.paidNGN += Number(b.quote_amount) || 0;
      }
      if (!r.last || b.created_at > r.last) r.last = String(b.created_at).slice(0, 10);
      rows.set(key, r);
    }
    return [...rows.values()].sort((a, b) => b.paid - a.paid || b.orders30 - a.orders30 || b.total - a.total);
  });
