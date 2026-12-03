import type { ReactNode } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { PUBLIC_CONTAINER } from "@/components/public/PublicLayout";

export type LegalSection = { heading: string; body: ReactNode };

/** Plain, readable layout shared by the privacy, terms and account deletion pages. */
export default function LegalPage({
  title,
  updated,
  intro,
  sections,
}: {
  title: string;
  updated: string;
  intro: ReactNode;
  sections: LegalSection[];
}) {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className={`${PUBLIC_CONTAINER} max-w-3xl py-12 sm:py-16`}>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">Last updated: {updated}</p>
        <div className="mt-6 space-y-4 text-base leading-7 text-foreground/90">{intro}</div>
        {sections.map((s) => (
          <section key={s.heading} className="mt-10">
            <h2 className="text-xl font-semibold">{s.heading}</h2>
            <div className="mt-3 space-y-3 text-base leading-7 text-foreground/90">{s.body}</div>
          </section>
        ))}
      </main>
      <Footer />
    </div>
  );
}

export const CONTACT_EMAIL = "thetechfaculty@gmail.com";
export const CONTACT_WHATSAPP = "https://wa.me/2348068597140";
export const LEGAL_ENTITY =
  "Tech Faculty Hub Concepts (CAC BN 7987577), 27 G. Achusim Drive, Umunnealam, Umudim, Nnewi, Anambra State, Nigeria";
