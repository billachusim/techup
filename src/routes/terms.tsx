import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/seo";
import LegalPage, { CONTACT_EMAIL, LEGAL_ENTITY } from "@/components/legal/LegalPage";

export const Route = createFileRoute("/terms")({
  head: () =>
    pageHead({
      title: "Terms of Use",
      description:
        "The terms for using techfaculty.ng and the Tech Faculty app: paid tasks, earnings and payouts, classes, business services and community rules.",
      path: "/terms",
    }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <LegalPage
      title="Terms of Use"
      updated="3 December 2026"
      intro={
        <p>
          These terms apply to techfaculty.ng and the Tech Faculty mobile app, run by {LEGAL_ENTITY}. By creating an
          account or using our services you agree to them.
        </p>
      }
      sections={[
        {
          heading: "Accounts",
          body: (
            <p>
              Give accurate details and keep your password safe. One person, one account. You must be 18 or over to
              take paid tasks or talent roles.
            </p>
          ),
        },
        {
          heading: "Paid tasks, earnings and payouts",
          body: (
            <>
              <p>
                We pay a flat amount for each verified result, as shown on each task. Work is reviewed before it is
                approved, and we may ask for up to three redos. Work that is copied, AI-generated where that isn't
                allowed, or doesn't meet the brief is not paid.
              </p>
              <p>
                Approved earnings show in your account. Payouts are made manually from our head office on the weekly
                pay cycle, within the weekly limit for your tier. We never charge to join or to withdraw.
              </p>
              <p>
                Earnings are payment for completed work and are not employment or a salary. Fraud, fake submissions
                or multiple accounts lead to removal and loss of unpaid earnings.
              </p>
            </>
          ),
        },
        {
          heading: "Classes and certificates",
          body: (
            <p>
              Course fees, schedules and certificate requirements are shown before you enrol. Certificates are issued
              only when the required work is completed.
            </p>
          ),
        },
        {
          heading: "Business services",
          body: (
            <p>
              Each order follows the brief and quote you accept. Some larger projects need a deposit before work
              starts. Delivery times and revisions are set out in your quote.
            </p>
          ),
        },
        {
          heading: "Community rules",
          body: (
            <ul className="list-disc space-y-2 pl-6">
              <li>Be respectful. No harassment, hate, threats, sexual content or scams.</li>
              <li>No spam, and no sharing of other people's personal details.</li>
              <li>Use Report and Block when something is wrong. We review reports, remove content that breaks these rules and may suspend or ban accounts.</li>
            </ul>
          ),
        },
        {
          heading: "Your content",
          body: (
            <p>
              You keep ownership of what you create. You allow us to use work you submit for a client task to deliver
              that task, and work you choose to make public to show your profile.
            </p>
          ),
        },
        {
          heading: "Liability and changes",
          body: (
            <p>
              We provide our services as they are, and we're not liable for indirect losses as far as the law allows.
              We may update these terms and will tell you about important changes. These terms are governed by the
              laws of the Federal Republic of Nigeria.
            </p>
          ),
        },
        {
          heading: "Contact",
          body: (
            <p>
              Questions: <a className="text-primary underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
            </p>
          ),
        },
      ]}
    />
  );
}
