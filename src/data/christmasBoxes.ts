// Christmas box pre-orders (Bill, 29 Nov 2026): pay in full to order, orders close 20 Dec,
// dispatch 21-23 Dec (GUO nationwide, rider in Lagos), delivery extra at cost. Goods are bought
// after payment and packed at HQ. Company orders of 10+ get a quote on WhatsApp.
export type ChristmasBox = { slug: string; name: string; price: number; contents: string[]; kind: "gadget" | "food" };

export const CHRISTMAS_ORDERS_CLOSE = "2026-12-20T23:59:59+01:00";

export const CHRISTMAS_BOXES: ChristmasBox[] = [
  {
    slug: "power-gift",
    name: "Power Gift Box",
    price: 30000,
    kind: "gadget",
    contents: ["20,000mAh power bank", "Fast charger", "Charging cable", "Gift wrap and card"],
  },
  {
    slug: "power-plus",
    name: "Power Plus Box",
    price: 45000,
    kind: "gadget",
    contents: ["Power bank", "Wireless earbuds", "Fast charger and cable", "Gift wrap"],
  },
  {
    slug: "family-small",
    name: "Family Box, Small",
    price: 25000,
    kind: "food",
    contents: ["Rice", "Vegetable oil", "Tomato paste", "Seasoning", "Drinks and biscuits"],
  },
  {
    slug: "family-medium",
    name: "Family Box, Medium",
    price: 45000,
    kind: "food",
    contents: ["More rice, oil and provisions", "Chicken seasoning pack", "Juice", "Beverage"],
  },
  {
    slug: "family-large",
    name: "Family Box, Large",
    price: 75000,
    kind: "food",
    contents: ["Bag of rice (25kg)", "Vegetable oil", "Full provisions", "Drinks"],
  },
];

export const christmasOrdersOpen = (now = new Date()) => now.getTime() <= Date.parse(CHRISTMAS_ORDERS_CLOSE);
