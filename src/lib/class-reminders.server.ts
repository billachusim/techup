// Class reminder emails. pg_cron calls /api/class-reminders every morning at
// 07:30 Lagos time. Each run emails every student with active access to a
// course about each class on their own timetable starting in the next 24 hours,
// so a class gets one reminder: the same morning, or the morning before when
// it starts before 07:30. Each email is claimed in class_reminder_sends before
// sending, so extra or overlapping calls never send the same reminder twice.
// The same reminder also goes to the student's phone on WhatsApp (approved
// utility template, see class-reminders-whatsapp.ts), claimed with its own key.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { sendTemplateEmail } from "@/lib/email-templates/send-email";
import { accessEnrollment } from "../../supabase/functions/_shared/enrollment-access.ts";
import {
  CLASS_REMINDER_TEMPLATE,
  classReminderParams,
  reminderPhone,
  whatsAppClaimId,
} from "@/lib/class-reminders-whatsapp";

const HOUR = 60 * 60 * 1000;
const WINDOW = 24 * HOUR;

// The claim table comes from a migration that generated types may not include yet.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabaseAdmin as unknown as { from: (table: string) => any };

type Profile = {
  faculty_id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
};

/**
 * Whether the WhatsApp reminder template is approved. If Meta has never seen it
 * (or rejected it), it is submitted once here and this run sends email only.
 */
async function whatsAppReminderReady(): Promise<{ ready: boolean; note: string }> {
  try {
    const { gateway } = await import("@/lib/whatsapp.server");
    const res = await gateway("/message_templates?limit=200&fields=name,status,language,category");
    const rows = (res?.data ?? []) as Array<{ name: string; language: string; status: string }>;
    const t = rows.find((r) => r.name === CLASS_REMINDER_TEMPLATE.name && r.language === CLASS_REMINDER_TEMPLATE.language);
    if (t?.status === "APPROVED") return { ready: true, note: "approved" };
    if (t && t.status !== "REJECTED") return { ready: false, note: `template ${t.status.toLowerCase()}` };
    await gateway("/message_templates", {
      method: "POST",
      body: {
        name: CLASS_REMINDER_TEMPLATE.name,
        language: CLASS_REMINDER_TEMPLATE.language,
        category: CLASS_REMINDER_TEMPLATE.category,
        components: [{ type: "BODY", text: CLASS_REMINDER_TEMPLATE.body, example: { body_text: [CLASS_REMINDER_TEMPLATE.examples] } }],
      },
    });
    return { ready: false, note: "template submitted to Meta" };
  } catch (e) {
    return { ready: false, note: `whatsapp unavailable: ${(e as Error).message.slice(0, 200)}` };
  }
}

/** Phones that replied STOP to us on WhatsApp; they never get reminders. */
async function optedOutPhones(): Promise<Set<string>> {
  const { data } = await supabaseAdmin.from("leads").select("contact").not("whatsapp_opt_out_at", "is", null);
  return new Set(((data ?? []) as Array<{ contact: string | null }>).map((r) => reminderPhone(r.contact)).filter((p): p is string => !!p));
}

