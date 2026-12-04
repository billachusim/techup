// Admin screen for TF Work desk API keys (Workspace settings > Desk API keys). Bill, 4 Dec 2026.
// A new key is shown once; only its SHA-256 hash is kept.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";

export type DeskKeyRow = {
  id: string;
  label: string;
  key_hint: string;
  created_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
};

async function requireAdmin(context: {
  supabase: SupabaseClient<Database>;
  userId: string;
}) {
  const { data: roles } = await context.supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", context.userId)
    .eq("role", "admin");
  if (!roles?.length) throw new Error("Admins only");
  const { supabaseAdmin } =
    await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export const listDeskKeys = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<DeskKeyRow[]> => {
    const admin = await requireAdmin(context);
    const { data, error } = await admin
      .from("app_work_api_keys" as never)
      .select("id, label, key_hint, created_at, last_used_at, revoked_at")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as DeskKeyRow[];
  });

export const createDeskKey = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ label: z.string().trim().min(2).max(60) }).parse(d),
  )
  .handler(
    async ({
      data,
      context,
    }): Promise<{ id: string; key: string; label: string }> => {
      const admin = await requireAdmin(context);
      const { sha256Hex } = await import("@/lib/work-api.server");
      const bytes = crypto.getRandomValues(new Uint8Array(24));
      const key =
        "tfw_" +
        [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
      const { data: row, error } = await admin
        .from("app_work_api_keys" as never)
        .insert({
          label: data.label,
          key_hash: await sha256Hex(key),
          key_hint: key.slice(-4),
          created_by: context.userId,
        } as never)
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      return { id: (row as { id: string }).id, key, label: data.label };
    },
  );

export const revokeDeskKey = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const admin = await requireAdmin(context);
    const { error } = await admin
      .from("app_work_api_keys" as never)
      .update({ revoked_at: new Date().toISOString() } as never)
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
