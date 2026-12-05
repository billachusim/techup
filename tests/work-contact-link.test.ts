import { describe, expect, it } from "vitest";
import { dialable, whatsappNumber } from "@/components/work/ContactLink";

describe("phone numbers in TF Work messages", () => {
  it("dials Nigerian numbers in any common form", () => {
    expect(dialable("0806 859 7140")).toBe("08068597140");
    expect(dialable("7037471913")).toBe("07037471913");
    expect(dialable("+234 806 859 7140")).toBe("+2348068597140");
  });
  it("builds the WhatsApp number with the country code", () => {
    expect(whatsappNumber("0806 859 7140")).toBe("2348068597140");
    expect(whatsappNumber("7037471913")).toBe("2347037471913");
    expect(whatsappNumber("+44 7700 900123")).toBe("447700900123");
  });
});
