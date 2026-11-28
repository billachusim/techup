// WhatsApp class reminders go out from the official Tech Faculty number
// through WhatsApp Web (not the website's own WhatsApp sender). Staff, or the
// Mac task, work from /admin/class-reminders: this file builds the message and
// the number to send to.

/** Nigerian numbers in any common format to international digits, e.g. 2348012345678. */
export function waNumber(phone: string | null | undefined): string | null {
  if (!phone) return null;
  let d = phone.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0") && d.length === 11) d = `234${d.slice(1)}`;
  if (d.length === 10 && /^[789]/.test(d)) d = `234${d}`;
  return d.length >= 10 && d.length <= 15 ? d : null;
}

/** Claims in class_reminder_sends: plain Faculty ID = email, "#wa" suffix = WhatsApp. */
export const whatsAppClaimId = (facultyId: string) => `${facultyId}#wa`;

export function classReminderMessage(r: {
  name: string | null;
  classTitle: string;
  courseName: string;
  when: string;
}) {
  const first = r.name?.trim().split(/\s+/)[0];
  return [
    `Hello${first ? ` ${first}` : ""}, this is a reminder from Tech Faculty.`,
    `Your class "${r.classTitle}" (${r.courseName}) is ${r.when}. Open it from your dashboard: https://techfaculty.ng/dashboard`,
    "Miss Claire, Student Admin",
  ].join("\n\n");
}

/**
 * WhatsApp reminders are for students who attend classes at a centre
 * (physical or hybrid; Bill, 28 Nov). Online students get Slack and email.
 * The mode is the third part of the Faculty ID: TF-WEBDEV-HYB-1126-0001.
 */
export function attendsInPerson(facultyId: string) {
  const mode = facultyId.split("-")[2]?.toUpperCase();
  return mode === "PHY" || mode === "HYB";
}
