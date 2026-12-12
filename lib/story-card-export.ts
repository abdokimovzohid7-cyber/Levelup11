"use client";

import { TELEGRAM_BOT_USERNAME } from "@/lib/viral-sharing";

export interface StoryCardStat {
  label: string;
  value: string;
}

export interface StoryCardOptions {
  theme: "passport" | "trainer" | "rank";
  kicker: string;
  headline: string;
  subheadline: string;
  studentName: string;
  initials: string;
  badgeText: string;
  stats: StoryCardStat[];
  footerNote: string;
  qrSeed: string;
  fileName: string;
}

function buildQrGrid(seed: string): boolean[][] {
  const size = 11;
  const grid: boolean[][] = Array.from({ length: size }, () =>
    Array(size).fill(false),
  );
  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        grid[r0 + r][c0 + c] =
          r === 0 || r === 2 || c === 0 || c === 2 || (r === 1 && c === 1);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 3);
  drawFinder(size - 3, 0);

  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  }
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inCorner =
        (r < 3 && c < 3) ||
        (r < 3 && c >= size - 3) ||
        (r >= size - 3 && c < 3);
      if (inCorner) continue;
      h = Math.imul(h ^ (r * 37 + c * 19), 2654435761);
      grid[r][c] = ((h >>> 11) & 1) === 1;
    }
  }
  return grid;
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

  const qrGrid = buildQrGrid(options.qrSeed);
  const cell = 14;
  const qrSize = qrGrid.length * cell;
  const qrX = 136;
  const qrY = ctaY + (240 - qrSize) / 2;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.roundRect(qrX - 14, qrY - 14, qrSize + 28, qrSize + 28, 18);
  ctx.fill();

  ctx.fillStyle = "#061326";
  qrGrid.forEach((row, r) => {
    row.forEach((on, c) => {
      if (on) ctx.fillRect(qrX + c * cell, qrY + r * cell, cell - 1, cell - 1);
    });
  });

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
  ctx.fillText("10% çegirma + 25 000 söm referal bonusi", 346, ctaY + 214);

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
