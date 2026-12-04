import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/seo";
import LegalPage, { CONTACT_EMAIL, CONTACT_WHATSAPP, LEGAL_ENTITY } from "@/components/legal/LegalPage";

export const Route = createFileRoute("/privacy")({
  head: () =>
    pageHead({
      title: "Privacy Policy",
      description:
        "How Tech Faculty collects, uses and protects your data on techfaculty.ng and the Tech Faculty app, and how to exercise your rights under the Nigeria Data Protection Act.",
      path: "/privacy",
    }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="3 December 2026"
      intro={
        <>
          <p>
            This policy explains what personal data Tech Faculty collects when you use techfaculty.ng and the Tech
            Faculty mobile app, why we collect it, and the choices you have. The data controller is {LEGAL_ENTITY}.
          </p>
          <p>
            We follow the Nigeria Data Protection Act 2023. We never sell your personal data, and we never charge
            to join or to withdraw your earnings.
          </p>
        </>
      }
      sections={[
        {
          heading: "Data we collect",
          body: (
            <ul className="list-disc space-y-2 pl-6">
              <li>Account details: your name, email address, phone or WhatsApp number and password (stored only as a secure hash by our authentication provider).</li>
              <li>Profile details you add: skills, location, bio, portfolio links, CV, intro video and the work family you choose.</li>
              <li>Work and learning records: tasks you claim and submit, reviews, ratings, earnings and payout history, course enrolments, classwork and certificates.</li>
              <li>Business requests: project briefs, quotes, orders and payment status.</li>
              <li>Messages: chats with our team, channel posts, reports you file and moderation actions. When you use the app, our earlier conversations with you on Tech Faculty Work, WhatsApp, email and this website may be copied into your chats with our team, so you can see your history in one place.</li>
              <li>Device data in the app: a push notification token and basic platform information, so we can send you alerts.</li>
              <li>Website usage: pages visited and approximate location, collected through analytics tools (Google Analytics and Microsoft Clarity).</li>
            </ul>
          ),
        },
        {
          heading: "How we use your data",
          body: (
            <ul className="list-disc space-y-2 pl-6">
              <li>To run your account, match you with tasks, roles, classes and services, and review your work.</li>
              <li>To calculate and pay your earnings. Payouts are made manually from our head office to the details you give us.</li>
              <li>To deliver orders to businesses and process their payments.</li>
              <li>To send service messages and notifications by email, WhatsApp, Tech Faculty Work or push notification. You can turn push notifications off in your phone settings at any time.</li>
              <li>To keep the community safe: filtering abusive language, handling reports, and blocking or banning accounts that break our community rules.</li>
              <li>To prevent fraud and meet our legal and accounting obligations.</li>
              <li>Only if you switch on "Help AI research" in the app: to use your work conversations and work samples, with your name, contact details and other identifying details removed, in AI research and in data partnerships with companies that build AI. This is off unless you choose it, and you can switch it off at any time; after that, we stop including your data in new datasets.</li>
            </ul>
          ),
        },
        {
          heading: "Who we share data with",
          body: (
            <>
              <p>We share only what each provider needs to do its job for us:</p>
              <ul className="list-disc space-y-2 pl-6">
                <li>Supabase (database, sign-in and file storage) and Lovable (website hosting).</li>
                <li>Google Firebase and Google Cloud (push notifications and encrypted backups).</li>
                <li>Paystack and Flutterwave (card and transfer payments). We never see or store your full card details.</li>
                <li>Tech Faculty Work and WhatsApp, when you join our community or message us there.</li>
                <li>Businesses that hire through us see the work you deliver for them and the public profile you choose to show.</li>
              </ul>
              <p>We may also share data when the law requires it.</p>
            </>
          ),
        },
        {
          heading: "How long we keep it",
          body: (
            <p>
              We keep your data while your account is open. When you delete your account, we remove or anonymise
              your profile, sign-in details and device tokens straight away. We keep payment and payout records for as
              long as tax and accounting law requires. Encrypted backups are kept for up to 90 days and then deleted.
            </p>
          ),
        },
        {
          heading: "Security",
          body: (
            <p>
              Data is encrypted in transit. Access is limited by row-level security, so each person can only reach
              their own records, and only authorised staff can see what they need to do their jobs.
            </p>
          ),
        },
        {
          heading: "Your rights",
          body: (
            <p>
              You can ask to see, correct, export or delete your data, and you can object to or withdraw consent for
              any processing. You can delete your account yourself in the app (Me, then Delete account) or follow the
              steps on our <a className="text-primary underline" href="/delete-account">account deletion page</a>. You
              may also complain to the Nigeria Data Protection Commission.
            </p>
          ),
        },
        {
          heading: "Children",
          body: (
            <p>
              Paid tasks and talent roles are for people aged 18 and over. Younger learners may join classes only with
              a parent or guardian's consent.
            </p>
          ),
        },
        {
          heading: "Contact",
          body: (
            <p>
              Email <a className="text-primary underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> or
              message us on <a className="text-primary underline" href={CONTACT_WHATSAPP}>WhatsApp (0806 859 7140)</a>.
              We reply within 7 days. If we make important changes to this policy, we'll tell you in the app or by email.
            </p>
          ),
        },
      ]}
    />
  );
}
