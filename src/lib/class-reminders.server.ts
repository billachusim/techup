// Class reminder emails. pg_cron calls /api/class-reminders every morning at
// 07:30 Lagos time. Each run emails every student with active access to a
// course about each class on their own timetable starting in the next 24 hours,
// so a class gets one reminder: the same morning, or the morning before when
// it starts before 07:30. Each email is claimed in class_reminder_sends before
// sending, so extra or overlapping calls never send the same reminder twice.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { sendTemplateEmail } from "@/lib/email-templates/send-email";
import { accessEnrollment } from "../../supabase/functions/_shared/enrollment-access.ts";

const HOUR = 60 * 60 * 1000;
const WINDOW = 24 * HOUR;

// The claim table comes from a migration that generated types may not include yet.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabaseAdmin as unknown as { from: (table: string) => any };

type Profile = {
  faculty_id: string;
  name: string | null;
  email: string | null;
  phone?: string | null;
};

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

export type DueReminder = {
  facultyId: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  lectureId: string;
  classTitle: string;
  courseName: string;
  scheduledAt: string;
  durationMinutes: number | null;
};

/**
 * Every class starting in the next 24 hours, for every student with active
 * access (paid, or on a free plan), from each student's own timetable.
 * Shared by the reminder emails and the staff WhatsApp list.
 */
export async function dueClassReminders(now = new Date()) {
  const { data: enrolled, error } = await supabaseAdmin
    .from("course_enrollments")
    .select("faculty_id")
    .eq("status", "active");
  if (error) throw new Error(`Could not load students: ${error.message}`);
  const ids = [...new Set((enrolled ?? []).map((e) => e.faculty_id))];
  const due: DueReminder[] = [];
  if (!ids.length) return due;

  const [{ data: profiles }, { data: enrolments }] = await Promise.all([
    supabaseAdmin.from("profiles").select("faculty_id, name, email, phone").in("faculty_id", ids),
    supabaseAdmin
      .from("enrollments")
      .select("faculty_id, status, plan_name, paid_at, created_at")
      .in("faculty_id", ids)
      .order("created_at", { ascending: false }),
  ]);
  const end = now.getTime() + WINDOW;

  for (const profile of (profiles ?? []) as Profile[]) {
    const own = (enrolments ?? []).filter((e) => e.faculty_id === profile.faculty_id);
    if (!accessEnrollment(own)) continue;
    const { data: timetable, error: ttError } = await supabaseAdmin.rpc("student_timetable", {
      _faculty_id: profile.faculty_id,
    });
    if (ttError) throw new Error(`Could not load timetable: ${ttError.message}`);
    for (const t of timetable ?? []) {
      const at = new Date(t.scheduled_at).getTime();
      if (at <= now.getTime() || at > end) continue;
      due.push({
        facultyId: profile.faculty_id,
        name: profile.name,
        email: profile.email,
        phone: profile.phone ?? null,
        lectureId: t.lecture_id,
        classTitle: t.title,
        courseName: t.course_name,
        scheduledAt: t.scheduled_at,
        durationMinutes: t.duration_minutes ?? null,
      });
    }
  }
  return due;
}

export async function runClassReminders(now = new Date()) {
  let sent = 0;
  let skipped = 0;
  let failed = 0;
  let lectureCount = 0;
  const classes: { lecture_id: string; faculty_id: string; title: string }[] = [];

  for (const r of await dueClassReminders(now)) {
    lectureCount++;
    if (!r.email) {
      skipped++;
      continue;
    }
    const { error: claimError } = await db
      .from("class_reminder_sends")
      .insert({ lecture_id: r.lectureId, faculty_id: r.facultyId, email: r.email });
    // A duplicate key means an earlier or overlapping run already sent it.
    if (claimError) {
      if (!/duplicate key/i.test(claimError.message))
        throw new Error(`Could not claim reminder: ${claimError.message}`);
      continue;
    }
    try {
      const result = await sendTemplateEmail("class-reminder", r.email, {
        templateData: {
          name: r.name ?? undefined,
          classTitle: r.classTitle,
          courseName: r.courseName,
          when: classTime(new Date(r.scheduledAt), now),
          durationMinutes: r.durationMinutes ?? undefined,
        },
        idempotencyKey: `class-reminder-${r.lectureId}-${r.facultyId}`,
      });
      if (result.sent) {
        sent++;
        classes.push({ lecture_id: r.lectureId, faculty_id: r.facultyId, title: r.classTitle });
      } else skipped++;
    } catch (e) {
      failed++;
      console.error("class reminder failed", r.lectureId, (e as Error).message);
      // Free the claim so the next run can retry.
      await db
        .from("class_reminder_sends")
        .delete()
        .eq("lecture_id", r.lectureId)
        .eq("faculty_id", r.facultyId);
    }
  }

  return { lectures: lectureCount, sent, skipped, failed, classes };
}
