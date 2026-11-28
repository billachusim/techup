import { describe, expect, it } from "vitest";
import {
  CLASS_REMINDER_TEMPLATE,
  classReminderParams,
  reminderPhone,
  whatsAppClaimId,
} from "../../src/lib/class-reminders-whatsapp";

describe("class reminder on WhatsApp", () => {
  it("fills the four template blanks in order", () => {
    expect(
      classReminderParams({
        name: "Bassey Ekpe",
        classTitle: "Writing good prompts",
        courseName: "Everyday AI Basics",
        when: "today at 6:00 pm",
      }),
    ).toEqual([
      "Bassey",
      "Writing good prompts",
      "Everyday AI Basics",
      "today at 6:00 pm",
    ]);
    const blanks = CLASS_REMINDER_TEMPLATE.body.match(/\{\{\d+\}\}/g) ?? [];
    expect(blanks).toHaveLength(4);
    expect(CLASS_REMINDER_TEMPLATE.examples).toHaveLength(4);
  });

  it("falls back when name or course is missing", () => {
    expect(
      classReminderParams({
        name: null,
        classTitle: "X",
        courseName: null,
        when: "tomorrow",
      }),
    ).toEqual(["there", "X", "your course", "tomorrow"]);
  });

  it("turns local Nigerian numbers into international ones and drops junk", () => {
    expect(reminderPhone("0803 123 4567")).toBe("2348031234567");
    expect(reminderPhone("+234 803 123 4567")).toBe("2348031234567");
    expect(reminderPhone("12345")).toBeNull();
    expect(reminderPhone(null)).toBeNull();
  });

  it("claims the WhatsApp copy separately from the email", () => {
    expect(whatsAppClaimId("TF-GEN-ONL-1126-0085")).toBe(
      "TF-GEN-ONL-1126-0085#wa",
    );
  });
});
