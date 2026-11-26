/**
 * Shareable square cards (1080x1080) for WhatsApp status, Instagram, Facebook and X.
 * Opens the phone's share sheet with the image, or downloads it on desktop. Browser only.
 */
export type ShareCard = {
  /** Small line at the top, e.g. "Tech Faculty Talent". */
  kicker: string;
  /** The big thing: "#3", "₦45,000", an emoji badge. */
  big: string;
  /** Under the big line, e.g. "Olisa" or "10 tasks done". */
  title: string;
  /** One more detail line. */
  subtitle?: string;
  /** Caption that goes with the image when shared. */
  caption: string;
  fileName?: string;
};

const SITE = "techfaculty.ng/talent";

function fitText(
  g: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  startPx: number,
  weight: number,
) {
  let px = startPx;
  do {
    g.font = `${weight} ${px}px system-ui, -apple-system, Segoe UI, sans-serif`;
    if (g.measureText(text).width <= maxWidth) break;
    px -= 6;
  } while (px > 24);
}

export async function drawShareCard(card: ShareCard): Promise<Blob | null> {
  const size = 1080;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const g = c.getContext("2d");
  if (!g) return null;
  const grad = g.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, "#00ffa3");
  grad.addColorStop(1, "#00d4e6");
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  g.fillStyle = "#ffffff";
  g.beginPath();
  if (typeof g.roundRect === "function")
    g.roundRect(80, 80, size - 160, size - 160, 48);
  else g.rect(80, 80, size - 160, size - 160);
  g.fill();

  const inner = size - 260;
  g.textAlign = "center";
  g.fillStyle = "#007a55";
  fitText(g, card.kicker.toUpperCase(), inner, 40, 700);
  g.fillText(card.kicker.toUpperCase(), size / 2, 220);

  g.fillStyle = "#0b1f17";
  fitText(g, card.big, inner, 220, 800);
  g.fillText(card.big, size / 2, 500);

  fitText(g, card.title, inner, 72, 700);
  g.fillText(card.title, size / 2, 630);

  if (card.subtitle) {
    g.fillStyle = "#3b4a44";
    fitText(g, card.subtitle, inner, 44, 500);
    g.fillText(card.subtitle, size / 2, 710);
  }

  g.fillStyle = "#0b1f17";
  g.font = "600 40px system-ui, sans-serif";
  g.fillText("Learn. Earn. Get paid for real tasks.", size / 2, 840);
  g.fillStyle = "#007a55";
  g.fillText(SITE, size / 2, 900);

  return new Promise((r) => c.toBlob(r, "image/png"));
}

export async function shareCard(card: ShareCard): Promise<boolean> {
  const blob = await drawShareCard(card);
  if (!blob) return false;
  const file = new File([blob], card.fileName ?? "tech-faculty.png", {
    type: "image/png",
  });
  const text = `${card.caption}\n\nhttps://${SITE}`;
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], text });
      return true;
    } catch {
      /* cancelled: fall back to download */
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    /* clipboard blocked */
  }
  return true;
}

/** Rank card (kept for the leaderboard). */
export function shareRankImage(o: {
  firstName: string;
  rank: number;
  tasks: number;
  step: string;
}) {
  return shareCard({
    kicker: "Tech Faculty Talent Leaderboard",
    big: `#${o.rank}`,
    title: o.firstName,
    subtitle: `${o.tasks} task${o.tasks === 1 ? "" : "s"} done · ${o.step}`,
    caption: `I'm #${o.rank} on the Tech Faculty Talent Leaderboard. I get paid for real tasks. Join me:`,
    fileName: "tech-faculty-rank.png",
  });
}

/** Remembers which share-worthy moments a viewer has already been nudged about (per browser). */
export const seenKey = (id: string) => `tf-share-seen:${id}`;
export function isNewMoment(id: string): boolean {
  try {
    return !localStorage.getItem(seenKey(id));
  } catch {
    return false;
  }
}
export function markMomentSeen(id: string) {
  try {
    localStorage.setItem(seenKey(id), "1");
  } catch {
    /* storage blocked */
  }
}
