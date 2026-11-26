/** Draws a square "my rank" card for WhatsApp status and shares or downloads it. Browser only. */
export async function shareRankImage(opts: { firstName: string; rank: number; tasks: number; step: string }) {
  const size = 1080;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const g = c.getContext("2d");
  if (!g) return false;
  const grad = g.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, "#00ffa3");
  grad.addColorStop(1, "#00d4e6");
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  g.fillStyle = "#ffffff";
  g.beginPath();
  if (typeof g.roundRect === "function") g.roundRect(80, 80, size - 160, size - 160, 48);
  else g.rect(80, 80, size - 160, size - 160);
  g.fill();
  g.fillStyle = "#0b1f17";
  g.textAlign = "center";
  g.font = "600 44px system-ui, sans-serif";
  g.fillText("Tech Faculty Talent Leaderboard", size / 2, 220);
  g.font = "800 260px system-ui, sans-serif";
  g.fillText(`#${opts.rank}`, size / 2, 520);
  g.font = "700 72px system-ui, sans-serif";
  g.fillText(opts.firstName, size / 2, 640);
  g.font = "500 44px system-ui, sans-serif";
  g.fillStyle = "#3b4a44";
  g.fillText(`${opts.tasks} task${opts.tasks === 1 ? "" : "s"} done · ${opts.step}`, size / 2, 720);
  g.font = "600 40px system-ui, sans-serif";
  g.fillStyle = "#0b1f17";
  g.fillText("I get paid for real tasks. Join me:", size / 2, 840);
  g.fillStyle = "#007a55";
  g.fillText("techfaculty.ng/talent/leaderboard", size / 2, 900);

  const blob: Blob | null = await new Promise((r) => c.toBlob(r, "image/png"));
  if (!blob) return false;
  const file = new File([blob], "tech-faculty-rank.png", { type: "image/png" });
  const text = `I'm #${opts.rank} on the Tech Faculty Talent Leaderboard. Join me: https://techfaculty.ng/talent/leaderboard`;
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], text });
      return true;
    } catch {
      /* cancelled: fall through to download */
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  return true;
}
