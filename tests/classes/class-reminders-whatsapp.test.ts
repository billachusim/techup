import { describe, expect, it } from "vitest";
import {
  attendsInPerson,
  classReminderMessage,
  waNumber,
  whatsAppClaimId,
} from "../../src/lib/class-reminders-whatsapp";

describe("waNumber", () => {
  it("turns local Nigerian formats into international digits", () => {
    expect(waNumber("0806 859 7140")).toBe("2348068597140");
    expect(waNumber("+234 806 859 7140")).toBe("2348068597140");
    expect(waNumber("8068597140")).toBe("2348068597140");
    expect(waNumber("002348068597140")).toBe("2348068597140");
  });
  it("rejects empty or junk numbers", () => {
    expect(waNumber(null)).toBeNull();
    expect(waNumber("")).toBeNull();
    expect(waNumber("12345")).toBeNull();
  });
});

describe("classReminderMessage", () => {
  it("greets by first name and gives class, time and dashboard link", () => {
    const m = classReminderMessage({
      name: "Bassey Ekpe",
      classTitle: "What AI is and how ChatGPT works",
      courseName: "Everyday AI",
      when: "today, Saturday 28 November at 6:00 pm (Lagos time)",
    });
    expect(m).toContain("Hello Bassey,");
    expect(m).toContain('"What AI is and how ChatGPT works" (Everyday AI) is today');
    expect(m).toContain("https://techfaculty.ng/dashboard");
    expect(m).toContain("Miss Claire, Student Admin");
  });
  it("works without a name", () => {
    expect(
      classReminderMessage({ name: null, classTitle: "A", courseName: "B", when: "x" }),
    ).toMatch(/^Hello, this is/);
  });
});

it("keeps WhatsApp claims apart from email claims", () => {
  expect(whatsAppClaimId("TF-GEN-ONL-1126-0085")).toBe("TF-GEN-ONL-1126-0085#wa");
});

it("sends WhatsApp reminders only to physical and hybrid students", () => {
  expect(attendsInPerson("TF-WEBDEV-HYB-1126-0001")).toBe(true);
  expect(attendsInPerson("TF-WEBDEV-PHY-1126-0002")).toBe(true);
  expect(attendsInPerson("TF-GEN-ONL-1126-0085")).toBe(false);
  expect(attendsInPerson("weird")).toBe(false);
});
