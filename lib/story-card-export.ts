"use client";

import { TELEGRAM_BOT_USERNAME } from "@/lib/viral-sharing";
import QRCode from "qrcode";

export interface StoryCardStat {
  label: string;
  value: string;
}

export interface StoryCardOptions {
  theme: "passport" | "trainer" | "rank" | "female";
  kicker: string;
  headline: string;
  subheadline: string;
  studentName: string;
  initials: string;
  badgeText: string;
  stats: StoryCardStat[];
  footerNote: string;
  qrSeed: string;
  qrUrl?: string;
  characterImageUrl?: string;
  avatarImageUrl?: string;
  fileName: string;
}


function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

export async function exportStoryCard9x16(
  options: StoryCardOptions,
): Promise<{ shared: boolean }> {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return { shared: false };

  const palette =
    options.theme === "trainer"
      ? {
          bg0: "#071124",
          bg1: "#11224a",
          bg2: "#0a1733",
          accent: "#38bdf8",
          secondary: "#f59e0b",
          glow: "rgba(56, 189, 248, 0.34)",
        }
      : options.theme === "rank"
        ? {
            bg0: "#0c1026",
            bg1: "#1f1847",
            bg2: "#091529",
            accent: "#fbbf24",
            secondary: "#38bdf8",
            glow: "rgba(251, 191, 36, 0.28)",
          }
        : {
            bg0: "#061326",
            bg1: "#0d284a",
            bg2: "#07182d",
            accent: "#22d3ee",
            secondary: "#a855f7",
            glow: "rgba(34, 211, 238, 0.3)",
          };

  // Vertical deep anime night-sky gradient
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, palette.bg0);
  bg.addColorStop(0.5, palette.bg1);
  bg.addColorStop(1, palette.bg2);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Ambient aura glows
  const topGlow = ctx.createRadialGradient(W * 0.5, 420, 40, W * 0.5, 420, 620);
  topGlow.addColorStop(0, palette.glow);
  topGlow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, W, H);

  const bottomGlow = ctx.createRadialGradient(W * 0.8, 1520, 30, W * 0.8, 1520, 520);
  bottomGlow.addColorStop(0, `${palette.secondary}33`);
  bottomGlow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = bottomGlow;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative stars
  let starSeed = 918273;
  for (let i = 0; i < 48; i++) {
    starSeed = Math.imul(starSeed ^ (i + 17), 1597334677);
    const sx = ((starSeed >>> 0) % (W - 80)) + 40;
    starSeed = Math.imul(starSeed ^ (i + 31), 2654435761);
    const sy = ((starSeed >>> 0) % (H - 80)) + 40;
    const sr = (i % 3) + 1.5;
    ctx.fillStyle = i % 4 === 0 ? "rgba(253, 224, 71, 0.7)" : "rgba(186, 230, 253, 0.5)";
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Outer neon glass frame
  const frameGrad = ctx.createLinearGradient(0, 0, W, H);
  frameGrad.addColorStop(0, palette.accent);
  frameGrad.addColorStop(0.5, palette.secondary);
  frameGrad.addColorStop(1, palette.accent);
  ctx.strokeStyle = frameGrad;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(42, 42, W - 84, H - 84, 54);
  ctx.stroke();

  if (options.theme === "passport") {
    // Redesigned personal passport story: cinematic 3D-inspired glass panels,
    // student portrait, live stats and personal referral QR.
    ctx.textAlign = "center";
    ctx.fillStyle = "#7dd3fc";
    ctx.font = "800 30px Manrope, sans-serif";
    ctx.fillText("LEVEL ACADEMY · SHAXSIY PASPORT", W / 2, 125);

    ctx.fillStyle = "rgba(9, 31, 65, 0.92)";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(70, 175, 940, 1420, 52);
    ctx.fill();
    ctx.stroke();

    const glow = ctx.createRadialGradient(500, 560, 40, 500, 560, 470);
    glow.addColorStop(0, "rgba(34, 211, 238, 0.25)");
    glow.addColorStop(1, "rgba(34, 211, 238, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(70, 175, 940, 1420);

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 76px Manrope, sans-serif";
    ctx.fillText("LEVEL", W / 2, 290);
    ctx.fillStyle = "#fb7185";
    ctx.font = "900 34px Manrope, sans-serif";
    ctx.fillText("ACADEMY", W / 2, 340);

    // Student avatar / initials medallion
    const avatarX = 540;
    const avatarY = 565;
    const avatarR = 142;
    const avatarRing = ctx.createLinearGradient(avatarX - avatarR, avatarY - avatarR, avatarX + avatarR, avatarY + avatarR);
    avatarRing.addColorStop(0, "#22d3ee");
    avatarRing.addColorStop(1, "#a855f7");
    ctx.beginPath();
    ctx.arc(avatarX, avatarY, avatarR + 14, 0, Math.PI * 2);
    ctx.fillStyle = avatarRing;
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(avatarX, avatarY, avatarR, 0, Math.PI * 2);
    ctx.clip();
    if (options.avatarImageUrl) {
      const avatar = new Image();
      avatar.crossOrigin = "anonymous";
      avatar.src = options.avatarImageUrl;
      await new Promise<void>((resolve) => {
        avatar.onload = () => resolve();
        avatar.onerror = () => resolve();
      });
      if (avatar.complete && avatar.naturalWidth) {
        ctx.drawImage(avatar, avatarX - avatarR, avatarY - avatarR, avatarR * 2, avatarR * 2);
      } else {
        ctx.fillStyle = "#102b51";
        ctx.fillRect(avatarX - avatarR, avatarY - avatarR, avatarR * 2, avatarR * 2);
      }
    } else {
      ctx.fillStyle = "#102b51";
      ctx.fillRect(avatarX - avatarR, avatarY - avatarR, avatarR * 2, avatarR * 2);
    }
    ctx.restore();
    if (!options.avatarImageUrl) {
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 104px Manrope, sans-serif";
      ctx.fillText(options.initials.slice(0, 2).toUpperCase(), avatarX, avatarY + 34);
    }

    ctx.fillStyle = "#22d3ee";
    ctx.font = "900 34px Manrope, sans-serif";
    ctx.fillText(options.badgeText, W / 2, 790);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 58px Manrope, sans-serif";
    ctx.fillText(options.studentName.slice(0, 25), W / 2, 885);
    ctx.fillStyle = "#fde68a";
    ctx.font = "800 42px Manrope, sans-serif";
    ctx.fillText(options.headline.slice(0, 36), W / 2, 955);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "600 26px Manrope, sans-serif";
    ctx.fillText(options.subheadline.slice(0, 58), W / 2, 1010);

    const stats = options.stats.slice(0, 4);
    stats.forEach((st, idx) => {
      const x = 125 + (idx % 2) * 430;
      const y = 1080 + Math.floor(idx / 2) * 155;
      ctx.fillStyle = "rgba(11, 43, 77, 0.96)";
      ctx.strokeStyle = idx % 2 ? "#a855f7" : "#22d3ee";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(x, y, 400, 125, 28);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = "left";
      ctx.fillStyle = "#7dd3fc";
      ctx.font = "800 24px Manrope, sans-serif";
      ctx.fillText(st.label.toUpperCase().slice(0, 18), x + 28, y + 43);
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 42px Manrope, sans-serif";
      ctx.fillText(st.value.slice(0, 18), x + 28, y + 92);
    });

    const qrTargetUrl = options.qrUrl || `https://t.me/${TELEGRAM_BOT_USERNAME}`;
    const qrDataUrl = await QRCode.toDataURL(qrTargetUrl, {
      errorCorrectionLevel: "H",
      margin: 2,
      width: 360,
      color: { dark: "#061326", light: "#FFFFFF" },
    });
    const qrImage = new Image();
    qrImage.src = qrDataUrl;
    await new Promise<void>((resolve, reject) => {
      qrImage.onload = () => resolve();
      qrImage.onerror = () => reject(new Error("Passport QR image failed to load"));
    });
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(440, 1415, 200, 200, 24);
    ctx.fill();
    ctx.drawImage(qrImage, 455, 1430, 170, 170);
    ctx.textAlign = "center";
    ctx.fillStyle = "#7dd3fc";
    ctx.font = "800 24px Manrope, sans-serif";
    ctx.fillText("SHAXSIY REFERAL QR", 540, 1655);
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 25px Manrope, sans-serif";
    ctx.fillText("Do‘stingizni taklif qiling · 3% chegirma", W / 2, 1720);

    const passportDataUrl = canvas.toDataURL("image/png");
    const passportAnchor = document.createElement("a");
    passportAnchor.href = passportDataUrl;
    passportAnchor.download = options.fileName;
    passportAnchor.click();
    return { shared: false };
  }

  if (options.theme === "female") {
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 68px Manrope, sans-serif";
    ctx.fillText("LEVEL", W / 2 - 70, 150);
    ctx.fillStyle = "#f43f5e";
    ctx.font = "900 28px Manrope, sans-serif";
    ctx.fillText("ACADEMY", W / 2 + 10, 194);

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 62px Manrope, sans-serif";
    ctx.fillText("Men LEVEL Academy’da", W / 2, 285);
    ctx.fillStyle = "#22d3ee";
    ctx.font = "900 74px Manrope, sans-serif";
    ctx.fillText("o‘qiyman!", W / 2, 365);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "700 34px Manrope, sans-serif";
    ctx.fillText(options.studentName.slice(0, 26), W / 2, 425);

    if (options.characterImageUrl) {
      const character = new Image();
      character.src = options.characterImageUrl;
      await new Promise<void>((resolve, reject) => {
        character.onload = () => resolve();
        character.onerror = () => reject(new Error("Female character image failed to load"));
      });
      ctx.drawImage(character, 12, 440, 500, 730);
    }

    const card = (x: number, y: number, w: number, h: number, title: string, body: string, color: string) => {
      ctx.fillStyle = "rgba(8, 29, 62, 0.88)";
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 30);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = color;
      ctx.font = "900 36px Manrope, sans-serif";
      ctx.fillText(title, x + w / 2, y + 62);
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 28px Manrope, sans-serif";
      const lines = wrapTextLines(ctx, body, w - 46, 3);
      lines.forEach((line, index) => ctx.fillText(line, x + w / 2, y + 112 + index * 40));
    };

    card(520, 500, 500, 330, "LEVEL Academy", "Onlayn kurslar · Amaliy darslar · Sertifikat · Doimiy qo‘llab-quvvatlash", "#38bdf8");

    const qrTargetUrl = options.qrUrl || `https://t.me/${TELEGRAM_BOT_USERNAME}`;
    const qrDataUrl = await QRCode.toDataURL(qrTargetUrl, {
      errorCorrectionLevel: "H",
      margin: 2,
      width: 420,
      color: { dark: "#061326", light: "#FFFFFF" },
    });
    const qrImage = new Image();
    qrImage.src = qrDataUrl;
    await new Promise<void>((resolve, reject) => {
      qrImage.onload = () => resolve();
      qrImage.onerror = () => reject(new Error("Story QR image failed to load"));
    });
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(635, 900, 270, 270, 28);
    ctx.fill();
    ctx.drawImage(qrImage, 655, 920, 230, 230);
    ctx.fillStyle = "#7dd3fc";
    ctx.font = "800 30px Manrope, sans-serif";
    ctx.fillText("Shaxsiy referal QR", 770, 1220);

    card(70, 1290, 450, 260, "300 ta konfet", "Do‘st taklif qilganingizda sizga!", "#c084fc");
    card(560, 1290, 450, 260, "3% chegirma", "Do‘stingizga birinchi kurs xaridida!", "#22d3ee");

    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 32px Manrope, sans-serif";
    ctx.fillText("QR kodni skanerlang va LEVEL Academy’ga qo‘shiling!", W / 2, 1650);

    const blob: Blob | null = await new Promise((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/png"),
    );
    if (blob) {
      try {
        const file = new File([blob], options.fileName, { type: "image/png" });
        if (typeof navigator !== "undefined" && typeof navigator.canShare === "function" &&
          navigator.canShare({ files: [file] }) && typeof navigator.share === "function") {
          await navigator.share({ files: [file], title: options.headline, text: options.headline });
          return { shared: true };
        }
      } catch {
        // Fall back to download.
      }
    }
    const femaleDataUrl = canvas.toDataURL("image/png");
    const femaleAnchor = document.createElement("a");
    femaleAnchor.href = femaleDataUrl;
    femaleAnchor.download = options.fileName;
    femaleAnchor.click();
    return { shared: false };
  }

  // Brand top header
  ctx.textAlign = "center";
  ctx.fillStyle = "#7dd3fc";
  ctx.font = "800 32px Manrope, sans-serif";
  ctx.fillText("LEVEL ACADEMY · 9:16 STORY", W / 2, 146);

  // Kicker ribbon
  ctx.fillStyle = "rgba(15, 36, 66, 0.82)";
  ctx.strokeStyle = `${palette.accent}88`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(W / 2 - 280, 188, 560, 68, 34);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#fde68a";
  ctx.font = "800 26px Manrope, sans-serif";
  ctx.fillText(options.kicker.toUpperCase().slice(0, 34), W / 2, 232);

  // Central avatar emblem circle
  const cx = W / 2;
  const cy = 470;
  const radius = 132;
  const ringGrad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
  ringGrad.addColorStop(0, palette.accent);
  ringGrad.addColorStop(1, palette.secondary);
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 16, 0, Math.PI * 2);
  ctx.fillStyle = ringGrad;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = "#0b2442";
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 96px Manrope, sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillText(options.initials.slice(0, 2).toUpperCase(), cx, cy + 6);
  ctx.textBaseline = "alphabetic";

  // Badge pill under avatar
  ctx.fillStyle = palette.accent;
  ctx.beginPath();
  ctx.roundRect(W / 2 - 190, 646, 380, 62, 31);
  ctx.fill();
  ctx.fillStyle = "#051426";
  ctx.font = "900 28px Manrope, sans-serif";
  ctx.fillText(options.badgeText.slice(0, 24), W / 2, 687);

  // Student Name
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 54px Manrope, sans-serif";
  ctx.fillText(options.studentName.slice(0, 24), W / 2, 790);

  // Big Headline (multi-line safe)
  ctx.fillStyle = "#fde68a";
  ctx.font = "900 64px Manrope, sans-serif";
  const headLines = wrapTextLines(ctx, options.headline, W - 160, 2);
  headLines.forEach((line, idx) => {
    ctx.fillText(line, W / 2, 892 + idx * 78);
  });

  // Subheadline
  ctx.fillStyle = "#cbd5e1";
  ctx.font = "600 32px Manrope, sans-serif";
  const subYStart = 892 + headLines.length * 78 + 20;
  const subLines = wrapTextLines(ctx, options.subheadline, W - 180, 2);
  subLines.forEach((line, idx) => {
    ctx.fillText(line, W / 2, subYStart + idx * 46);
  });

  // 2x2 Stats grid
  const stats = options.stats.slice(0, 4);
  const gridTop = 1130;
  const cardW = 434;
  const cardH = 166;
  const gap = 32;
  const startX = (W - (cardW * 2 + gap)) / 2;

  stats.forEach((st, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = startX + col * (cardW + gap);
    const y = gridTop + row * (cardH + gap);

    ctx.fillStyle = "rgba(11, 29, 54, 0.86)";
    ctx.strokeStyle = "rgba(125, 211, 252, 0.34)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x, y, cardW, cardH, 28);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#94a3b8";
    ctx.font = "700 24px Manrope, sans-serif";
    ctx.fillText(st.label.toUpperCase().slice(0, 18), x + 32, y + 58);

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 44px Manrope, sans-serif";
    ctx.fillText(st.value.slice(0, 16), x + 32, y + 124);
  });

  // Bottom CTA + QR Card
  const ctaY = 1545;
  ctx.fillStyle = "rgba(9, 25, 48, 0.92)";
  ctx.strokeStyle = `${palette.accent}66`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(90, ctaY, W - 180, 240, 34);
  ctx.fill();
  ctx.stroke();

  const qrTargetUrl = options.qrUrl || `https://t.me/${TELEGRAM_BOT_USERNAME}`;
  const qrDataUrl = await QRCode.toDataURL(qrTargetUrl, {
    errorCorrectionLevel: "H",
    margin: 2,
    width: 360,
    color: { dark: "#061326", light: "#FFFFFF" },
  });
  const qrImage = new Image();
  qrImage.src = qrDataUrl;
  await new Promise<void>((resolve, reject) => {
    qrImage.onload = () => resolve();
    qrImage.onerror = () => reject(new Error("Story QR image failed to load"));
  });
  const qrX = 122;
  const qrY = ctaY + 45;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.roundRect(qrX - 14, qrY - 14, 172, 172, 18);
  ctx.fill();
  ctx.drawImage(qrImage, qrX, qrY, 144, 144);

  ctx.textAlign = "left";
  ctx.fillStyle = "#7dd3fc";
  ctx.font = "800 26px Manrope, sans-serif";
  ctx.fillText(`@${TELEGRAM_BOT_USERNAME}`, 346, ctaY + 76);

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 34px Manrope, sans-serif";
  const ctaLines = wrapTextLines(ctx, options.footerNote, 580, 2);
  ctaLines.forEach((line, idx) => {
    ctx.fillText(line, 346, ctaY + 128 + idx * 44);
  });

  ctx.fillStyle = "#94a3b8";
  ctx.font = "600 24px Manrope, sans-serif";
  ctx.fillText("3% chegirma · 25 000 so‘m referal bonusi", 346, ctaY + 214);

  // Try native file share on mobile (Instagram/Telegram Stories), else PNG download
  const blob: Blob | null = await new Promise((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/png"),
  );
  if (blob) {
    try {
      const file = new File([blob], options.fileName, { type: "image/png" });
      if (
        typeof navigator !== "undefined" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] }) &&
        typeof navigator.share === "function"
      ) {
        await navigator.share({
          files: [file],
          title: options.headline,
          text: `${options.headline} — @${TELEGRAM_BOT_USERNAME}`,
        });
        return { shared: true };
      }
    } catch {
      // Fallback to direct download below
    }
  }

  const dataUrl = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = options.fileName;
  a.click();
  return { shared: false };
}
