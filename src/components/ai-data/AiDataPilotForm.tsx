import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { getSupabase } from "@/integrations/supabase/lazy";
import { notifyHiringRequest } from "@/lib/public-requests.functions";
import { trackLead } from "@/lib/analytics";
import { AI_DATA_BRIEF_TAG, AI_DATA_SERVICES } from "@/data/aiDataServices";

/** "Request a pilot": saved as a business brief (like /hire), tagged ai_data. No payment. */
const AiDataPilotForm = () => {
  const [form, setForm] = useState({
    company: "",
    contact_name: "",
    email: "",
    phone: "",
    service: AI_DATA_SERVICES[0]?.name ?? "",
    volume: "",
    description: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.company.trim() || !form.contact_name.trim() || !form.email.trim() || !form.phone.trim() || !form.description.trim()) {
      toast({ title: "Please fill the required fields", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    try {
      const briefId = crypto.randomUUID();
      const notifyToken = crypto.randomUUID();
      const supabase = await getSupabase();
      const { error } = await supabase.from("business_briefs").insert({
        id: briefId,
        notify_token: notifyToken,
        company: form.company.trim().slice(0, 160),
        contact_name: form.contact_name.trim().slice(0, 120),
        email: form.email.trim().slice(0, 200),
        phone: form.phone.trim().slice(0, 40),
        country: "Nigeria",
        project_title: `AI Data pilot: ${form.service}`.slice(0, 160),
        description: [
          `Service: ${form.service}`,
          form.volume.trim() && `Pilot size: ${form.volume.trim()}`,
          form.description.trim(),
        ]
          .filter(Boolean)
          .join("\n\n")
          .slice(0, 4000),
        skills_needed: [AI_DATA_BRIEF_TAG, form.service.slice(0, 80)],
        budget_text: AI_DATA_SERVICES.find((s) => s.name === form.service)?.pricing ?? null,
        timeline: null,
        engagement: "project",
        selection_process: "direct",
      });
      if (error) throw error;
      trackLead("ai_data_pilot", { service: form.service.slice(0, 80) });
      try {
        await notifyHiringRequest({ data: { briefId, token: notifyToken } });
      } catch {
        /* confirmation email is best-effort */
      }
      setDone(true);
    } catch (err) {
      toast({
        title: "Could not send your request",
        description: err instanceof Error ? err.message : "Please try again or message us on WhatsApp.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="space-y-3 py-6 text-center">
        <CheckCircle2 className="mx-auto text-link" size={40} />
        <h3 className="text-xl font-semibold">Pilot request received</h3>
        <p className="text-sm text-muted-foreground">
          We reply within one working day with a pilot plan, sample batch size and quote.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="aid-company">Company *</Label>
          <Input id="aid-company" value={form.company} onChange={(e) => set("company", e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="aid-name">Your name *</Label>
          <Input id="aid-name" value={form.contact_name} onChange={(e) => set("contact_name", e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="aid-email">Work email *</Label>
          <Input id="aid-email" type="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="aid-phone">Phone or WhatsApp *</Label>
          <Input id="aid-phone" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="aid-service">Service</Label>
        <select
          id="aid-service"
          value={form.service}
          onChange={(e) => set("service", e.target.value)}
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          {AI_DATA_SERVICES.map((s) => (
            <option key={s.name} value={s.name}>
              {s.name}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="aid-volume">Pilot size (e.g. 10 audio hours, 5,000 items)</Label>
        <Input id="aid-volume" value={form.volume} onChange={(e) => set("volume", e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="aid-desc">Languages, tool and guidelines *</Label>
        <Textarea id="aid-desc" rows={4} value={form.description} onChange={(e) => set("description", e.target.value)} />
      </div>
      <Button type="submit" className="w-full" disabled={submitting}>
        {submitting ? "Sending…" : "Request a pilot"}
      </Button>
    </form>
  );
};

export default AiDataPilotForm;
