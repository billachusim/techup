// WhatsApp copy of the morning class reminder (pure, tested).
// Students often miss the email, so the same reminder also goes to the phone on
// their profile as an approved WhatsApp utility template. Business-started
// WhatsApp messages must use a Meta-approved template, so nothing is sent until
// Meta has approved this one; the reminder run submits it once if it is missing.
import { normalizePhone } from "@/lib/whatsapp-phone";

export const CLASS_REMINDER_TEMPLATE = {
  name: "tf_class_reminder",
  language: "en_US",
  category: "UTILITY",
  body:
    'Hello {{1}}, this is a reminder from Tech Faculty. Your class "{{2}}" ({{3}}) is {{4}}. ' +
    "Open your dashboard to see the class videos, notes and assignment: https://techfaculty.ng/dashboard",
  examples: [
    "Ada",
    "What AI is and how ChatGPT works",
    "Everyday AI Basics",
    "today, Saturday 28 November at 6:00 pm (Lagos time)",
  ],
} as const;

/** The claim key in class_reminder_sends for the WhatsApp copy, so it never sends twice. */
export const whatsAppClaimId = (facultyId: string) => `${facultyId}#wa`;

/** A Nigerian or international mobile number we can message, or null. */
export function reminderPhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const to = normalizePhone(raw);
  return to.length >= 10 && to.length <= 15 ? to : null;
}

export function classReminderParams(input: {
  name: string | null;
  classTitle: string;
  courseName: string | null;
  when: string;
}): string[] {
  const first = input.name?.trim().split(/\s+/)[0] || "there";
  return [
    first,
    input.classTitle,
    input.courseName || "your course",
    input.when,
  ];
}
