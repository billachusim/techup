import { useCallback, useEffect, useMemo, useState } from "react";
import { Copy, Loader2, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import { BUSINESS_NEEDS, BUSINESS_SECTORS, businessIdFor, matchServices, phoneKey } from "@/lib/business-match";

// businesses is new and not in the generated types yet.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

type Row = {
  id: string;
  name: string;
  contact_name: string | null;
  phone: string;
  sector: string | null;
  city: string | null;
  needs: string[];
  problems: string | null;
  offers: string | null;
  stage: string;
  source: string;
  referred_by: string | null;
  referred_by_text: string | null;
  claim_token: string;
  claimed_at: string | null;
  verified_at: string | null;
  created_at: string;
  talent_profiles?: { full_name: string } | null;
};

const STAGES = ["signed_up", "verified", "audited", "offered", "paid", "repeat", "lost"];
const needLabel = (n: string) => BUSINESS_NEEDS.find((x) => x.id === n)?.label ?? n;
const sectorLabel = (s: string | null) => BUSINESS_SECTORS.find((x) => x.id === s)?.label ?? s ?? "";

/**
 * Admin > Businesses (Bill, 28 Nov 2026): every business we know (sign-ups, briefs, tasker
 * sign-ups, pre-created). Verify a business after confirming it on WhatsApp: only verified
 * sign-ups count for the tasker's "sign up 10 businesses" pay. Pre-create a business we ran
 * into and copy its claim link for a tasker or a WhatsApp message.
 */
export default function AdminBusinesses() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [filter, setFilter] = useState("");
  const [draft, setDraft] = useState({ name: "", phone: "", sector: "", city: "" });

  const load = useCallback(async () => {
    const { data, error } = await db
      .from("businesses")
      .select("*, talent_profiles(full_name)")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) toast({ title: "Could not load businesses", description: error.message, variant: "destructive" });
    setRows((data ?? []) as Row[]);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const update = async (id: string, patch: Record<string, unknown>) => {
    const { error } = await db.from("businesses").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) {
      toast({ title: "Could not save", description: error.message, variant: "destructive" });
      return;
    }
    void load();
  };

  const precreate = async () => {
    const key = phoneKey(draft.phone);
    if (draft.name.trim().length < 2 || key.length < 10) {
      toast({ title: "Add the business name and a full phone number", variant: "destructive" });
      return;
    }
    const { error } = await db.from("businesses").insert({
      name: draft.name.trim(),
      phone: draft.phone.trim(),
      phone_key: key,
      sector: draft.sector || null,
      city: draft.city.trim() || null,
      source: "precreated",
    });
    if (error) {
      toast({ title: error.code === "23505" ? "That number is already in the list" : "Could not add it", description: error.message, variant: "destructive" });
      return;
    }
    setDraft({ name: "", phone: "", sector: "", city: "" });
    toast({ title: "Business added. Copy its claim link from the list." });
    void load();
  };

  const copyClaim = async (token: string) => {
    try {
      await navigator.clipboard.writeText(`https://techfaculty.ng/business?claim=${token}`);
      toast({ title: "Claim link copied" });
    } catch {
      toast({ title: `https://techfaculty.ng/business?claim=${token}` });
    }
  };

  const shown = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return (rows ?? []).filter((r) => !q || [r.name, r.city, r.phone, r.stage, r.source, r.offers, r.talent_profiles?.full_name, businessIdFor(r.id)].some((v) => v?.toLowerCase().includes(q)));
  }, [rows, filter]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    (rows ?? []).forEach((r) => (c[r.stage] = (c[r.stage] ?? 0) + 1));
    return c;
  }, [rows]);

  if (!rows) return <Loader2 className="animate-spin" />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2 text-xs">
        <Badge variant="secondary">All {rows.length}</Badge>
        {STAGES.map((s) => (counts[s] ? <Badge key={s} variant="outline">{s.replace("_", " ")} {counts[s]}</Badge> : null))}
      </div>

      <div className="rounded-lg border border-border bg-card p-4">
        <p className="mb-3 text-sm font-semibold">Pre-create a business we ran into</p>
        <div className="grid gap-2 sm:grid-cols-5">
          <Input placeholder="Business name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          <Input placeholder="Phone / WhatsApp" value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} />
          <select className="h-10 rounded-md border border-input bg-background px-2 text-sm" value={draft.sector} onChange={(e) => setDraft({ ...draft, sector: e.target.value })}>
            <option value="">Sector</option>
            {BUSINESS_SECTORS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
          <Input placeholder="City" value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} />
          <Button onClick={precreate}><Plus className="mr-1.5" size={14} /> Add</Button>
        </div>
      </div>

      <Input placeholder="Search name, city, phone, stage, tasker" value={filter} onChange={(e) => setFilter(e.target.value)} />

      <div className="space-y-3">
        {shown.map((r) => (
          <div key={r.id} className="rounded-lg border border-border bg-card p-4 text-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold">{r.name} <span className="font-mono text-xs font-normal text-muted-foreground">{businessIdFor(r.id)}</span></p>
                <p className="text-xs text-muted-foreground">
                  {[r.contact_name, r.phone, r.city, sectorLabel(r.sector)].filter(Boolean).join(" · ")}
                </p>
                <p className="text-xs text-muted-foreground">
                  {r.source}
                  {r.talent_profiles?.full_name ? ` · brought by ${r.talent_profiles.full_name}` : r.referred_by_text ? ` · said: ${r.referred_by_text}` : ""}
                  {r.claimed_at ? " · claimed" : ""} · {new Date(r.created_at).toLocaleDateString("en-GB")}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select className="h-8 rounded-md border border-input bg-background px-2 text-xs" value={r.stage} onChange={(e) => update(r.id, { stage: e.target.value })}>
                  {STAGES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
                </select>
                {!r.verified_at ? (
                  <Button size="sm" variant="outline" onClick={() => update(r.id, { verified_at: new Date().toISOString(), stage: r.stage === "signed_up" ? "verified" : r.stage })}>
                    Verified on WhatsApp (HR)
                  </Button>
                ) : (
                  <Badge>Verified</Badge>
                )}
                <Button size="sm" variant="ghost" onClick={() => copyClaim(r.claim_token)}><Copy className="mr-1" size={12} /> Claim link</Button>
              </div>
            </div>
            {r.needs.length > 0 && <p className="mt-2 text-xs"><span className="font-medium">Needs:</span> {r.needs.map(needLabel).join(", ")}</p>}
            {r.problems && <p className="mt-1 text-xs text-muted-foreground">{r.problems}</p>}
            {r.offers && <p className="mt-1 text-xs"><span className="font-medium">Offers:</span> {r.offers}</p>}
            <p className="mt-1 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">Matched:</span> {matchServices(r.sector, r.needs, 4).map((m) => m.name).join(", ")}
            </p>
          </div>
        ))}
        {!shown.length && <p className="text-sm text-muted-foreground">No businesses yet.</p>}
      </div>
    </div>
  );
}
