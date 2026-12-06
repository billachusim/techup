// Sign in with a Tech Faculty ID (Talent, Faculty or Business ID) plus the account's password
// (Bill, 6 Dec 2026). IDs are easy to guess, so every try is logged and locked out after a few
// misses. The browser never learns which email an ID belongs to.
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const WINDOW_MIN = 15;
export const MAX_FAILS_PER_ID = 5;
export const MAX_FAILS_PER_IP = 20;

export const normaliseId = (id: string) => id.replace(/\s/g, "").toUpperCase();
export const looksLikeId = (id: string) =>
  /^(TF|BZ)[0-9A-F]{8}$/.test(id) || /^TF-[A-Z0-9-]{4,40}$/.test(id);

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store",
    },
  });

const WRONG =
  "That ID and password don't match. Check them, or sign in with your email.";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = () => supabaseAdmin as any;

async function recentFails(key: string): Promise<number> {
  const since = new Date(Date.now() - WINDOW_MIN * 60_000).toISOString();
  const { count } = await db()
    .from("app_id_signin_attempts")
    .select("id", { count: "exact", head: true })
    .eq("key", key)
    .eq("ok", false)
    .gte("at", since);
  return count ?? 0;
}

async function log(keys: string[], ok: boolean) {
  await db()
    .from("app_id_signin_attempts")
    .insert(keys.map((key) => ({ key, ok })))
    .then(
      () => undefined,
      () => undefined,
    );
}

export async function handleIdSignIn(request: Request): Promise<Response> {
  let body: { id?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return json(400, { error: "Enter your ID and password." });
  }
  const id = normaliseId(String(body.id ?? ""));
  const password = String(body.password ?? "");
  if (!id || !password)
    return json(400, { error: "Enter your ID and password." });
  if (!looksLikeId(id)) {
    return json(400, {
      error:
        "That doesn't look like a Talent, Faculty or Business ID. Check it, or sign in with your email.",
    });
  }

  const ip =
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";
  const idKey = `id:${id}`;
  const ipKey = `ip:${ip}`;
  const [idFails, ipFails] = await Promise.all([
    recentFails(idKey),
    recentFails(ipKey),
  ]);
  if (idFails >= MAX_FAILS_PER_ID || ipFails >= MAX_FAILS_PER_IP) {
    return json(429, {
      error: `Too many tries. Wait ${WINDOW_MIN} minutes, or sign in with your email.`,
    });
  }

  const { data: email } = await db().rpc("app_email_for_signin_id", {
    p_id: id,
  });
  if (!email) {
    await log([idKey, ipKey], false);
    return json(401, { error: WRONG });
  }

  // Password check through Supabase Auth itself; stored passwords are never read or changed.
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!url || !key)
    return json(500, {
      error: "Sign-in is not available right now. Please use your email.",
    });
  const res = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: key, "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    await log([idKey, ipKey], false);
    return json(401, { error: WRONG });
  }
  const s = (await res.json()) as {
    access_token?: string;
    refresh_token?: string;
  };
  if (!s.access_token || !s.refresh_token) return json(401, { error: WRONG });
  await log([idKey], true);
  return json(200, {
    access_token: s.access_token,
    refresh_token: s.refresh_token,
  });
}
