import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import {
  attendsInPerson,
  classReminderMessage,
  waNumber,
  whatsAppClaimId,
} from "@/lib/class-reminders-whatsapp";

async function assertAdmin(supabase: SupabaseClient<Database>, userId: string) {
  const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId);
  if (!(data ?? []).some((r) => r.role === "admin")) throw new Error("Admins only");
}

export interface WhatsAppReminder {
  facultyId: string;
  name: string | null;
  phone: string | null;
  number: string | null;
  lectureId: string;
  classTitle: string;
  courseName: string;
  scheduledAt: string;
  when: string;
  message: string;
  sentAt: string | null;
}

/** Admin: class reminders due in the next 24 hours for physical and hybrid students, ready to send on WhatsApp Web. */
export const listWhatsAppReminders = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<WhatsAppReminder[]> => {
    await assertAdmin(context.supabase, context.userId);
    const now = new Date();
    const { dueClassReminders, classTime } = await import("@/lib/class-reminders.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const due = (await dueClassReminders(now)).filter((d) => attendsInPerson(d.facultyId));
    const lectureIds = [...new Set(due.map((d) => d.lectureId))];
    const sent = new Map<string, string>();
    if (lectureIds.length) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const db = supabaseAdmin as unknown as { from: (t: string) => any };
      const { data } = await db
        .from("class_reminder_sends")
        .select("lecture_id, faculty_id, sent_at")
        .in("lecture_id", lectureIds)
        .like("faculty_id", "%#wa");
      for (const s of (data ?? []) as { lecture_id: string; faculty_id: string; sent_at: string }[])
        sent.set(`${s.lecture_id}|${s.faculty_id}`, s.sent_at);
    }
    return due
      .map((d) => {
        const when = classTime(new Date(d.scheduledAt), now);
        return {
          facultyId: d.facultyId,
          name: d.name,
          phone: d.phone,
          number: waNumber(d.phone),
          lectureId: d.lectureId,
          classTitle: d.classTitle,
          courseName: d.courseName,
          scheduledAt: d.scheduledAt,
          when,
          message: classReminderMessage({ ...d, when }),
          sentAt: sent.get(`${d.lectureId}|${whatsAppClaimId(d.facultyId)}`) ?? null,
        };
      })
      .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
  });

/** Admin: record that a WhatsApp reminder went out, so it is never sent twice. */
export const markWhatsAppReminderSent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ lectureId: z.string().uuid(), facultyId: z.string().min(3).max(60) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = supabaseAdmin as unknown as { from: (t: string) => any };
    const { error } = await db
      .from("class_reminder_sends")
      .insert({ lecture_id: data.lectureId, faculty_id: whatsAppClaimId(data.facultyId) });
    if (error && !/duplicate key/i.test(error.message)) throw new Error(error.message);
    return { alreadySent: !!error };
  });
