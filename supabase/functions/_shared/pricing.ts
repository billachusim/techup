// Prices for every plan, course, learning mode and benefit. The pricing page
// shows these and create-checkout charges them, so both stay in step.
// Plain data with no imports, so the browser bundle and the Deno edge
// function can both import it.

export interface Course {
  id: string;
  name: string;
  price: number;
  category?: string;
}

export interface Benefit {
  id: string;
  name: string;
  price: number;
  description?: string;
}

export interface LearningMode {
  id: string;
  name: string;
  price: number;
  description: string;
}

export interface PlanPricing {
  /** The lowest total a selection may come to; for a flat plan, its fee. */
  minimumAmount: number;
  /**
   * A flat plan charges minimumAmount for all of its courses, plus the
   * learning mode and any benefits picked; courseIds are not needed.
   */
  flat?: boolean;
  courses: Course[];
  learningModes: LearningMode[];
  benefits: Benefit[];
}

export const LEARNING_MODES: LearningMode[] = [
  // Bill, 1 Dec 2026: "Online classes" (automated, dashboard + Slack) and an optional monthly
  // tutor meetup at a centre, N22,000 a month (first month charged here). Physical classes are
  // NOT sold online: they are priced on the /locations pages and booked through the centre.
  {
    id: "online-only",
    name: "Online classes",
    price: 0,
    description: "Automated classes on your dashboard and Slack. Start any time.",
  },
  {
    id: "hybrid",
    name: "Online classes + monthly tutor meetup",
    price: 22000,
    description: "₦22,000 a month for one meetup a month with a tutor at a centre. This pays the first month.",
  },
];

