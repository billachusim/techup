import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/seo";
import LegalPage from "@/components/legal/LegalPage";

const EMAIL = "thetechfaculty@gmail.com";

export const Route = createFileRoute("/products/eavesdrop/delete-account")({
  head: () =>
    pageHead({
      title: "Delete Your Eavesdrop Account",
      description: "How to delete your Eavesdrop account and data, in the app or by email request.",
      path: "/products/eavesdrop/delete-account",
    }),
  component: EavesdropDeleteAccountPage,
});

function EavesdropDeleteAccountPage() {
  return (
    <LegalPage
      title="Delete your Eavesdrop account"
      updated="4 December 2026"
      intro={<p>You can delete your Eavesdrop account at any time.</p>}
      sections={[
        { heading: "In the app", body: <p>Open Eavesdrop, go to Settings, then Delete Account.</p> },
        {
          heading: "By email",
          body: (
            <p>
              Email <a className="text-primary underline" href={`mailto:${EMAIL}`}>{EMAIL}</a> from your account's
              email address and ask us to delete the account. We delete it within 30 days.
            </p>
          ),
        },
        {
          heading: "What is removed",
          body: <p>Your login, profile, bookings, favourites and credits.</p>,
        },
      ]}
    />
  );
}
