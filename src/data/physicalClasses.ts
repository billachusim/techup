/**
 * Physical classes (Bill, 1 Dec 2026): tutor-led classes at a Tech Faculty centre, including
 * one-on-one coaching. "Physical classes" is the key search term in Nigeria, so pages say it
 * plainly. Physical classes are never sold through online checkout: people pre-register on a
 * location page and the centre follows up. Figures match the WhatsApp FAQ physical list.
 */
export type PhysicalClass = { course: string; priceNGN: number; months: number };

export const PHYSICAL_CLASSES: PhysicalClass[] = [
  { course: "Beginners Tech Bootcamp", priceNGN: 100_000, months: 2 },
  { course: "Digital Marketing", priceNGN: 250_000, months: 2 },
  { course: "AI Prompt Engineering", priceNGN: 250_000, months: 2 },
  { course: "UI/UX Design", priceNGN: 300_000, months: 3 },
  { course: "Cybersecurity", priceNGN: 300_000, months: 3 },
  { course: "Fullstack Web Development", priceNGN: 350_000, months: 4 },
  { course: "Hardware & Robotics", priceNGN: 350_000, months: 3 },
  { course: "Data Science & Analytics", priceNGN: 400_000, months: 4 },
  { course: "AI & Machine Learning", priceNGN: 650_000, months: 6 },
];

export const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;