// All available courses for custom builder
export const ALL_COURSES: Course[] = [
  {
    id: "html-css",
    name: "HTML/CSS Fundamentals",
    price: 7500,
    category: "Web Development",
  },
  {
    id: "javascript",
    name: "JavaScript Mastery",
    price: 12000,
    category: "Web Development",
  },
  {
    id: "react",
    name: "React Development",
    price: 18000,
    category: "Web Development",
  },
  {
    id: "nodejs",
    name: "Node.js & Backend",
    price: 18000,
    category: "Web Development",
  },
  {
    id: "database",
    name: "Database Management",
    price: 12000,
    category: "Web Development",
  },
  {
    id: "fullstack-projects",
    name: "Full-Stack Projects",
    price: 15000,
    category: "Web Development",
  },
  {
    id: "python",
    name: "Python Programming",
    price: 10500,
    category: "Data Science",
  },
  { id: "sql", name: "SQL & Databases", price: 9000, category: "Data Science" },
  {
    id: "data-viz",
    name: "Data Visualization",
    price: 12000,
    category: "Data Science",
  },
  {
    id: "statistics",
    name: "Statistical Analysis",
    price: 13500,
    category: "Data Science",
  },
  {
    id: "ml-basics",
    name: "Machine Learning Basics",
    price: 22500,
    category: "AI/ML",
  },
  {
    id: "deep-learning",
    name: "Deep Learning",
    price: 27000,
    category: "AI/ML",
  },
  {
    id: "neural-networks",
    name: "Neural Networks",
    price: 22500,
    category: "AI/ML",
  },
  { id: "nlp", name: "NLP Fundamentals", price: 21000, category: "AI/ML" },
  {
    id: "computer-vision",
    name: "Computer Vision",
    price: 21000,
    category: "AI/ML",
  },
  {
    id: "ai-deployment",
    name: "AI Deployment",
    price: 15000,
    category: "AI/ML",
  },
  {
    id: "network-security",
    name: "Network Security",
    price: 15000,
    category: "Cybersecurity",
  },
  {
    id: "ethical-hacking",
    name: "Ethical Hacking",
    price: 22500,
    category: "Cybersecurity",
  },
  {
    id: "soc-ops",
    name: "SOC Operations",
    price: 18000,
    category: "Cybersecurity",
  },
  {
    id: "incident-response",
    name: "Incident Response",
    price: 12000,
    category: "Cybersecurity",
  },
  {
    id: "comptia-prep",
    name: "CompTIA Prep",
    price: 15000,
    category: "Cybersecurity",
  },
  { id: "ceh-prep", name: "CEH Prep", price: 18000, category: "Cybersecurity" },
  {
    id: "aws",
    name: "AWS Fundamentals",
    price: 18000,
    category: "Cloud/DevOps",
  },
  { id: "azure", name: "Azure Basics", price: 18000, category: "Cloud/DevOps" },
  { id: "gcp", name: "GCP Essentials", price: 18000, category: "Cloud/DevOps" },
  {
    id: "kubernetes",
    name: "Kubernetes & Docker",
    price: 22500,
    category: "Cloud/DevOps",
  },
  {
    id: "cicd",
    name: "CI/CD Pipelines",
    price: 15000,
    category: "Cloud/DevOps",
  },
  {
    id: "cloud-cert",
    name: "Cloud Certifications",
    price: 12000,
    category: "Cloud/DevOps",
  },
  { id: "figma", name: "Figma Mastery", price: 12000, category: "Design" },
  { id: "adobe", name: "Adobe Suite", price: 15000, category: "Design" },
  {
    id: "product-design",
    name: "Product Design",
    price: 18000,
    category: "Design",
  },
  {
    id: "design-principles",
    name: "Design Principles",
    price: 9000,
    category: "Design",
  },
  {
    id: "design-systems",
    name: "Design Systems",
    price: 13500,
    category: "Design",
  },
  {
    id: "portfolio-projects",
    name: "Portfolio Projects",
    price: 10500,
    category: "Design",
  },
  {
    id: "social-media",
    name: "Social Media Strategy",
    price: 10500,
    category: "Marketing",
  },
  {
    id: "content-marketing",
    name: "Content Marketing",
    price: 12000,
    category: "Marketing",
  },
  { id: "seo-sem", name: "SEO/SEM", price: 15000, category: "Marketing" },
  {
    id: "video-editing",
    name: "Video Editing",
    price: 13500,
    category: "Marketing",
  },
  {
    id: "photo-editing",
    name: "Photo Editing",
    price: 9000,
    category: "Marketing",
  },
  {
    id: "analytics",
    name: "Analytics & Growth",
    price: 12000,
    category: "Marketing",
  },
  {
    id: "react-native",
    name: "React Native Development",
    price: 18000,
    category: "Mobile Development",
  },
  {
    id: "flutter-dart",
    name: "Flutter & Dart",
    price: 18000,
    category: "Mobile Development",
  },
  {
    id: "ios-swift",
    name: "iOS with Swift",
    price: 21000,
    category: "Mobile Development",
  },
  {
    id: "android-kotlin",
    name: "Android with Kotlin",
    price: 21000,
    category: "Mobile Development",
  },
  {
    id: "mobile-uiux",
    name: "Mobile UI/UX Design",
    price: 12000,
    category: "Mobile Development",
  },
  {
    id: "cross-platform-projects",
    name: "Cross-Platform Projects",
    price: 15000,
    category: "Mobile Development",
  },
];

/** The enrollments.plan_name each plan id is saved under. */
export const PLAN_NAMES: Record<string, string> = {
  "bootcamp-starter": "Bootcamp Starter",
  "developer-pro": "Developer Pro",
  "data-wizard": "Data Wizard",
  "ai-innovator": "AI Innovator",
  "security-shield": "Security Shield",
  "mobile-app-developer": "Mobile App Developer",
  "cloud-architect": "Cloud Architect",
  "design-master": "Design Master",
  "digital-marketing-pro": "Digital Marketing Pro",
  "ai-data-training": "AI Data Training",
  "custom-builder": "Custom Program",
};

