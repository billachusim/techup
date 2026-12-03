import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/seo";
import LegalPage, { CONTACT_EMAIL, CONTACT_WHATSAPP } from "@/components/legal/LegalPage";

export const Route = createFileRoute("/delete-account")({
  head: () =>
    pageHead({
      title: "Delete Your Tech Faculty Account",
      description: "How to delete your Tech Faculty account and data, in the app or by request, and what we keep.",
      path: "/delete-account",
    }),
  component: DeleteAccountPage,
});

function DeleteAccountPage() {
  return (
    <LegalPage
      title="Delete your Tech Faculty account"
      updated="3 December 2026"
      intro={<p>You can delete your Tech Faculty account and its data at any time. It's free.</p>}
      sections={[
        {
          heading: "In the app",
          body: (
            <ol className="list-decimal space-y-2 pl-6">
              <li>Open the Tech Faculty app and sign in.</li>
              <li>Go to Me, then Delete account.</li>
              <li>Type DELETE to confirm. Your account is deleted right away.</li>
            </ol>
          ),
        },
        {
          heading: "Without the app",
          body: (
            <p>
              Email <a className="text-primary underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> or
              message us on <a className="text-primary underline" href={CONTACT_WHATSAPP}>WhatsApp</a> from the email
              address or number on your account, and ask us to delete it. We confirm within 7 days.
            </p>
          ),
        },
        {
          heading: "What is deleted",
          body: (
            <p>
              Your sign-in, name, contact details, profile, CV and links, device tokens and chat memberships are
              deleted or anonymised. Messages you posted in shared channels stay without your name.
            </p>
          ),
        },
        {
          heading: "What we keep",
          body: (
            <p>
              Payment and payout records are kept for as long as tax and accounting law requires, without your
              profile attached. Encrypted backups are deleted within 90 days. If you still have approved earnings,
              ask us to pay them before you delete your account.
            </p>
          ),
        },
      ]}
    />
  );
}
