import { describe, expect, it } from "vitest";
import { summarise, type GadgetRow } from "@/lib/gadgets";
import { GENERAL_GADGET_MESSAGE, gadgetWhatsAppUrl, modelMessage, rowMessage, withArticle } from "@/lib/gadget-whatsapp";

const base = { brand: "iPhone", model: "iPhone 13", category: "phones", brand_slug: "iphone", slug: "iphone-13", source: "online:jumia", checked_at: "2026-11-29", verification_status: "online_unverified" } as const;

describe("gadget WhatsApp messages", () => {
  it("names the exact row", () => {
    expect(rowMessage({ ...base, variant: "128GB", condition: "new", price_low: 570000, price_high: 570000 })).toBe(
      "Hello Tech Faculty, I want to buy this verified from Computer Village: iPhone 13, 128GB, New. Listed price: ₦570,000, Online price, not yet verified, checked 29 Nov 2026. Page: techfaculty.ng/gadgets/phones/iphone/iphone-13 (via techfaculty.ng/gadgets, src=mirror)",
    );
  });
  it("summarises the model without repeating the brand", () => {
    expect(modelMessage(summarise([
      { ...base, variant: "128GB", condition: "new", price_low: 570000, price_high: 570000 },
      { ...base, variant: "128GB", condition: "refurbished", price_low: 433882, price_high: 433882 },
    ] as unknown as GadgetRow[])[0]!)).toBe(
      "Hello Tech Faculty, I want to buy this verified from Computer Village: iPhone 13 (128GB, New or Refurbished). Price range: ₦433,882 – ₦570,000, checked 29 Nov 2026. Page: techfaculty.ng/gadgets/phones/iphone/iphone-13 (via techfaculty.ng/gadgets, src=mirror)",
    );
  });
  it("uses an before vowel sounds", () => {
    expect(withArticle("iPhone 13")).toBe("an iPhone 13");
    expect(withArticle("Samsung A15")).toBe("a Samsung A15");
    expect(withArticle("HP laptop")).toBe("an HP laptop");
    expect(withArticle("USB-C cable")).toBe("a USB-C cable");
  });
  it("general link keeps the blank fields and encodes", () => {
    expect(gadgetWhatsAppUrl()).toBe(`https://wa.me/2348068597140?text=${encodeURIComponent(GENERAL_GADGET_MESSAGE)}`);
  });
});