export const PLAN_PRICING: Record<string, PlanPricing> = {
  "bootcamp-starter": {
    minimumAmount: 0,
    courses: [
      { id: "intro-programming", name: "Intro to Programming", price: 0 },
      { id: "intro-ai-chatgpt", name: "Intro to AI & ChatGPT", price: 0 },
      { id: "git-github", name: "Git & GitHub Basics", price: 0 },
      { id: "tech-career", name: "Tech Career Guidance", price: 0 },
    ],
    learningModes: [
      {
        id: "online-only",
        name: "Online Only",
        price: 0,
        description: "Self-paced learning",
      },
    ],
    benefits: [
      {
        id: "community",
        name: "Community Access",
        price: 0,
        description: "Join our vibrant tech community",
      },
      {
        id: "self-paced",
        name: "Self-Paced Learning",
        price: 0,
        description: "Learn at your own pace",
      },
      {
        id: "basic-certificate",
        name: "Completion Certificate",
        price: 0,
        description: "Get certified on completion",
      },
    ],
  },
  "developer-pro": {
    minimumAmount: 50000,
    flat: true,
    courses: [
      { id: "html-css", name: "HTML/CSS Fundamentals", price: 7500 },
      { id: "javascript", name: "JavaScript Mastery", price: 12000 },
      { id: "react", name: "React Development", price: 18000 },
      { id: "nodejs", name: "Node.js & Backend", price: 18000 },
      { id: "database", name: "Database Management", price: 12000 },
      { id: "fullstack-projects", name: "Full-Stack Projects", price: 15000 },
    ],
    learningModes: LEARNING_MODES,
    benefits: [
      {
        id: "job-placement",
        name: "Job Placement Support",
        price: 15000,
        description: "Get help finding your first job",
      },
      {
        id: "internship",
        name: "Internship Access",
        price: 12000,
        description: "Access to partner internships",
      },
      {
        id: "mentor-network",
        name: "Mentor Network Access",
        price: 18000,
        description: "Connect with industry mentors",
      },
      {
        id: "certification-prep",
        name: "Industry Certification Prep",
        price: 22500,
        description: "Prepare for industry certifications",
      },
      {
        id: "tech-certificate",
        name: "Tech Faculty Certificate",
        price: 0,
        description: "Official completion certificate",
      },
    ],
  },
  "data-wizard": {
    minimumAmount: 100000,
    flat: true,
    courses: [
      { id: "python", name: "Python Programming", price: 10500 },
      { id: "sql", name: "SQL & Databases", price: 9000 },
      { id: "data-viz", name: "Data Visualization", price: 12000 },
      { id: "statistics", name: "Statistical Analysis", price: 13500 },
      { id: "ml-basics", name: "Machine Learning Basics", price: 22500 },
      { id: "data-projects", name: "Real-world Data Projects", price: 15000 },
    ],
    learningModes: LEARNING_MODES,
    benefits: [
      {
        id: "job-placement",
        name: "Job Placement Support",
        price: 15000,
        description: "Get help finding your first job",
      },
      {
        id: "internship",
        name: "Internship Access",
        price: 12000,
        description: "Access to partner internships",
      },
      {
        id: "mentor-network",
        name: "Mentor Network Access",
        price: 18000,
        description: "Connect with industry mentors",
      },
      {
        id: "one-on-one",
        name: "One-on-One Mentorship (1hr/week)",
        price: 30000,
        description: "Personal guidance from experts",
      },
      {
        id: "tech-certificate",
        name: "Tech Faculty Certificate",
        price: 0,
        description: "Official completion certificate",
      },
    ],
  },
  "ai-innovator": {
    minimumAmount: 150000,
    flat: true,
    courses: [
      { id: "deep-learning", name: "Deep Learning", price: 27000 },
      { id: "neural-networks", name: "Neural Networks", price: 22500 },
      { id: "tensorflow-pytorch", name: "TensorFlow/PyTorch", price: 18000 },
      { id: "nlp", name: "NLP Fundamentals", price: 21000 },
      { id: "computer-vision", name: "Computer Vision", price: 21000 },
      { id: "ai-deployment", name: "AI Deployment", price: 15000 },
    ],
    learningModes: LEARNING_MODES,
    benefits: [
      {
        id: "job-placement",
        name: "Job Placement Support",
        price: 15000,
        description: "Get help finding your first job",
      },
      {
        id: "internship",
        name: "Internship Access",
        price: 12000,
        description: "Access to partner internships",
      },
      {
        id: "mentor-network",
        name: "Mentor Network Access",
        price: 18000,
        description: "Connect with industry mentors",
      },
      {
        id: "one-on-one",
        name: "One-on-One Mentorship (1hr/week)",
        price: 30000,
        description: "Personal guidance from experts",
      },
      {
        id: "vip-classes",
        name: "VIP Classes at Chosen Location",
        price: 75000,
        description: "Premium learning experience",
      },
      {
        id: "tech-certificate",
        name: "Tech Faculty Certificate",
        price: 0,
        description: "Official completion certificate",
      },
    ],
  },
  "security-shield": {
    minimumAmount: 120000,
    flat: true,
    courses: [
      { id: "network-security", name: "Network Security", price: 15000 },
      { id: "ethical-hacking", name: "Ethical Hacking", price: 22500 },
      { id: "soc-ops", name: "SOC Operations", price: 18000 },
      { id: "incident-response", name: "Incident Response", price: 12000 },
      { id: "comptia-prep", name: "CompTIA Prep", price: 15000 },
      { id: "ceh-prep", name: "CEH Prep", price: 18000 },
    ],
    learningModes: LEARNING_MODES,
    benefits: [
      {
        id: "job-placement",
        name: "Job Placement Support",
        price: 15000,
        description: "Get help finding your first job",
      },
      {
        id: "internship",
        name: "Internship Access",
        price: 12000,
        description: "Access to partner internships",
      },
      {
        id: "mentor-network",
        name: "Mentor Network Access",
        price: 18000,
        description: "Connect with industry mentors",
      },
      {
        id: "certification-prep",
        name: "Industry Certification Prep",
        price: 22500,
        description: "Prepare for industry certifications",
      },
      {
        id: "tech-certificate",
        name: "Tech Faculty Certificate",
        price: 0,
        description: "Official completion certificate",
      },
    ],
  },
  "mobile-app-developer": {
    minimumAmount: 80000,
    flat: true,
    courses: [
      { id: "react-native", name: "React Native Development", price: 18000 },
      { id: "flutter-dart", name: "Flutter & Dart", price: 18000 },
      { id: "ios-swift", name: "iOS with Swift", price: 21000 },
      { id: "android-kotlin", name: "Android with Kotlin", price: 21000 },
      { id: "mobile-uiux", name: "Mobile UI/UX Design", price: 12000 },
      {
        id: "cross-platform-projects",
        name: "Cross-Platform Projects",
        price: 15000,
      },
    ],
    learningModes: LEARNING_MODES,
    benefits: [
      {
        id: "job-placement",
        name: "Job Placement Support",
        price: 15000,
        description: "Get help finding your first job",
      },
      {
        id: "internship",
        name: "Internship Access",
        price: 12000,
        description: "Access to partner internships",
      },
      {
        id: "mentor-network",
        name: "Mentor Network Access",
        price: 18000,
        description: "Connect with industry mentors",
      },
      {
        id: "certification-prep",
        name: "Industry Certification Prep",
        price: 22500,
        description: "Prepare for industry certifications",
      },
      {
        id: "tech-certificate",
        name: "Tech Faculty Certificate",
        price: 0,
        description: "Official completion certificate",
      },
    ],
  },
  "cloud-architect": {
    minimumAmount: 130000,
    flat: true,
    courses: [
      { id: "aws", name: "AWS Fundamentals", price: 18000 },
      { id: "azure", name: "Azure Basics", price: 18000 },
      { id: "gcp", name: "GCP Essentials", price: 18000 },
      { id: "kubernetes", name: "Kubernetes & Docker", price: 22500 },
      { id: "cicd", name: "CI/CD Pipelines", price: 15000 },
      { id: "cloud-cert", name: "Cloud Certifications", price: 12000 },
    ],
    learningModes: LEARNING_MODES,
    benefits: [
      {
        id: "job-placement",
        name: "Job Placement Support",
        price: 15000,
        description: "Get help finding your first job",
      },
      {
        id: "internship",
        name: "Internship Access",
        price: 12000,
        description: "Access to partner internships",
      },
      {
        id: "mentor-network",
        name: "Mentor Network Access",
        price: 18000,
        description: "Connect with industry mentors",
      },
      {
        id: "certification-prep",
        name: "Industry Certification Prep",
        price: 22500,
        description: "Prepare for industry certifications",
      },
      {
        id: "tech-certificate",
        name: "Tech Faculty Certificate",
        price: 0,
        description: "Official completion certificate",
      },
    ],
  },
  "design-master": {
    minimumAmount: 70000,
    flat: true,
    courses: [
      { id: "design-principles", name: "Design Principles", price: 9000 },
      { id: "figma", name: "Figma Mastery", price: 12000 },
      { id: "adobe", name: "Adobe Suite", price: 15000 },
      { id: "product-design", name: "Product Design", price: 18000 },
      { id: "design-systems", name: "Design Systems", price: 13500 },
      { id: "portfolio-projects", name: "Portfolio Projects", price: 10500 },
    ],
    learningModes: LEARNING_MODES,
    benefits: [
      {
        id: "job-placement",
        name: "Job Placement Support",
        price: 15000,
        description: "Get help finding your first job",
      },
      {
        id: "internship",
        name: "Internship Access",
        price: 12000,
        description: "Access to partner internships",
      },
      {
        id: "mentor-network",
        name: "Mentor Network Access",
        price: 18000,
        description: "Connect with industry mentors",
      },
      {
        id: "tech-certificate",
        name: "Tech Faculty Certificate",
        price: 0,
        description: "Official completion certificate",
      },
    ],
  },
  "digital-marketing-pro": {
    minimumAmount: 60000,
    flat: true,
    courses: [
      { id: "social-media", name: "Social Media Strategy", price: 10500 },
      { id: "content-marketing", name: "Content Marketing", price: 12000 },
      { id: "seo-sem", name: "SEO/SEM", price: 15000 },
      { id: "video-editing", name: "Video Editing", price: 13500 },
      { id: "photo-editing", name: "Photo Editing", price: 9000 },
      { id: "analytics", name: "Analytics & Growth", price: 12000 },
    ],
    learningModes: LEARNING_MODES,
    benefits: [
      {
        id: "job-placement",
        name: "Job Placement Support",
        price: 15000,
        description: "Get help finding your first job",
      },
      {
        id: "internship",
        name: "Internship Access",
        price: 12000,
        description: "Access to partner internships",
      },
      {
        id: "mentor-network",
        name: "Mentor Network Access",
        price: 18000,
        description: "Connect with industry mentors",
      },
      {
        id: "tech-certificate",
        name: "Tech Faculty Certificate",
        price: 0,
        description: "Official completion certificate",
      },
    ],
  },
  // Bill, 2 Dec 2026: AI Data Training, NGN 50,000 for 4 weeks online; Learn & Pay 50% applies.
  "ai-data-training": {
    minimumAmount: 50000,
    flat: true,
    courses: [
      { id: "ai-data-foundations", name: "How AI Learns from People", price: 12500 },
      { id: "ai-data-transcription", name: "Transcription & Translation in Nigerian Languages", price: 12500 },
      { id: "ai-data-rlhf", name: "Chatbot Rating (RLHF) & Red-Teaming", price: 12500 },
      { id: "ai-data-labelling", name: "Labelling Tools, Quality & Capstone", price: 12500 },
    ],
    learningModes: LEARNING_MODES,
    benefits: [
      {
        id: "tech-certificate",
        name: "Tech Faculty Certificate",
        price: 0,
        description: "Certificate on passing the final test",
      },
    ],
  },
  "custom-builder": {
    minimumAmount: 50000,
    courses: [],
    learningModes: LEARNING_MODES,
    benefits: [
      {
        id: "job-placement",
        name: "Job Placement Support",
        price: 15000,
        description: "Get help finding your first job",
      },
      {
        id: "internship",
        name: "Internship Access",
        price: 12000,
        description: "Access to partner internships",
      },
      {
        id: "mentor-network",
        name: "Mentor Network Access",
        price: 18000,
        description: "Connect with industry mentors",
      },
      {
        id: "certification-prep",
        name: "Industry Certification Prep",
        price: 22500,
        description: "Prepare for industry certifications",
      },
    ],
  },
};

