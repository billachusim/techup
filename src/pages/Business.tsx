import { useEffect, useState } from "react";
import { Link, useSearchParams } from "@/lib/router-compat";
import { CheckCircle2, MessageCircle, Store } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { BUSINESS_NEEDS, BUSINESS_SECTORS, type MatchedService } from "@/lib/business-match";
import { getBusinessClaim, registerBusiness } from "@/lib/businesses.functions";
import { talentWhatsAppUrl } from "@/lib/talent";
import { trackLead } from "@/lib/analytics";

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

/**
 * techfaculty.ng/business: free 2-minute business sign-up (Bill, 28 Nov 2026).
 * Only the business name, a WhatsApp number and a tap on what they need are required.
 * ?by=<talent id> tags the tasker who brought them; ?claim=<token> fills in a business we pre-created.
 */
const Business = () => {
  const [params] = useSearchParams();
  const by = params.get("by") ?? "";
  const claim = params.get("claim") ?? "";
  const [form, setForm] = useState({ name: "", phone: "", contactName: "", city: "", problems: "", offers: "", who: "" });
  const [sector, setSector] = useState<string>("");
  const [needs, setNeeds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ matched: MatchedService[]; businessId: string | null } | null>(null);

  useEffect(() => {
    if (!claim) return;
    void getBusinessClaim({ data: { token: claim } })
      .then((r) => {
        if (!r.found) return;
        setForm((f) => ({ ...f, name: r.name ?? f.name, city: r.city ?? f.city }));
        if (r.sector) setSector(r.sector);
        if (r.needs?.length) setNeeds(r.needs.filter((n: string) => BUSINESS_NEEDS.some((x) => x.id === n)));
      })
      .catch(() => {});
  }, [claim]);

  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const toggleNeed = (id: string) => setNeeds((n) => (n.includes(id) ? n.filter((x) => x !== id) : [...n, id]));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (form.name.trim().length < 2) return setError("Please enter your business name.");
    if (form.phone.replace(/\D/g, "").length < 10) return setError("Please enter your WhatsApp number.");
    setBusy(true);
    try {
      const r = await registerBusiness({
        data: {
          name: form.name,
          phone: form.phone,
          contactName: form.contactName || undefined,
          sector: sector || undefined,
          city: form.city || undefined,
          needs,
          problems: form.problems || undefined,
          offers: form.offers || undefined,
          by: by || form.who || undefined,
          claim: claim || undefined,
        },
      });
      if (!r.ok) return setError(r.error);
      trackLead("business_signup");
      setResult({ matched: r.matched, businessId: r.businessId ?? null });
    } catch {
      setError("Could not save that. Please try again, or message us on WhatsApp.");
    } finally {
      setBusy(false);
    }
  };

  const orderMessage = (svc?: MatchedService) =>
    svc
      ? `Hi, I just registered ${form.name} on Tech Faculty${result?.businessId ? ` (Business ID ${result.businessId})` : ""}. I'd like ${svc.name} (from ${naira(svc.price)} ${svc.unit}), with code FIRST20 for 20% off my first order.`
      : `Hi, I just registered ${form.name} on Tech Faculty${result?.businessId ? ` (Business ID ${result.businessId})` : ""}. I'd like to talk about what you can do for my business. I'll use code FIRST20 for 20% off my first order.`;
  // Pay now: the service page's order form, prefilled with what they just told us.
  const payNowHref = (svc: MatchedService) => {
    const q = new URLSearchParams({ company: form.name, phone: form.phone, code: "FIRST20" });
    if (result?.businessId) q.set("biz", result.businessId);
    if (form.contactName) q.set("contact", form.contactName);
    if (form.city) q.set("city", form.city);
    return `/services/${svc.slug}?${q.toString()}#brief`;
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="pt-20">
        <section className="px-4 py-12">
          <div className="container mx-auto grid max-w-6xl gap-10 lg:grid-cols-2">
            <div className="space-y-5">
              <p className="flex items-center gap-2 text-sm font-semibold text-primary">
                <Store size={16} /> For business owners
              </p>
              <h1 className="text-3xl font-bold md:text-4xl">
                Register your business free. <span className="text-gradient">Get work done for less.</span>
              </h1>
              <p className="leading-relaxed text-muted-foreground">
                Tell us what your business needs in 2 minutes. We match you to the right services, done by our trained team, at
                prices small businesses can afford. Flyers, videos, Google listing, website, WhatsApp replies, staff and more.
              </p>
              <ul className="space-y-2.5 text-sm text-muted-foreground">
                {[
                  "Free to register, no sign-in needed",
                  "See the services that fit your business, with prices",
                  "Ask us anything on WhatsApp before you pay",
                  "Pay only when you order, per task",
                ].map((b) => (
                  <li key={b} className="flex gap-2.5">
                    <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-primary" /> {b}
                  </li>
                ))}
              </ul>
              <p className="text-sm">
                Want to hire staff instead? <Link to="/hire" className="font-medium text-link hover:underline">Send a hiring brief</Link>.
                Looking for work? <Link to="/talent" className="font-medium text-link hover:underline">Join as talent</Link>.
              </p>
            </div>

            <div className="rounded-lg border border-border bg-card p-6">
              {result ? (
                <div className="space-y-4">
                  <CheckCircle2 className="text-primary" size={36} />
                  <h2 className="text-xl font-semibold">{form.name} is registered</h2>
                  {result.businessId && (
                    <p className="text-sm">
                      Your Business ID: <span className="font-mono font-medium">{result.businessId}</span>. Mention it when you order or message us.
                    </p>
                  )}
                  <p className="text-sm text-muted-foreground">
                    Here is what we can do for you right away. Pay now to get started right away, or order on WhatsApp. Your first order is 20% off with code FIRST20.
                  </p>
                  <ul className="space-y-2">
                    {result.matched.map((svc) => (
                      <li key={svc.slug} className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-muted/40 p-3">
                        <Link to={`/services/${svc.slug}`} className="min-w-0 text-sm font-medium hover:underline">
                          {svc.name}
                          <span className="block text-xs font-normal text-muted-foreground">
                            from {naira(svc.price)} {svc.unit}
                          </span>
                        </Link>
                        <div className="flex shrink-0 gap-1.5">
                          <a href={payNowHref(svc)}>
                            <Button size="sm">Pay now</Button>
                          </a>
                          <a href={talentWhatsAppUrl(orderMessage(svc))} target="_blank" rel="noopener noreferrer">
                            <Button size="sm" variant="outline"><MessageCircle className="mr-1" size={14} /> Order on WhatsApp</Button>
                          </a>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <a href={talentWhatsAppUrl(orderMessage())} target="_blank" rel="noopener noreferrer" className="block">
                    <Button className="w-full"><MessageCircle className="mr-2" size={18} /> Talk to us on WhatsApp</Button>
                  </a>
                  <p className="text-center text-xs text-muted-foreground">
                    <Link to="/services" className="text-link hover:underline">See all 107 services</Link>
                  </p>
                </div>
              ) : (
                <form onSubmit={submit} className="space-y-4">
                  <h2 className="text-lg font-semibold">{claim ? "Claim your business account" : "Register your business"}</h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="b-name">Business name *</Label>
                      <Input id="b-name" value={form.name} onChange={(e) => set("name", e.target.value)} maxLength={160} />
                    </div>
                    <div>
                      <Label htmlFor="b-phone">WhatsApp number *</Label>
                      <Input id="b-phone" inputMode="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="0803 000 0000" />
                    </div>
                  </div>

                  <div>
                    <Label>What do you need? Tap all that apply</Label>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {BUSINESS_NEEDS.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => toggleNeed(n.id)}
                          className={cn(
                            "rounded-full border px-3 py-1.5 text-xs transition-colors",
                            needs.includes(n.id) ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-accent",
                          )}
                        >
                          {n.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <Label>What kind of business?</Label>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {BUSINESS_SECTORS.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setSector(sector === s.id ? "" : s.id)}
                          className={cn(
                            "rounded-full border px-3 py-1.5 text-xs transition-colors",
                            sector === s.id ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-accent",
                          )}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="b-contact">Your name</Label>
                      <Input id="b-contact" value={form.contactName} onChange={(e) => set("contactName", e.target.value)} maxLength={120} />
                    </div>
                    <div>
                      <Label htmlFor="b-city">City</Label>
                      <Input id="b-city" value={form.city} onChange={(e) => set("city", e.target.value)} maxLength={80} />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="b-problems">Biggest problem in your business right now</Label>
                    <Textarea id="b-problems" rows={3} value={form.problems} onChange={(e) => set("problems", e.target.value)} maxLength={1500} />
                  </div>

                  <div>
                    <Label htmlFor="b-offers">What do you sell or offer? (we send customers your way)</Label>
                    <Input id="b-offers" value={form.offers} onChange={(e) => set("offers", e.target.value)} maxLength={500} placeholder="Braids and lashes, catering, phone repairs…" />
                  </div>

                  {!by && !claim && (
                    <div>
                      <Label htmlFor="b-who">Who told you about us?</Label>
                      <Input id="b-who" value={form.who} onChange={(e) => set("who", e.target.value)} maxLength={120} />
                    </div>
                  )}

                  {error && <p className="text-sm text-destructive">{error}</p>}
                  <Button type="submit" className="w-full" disabled={busy}>
                    {busy ? "Saving…" : claim ? "Claim my account" : "Register free"}
                  </Button>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Business;
