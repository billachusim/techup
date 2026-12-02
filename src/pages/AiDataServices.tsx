import { Link } from "@/lib/router-compat";
import { CheckCircle2, MessageCircle, ShieldCheck } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import AiDataPilotForm from "@/components/ai-data/AiDataPilotForm";
import { talentWhatsAppUrl } from "@/lib/talent";
import {
  AI_DATA_AUDIENCE,
  AI_DATA_COURSE_PATH,
  AI_DATA_PITCH,
  AI_DATA_QUALITY,
  AI_DATA_SERVICES,
  AI_DATA_WHATSAPP_PREFIX,
} from "@/data/aiDataServices";

const AiDataServices = () => (
  <div className="min-h-screen bg-background text-foreground">
    <Header />
    <main className="pt-20">
      <section className="border-b border-border bg-muted/30">
        <div className="container mx-auto max-w-5xl px-4 py-14 md:py-20">
          <Badge variant="secondary" className="mb-4 px-3 py-1 text-xs font-medium">
            Tech Faculty AI Data
          </Badge>
          <h1 className="text-balance text-3xl font-extrabold tracking-tight md:text-5xl">AI Data Services</h1>
          <p className="mt-4 max-w-2xl text-balance text-lg text-muted-foreground">{AI_DATA_PITCH}</p>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            We sell finished, checked data and managed teams, not anonymous workers.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild>
              <a href="#pilot">Request a pilot</a>
            </Button>
            <Button asChild variant="outline">
              <a href={talentWhatsAppUrl(AI_DATA_WHATSAPP_PREFIX)} target="_blank" rel="nofollow noopener">
                <MessageCircle className="mr-2" size={18} /> Chat on WhatsApp
              </a>
            </Button>
          </div>
        </div>
      </section>

      <section className="container mx-auto max-w-5xl px-4 py-14">
        <h2 className="text-2xl font-bold">Services</h2>
        <div className="relative mt-6 overflow-x-auto rounded-2xl border border-border">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th scope="col" className="p-3 font-semibold">Service</th>
                <th scope="col" className="p-3 font-semibold">What you get</th>
                <th scope="col" className="p-3 font-semibold">Pricing basis</th>
              </tr>
            </thead>
            <tbody>
              {AI_DATA_SERVICES.map((s) => (
                <tr key={s.name} className="border-t border-border align-top">
                  <th scope="row" className="p-3 font-medium">{s.name}</th>
                  <td className="p-3 text-muted-foreground">{s.gets}</td>
                  <td className="p-3 whitespace-nowrap">{s.pricing}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="border-y border-border bg-muted/30 py-14">
        <div className="container mx-auto max-w-5xl px-4">
          <h2 className="flex items-center gap-2 text-2xl font-bold">
            <ShieldCheck className="shrink-0 text-link" /> Quality system
          </h2>
          <div className="mt-6 grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {AI_DATA_QUALITY.map((q) => (
              <div key={q.title} className="h-full rounded-2xl border border-border bg-card p-5">
                <h3 className="font-semibold">{q.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{q.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container mx-auto max-w-5xl px-4 py-14">
        <h2 className="text-2xl font-bold">Who it is for</h2>
        <ul className="mt-4 space-y-2">
          {AI_DATA_AUDIENCE.map((a) => (
            <li key={a} className="flex gap-2 text-sm text-muted-foreground">
              <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-link" /> {a}
            </li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-muted-foreground">
          Our talents train on the{" "}
          <Link to={AI_DATA_COURSE_PATH} className="font-medium text-link hover:underline">
            AI Data Training course
          </Link>{" "}
          before they join a client team.
        </p>
      </section>

      <section id="pilot" className="scroll-mt-24 border-t border-border py-14">
        <div className="container mx-auto grid max-w-5xl gap-8 px-4 lg:grid-cols-2">
          <div className="min-w-0 space-y-4">
            <h2 className="text-2xl font-bold">Request a pilot</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Tell us the languages, data type, tool and rough volume. We reply with a pilot plan, a sample batch and
              a quote. No payment is taken on this page.
            </p>
            <Button asChild variant="outline">
              <a href={talentWhatsAppUrl(AI_DATA_WHATSAPP_PREFIX)} target="_blank" rel="nofollow noopener">
                <MessageCircle className="mr-2" size={18} /> Request on WhatsApp
              </a>
            </Button>
          </div>
          <div className="min-w-0 rounded-2xl border border-border bg-card p-5 sm:p-6">
            <AiDataPilotForm />
          </div>
        </div>
      </section>
    </main>
    <Footer />
  </div>
);

export default AiDataServices;