export type PricedSelection =
  | {
      ok: true;
      courses: Course[];
      benefits: Benefit[];
      learningMode: LearningMode | null;
      total: number;
    }
  | { ok: false; error: string };

/**
 * Prices a selection from its ids alone. Flat plans always include all of
 * their courses at the plan fee. Custom plans may pick from every course;
 * other plans only from their own. Unknown ids are rejected rather
 * than ignored, so a tampered request can't slip through at a lower price.
 */
export function priceSelection(
  planId: string,
  courseIds: string[],
  benefitIds: string[],
  learningModeId: string | null,
): PricedSelection {
  const plan = PLAN_PRICING[planId];
  if (!plan) return { ok: false, error: "Unknown plan" };
  const coursePool = planId === "custom-builder" ? ALL_COURSES : plan.courses;

  const courses: Course[] = [];
  for (const id of new Set(courseIds)) {
    const course = coursePool.find((c) => c.id === id);
    if (!course) return { ok: false, error: `Unknown course: ${id}` };
    courses.push(course);
  }
  if (plan.flat) courses.splice(0, courses.length, ...plan.courses);
  const benefits: Benefit[] = [];
  for (const id of new Set(benefitIds)) {
    const benefit = plan.benefits.find((b) => b.id === id);
    if (!benefit) return { ok: false, error: `Unknown benefit: ${id}` };
    benefits.push(benefit);
  }
  let learningMode: LearningMode | null = null;
  if (learningModeId) {
    learningMode =
      plan.learningModes.find((m) => m.id === learningModeId) ?? null;
    if (!learningMode)
      return { ok: false, error: `Unknown learning mode: ${learningModeId}` };
  }

  const total =
    (plan.flat ? plan.minimumAmount : courses.reduce((sum, c) => sum + c.price, 0)) +
    benefits.reduce((sum, b) => sum + b.price, 0) +
    (learningMode?.price ?? 0);
  if (total < plan.minimumAmount)
    return { ok: false, error: "Selection is below the plan minimum" };
  return { ok: true, courses, benefits, learningMode, total };
}

