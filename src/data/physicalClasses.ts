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

/** Lowest physical class price, for "from ₦…" copy. */
export const PHYSICAL_FROM = Math.min(...PHYSICAL_CLASSES.map((c) => c.priceNGN));

/** Bill, 1 Dec 2026: published prices are official; the centre confirms the final price. */
export const PRICE_VARIES_NOTE = "Prices may vary slightly by location. Your centre confirms the final price when you talk.";

/** The physical class that matches each department page (none yet for mobile and cloud). */
const BY_DEPARTMENT: Record<string, string> = {
  "web-development": "Fullstack Web Development",
  "data-science-analytics": "Data Science & Analytics",
  cybersecurity: "Cybersecurity",
  "ai-machine-learning": "AI & Machine Learning",
  "basic-internet-ai-studies": "Beginners Tech Bootcamp",
  "digital-marketing": "Digital Marketing",
  design: "UI/UX Design",
  "robotics-iot": "Hardware & Robotics",
};

export const physicalForDepartment = (slug: string): PhysicalClass | undefined =>
  PHYSICAL_CLASSES.find((c) => c.course === BY_DEPARTMENT[slug]);

/** The department page a physical class belongs to (for its WhatsApp group). */
export const departmentSlugForCourse = (course: string): string | undefined =>
  Object.entries(BY_DEPARTMENT).find(([, c]) => c === course)?.[0];
