// The Tech Faculty mobile app calls this after an Apple or Google purchase of a programme.
// It checks the purchase with Apple or Google directly (never trusts the phone), records it once,
// and activates the enrolment, the same as a verified Flutterwave payment on the website.
//
// Secrets (set once in Lovable Cloud):
//   APPLE_IAP_ISSUER_ID, APPLE_IAP_KEY_ID, APPLE_IAP_PRIVATE_KEY  (App Store Connect in-app purchase key, .p8 text)
//   GOOGLE_PLAY_SERVICE_ACCOUNT                                  (service account JSON with Play Console access)
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { productById } from "../_shared/app-store-products.ts";

const APP_ID = "ng.techfaculty.app";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const b64url = (bytes: Uint8Array | string) => {
  const s = typeof bytes === "string" ? btoa(unescape(encodeURIComponent(bytes))) : btoa(String.fromCharCode(...bytes));
  return s.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const pemBody = (pem: string) =>
  Uint8Array.from(atob(pem.replace(/\\n/g, "\n").replace(/-----[^-]+-----/g, "").replace(/\s+/g, "")), (c) => c.charCodeAt(0));
const decodeJwsPayload = (jws: string) =>
  JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(jws.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0))));

async function signJwt(header: Record<string, unknown>, payload: Record<string, unknown>, pem: string, alg: "ES256" | "RS256") {
  const input = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(payload))}`;
  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemBody(pem),
    alg === "ES256" ? { name: "ECDSA", namedCurve: "P-256" } : { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign(alg === "ES256" ? { name: "ECDSA", hash: "SHA-256" } : "RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(input));
  return `${input}.${b64url(new Uint8Array(sig))}`;
}

type Verified = { ok: true; transactionId: string; environment: string } | { ok: false; reason: string };

/** Apple: look the transaction up with the App Store Server API (live first, then sandbox for TestFlight). */
async function verifyApple(transactionId: string, productId: string): Promise<Verified> {
  const issuer = Deno.env.get("APPLE_IAP_ISSUER_ID"), kid = Deno.env.get("APPLE_IAP_KEY_ID"), pem = Deno.env.get("APPLE_IAP_PRIVATE_KEY");
  if (!issuer || !kid || !pem) return { ok: false, reason: "Apple payments are not set up yet" };
  if (!/^\d{1,30}$/.test(transactionId)) return { ok: false, reason: "Bad transaction" };
  const now = Math.floor(Date.now() / 1000);
  const token = await signJwt({ alg: "ES256", kid, typ: "JWT" }, { iss: issuer, iat: now, exp: now + 600, aud: "appstoreconnect-v1", bid: APP_ID }, pem, "ES256");
  for (const host of ["api.storekit.itunes.apple.com", "api.storekit-sandbox.itunes.apple.com"]) {
    const r = await fetch(`https://${host}/inApps/v1/transactions/${transactionId}`, { headers: { Authorization: `Bearer ${token}` } });
    if (r.status === 404) continue;
    if (!r.ok) return { ok: false, reason: `Apple check failed (${r.status})` };
    const { signedTransactionInfo } = await r.json();
    const t = decodeJwsPayload(signedTransactionInfo);
    if (t.bundleId !== APP_ID || t.productId !== productId) return { ok: false, reason: "Purchase does not match" };
    if (t.revocationDate) return { ok: false, reason: "Purchase was refunded" };
    return { ok: true, transactionId: String(t.originalTransactionId ?? t.transactionId), environment: String(t.environment ?? host) };
  }
  return { ok: false, reason: "Apple has no record of this purchase" };
}

/** Google: check the purchase token with the Play Developer API, then acknowledge it. */
async function verifyGoogle(purchaseToken: string, productId: string): Promise<Verified> {
  const raw = Deno.env.get("GOOGLE_PLAY_SERVICE_ACCOUNT");
  if (!raw) return { ok: false, reason: "Google payments are not set up yet" };
  if (!/^[\w.\-:]{10,4096}$/.test(purchaseToken)) return { ok: false, reason: "Bad purchase token" };
  const sa = JSON.parse(raw);
  const now = Math.floor(Date.now() / 1000);
  const assertion = await signJwt(
    { alg: "RS256", typ: "JWT" },
    { iss: sa.client_email, scope: "https://www.googleapis.com/auth/androidpublisher", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 600 },
    sa.private_key,
    "RS256",
  );
  const tr = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
  });
  if (!tr.ok) return { ok: false, reason: "Google sign-in for the check failed" };
  const { access_token } = await tr.json();
  const base = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${APP_ID}/purchases/products/${productId}/tokens/${encodeURIComponent(purchaseToken)}`;
  const r = await fetch(base, { headers: { Authorization: `Bearer ${access_token}` } });
  if (!r.ok) return { ok: false, reason: `Google check failed (${r.status})` };
  const p = await r.json();
  if (p.purchaseState !== 0) return { ok: false, reason: "Purchase is not complete" };
  if (p.acknowledgementState !== 1) {
    await fetch(`${base}:acknowledge`, { method: "POST", headers: { Authorization: `Bearer ${access_token}`, "Content-Type": "application/json" }, body: "{}" });
  }
  return { ok: true, transactionId: String(p.orderId ?? purchaseToken.slice(0, 120)), environment: p.purchaseType === 0 ? "test" : "production" };
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: { user } } = await admin.auth.getUser(token);
    if (!user) return json({ error: "Please sign in" }, 401);

    const { platform, productId, transactionId, purchaseToken } = await req.json().catch(() => ({}));
    const product = productById(String(productId ?? ""));
    if (!product) return json({ error: "Unknown programme" }, 400);

    const verified = platform === "ios"
      ? await verifyApple(String(transactionId ?? ""), product.productId)
      : platform === "android"
      ? await verifyGoogle(String(purchaseToken ?? ""), product.productId)
      : ({ ok: false, reason: "Unknown store" } as Verified);
    if (!verified.ok) return json({ error: verified.reason }, 402);

    const { data: profile } = await admin.from("profiles").select("faculty_id").eq("id", user.id).maybeSingle();
    const facultyId = profile?.faculty_id;
    if (!facultyId) return json({ error: "Your account has no Faculty ID yet. Please contact Miss Claire in Messages." }, 409);

    // One purchase can only ever activate one enrolment.
    const txRef = `IAP-${platform}-${verified.transactionId}`.slice(0, 200);
    const { data: existing } = await admin.from("enrollments").select("faculty_id, status").eq("tx_ref", txRef).maybeSingle();
    if (existing) {
      if (existing.faculty_id !== facultyId) return json({ error: "This purchase belongs to another account" }, 409);
      return json({ status: "active", planName: product.planName });
    }
    const { error } = await admin.from("enrollments").insert({
      faculty_id: facultyId,
      plan_name: product.planName,
      status: "active",
      learning_mode: "Online classes",
      tx_ref: txRef,
      amount_due: product.appPrice,
      currency: "NGN",
      paid_at: new Date().toISOString(),
      payment_reference: `${platform === "ios" ? "Apple" : "Google"} ${verified.environment} ${verified.transactionId}`.slice(0, 200),
    });
    if (error) {
      console.error("app-store-purchase: enrolment insert failed", error);
      return json({ error: "Payment received but enrolment failed. Miss Claire will fix it shortly." }, 500);
    }
    return json({ status: "active", planName: product.planName });
  } catch (e) {
    console.error("app-store-purchase error:", e);
    return json({ error: "Could not check the purchase" }, 500);
  }
});