// Alumni referrals. A new student who pays with a graduate's referral code
// saves REFERRAL_DISCOUNT_PERCENT of their plan total; once that payment is
// confirmed the graduate earns REFERRER_REWARD_PERCENT of what the student
// paid, for an admin to pay out from /admin/referrals. Change either number
// here: create-checkout charges from it and the pricing page shows it.
export const REFERRAL_DISCOUNT_PERCENT = 10;
export const REFERRER_REWARD_PERCENT = 10;

// Field reps (/admin/reps) earn this share of what their recruits actually
// pay, instalments included. The student gets no discount for a rep's code.
// public.field_rep_summary() applies the same 10%; change both together.
export const FIELD_REP_COMMISSION_PERCENT = 10;

/** The fixed promo codes and the share of the total each one takes off. */
export const PROMO_CODES: Record<string, number> = {
  TECHUP50: 50,
  TECHUP25: 25,
};

// Paying in instalments. The student pays depositPercent of their plan total
// at checkout, which starts the plan, and the rest within balanceDueDays from
// their dashboard (or by bank transfer, marked on /admin/students). A missed
// balance is flagged as overdue there; access is not cut off. Set enabled to
// false to stop offering it at checkout.
export const INSTALMENTS = {
  enabled: true,
  depositPercent: 50,
  balanceDueDays: 30,
  /** Plans totalling less than this (after any discount) are paid in full. */
  minimumTotal: 50000,
};

/** The deposit and balance for a total in naira, or null when it can't be split. */
export function instalmentSplit(total: number): { deposit: number; balance: number } | null {
  if (!INSTALMENTS.enabled || total < INSTALMENTS.minimumTotal) return null;
  const deposit = Math.round(total * INSTALMENTS.depositPercent / 100);
  return { deposit, balance: total - deposit };
}
