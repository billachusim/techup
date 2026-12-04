import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/seo";
import LegalPage from "@/components/legal/LegalPage";

const EMAIL = "thetechfaculty@gmail.com";

export const Route = createFileRoute("/products/alter-ego/privacy")({
  head: () =>
    pageHead({
      title: "Alter Ego Privacy Policy and Terms",
      description: "How the Alter Ego app handles your data (it stays on your phone) and how its subscriptions work.",
      path: "/products/alter-ego/privacy",
    }),
  component: AlterEgoPrivacyPage,
});

function AlterEgoPrivacyPage() {
  return (
    <LegalPage
      title="Alter Ego: privacy policy and terms"
      updated="4 December 2026"
      intro={<p>Alter Ego is published by Tech Faculty / Social Faculty. It works fully offline.</p>}
      sections={[
        {
          heading: "Your data",
          body: (
            <p>
              Alter Ego needs no account. We do not collect your data and the app does not send it anywhere. Your
              check-ins, answers and history stay in local storage on your phone.
            </p>
          ),
        },
        { heading: "Voice input", body: <p>Voice input uses your device's on-device speech recognition.</p> },
        { heading: "Ads and tracking", body: <p>The app has no ads and no tracking.</p> },
        {
          heading: "Subscriptions",
          body: (
            <p>
              Monthly and yearly subscriptions are handled by Google Play or Apple. They renew automatically until you
              cancel, and you can cancel at any time in your store's subscription settings.
            </p>
          ),
        },
        {
          heading: "Contact",
          body: (
            <p>
              Questions? Email <a className="text-primary underline" href={`mailto:${EMAIL}`}>{EMAIL}</a>.
            </p>
          ),
        },
      ]}
    />
  );
}
