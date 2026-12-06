import { useEffect, useState } from "react";
import { Link, useSearchParams } from "@/lib/router-compat";
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  MessageCircle,
  ShieldCheck,
  Store,
  Users,
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import TalentBoard from "@/components/TalentBoard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { cn } from "@/lib/utils";
import { BUSINESS_NEEDS, BUSINESS_SECTORS, type MatchedService } from "@/lib/business-match";
import { getBusinessClaim, registerBusiness } from "@/lib/businesses.functions";

import { talentWhatsAppUrl } from "@/lib/talent";
import { trackLead } from "@/lib/analytics";

type Channel = "whatsapp" | "email" | "tf_work";
const CHANNELS: { id: Channel; label: string }[] = [
  { id: "whatsapp", label: "WhatsApp" },
  { id: "email", label: "Email" },
  { id: "tf_work", label: "Tech Faculty Work (our work app)" },
];

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;
const PAGE_CONTAINER = "mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8";

const benefits = [
  {
    icon: CheckCircle2,
    title: "Free to register",
    body: "No sign-in needed. See matching services and clear prices before you order.",
  },
  {
    icon: Users,
    title: "Vetted talent",
    body: "Trained Tech Faculty talent does the work, with our team checking delivery.",
  },
  {
    icon: CreditCard,
    title: "Pay per task",
    body: "Services are paid. Pay only when you order, with no long-term contract.",
  },
];

