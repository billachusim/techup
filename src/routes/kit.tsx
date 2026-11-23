import { createFileRoute, redirect } from "@tanstack/react-router";

// Short pay link for WhatsApp and email: /kit opens the SIWES Success Kit
// straight on its pay form (Bill, 23 Nov 2026: send the pay link directly).
export const Route = createFileRoute("/kit")({
  beforeLoad: () => {
    throw redirect({ href: "/siwes-success-kit#pay", statusCode: 302 });
  },
});
