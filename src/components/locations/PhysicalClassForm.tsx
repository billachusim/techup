import { useState } from "react";
import { CheckCircle2, Loader2, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PHYSICAL_CLASSES } from "@/data/physicalClasses";
import { preRegisterPhysicalClass } from "@/lib/physical-class.functions";

/** Pre-register for physical classes at one centre (no payment). The site emails the WhatsApp group link. */
export default function PhysicalClassForm({ campusSlug, city }: { campusSlug: string; city: string }) {
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [course, setCourse] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const [groupUrl, setGroupUrl] = useState<string | null>(null);
  const [deptGroupUrl, setDeptGroupUrl] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatus("sending");
    try {
      const res = await preRegisterPhysicalClass({ data: { name, whatsapp, email: email || undefined, course, campusSlug } });
      if (!res.ok) {
        setError(res.error);
        setStatus("idle");
        return;
      }
      setGroupUrl(res.groupUrl);
      setDeptGroupUrl(res.deptGroupUrl ?? null);
      setStatus("done");
    } catch {
      setError("We couldn't save that. Please try again, or message us on WhatsApp.");
      setStatus("idle");
    }
  };

  if (status === "done") {
    return (
      <div className="space-y-3" role="status">
        <p className="flex items-center gap-2 font-semibold"><CheckCircle2 className="text-primary" size={18} /> You're pre-registered</p>
        <p className="text-sm text-muted-foreground">
          The {city} team will contact you on WhatsApp{email ? " or email" : ""} within one working day with class days and the start date. Nothing is charged online.
        </p>
        {groupUrl && (
          <Button asChild className="min-h-11 w-full">
            <a href={groupUrl} target="_blank" rel="noopener noreferrer"><MessageCircle className="mr-2" size={16} /> Join the {city} WhatsApp group</a>
          </Button>
        )}
        {deptGroupUrl && (
          <Button asChild variant="outline" className="min-h-11 w-full">
            <a href={deptGroupUrl} target="_blank" rel="noopener noreferrer"><MessageCircle className="mr-2" size={16} /> Join your course group</a>
          </Button>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <Label htmlFor="pc-name">Your name</Label>
        <Input id="pc-name" required minLength={2} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
      </div>
      <div>
        <Label htmlFor="pc-wa">WhatsApp number</Label>
        <Input id="pc-wa" required inputMode="tel" placeholder="e.g. 0803 123 4567" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} autoComplete="tel" />
      </div>
      <div>
        <Label htmlFor="pc-email">Email (we send the group link here)</Label>
        <Input id="pc-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
      </div>
      <div>
        <Label htmlFor="pc-course">Course</Label>
        <select id="pc-course" required value={course} onChange={(e) => setCourse(e.target.value)} className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm">
          <option value="">Choose a course</option>
          {PHYSICAL_CLASSES.map((c) => <option key={c.course} value={c.course}>{c.course}</option>)}
        </select>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button type="submit" className="min-h-11 w-full" disabled={status === "sending"}>
        {status === "sending" ? <Loader2 className="mr-2 animate-spin" size={16} /> : null}
        Pre-register
      </Button>
      <p className="text-xs text-muted-foreground">No payment now. We'll only use your details to arrange your classes.</p>
    </form>
  );
}
