// Public: prices a standard /services order and creates its Flutterwave pay link.
// The order (business_briefs row "Service order: <name>") is created by the visitor's
// form just before this call, together with a private code (notify_token) that only
// the visitor's browser knows; the order is only priced when that code matches. The amount always comes from the shared price list
// (_shared/service-prices.ts), never from the request. The link is saved on the
// brief as its quote, so the order email carries it, the day-2/day-5 follow-ups
// remind about it, and flutterwave-webhook marks the brief paid ("brief-" refs).
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { MAX_ORDER_QUANTITY, SERVICE_PRICES } from "../_shared/service-prices.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

// Only orders created in the last few minutes can be priced here.
const RECENT_MS = 15 * 60 * 1000;

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  try {
    const { briefId, token, slug, quantity, promo } = (await req.json().catch(() => ({}))) as {
      briefId?: string;
      token?: string;
      slug?: string;
      quantity?: number;
      promo?: string;
    };
    const isUuid = (v: unknown): v is string =>
      typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
    const service = slug ? SERVICE_PRICES[slug] : undefined;
    const qty = Math.floor(Number(quantity));
    if (!isUuid(briefId) || !isUuid(token) || !service || !Number.isFinite(qty) || qty < 1 || qty > MAX_ORDER_QUANTITY) {
      return reply({ error: "Unknown service or quantity" }, 400);
    }

    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { persistSession: false },
    });
    const { data: brief } = await admin
      .from("business_briefs")
      .select("id, created_at, project_title, contact_name, email, phone, pay_link_url, quote_amount, paid_at")
      .eq("id", briefId)
      .eq("notify_token", token)
      .maybeSingle();
    if (!brief || Date.now() - Date.parse(brief.created_at) > RECENT_MS) return reply({ error: "Order not found" }, 404);
    if (brief.project_title !== `Service order: ${service.name}`) return reply({ error: "Order does not match this service" }, 400);
    if (brief.paid_at) return reply({ error: "Already paid" }, 409);
    // A repeat click returns the link already made.
    if (brief.pay_link_url) return reply({ ok: true, payUrl: brief.pay_link_url, amount: brief.quote_amount });

    const secretKey = Deno.env.get("FLUTTERWAVE_SECRET_KEY");
    if (!secretKey) return reply({ error: "Payments are not configured" }, 500);
    const siteUrl = Deno.env.get("SITE_URL") ?? "https://techfaculty.ng";
    let amount = service.price * qty;
    const txRef = `brief-${brief.id.slice(0, 8)}-${Date.now()}`;
    let what = `${qty} × ${service.name} (${service.unit})`;

    // FIRST20 (28 Nov 2026): 20% off a business's first order, once per business. "First" means
    // no paid order yet from the same phone number (any format) and no paid business record.
    // Bill, 1 Dec 2026: app publishing is never discounted below N50,000 (mirrors NO_DISCOUNT_SERVICES).
    const NO_DISCOUNT = new Set(["app-store-publishing"]);
    if (String(promo ?? "").trim().toUpperCase() === "FIRST20" && !NO_DISCOUNT.has(String(slug))) {
      const key = (p: string | null | undefined) => {
        const d = String(p ?? "").replace(/\D/g, "");
        if (/^0[789][01]\d{8}$/.test(d)) return "234" + d.slice(1);
        if (/^[789][01]\d{8}$/.test(d)) return "234" + d;
        return d;
      };
      const k = key(brief.phone);
      const { data: paid } = await admin.from("business_briefs").select("phone").not("paid_at", "is", null).neq("id", brief.id).limit(5000);
      const { data: biz } = await admin.from("businesses").select("stage").eq("phone_key", k).maybeSingle();
      const usedBefore = (paid ?? []).some((b: { phone: string | null }) => key(b.phone) === k) || ["paid", "repeat"].includes(biz?.stage ?? "");
      if (k.length >= 10 && !usedBefore) {
        amount = Math.round(amount * 0.8);
        what = `${what}, FIRST20 (20% off first order)`;
      }
    }

    const res = await fetch("https://api.flutterwave.com/v3/payments", {
      method: "POST",
      headers: { Authorization: `Bearer ${secretKey}`, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        tx_ref: txRef,
        amount,
        currency: "NGN",
        redirect_url: `${siteUrl}${slug.endsWith("-starter-pack") ? `/services/bundles/${slug}` : `/services/${slug}`}?paid=1`,
        meta: { brief_id: brief.id, source: "service-pay-now", slug, quantity: qty },
        customer: { email: brief.email || "payments@techfaculty.ng", name: brief.contact_name, phonenumber: brief.phone },
        customizations: { title: "Tech Faculty NG", description: what.slice(0, 200), logo: "https://techfaculty.ng/favicon.png" },
      }),
    });
    const body = await res.json().catch(() => null);
    const link = res.ok && body?.status === "success" ? String(body?.data?.link ?? "") : "";
    if (!link) {
      console.error("create-service-checkout: Flutterwave link failed", { status: res.status, message: body?.message });
      return reply({ error: "Could not create the pay link. We will email you a quote instead." }, 502);
    }

    const { error } = await admin
      .from("business_briefs")
      .update({
        quote_amount: amount,
        quote_note: what,
        pay_link_url: link,
        pay_tx_ref: txRef,
        quote_sent_at: new Date().toISOString(),
        status: "reviewing",
      })
      .eq("id", brief.id)
      .eq("notify_token", token)
      .is("pay_link_url", null);
    if (error) throw error;
    return reply({ ok: true, payUrl: link, amount });
  } catch (e) {
    console.error("create-service-checkout error", e);
    return reply({ error: "Server error" }, 500);
  }
});
