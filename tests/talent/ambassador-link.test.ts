import { expect, it } from "vitest";
import { playLink } from "@/components/talent/AmbassadorCard";

it("builds the Dear Claire Play link with the ambassador referrer", () => {
  expect(playLink("TFAB12CD34")).toBe(
    "https://play.google.com/store/apps/details?id=com.mobymagic.clairediary&referrer=utm_source%3Dambassador%26utm_content%3DTFAB12CD34",
  );
});
