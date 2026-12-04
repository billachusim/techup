// Tech Faculty AI Data (founder-approved 2 Dec 2026). One source for the
// /ai-data-services page, llms.txt and the public MCP server, so the offer never drifts.
export const AI_DATA_PATH = "/ai-data-services";
export const AI_DATA_COURSE_PATH = "/departments/ai-data-training";
export const AI_DATA_PITCH =
  "Vetted Nigerian AI data teams, ready for pilots now, full scale by March 2027.";
/** Tag stored in business_briefs.skills_needed so staff can find pilot requests. */
export const AI_DATA_BRIEF_TAG = "ai_data";
export const AI_DATA_WHATSAPP_PREFIX = "AI Data pilot request: ";

export interface AiDataService {
  name: string;
  gets: string;
  pricing: string;
}

export const AI_DATA_SERVICES: AiDataService[] = [
  {
    name: "Local-language transcription and translation",
    gets: "Igbo, Yoruba, Hausa, Pidgin and Nigerian-English audio typed, timed and translated to your style guide.",
    pricing: "From $30 per audio hour",
  },
  {
    name: "Speech and text data collection",
    gets: "Recorded speakers, prompts and written samples from real Nigerians, with consent forms.",
    pricing: "Quoted per speaker-hour or per 1,000 items",
  },
  {
    name: "Chatbot rating (RLHF) and red-teaming",
    gets: "People who rank AI answers, write ideal answers and test for unsafe or wrong local content.",
    pricing: "From $8 per managed hour",
  },
  {
    name: "Text and image labelling",
    gets: "Sentiment, classification, entity tagging and bounding boxes in Label Studio or your own tool.",
    pricing: "Per item or per managed hour",
  },
  {
    name: "Local ground-truth data",
    gets: "Photos and checks of shops, prices, signs and addresses across our locations.",
    pricing: "Per verified item",
  },
];

export const AI_DATA_QUALITY: { title: string; text: string }[] = [
  {
    title: "Real identity",
    text: "Every AI data talent has a Faculty ID, a bank account in their own name and a Tech Faculty Work account. No VPNs, one account per person.",
  },
  { title: "Graded entry test", text: "A graded entry test for each skill, with a 90% pass mark." },
  {
    title: "Gold questions in every batch",
    text: "Known-answer gold questions sit in every batch. A talent who drops below 90% is paused.",
  },
  { title: "Senior re-checks", text: "A Pro or Expert talent re-checks at least 10% of every batch." },
  { title: "Only Contract talent on client data", text: "Only Contract talent and above touch paid client data." },
  {
    title: "Data protection",
    text: "An NDA for each talent, client data kept in the client's tool where possible, and nothing stored on personal phones.",
  },
];

export const AI_DATA_AUDIENCE = [
  "Data vendors who need African language coverage",
  "AI labs testing African languages",
  "Nigerian banks, telcos and startups building chatbots",
];
