import { Resvg } from "@cf-wasm/resvg";
import fontData from "@/assets/og/brand-bold.ttf?inline";
// Logo cut out of its white square with a thin white halo, so it sits on the dark tile.
import logoData from "@/assets/og/logo-on-dark.png?inline";
import styles from "../styles.css?raw";
import { renderOgSvg, type OgPalette } from "./og-svg";
import type { OgInput } from "./og-image";
import { encode as encodeJpeg } from "./vendor/jpeg-encoder.js";

const palette = Object.fromEntries(
  ["background", "grid", "accent", "foreground", "muted", "surface"].map((role) => {
    const value = styles.match(new RegExp(`--og-${role}:\\s*([^;]+);`))?.[1]?.trim();
    if (!value) throw new Error(`Missing OG design token: ${role}`);
    return [role, value];
  }),
) as unknown as OgPalette;

export async function renderOgImage(input: OgInput) {
  const svg = renderOgSvg(input, palette, logoData);
  if (input.format === "svg") return { body: svg, contentType: "image/svg+xml; charset=utf-8" };
  const base64 = fontData.split(",")[1];
  if (!base64) throw new Error("Missing bundled OG font");
  const font = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  const renderer = await Resvg.async(svg, { font: { fontBuffers: [font], loadSystemFonts: false, defaultFontFamily: "Work Sans" } });
  try {
    const rendered = renderer.render();
    try {
      if (input.format === "jpg") {
        // Opaque RGB JPEG (WhatsApp-friendly): flatten any transparency onto white.
        const rgba = new Uint8Array(rendered.pixels);
        for (let i = 0; i < rgba.length; i += 4) {
          const a = rgba[i + 3] / 255;
          if (a < 1) {
            rgba[i] = Math.round(rgba[i] * a + 255 * (1 - a));
            rgba[i + 1] = Math.round(rgba[i + 1] * a + 255 * (1 - a));
            rgba[i + 2] = Math.round(rgba[i + 2] * a + 255 * (1 - a));
            rgba[i + 3] = 255;
          }
        }
        const jpg = encodeJpeg({ data: rgba, width: rendered.width, height: rendered.height }, 86).data as Uint8Array;
        return { body: new Uint8Array(jpg).buffer, contentType: "image/jpeg" };
      }
      return { body: new Uint8Array(rendered.asPng()).buffer, contentType: "image/png" };
    } finally { rendered.free(); }
  } finally { renderer.free(); }
}