import { useCallback, useEffect, useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import { useIsStaff } from "@/hooks/useIsStaff";
import { supabase } from "@/integrations/supabase/client";
import { CONDITION_LABEL, GADGET_CATEGORIES, gadgetDisplayName, gadgetPath, gadgetSourceLabel, naira, type GadgetRow, type GadgetVerificationStatus } from "@/lib/gadgets";

// gadget_prices is new and not in the generated types yet.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
const slugify = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const today = () => new Date().toISOString().slice(0, 10);

const EMPTY = { category: "phones", brand: "", model: "", variant: "", condition: "new", price_low: "", price_high: "", checked_at: today(), checked_by: "", source: "computer_village", source_url: "", verified: true, specs: "", notes: "" };

/**
 * /admin/gadgets (29 Nov 2026): add and update real, dated gadget prices for techfaculty.ng/gadgets.
 * Online listings remain unverified until an admin confirms a runner or price checker's verification.
 */
export default function AdminGadgets() {
  const { loading, isAdmin } = useIsStaff();
  const [rows, setRows] = useState<(GadgetRow & { active: boolean })[] | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof typeof EMPTY>(k: K, v: (typeof EMPTY)[K]) => setForm((f) => ({ ...f, [k]: v }));

  const load = useCallback(async () => {
    const { data, error } = await db.from("gadget_prices").select("*").order("checked_at", { ascending: false }).limit(500);
    if (error) toast({ title: "Could not load prices", description: error.message, variant: "destructive" });
    setRows(data ?? []);
  }, []);
  useEffect(() => {
    if (isAdmin) void load();
  }, [isAdmin, load]);

  const save = async () => {
    const low = Number(form.price_low);
    const high = Number(form.price_high || form.price_low);
    if (!form.brand.trim() || !form.model.trim() || !low || high < low || !form.source.trim() || !form.checked_at) {
      toast({ title: "Fill brand, model, prices (high ≥ low), source and date", variant: "destructive" });
      return;
    }
    setSaving(true);
    const { error } = await db.from("gadget_prices").insert({
      category: form.category,
      brand: form.brand.trim(),
      brand_slug: slugify(form.brand),
      model: form.model.trim(),
      slug: slugify(form.model),
      variant: form.variant.trim() || null,
      condition: form.condition,
      price_low: low,
      price_high: high,
      checked_at: form.checked_at,
      checked_by: form.checked_by.trim() || null,
      source: form.source.trim(),
      source_url: form.source_url.trim() || null,
      verification_status: (form.source.trim() === "computer_village" || form.verified ? "verified" : "online_unverified") satisfies GadgetVerificationStatus,
      specs: form.specs.split(",").map((x) => x.trim()).filter(Boolean),
      notes: form.notes.trim() || null,
    });
    setSaving(false);
    if (error) {
      toast({ title: "Could not save", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Price saved" });
    setForm({ ...EMPTY, category: form.category, brand: form.brand, source: form.source, verified: form.verified, checked_by: form.checked_by, checked_at: form.checked_at });
    void load();
  };

  const toggle = async (id: string, active: boolean) => {
    const { error } = await db.from("gadget_prices").update({ active, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) toast({ title: "Could not update visibility", description: error.message, variant: "destructive" });
    void load();
  };
  const toggleVerified = async (id: string, verified: boolean) => {
    const { error } = await db.from("gadget_prices").update({
      verification_status: verified ? "verified" : "online_unverified",
      updated_at: new Date().toISOString(),
    }).eq("id", id);
    if (error) toast({ title: "Could not update verification", description: error.message, variant: "destructive" });
    else toast({ title: verified ? "Price marked verified" : "Price returned to online unverified" });
    void load();
  };
  const remove = async (id: string) => {
    if (!confirm("Delete this price row?")) return;
    await db.from("gadget_prices").delete().eq("id", id);
    void load();
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto max-w-6xl px-4 pb-16 pt-28">
        <h1 className="text-2xl font-bold">Gadget prices</h1>
        <p className="mt-1 text-sm text-muted-foreground">Only real, dated checks. Online listings stay unverified until a runner or price checker confirms them.</p>
        {loading ? (
          <Loader2 className="mt-6 animate-spin" />
        ) : !isAdmin ? (
          <p className="mt-6 text-sm">Admins only.</p>
        ) : (
          <>
            <div className="mt-6 grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-3">
              <div>
                <Label>Category</Label>
                <select className="mt-1 h-10 w-full rounded-md border border-input bg-background px-2 text-sm" value={form.category} onChange={(e) => set("category", e.target.value)}>
                  {GADGET_CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.label}</option>)}
                </select>
              </div>
              <div><Label>Brand</Label><Input className="mt-1" value={form.brand} onChange={(e) => set("brand", e.target.value)} placeholder="Samsung" /></div>
              <div><Label>Model</Label><Input className="mt-1" value={form.model} onChange={(e) => set("model", e.target.value)} placeholder="Galaxy A15" /></div>
              <div><Label>Variant</Label><Input className="mt-1" value={form.variant} onChange={(e) => set("variant", e.target.value)} placeholder="128GB / 6GB RAM" /></div>
              <div>
                <Label>Condition</Label>
                <select className="mt-1 h-10 w-full rounded-md border border-input bg-background px-2 text-sm" value={form.condition} onChange={(e) => set("condition", e.target.value)}>
                  {Object.entries(CONDITION_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div><Label>Low ₦</Label><Input className="mt-1" inputMode="numeric" value={form.price_low} onChange={(e) => set("price_low", e.target.value.replace(/\D/g, ""))} /></div>
                <div><Label>High ₦</Label><Input className="mt-1" inputMode="numeric" value={form.price_high} onChange={(e) => set("price_high", e.target.value.replace(/\D/g, ""))} /></div>
              </div>
              <div><Label>Checked on</Label><Input className="mt-1" type="date" value={form.checked_at} onChange={(e) => set("checked_at", e.target.value)} /></div>
              <div><Label>Checked by (Talent ID)</Label><Input className="mt-1" value={form.checked_by} onChange={(e) => set("checked_by", e.target.value)} placeholder="TFAB12CD34" /></div>
              <div><Label>Source</Label><Input className="mt-1" value={form.source} onChange={(e) => set("source", e.target.value)} placeholder="computer_village or online:jumia" /></div>
              <div className="sm:col-span-2"><Label htmlFor="gadget-source-url">Source URL (optional)</Label><Input id="gadget-source-url" className="mt-1" type="url" value={form.source_url} onChange={(e) => set("source_url", e.target.value)} placeholder="https://www.jumia.com.ng/…" /></div>
              <label className="flex min-h-11 items-center gap-3 self-end rounded-md border border-input bg-background px-3 text-sm font-medium">
                <input type="checkbox" checked={form.source === "computer_village" || form.verified} disabled={form.source === "computer_village"} onChange={(e) => set("verified", e.target.checked)} />
                Verified by runner / price checker
              </label>
              <div className="sm:col-span-2"><Label>Key specs (comma separated, up to 5)</Label><Input className="mt-1" value={form.specs} onChange={(e) => set("specs", e.target.value)} /></div>
              <div><Label>Notes</Label><Input className="mt-1" value={form.notes} onChange={(e) => set("notes", e.target.value)} /></div>
              <div className="sm:col-span-3"><Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Add price"}</Button></div>
            </div>

            <div className="mt-6 overflow-x-auto rounded-xl border border-border">
              <table className="w-full min-w-[1080px] text-sm">
                <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
                  <tr><th className="px-3 py-2">Model</th><th className="px-3 py-2">Variant</th><th className="px-3 py-2">Condition</th><th className="px-3 py-2">Price</th><th className="px-3 py-2">Checked</th><th className="px-3 py-2">Source</th><th className="px-3 py-2">Verified</th><th className="px-3 py-2">Live</th><th /></tr>
                </thead>
                <tbody>
                  {(rows ?? []).map((r) => (
                    <tr key={r.id} className="border-t border-border">
                      <td className="px-3 py-2"><a href={gadgetPath(r)} target="_blank" rel="noreferrer" className="text-link hover:underline">{gadgetDisplayName(r)}</a></td>
                      <td className="px-3 py-2">{r.variant ?? "—"}</td>
                      <td className="px-3 py-2">{CONDITION_LABEL[r.condition]}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{naira(r.price_low)}{r.price_high !== r.price_low ? ` – ${naira(r.price_high)}` : ""}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{r.checked_at}</td>
                      <td className="px-3 py-2">
                        {r.source_url ? <a href={r.source_url} target="_blank" rel="nofollow noopener" className="text-link hover:underline">{gadgetSourceLabel(r.source)}</a> : gadgetSourceLabel(r.source)}
                      </td>
                      <td className="px-3 py-2"><input type="checkbox" checked={r.verification_status === "verified"} disabled={r.source === "computer_village"} onChange={(e) => toggleVerified(r.id, e.target.checked)} aria-label={`Verified: ${r.brand} ${r.model} ${r.variant ?? ""}`} /></td>
                      <td className="px-3 py-2"><input type="checkbox" checked={r.active} onChange={(e) => toggle(r.id, e.target.checked)} aria-label="Show on site" /></td>
                      <td className="px-3 py-2"><button type="button" onClick={() => remove(r.id)} aria-label="Delete row"><Trash2 size={14} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
