import { createFileRoute } from "@tanstack/react-router";
import AiDataServices from "@/pages/AiDataServices";
import { pageHead } from "@/lib/seo";
import { AI_DATA_PATH } from "@/data/aiDataServices";

export const Route = createFileRoute("/ai-data-services")({
  head: () =>
    pageHead({
      title: "AI Data Services",
      description:
        "Vetted Nigerian AI data teams: Igbo, Yoruba, Hausa and Pidgin transcription, speech data, RLHF chatbot rating, labelling and ground-truth data. Request a pilot.",
      path: AI_DATA_PATH,
    }),
  component: AiDataServices,
});