/** "today, Thursday 29 October at 4:00 pm (Lagos time)" */
export function classTime(at: Date, now: Date) {
  const day = (d: Date) =>
    d.toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" });
  const date = at.toLocaleDateString("en-GB", {
    timeZone: "Africa/Lagos",
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const time = at
    .toLocaleTimeString("en-US", {
      timeZone: "Africa/Lagos",
      hour: "numeric",
      minute: "2-digit",
    })
    .toLowerCase();
  const prefix =
    day(at) === day(now)
      ? "today, "
      : day(at) === day(new Date(now.getTime() + 24 * HOUR))
        ? "tomorrow, "
        : "";
  return `${prefix}${date} at ${time} (Lagos time)`;
}

export async function runClassReminders(now = new Date()) {
  // Every student has their own timetable, counted from when they started.
  const { data: enrolled, error } = await supabaseAdmin
    .from("course_enrollments")
    .select("faculty_id")
    .eq("status", "active");
  if (error) throw new Error(`Could not load students: ${error.message}`);
  const ids = [...new Set((enrolled ?? []).map((e) => e.faculty_id))];

  let sent = 0;
  let skipped = 0;
  let failed = 0;
  let waSent = 0;
  let waFailed = 0;
  let lectureCount = 0;
  const classes: { lecture_id: string; faculty_id: string; title: string }[] = [];
  if (!ids.length) return { lectures: 0, sent, skipped, failed, classes, whatsapp: { sent: 0, failed: 0, note: "no students" } };

  const [{ data: profiles }, { data: enrolments }] = await Promise.all([
    supabaseAdmin.from("profiles").select("faculty_id, name, email, phone").in("faculty_id", ids),
    supabaseAdmin
      .from("enrollments")
      .select("faculty_id, status, plan_name, paid_at, created_at")
      .in("faculty_id", ids)
      .order("created_at", { ascending: false }),
  ]);
  const end = now.getTime() + WINDOW;
  const wa = await whatsAppReminderReady();
  const stopped = wa.ready ? await optedOutPhones() : new Set<string>();

  for (const profile of (profiles ?? []) as Profile[]) {
    const own = (enrolments ?? []).filter((e) => e.faculty_id === profile.faculty_id);
    // Only students whose payment has gone through (or who are on a free plan).
    if (!profile.email || !accessEnrollment(own)) {
      skipped++;
      continue;
    }
    const { data: timetable, error: ttError } = await supabaseAdmin.rpc("student_timetable", {
      _faculty_id: profile.faculty_id,
    });
    if (ttError) throw new Error(`Could not load timetable: ${ttError.message}`);
    const due = (timetable ?? []).filter((t) => {
      const at = new Date(t.scheduled_at).getTime();
      return at > now.getTime() && at <= end;
    });

    for (const lecture of due) {
      lectureCount++;
      const when = classTime(new Date(lecture.scheduled_at), now);
      const phone = reminderPhone(profile.phone);
      if (wa.ready && phone && !stopped.has(phone)) {
        const { error: waClaim } = await db
          .from("class_reminder_sends")
          .insert({ lecture_id: lecture.lecture_id, faculty_id: whatsAppClaimId(profile.faculty_id), email: null });
        if (!waClaim) {
          try {
            const { sendWhatsApp } = await import("@/lib/whatsapp.server");
            await sendWhatsApp({
              to: phone,
              template: {
                name: CLASS_REMINDER_TEMPLATE.name,
                language: CLASS_REMINDER_TEMPLATE.language,
                params: classReminderParams({ name: profile.name, classTitle: lecture.title, courseName: lecture.course_name, when }),
              },
              sentBy: null,
            });
            waSent++;
          } catch (e) {
            waFailed++;
            console.error("class reminder WhatsApp failed", lecture.lecture_id, (e as Error).message);
            await db
              .from("class_reminder_sends")
              .delete()
              .eq("lecture_id", lecture.lecture_id)
              .eq("faculty_id", whatsAppClaimId(profile.faculty_id));
          }
        } else if (!/duplicate key/i.test(waClaim.message)) {
          throw new Error(`Could not claim WhatsApp reminder: ${waClaim.message}`);
        }
      }
      const { error: claimError } = await db
        .from("class_reminder_sends")
        .insert({ lecture_id: lecture.lecture_id, faculty_id: profile.faculty_id, email: profile.email });
      // A duplicate key means an earlier or overlapping run already sent it.
      if (claimError) {
        if (!/duplicate key/i.test(claimError.message))
          throw new Error(`Could not claim reminder: ${claimError.message}`);
        continue;
      }
      try {
        const result = await sendTemplateEmail("class-reminder", profile.email, {
          templateData: {
            name: profile.name ?? undefined,
            classTitle: lecture.title,
            courseName: lecture.course_name,
            when,
            durationMinutes: lecture.duration_minutes ?? undefined,
          },
          idempotencyKey: `class-reminder-${lecture.lecture_id}-${profile.faculty_id}`,
        });
        if (result.sent) {
          sent++;
          classes.push({ lecture_id: lecture.lecture_id, faculty_id: profile.faculty_id, title: lecture.title });
        } else skipped++;
      } catch (e) {
        failed++;
        console.error("class reminder failed", lecture.lecture_id, (e as Error).message);
        // Free the claim so the next run can retry.
        await db
          .from("class_reminder_sends")
          .delete()
          .eq("lecture_id", lecture.lecture_id)
          .eq("faculty_id", profile.faculty_id);
      }
    }
  }

  return { lectures: lectureCount, sent, skipped, failed, classes, whatsapp: { sent: waSent, failed: waFailed, note: wa.note } };
}