const faqs = [
  {
    q: "Is registering free?",
    a: "Yes. Registering your business is free and does not require an account. Services are paid only when you place an order.",
  },
  {
    q: "How do I pay?",
    a: "Choose a matched service and tap Pay now, or order on WhatsApp. Use FIRST20 for 20% off your first order.",
  },
  {
    q: "Who does the work?",
    a: "Vetted Tech Faculty talent completes your task, and our team checks the work before delivery.",
  },
  {
    q: "How fast?",
    a: "Each service shows its expected turnaround. We confirm the details and timing with you before work starts.",
  },
];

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
  // Bill, 6 Dec 2026: where they want us to keep in touch. WhatsApp pre-ticked; TF Work optional.
  const [channels, setChannels] = useState<Channel[]>(["whatsapp"]);
  const [email, setEmail] = useState("");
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
  const toggleChannel = (id: Channel) => setChannels((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  const toggleNeed = (id: string) => setNeeds((n) => (n.includes(id) ? n.filter((x) => x !== id) : [...n, id]));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (form.name.trim().length < 2) return setError("Please enter your business name.");
    if (form.phone.replace(/\D/g, "").length < 10) return setError("Please enter your WhatsApp number.");
    if (channels.includes("email") && !/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Please enter your email, or untick Email.");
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
          channels,
          email: channels.includes("email") ? email.trim() : undefined,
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
        <section className={`${PAGE_CONTAINER} pb-16 pt-6 sm:pb-20 sm:pt-10`}>
          <div className="mx-auto mb-6 max-w-3xl text-center sm:mb-8">
            <Badge variant="secondary" className="mb-4 gap-2 px-3 py-1 text-xs font-medium">
              <Store size={14} className="text-link" /> For business owners
            </Badge>
            <h1 className="text-balance text-3xl font-extrabold tracking-tight sm:text-5xl">
              Register your business free. <span className="text-gradient">Get work done for less.</span>
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-balance text-sm leading-relaxed text-muted-foreground sm:text-base">
              Tell us what you need and get matched to paid services, done by our trained team.
            </p>
          </div>

          <div className="mx-auto mb-6 max-w-3xl"><TalentBoard variant="strip" /></div>
          <p className="mx-auto mb-6 max-w-3xl text-center text-sm text-muted-foreground">
            Building AI? See our{" "}
            <Link to="/ai-data-services" className="font-medium text-link hover:underline">
              AI Data Services
            </Link>{" "}
            for Nigerian-language data, chatbot rating and labelling teams.
          </p>

          <div className="mx-auto max-w-3xl rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-6 lg:p-8">
            {result ? (
              <div className="space-y-5">
                <div className="text-center">
                  <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-link">
                    <CheckCircle2 size={28} />
                  </span>
                  <h2 className="text-2xl font-bold tracking-tight">{form.name} is registered</h2>
                  {result.businessId && (
                    <p className="mt-3 text-sm leading-relaxed">
                      Your Business ID: <span className="font-mono font-medium">{result.businessId}</span>. Mention it when you order or message us.
                    </p>
                  )}
                  <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
                    Here is what we can do for you right away. Pay now to get started right away, or order on WhatsApp. Your first order is 20% off with code FIRST20.
                  </p>
                </div>
                <ul className="grid auto-rows-fr gap-3">
                  {result.matched.map((svc) => (
                    <li key={svc.slug} className="flex h-full flex-col rounded-2xl border border-border bg-background p-4 shadow-sm">
                      <Link to={`/services/${svc.slug}`} className="text-sm font-semibold hover:text-link hover:underline">
                        {svc.name}
                        <span className="mt-1 block text-xs font-normal text-muted-foreground">
                          from {naira(svc.price)} {svc.unit}
                        </span>
                      </Link>
                      <div className="mt-4 grid grid-cols-2 gap-2">
                        <Button asChild size="sm" className="w-full px-2 text-xs">
                          <a href={payNowHref(svc)}>Pay now</a>
                        </Button>
                        <Button asChild size="sm" variant="outline" className="w-full gap-1 px-2 text-xs">
                          <a href={talentWhatsAppUrl(orderMessage(svc))} target="_blank" rel="noopener noreferrer">
                            <MessageCircle size={14} /> Order on WhatsApp
                          </a>
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
                <Button asChild className="h-12 w-full">
                  <a href={talentWhatsAppUrl(orderMessage())} target="_blank" rel="noopener noreferrer">
                    <MessageCircle size={18} /> Talk to us on WhatsApp
                  </a>
                </Button>
                <p className="text-center text-xs text-muted-foreground">
                  <Link to="/services" className="text-link hover:underline">See all 107 services</Link>
                </p>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-5">
                <h2 className="sr-only">{claim ? "Claim your business account" : "Register your business"}</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="b-name">Business name *</Label>
                    <Input id="b-name" className="h-12 rounded-xl bg-background" value={form.name} onChange={(e) => set("name", e.target.value)} maxLength={160} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="b-phone">WhatsApp number *</Label>
                    <Input id="b-phone" className="h-12 rounded-xl bg-background" inputMode="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="0803 000 0000" />
                  </div>
                </div>

                <div>
                  <Label>What do you need? Tap all that apply</Label>
                  <div className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
                    {BUSINESS_NEEDS.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => toggleNeed(n.id)}
                        aria-pressed={needs.includes(n.id)}
                        className={cn(
                          "min-h-10 shrink-0 rounded-full border px-3.5 py-2 text-left text-xs font-medium leading-tight transition-colors",
                          needs.includes(n.id) ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:bg-secondary",
                        )}
                      >
                        {n.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <Label>Where would you like us to keep in touch with you?</Label>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {CHANNELS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => toggleChannel(c.id)}
                        aria-pressed={channels.includes(c.id)}
                        className={cn(
                          "min-h-10 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors",
                          channels.includes(c.id) ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:bg-secondary",
                        )}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                  {channels.includes("email") && (
                    <Input type="email" className="mt-3 h-11 rounded-xl bg-background" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={160} placeholder="you@business.com" aria-label="Email" />
                  )}
                </div>

                <details className="group rounded-2xl border border-border bg-background px-4 py-3">
                  <summary className="cursor-pointer list-none text-sm font-medium text-link">
                    Add business details (optional)
                  </summary>
                  <div className="space-y-5 pt-5">
                    <div>
                      <Label>What kind of business?</Label>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {BUSINESS_SECTORS.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => setSector(sector === s.id ? "" : s.id)}
                            aria-pressed={sector === s.id}
                            className={cn(
                              "rounded-full border px-3 py-1.5 text-xs transition-colors",
                              sector === s.id ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-secondary",
                            )}
                          >
                            {s.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="b-contact">Your name</Label>
                        <Input id="b-contact" className="h-11 rounded-xl" value={form.contactName} onChange={(e) => set("contactName", e.target.value)} maxLength={120} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="b-city">City</Label>
                        <Input id="b-city" className="h-11 rounded-xl" value={form.city} onChange={(e) => set("city", e.target.value)} maxLength={80} />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="b-problems">Biggest problem in your business right now</Label>
                      <Textarea id="b-problems" className="rounded-xl" rows={3} value={form.problems} onChange={(e) => set("problems", e.target.value)} maxLength={1500} />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="b-offers">What do you sell or offer? (we send customers your way)</Label>
                      <Input id="b-offers" className="h-11 rounded-xl" value={form.offers} onChange={(e) => set("offers", e.target.value)} maxLength={500} placeholder="Braids and lashes, catering, phone repairs…" />
                    </div>

                    {!by && !claim && (
                      <div className="space-y-2">
                        <Label htmlFor="b-who">Who told you about us?</Label>
                        <Input id="b-who" className="h-11 rounded-xl" value={form.who} onChange={(e) => set("who", e.target.value)} maxLength={120} />
                      </div>
                    )}
                  </div>
                </details>

                {error && <p className="text-sm text-destructive">{error}</p>}
                <Button type="submit" size="lg" className="h-12 w-full text-base font-semibold" disabled={busy}>
                  {busy ? "Saving…" : claim ? "Claim my account" : "Register free"}
                  {!busy && <ArrowRight size={18} />}
                </Button>
                <p className="text-center text-xs leading-relaxed text-muted-foreground">
                  Registration is free. Services are paid only when you order.
                </p>
              </form>
            )}
          </div>

          <div className="mx-auto mt-5 flex max-w-3xl flex-col items-center justify-center gap-2 text-center text-xs text-muted-foreground sm:flex-row sm:gap-5 sm:text-sm">
            <p>
              Want to hire staff instead? <Link to="/hire" className="font-medium text-link hover:underline">Send a hiring brief</Link>.
            </p>
            <p>
              Looking for work? <Link to="/talent" className="font-medium text-link hover:underline">Join as talent</Link>.
            </p>
          </div>
        </section>

        <div className={`${PAGE_CONTAINER} pb-12 sm:pb-16`}><TalentBoard variant="filtered" /></div>

        <section className="border-y border-border bg-muted/30 py-16 sm:py-20">
          <div className={PAGE_CONTAINER}>
            <div className="mx-auto mb-8 max-w-2xl text-center">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-link">Simple and transparent</p>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Everything clear before you order</h2>
            </div>
            <div className="grid auto-rows-fr gap-4 md:grid-cols-3">
              {benefits.map((benefit) => (
                <article key={benefit.title} className="h-full rounded-2xl border border-border bg-card p-6 text-center shadow-sm">
                  <span className="mx-auto mb-5 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-link">
                    <benefit.icon size={20} />
                  </span>
                  <h3 className="text-lg font-semibold tracking-tight">{benefit.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{benefit.body}</p>
                </article>
              ))}
            </div>
            <Link to="/services/bundles" className="group mx-auto mt-6 flex max-w-4xl items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 text-sm shadow-sm transition-colors hover:border-link">
              <span className="leading-relaxed text-muted-foreground">
                <strong className="font-semibold text-foreground">Or start with a starter pack, one price</strong>
              </span>
              <ArrowRight className="shrink-0 text-link transition-transform group-hover:translate-x-1" size={18} />
            </Link>
          </div>
        </section>

        <section className="py-16 sm:py-20">
          <div className={`${PAGE_CONTAINER} max-w-4xl`}>
            <div className="mx-auto mb-8 max-w-2xl text-center">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-link">Before you register</p>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Frequently asked questions</h2>
            </div>
            <Accordion type="single" collapsible className="rounded-2xl border border-border bg-card px-5 shadow-sm sm:px-6">
              {faqs.map((faq) => (
                <AccordionItem key={faq.q} value={faq.q} className="border-border last:border-b-0">
                  <AccordionTrigger className="gap-4 py-5 text-left text-sm hover:no-underline sm:text-base">
                    {faq.q}
                  </AccordionTrigger>
                  <AccordionContent className="pb-5 pr-6 leading-relaxed text-muted-foreground">
                    {faq.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
            <p className="mt-6 flex items-center justify-center gap-2 text-center text-xs text-muted-foreground sm:text-sm">
              <ShieldCheck size={16} className="shrink-0 text-link" /> Ask us anything on WhatsApp before you pay.
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Business;
