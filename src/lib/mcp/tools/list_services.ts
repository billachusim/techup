import { defineTool } from "@lovable.dev/mcp-js";
import { AI_DATA_PITCH, AI_DATA_QUALITY, AI_DATA_SERVICES } from "../../../data/aiDataServices";

const services = [
  { slug: "business-partnerships", title: "Business Partnerships", description: "Corporate training, AI workshops, and business digitization programs for organizations.", url: "https://techfaculty.ng/business-partnerships" },
  { slug: "school-collaborations", title: "School Collaborations", description: "University bootcamps, curriculum integration, and student certification programs.", url: "https://techfaculty.ng/school-collaborations" },
  { slug: "events", title: "Events", description: "Community tech workshops, hackathons, speaker sessions, and networking events.", url: "https://techfaculty.ng/events" },
  {
    slug: "ai-data-services",
    title: "Tech Faculty AI Data Services",
    description: `${AI_DATA_PITCH} Finished, checked data and managed teams for AI labs, data vendors and Nigerian banks, telcos and startups. Request a pilot on the page (no online payment).`,
    url: "https://techfaculty.ng/ai-data-services",
    offerings: AI_DATA_SERVICES,
    quality: AI_DATA_QUALITY.map((q) => q.text),
  },
  { slug: "siwes", title: "SIWES / Industrial Training", description: "IT placements for university students — Learn & Pay or Tutor & Earn tracks.", url: "https://techfaculty.ng/siwes" },
];

export default defineTool({
  name: "list_services",
  title: "List services",
  description: "List Tech Faculty service areas beyond courses: business partnerships, school collaborations, events, AI Data Services (Nigerian-language data, RLHF, labelling) and SIWES. For the 107 pay-per-task business services use list_business_services.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: () => ({
    content: [{ type: "text", text: JSON.stringify(services, null, 2) }],
    structuredContent: { services },
  }),
});
