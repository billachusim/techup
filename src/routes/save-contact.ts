import { createFileRoute } from "@tanstack/react-router";

// One-tap "save our number" (Bill, 28 Nov 2026). Opening techfaculty.ng/save-contact on a phone
// shows the Add contact card (iPhone) or a contact file that opens in Contacts (Android).
// Linked from the good standing checklist and safe to paste in WhatsApp messages.
const VCARD = [
  "BEGIN:VCARD",
  "VERSION:3.0",
  "N:Achusim;Bill;;Mr.;(Tech Faculty NG)",
  "FN:Mr. Bill Achusim (Tech Faculty NG)",
  "ORG:Tech Faculty NG",
  "TEL;TYPE=CELL,VOICE:+2348068597140",
  "URL:https://techfaculty.ng",
  "NOTE:Tech Faculty NG on WhatsApp: tasks, trainings and jobs.",
  "END:VCARD",
  "",
].join("\r\n");

export const Route = createFileRoute("/save-contact")({
  server: {
    handlers: {
      GET: async () =>
        new Response(VCARD, {
          headers: {
            "Content-Type": "text/vcard; charset=utf-8",
            "Content-Disposition": 'inline; filename="Tech-Faculty-NG.vcf"',
            "Cache-Control": "public, max-age=86400",
          },
        }),
    },
  },
});
