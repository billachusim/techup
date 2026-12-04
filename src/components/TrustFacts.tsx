import { ShieldCheck } from "lucide-react";
import { Link } from "@/lib/router-compat";

/**
 * Plain facts for talent (and for AI assistants and search engines reading the page):
 * how joining and pay work, who we are and where to find us. Bill, 27 Nov 2026:
 * do the right thing, claim nothing inflated.
 */
export const TALENT_FAQS = [
  {
    q: "Do I pay anything to join?",
    a: "No. Joining the Tech Faculty talent pool and applying for side hustles is free. We never charge talent a registration or joining fee.",
  },
  {
    q: "How does it start?",
    a: "You get a free entry task, sent to you on Tech Faculty Work the same day you join (no rush, do it at your own pace), then paid tasks. Submit your work in Tech Faculty Work (DM), with a copy on WhatsApp.",
  },
  {
    q: "How much and when am I paid?",
    a: "Trial pay is up to ₦5,000 a week across small tasks. Your first paid task is paid within 48 hours of approval (sometimes the same day), then weekly on Fridays to your Nigerian bank account. Next: Contractor, up to ₦20,000 a week at ₦5,000 to ₦10,000 per task, once your approved work hits ₦20,000.",
  },
  {
    q: "Is Tech Faculty real?",
    a: "Yes. Tech Faculty NG has trained over 6,000 learners since 2022 and is headquartered at the Technology Incubation Centre, Nnewi, Anambra State, with centres across Nigeria. It is licensed by the Federal Ministry of Science, Technology and Innovation through the National Board for Technology Incubation (NBTI). Every payout shows on our public leaderboard.",
  },
];

const TrustFacts = () => (
  <div className="rounded-xl border border-border bg-card p-5">
    <p className="flex items-center gap-2 font-semibold">
      <ShieldCheck size={18} className="text-primary" /> Free to join · first pay within 48 hours
    </p>
    <dl className="mt-3 space-y-3 text-sm">
      {TALENT_FAQS.map((f) => (
        <div key={f.q}>
          <dt className="font-medium">{f.q}</dt>
          <dd className="text-muted-foreground">{f.a}</dd>
        </div>
      ))}
    </dl>
    <p className="mt-3 text-xs text-muted-foreground">
      Questions? WhatsApp 0806 859 7140 ·{" "}
      <Link to="/talent/leaderboard" className="text-link hover:underline">Public payout leaderboard</Link> ·{" "}
      <Link to="/about" className="text-link hover:underline">About us</Link>
    </p>
  </div>
);

export const talentFaqJsonLd = () => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: TALENT_FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
});

export default TrustFacts;
