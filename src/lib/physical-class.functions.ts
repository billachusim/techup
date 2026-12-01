import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// Physical classes pre-registration (Bill, 1 Dec 2026), from the /locations/<city> pages.
// The site does the whole first step itself: it files a lead, emails the person the WhatsApp
// group link, and emails the students desk (Miss Claire) so the centre can follow up.
// Nothing is charged online.

const input = z.object({
  name: z.string().trim().min(2).max(120),
  whatsapp: z.string().trim().min(7).max(40),
  email: z.string().trim().max(160).optional(),
  course: z.string().trim().min(2).max(120),
  campusSlug: z.string().trim().min(2).max(80),
});

export const preRegisterPhysicalClass = createServerFn({ method: "POST" })
  .inputValidator((d) => input.parse(d))
  .handler(async ({ data }) => {
    const { getCampusBySlug } = await import("@/data/campuses");
    const { PHYSICAL_CLASSES, naira } = await import("@/data/physicalClasses");
    const { COMMUNITY_WHATSAPP_URL } = await import("@/lib/whatsapp");
    const campus = getCampusBySlug(data.campusSlug);
    if (!campus) return { ok: false as const, error: "Please choose a centre." };
    const cls = PHYSICAL_CLASSES.find((c) => c.course === data.course);
    if (!cls) return { ok: false as const, error: "Please choose a course." };
    const digits = data.whatsapp.replace(/\D/g, "");
    if (digits.length < 10) return { ok: false as const, error: "Please enter a full WhatsApp number." };
    const email = data.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) ? data.email.toLowerCase() : null;
    const groupUrl = campus.whatsappGroupUrl ?? COMMUNITY_WHATSAPP_URL;
    const { departments } = await import("@/data/departments");
    const { departmentSlugForCourse } = await import("@/data/physicalClasses");
    const dept = departments.find((d) => d.slug === departmentSlugForCourse(cls.course));
    const deptGroupUrl = dept?.whatsappGroupUrl;
    const centre = `${campus.city} (${campus.shortVenue})`;

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = supabaseAdmin as any;
    // One pre-registration per number, course and centre a day (stops repeat emails).
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data: recent } = await db
      .from("leads")
      .select("id")
      .eq("interest", "physical_class")
      .eq("contact", data.whatsapp)
      .eq("source", `location:${campus.slug}#physical-classes`)
      .gte("created_at", since)
      .limit(1);
    if (recent?.length) return { ok: true as const, groupUrl, deptGroupUrl: deptGroupUrl ?? null, repeat: true };

    const { data: lead, error } = await db
      .from("leads")
      .insert({
        name: data.name,
        channel: "whatsapp",
        contact: data.whatsapp,
        email,
        location: campus.city,
        interest: "physical_class",
        source: `location:${campus.slug}#physical-classes`,
        notes: `Physical classes | Course: ${cls.course} (${naira(cls.priceNGN)}, ${cls.months} months) | Centre: ${centre}`,
        whatsapp_opt_in: true,
      })
      .select("id")
      .maybeSingle();
    if (error) {
      console.error("physical class pre-registration failed", error.message);
      return { ok: false as const, error: "We couldn't save that. Please try again, or message us on WhatsApp." };
    }
    const key = lead?.id ?? `${digits}-${campus.slug}`;
    const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
    const send = async (template: string, to: string, templateData: Record<string, unknown>) => {
      try {
        await sendTemplateEmail(template, to, { templateData, idempotencyKey: `${template}-${key}` });
      } catch (e) {
        console.error(`${template} email failed`, (e as Error).message);
      }
    };
    if (email) await send("physical-class-registered", email, { name: data.name, course: cls.course, centre: campus.city, price: naira(cls.priceNGN), groupUrl, communityUrl: COMMUNITY_WHATSAPP_URL, deptGroupUrl, deptName: dept?.title });
    await send("physical-class-admin", "staff", { name: data.name, phone: data.whatsapp, email: email ?? undefined, course: cls.course, centre });
    return { ok: true as const, groupUrl, deptGroupUrl: deptGroupUrl ?? null, repeat: false };
  });
