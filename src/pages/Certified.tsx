import { Link } from "@/lib/router-compat";
import { BadgeCheck, CheckCircle2, ClipboardCheck, QrCode, RotateCcw } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { OrderPayForm } from "@/components/checkout/OrderPayForm";
import { CERTIFIED, CERTIFIED_TRACKS } from "@/data/certified";
import { SITE_URL } from "@/lib/seo";

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

const steps = [
  { icon: ClipboardCheck, text: `Pay ${naira(CERTIFIED.priceNGN)} once and your test unlocks straight away.` },
  { icon: BadgeCheck, text: `Pick a track and answer ${CERTIFIED.questions} questions online. Pass mark: ${CERTIFIED.passMark}/${CERTIFIED.questions}.` },
  { icon: RotateCcw, text: "Didn't pass? You get one free retake on the same track." },
  { icon: QrCode, text: "Pass and your certificate is issued at once, with a unique ID and a verify link employers can check." },
];

const faqs = [
  {
    q: "Is this the same as the free bootcamp certificate?",
    a: "No. The free bootcamp completion certificate stays free for everyone who finishes the bootcamp. Tech Faculty Certified is a separate certificate you earn by passing a test, and anyone can take it.",
  },
  {
    q: "Do I need to be a Tech Faculty student?",
    a: "No. Anyone in Nigeria or abroad can take the test. Graduates of any school, self-taught learners and working professionals are all welcome.",
  },
  {
    q: "Can employers check it?",
    a: "Yes. Every certificate has a unique number and can be checked at techfaculty.ng/verify. It is only issued when you pass.",
  },
  {
    q: "What if I fail twice?",
    a: "Study the topics for your track (our free bootcamp covers them) and buy a new test when you are ready.",
  },
];

const Certified = () => (
  <div className="min-h-screen bg-background">
    <script type="application/ld+json">
      {JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Product",
        name: "Tech Faculty Certified test",
        description: "Online skills test with a verifiable certificate on passing.",
        brand: { "@type": "Brand", name: "Tech Faculty NG" },
        url: `${SITE_URL}/certified`,
        offers: { "@type": "Offer", price: CERTIFIED.priceNGN, priceCurrency: "NGN", availability: "https://schema.org/InStock" },
      })}
    </script>
    <Header />
    <main className="pt-20">
      <section className="px-4 py-12">
        <div className="container mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1fr_420px]">
          <div className="space-y-6">
            <h1 className="text-3xl font-bold md:text-4xl">
              Tech Faculty Certified: <span className="text-gradient">prove your skills</span>
            </h1>
            <p className="text-lg leading-relaxed text-muted-foreground">
              Take a short online test in a practical tech skill. Pass, and you get a verifiable Tech Faculty
              certificate you can add to your CV and LinkedIn. {naira(CERTIFIED.priceNGN)}, open to anyone.
            </p>
            <ul className="space-y-3">
              {steps.map(({ icon: Icon, text }) => (
                <li key={text} className="flex gap-3 text-sm">
                  <Icon size={20} className="mt-0.5 shrink-0 text-link" /> {text}
                </li>
              ))}
            </ul>
            <div>
              <h2 className="mb-3 text-xl font-semibold">Choose your track after paying</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {CERTIFIED_TRACKS.map((t) => (
                  <Card key={t.id}>
                    <CardContent className="p-4">
                      <p className="font-medium">{t.name}</p>
                      <p className="mt-1 text-sm text-muted-foreground">{t.blurb}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
            <div>
              <h2 className="mb-3 text-xl font-semibold">Questions</h2>
              <div className="space-y-4">
                {faqs.map((f) => (
                  <div key={f.q}>
                    <h3 className="font-medium">{f.q}</h3>
                    <p className="text-sm text-muted-foreground">{f.a}</p>
                  </div>
                ))}
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              Want to learn first? Start the{" "}
              <Link to="/#free-bootcamp" className="text-link hover:underline">
                free bootcamp
              </Link>
              , which comes with its own free completion certificate.
            </p>
          </div>
          <div className="lg:sticky lg:top-24 lg:self-start">
            <Card id="pay" className="scroll-mt-24 border-2 border-primary/40">
              <CardContent className="space-y-4 p-6">
                <div>
                  <p className="text-sm text-muted-foreground">One payment, one test plus a free retake</p>
                  <p className="mt-1 text-3xl font-bold">{naira(CERTIFIED.priceNGN)}</p>
                </div>
                <ul className="space-y-1.5 text-sm">
                  {["20-question online test", "Verifiable certificate with unique ID", "One free retake", "Emailed to you instantly"].map((x) => (
                    <li key={x} className="flex gap-2">
                      <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-link" /> {x}
                    </li>
                  ))}
                </ul>
                <OrderPayForm product="certified_exam" source="page:certified#pay" />
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </main>
    <Footer />
  </div>
);

export default Certified;
