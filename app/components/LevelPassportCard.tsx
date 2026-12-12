"use client";

import { useMemo, useRef, useState } from "react";
import {
  Award,
  BookOpen,
  Check,
  Download,
  Flame,
  Gamepad2,
  Send,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Zap,
} from "lucide-react";
import {
  AVATAR_FRAMES,
  AvatarFrameId,
  PROFILE_AURAS,
  ProfileAuraId,
  ProfileTitleId,
  getTitleLabel,
} from "@/lib/level-cosmetics";
import { exportStoryCard9x16 } from "@/lib/story-card-export";
import {
  buildTelegramBotRefUrl,
  buildTelegramShareUrl,
} from "@/lib/viral-sharing";

interface LevelPassportCardProps {
  studentName: string;
  memberId: string;
  initials: string;
  avatarUrl?: string;
  avatarGradient: string;
  level: number;
  levelTitle: string;
  xp: number;
  streakDays: number;
  unlockedCoursesCount: number;
  certificatesCount: number;
  winterBestScore: number;
  equippedFrame: AvatarFrameId;
  equippedAura: ProfileAuraId;
  equippedTitle: ProfileTitleId;
  referralCode?: string;
}

function buildSerialCode(seed: string): string {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const code = (hash >>> 0).toString(36).toUpperCase().padStart(6, "0").slice(0, 6);
  return `LVL-26-${code}`;
}

function buildQrMatrix(seed: string): boolean[][] {
  const size = 9;
  const grid: boolean[][] = Array.from({ length: size }, () =>
    Array(size).fill(false),
  );
  // Corner finder accents
  const markCorner = (r0: number, c0: number) => {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        grid[r0 + r][c0 + c] =
          r === 0 || r === 2 || c === 0 || c === 2 || (r === 1 && c === 1);
      }
    }
  };
  markCorner(0, 0);
  markCorner(0, size - 3);
  markCorner(size - 3, 0);

  let h = 1337;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 2654435761);
  }
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inCorner =
        (r < 3 && c < 3) || (r < 3 && c >= size - 3) || (r >= size - 3 && c < 3);
      if (inCorner) continue;
      h = Math.imul(h ^ (r * 31 + c * 17), 1597334677);
      grid[r][c] = ((h >>> 12) & 1) === 1;
    }
  }
  return grid;
}

export default function LevelPassportCard({
  studentName,
  memberId,
  initials,
  avatarUrl,
  avatarGradient,
  level,
  levelTitle,
  xp,
  streakDays,
  unlockedCoursesCount,
  certificatesCount,
  winterBestScore,
  equippedFrame,
  equippedAura,
  equippedTitle,
  referralCode,
}: LevelPassportCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [sharedOk, setSharedOk] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [exportingStory, setExportingStory] = useState(false);

  const serial = useMemo(
    () => buildSerialCode(`${memberId}:${studentName}`),
    [memberId, studentName],
  );
  const qrMatrix = useMemo(() => buildQrMatrix(serial), [serial]);
  const titleLabel = getTitleLabel(equippedTitle);
  const rarityLabel =
    level >= 7
      ? "AFSONAVIY · SSR"
      : level >= 4
        ? "ELIT · SR"
        : level >= 2
          ? "FAOL · R"
          : "YANGI · N";

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    const rx = ((0.5 - py) * 14).toFixed(2);
    const ry = ((px - 0.5) * 16).toFixed(2);
    el.style.setProperty("--holo-rx", `${rx}deg`);
    el.style.setProperty("--holo-ry", `${ry}deg`);
    el.style.setProperty("--holo-x", `${(px * 100).toFixed(1)}%`);
    el.style.setProperty("--holo-y", `${(py * 100).toFixed(1)}%`);
  };

  const handlePointerLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty("--holo-rx", "0deg");
    el.style.setProperty("--holo-ry", "0deg");
    el.style.setProperty("--holo-x", "50%");
    el.style.setProperty("--holo-y", "50%");
  };

  const handleDownloadPng = async () => {
    setDownloading(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 660;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const frameDef =
        AVATAR_FRAMES.find((f) => f.id === equippedFrame) ?? AVATAR_FRAMES[0];
      const auraDef =
        PROFILE_AURAS.find((a) => a.id === equippedAura) ?? PROFILE_AURAS[0];

      // Deep holographic card base
      const bg = ctx.createLinearGradient(0, 0, 1080, 660);
      bg.addColorStop(0, "#081426");
      bg.addColorStop(0.52, "#0f2744");
      bg.addColorStop(1, "#09182c");
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(0, 0, 1080, 660, 44);
      ctx.fill();

      // Aura glow
      const glow = ctx.createRadialGradient(220, 210, 30, 220, 210, 380);
      glow.addColorStop(0, `${auraDef.accentHex}55`);
      glow.addColorStop(0.6, `${frameDef.accentHex}24`);
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 1080, 660);

      // Prismatic diagonal sheen
      const sheen = ctx.createLinearGradient(0, 0, 1080, 660);
      sheen.addColorStop(0, "rgba(56, 189, 248, 0.16)");
      sheen.addColorStop(0.35, "rgba(244, 114, 182, 0.1)");
      sheen.addColorStop(0.68, "rgba(250, 204, 21, 0.12)");
      sheen.addColorStop(1, "rgba(16, 185, 129, 0.16)");
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, 1080, 660);

      // Outer border
      ctx.strokeStyle = frameDef.accentHex;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(14, 14, 1052, 632, 36);
      ctx.stroke();

      // Header text
      ctx.fillStyle = "#7dd3fc";
      ctx.font = "800 24px Manrope, sans-serif";
      ctx.fillText("LEVEL ACADEMY · RASMIY PASPORT", 58, 76);

      ctx.fillStyle = "#fde68a";
      ctx.textAlign = "right";
      ctx.fillText(rarityLabel, 1022, 76);
      ctx.textAlign = "left";

      // Avatar circle + frame ring
      const ax = 152;
      const ay = 240;
      const ar = 84;
      const ringGrad = ctx.createLinearGradient(ax - ar, ay - ar, ax + ar, ay + ar);
      ringGrad.addColorStop(0, frameDef.accentHex);
      ringGrad.addColorStop(1, frameDef.secondaryHex);
      ctx.beginPath();
      ctx.arc(ax, ay, ar + 10, 0, Math.PI * 2);
      ctx.fillStyle = ringGrad;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(ax, ay, ar, 0, Math.PI * 2);
      ctx.fillStyle = "#0ea5e9";
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.font = "800 58px Manrope, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(initials, ax, ay + 4);
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";

      // Student info
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 48px Manrope, sans-serif";
      ctx.fillText(studentName.slice(0, 26), 278, 212);

      ctx.fillStyle = "#7dd3fc";
      ctx.font = "700 26px Manrope, sans-serif";
      ctx.fillText(`${titleLabel} · ${level}-Daraja (${levelTitle})`, 278, 256);

      ctx.fillStyle = "#cbd5e1";
      ctx.font = "700 22px monospace";
      ctx.fillText(`ID: ${serial}`, 278, 300);

      // Stat boxes
      const stats = [
        { k: "JAMI XP", v: `${xp.toLocaleString("ru-RU")} XP` },
        { k: "SERIYA", v: `${streakDays} kun` },
        { k: "KURSLAR", v: `${unlockedCoursesCount} ta` },
        { k: "3D ÖYIN REKORDI", v: `${winterBestScore.toLocaleString("ru-RU")}` },
      ];
      stats.forEach((st, idx) => {
        const sx = 58 + idx * 204;
        const sy = 408;
        ctx.fillStyle = "rgba(15, 34, 58, 0.84)";
        ctx.strokeStyle = "rgba(125, 211, 252, 0.28)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(sx, sy, 188, 120, 20);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#94a3b8";
        ctx.font = "700 17px Manrope, sans-serif";
        ctx.fillText(st.k, sx + 18, sy + 42);

        ctx.fillStyle = "#ffffff";
        ctx.font = "800 28px Manrope, sans-serif";
        ctx.fillText(st.v, sx + 18, sy + 88);
      });

      // QR matrix bottom right
      const qrX = 892;
      const qrY = 408;
      const cell = 13;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.roundRect(qrX - 10, qrY - 10, 9 * cell + 20, 9 * cell + 20, 14);
      ctx.fill();
      ctx.fillStyle = "#081426";
      qrMatrix.forEach((row, r) => {
        row.forEach((on, c) => {
          if (on) ctx.fillRect(qrX + c * cell, qrY + r * cell, cell - 1, cell - 1);
        });
      });

      // Footer
      ctx.fillStyle = "#94a3b8";
      ctx.font = "600 20px Manrope, sans-serif";
      ctx.fillText(
        `Sertifikatlar: ${certificatesCount} ta · level-academy.uz`,
        58,
        604,
      );

      const url = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = url;
      a.download = `level-passport-${serial.toLowerCase()}.png`;
      a.click();
    } finally {
      setDownloading(false);
    }
  };

  const handleSharePassport = async () => {
    const botLink = buildTelegramBotRefUrl(referralCode ?? "");
    const summary = `LEVEL Academy Pasportim (${serial}) — ${studentName} · ${level}-Daraja (${titleLabel}) · ${xp.toLocaleString("ru-RU")} XP · 3D Öyin rekordi: ${winterBestScore.toLocaleString("ru-RU")} ball! 10% çegirma bilan qöşiling: ${botLink}`;
    try {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        await navigator.share({
          title: "LEVEL Academy Pasport",
          text: summary,
          url: botLink,
        });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(summary);
      }
      setSharedOk(true);
      setTimeout(() => setSharedOk(false), 2200);
    } catch {
      // User canceled share sheet
    }
  };

  const handleDownloadStory9x16 = async () => {
    setExportingStory(true);
    try {
      await exportStoryCard9x16({
        theme: "passport",
        kicker: `${rarityLabel} · PASPORT`,
        headline: `${level}-Daraja · ${titleLabel}`,
        subheadline: `LEVEL Academy rasmiy öquvçi pasporti (${serial})`,
        studentName,
        initials,
        badgeText: `LEVEL ${level}`,
        stats: [
          { label: "Jami XP", value: `${xp.toLocaleString("ru-RU")} XP` },
          { label: "Seriya", value: `${streakDays} kun` },
          { label: "Kurslar", value: `${unlockedCoursesCount} ta` },
          {
            label: "3D Öyin",
            value: `${winterBestScore.toLocaleString("ru-RU")}`,
          },
        ],
        footerNote: referralCode
          ? `Kodim: ${referralCode} · 10% çegirma!`
          : "Sen ham LEVEL Academyga qöşil!",
        qrSeed: referralCode ? `ref:${referralCode}` : serial,
        fileName: `level-story-passport-${serial.toLowerCase()}.png`,
      });
    } finally {
      setExportingStory(false);
    }
  };

  const telegramShareHref = useMemo(() => {
    const shareTarget = buildTelegramBotRefUrl(referralCode ?? "");
    const text = `🪪 Mening LEVEL Pasportim (${serial})!\n🔥 ${level}-Daraja · ${titleLabel} · ${xp.toLocaleString("ru-RU")} XP\n🎁 Mening havolam bilan kiring va birinçi kursga 10% çegirma oling:`;
    return buildTelegramShareUrl(shareTarget, text);
  }, [referralCode, serial, level, titleLabel, xp]);

  return (
    <section className="passport-showcase-wrap" aria-label="Holografik LEVEL Pasport kartasi">
      <div className="passport-showcase-head">
        <div>
          <span className="section-kicker">
            <Sparkles size={13} /> KOLEKSION KARTA
          </span>
          <h3>LEVEL Pasport</h3>
        </div>
        <div className="passport-action-row">
          <button
            type="button"
            className="header-login passport-mini-btn"
            onClick={handleDownloadPng}
            disabled={downloading}
          >
            <Download size={14} /> {downloading ? "Tayyorlanmoqda..." : "PNG yuklaş"}
          </button>
          <button
            type="button"
            className="header-login passport-mini-btn is-story-btn"
            onClick={handleDownloadStory9x16}
            disabled={exportingStory}
          >
            <Smartphone size={14} />{" "}
            {exportingStory ? "Stories..." : "Stories (9:16)"}
          </button>
          <a
            href={telegramShareHref}
            target="_blank"
            rel="noopener noreferrer"
            className="header-login passport-mini-btn is-tg-btn"
          >
            <Send size={14} /> Telegramda ulaşiş
          </a>
          <button
            type="button"
            className="button-primary passport-mini-btn"
            onClick={handleSharePassport}
          >
            {sharedOk ? (
              <>
                <Check size={14} /> Nusxalandi
              </>
            ) : (
              <>
                <Share2 size={14} /> Ulaşiş
              </>
            )}
          </button>
        </div>
      </div>

      <div className="passport-stage">
        <div
          ref={cardRef}
          className={`holo-passport-card cosmetic-frame-${equippedFrame} cosmetic-aura-${equippedAura}`}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
        >
          <div className="holo-passport-foil" aria-hidden="true" />
          <div className="holo-passport-grid-lines" aria-hidden="true" />

          <div className="holo-passport-top">
            <span className="holo-passport-brand">
              <ShieldCheck size={14} /> LEVEL ACADEMY · PASPORT
            </span>
            <span className="holo-passport-rarity tabular-nums">{rarityLabel}</span>
          </div>

          <div className="holo-passport-identity">
            <div className={`holo-passport-avatar-ring cosmetic-frame-${equippedFrame}`}>
              <div
                className="holo-passport-avatar"
                style={avatarUrl ? undefined : { background: avatarGradient }}
              >
                {avatarUrl ? (
                  <img src={avatarUrl} alt={studentName} />
                ) : (
                  <span>{initials}</span>
                )}
              </div>
            </div>

            <div className="holo-passport-user">
              <strong>{studentName}</strong>
              <span className="holo-passport-title-line">
                {titleLabel} · {level}-Daraja ({levelTitle})
              </span>
              <code className="holo-passport-serial">{serial}</code>
            </div>
          </div>

          <div className="holo-passport-bottom">
            <div className="holo-passport-stats">
              <div className="holo-stat-cell">
                <span>
                  <Zap size={11} /> XP
                </span>
                <strong className="tabular-nums">{xp.toLocaleString("ru-RU")}</strong>
              </div>
              <div className="holo-stat-cell">
                <span>
                  <Flame size={11} /> Seriya
                </span>
                <strong className="tabular-nums">{streakDays} kun</strong>
              </div>
              <div className="holo-stat-cell">
                <span>
                  <BookOpen size={11} /> Kurs
                </span>
                <strong className="tabular-nums">{unlockedCoursesCount} ta</strong>
              </div>
              <div className="holo-stat-cell">
                <span>
                  <Gamepad2 size={11} /> 3D Öyin
                </span>
                <strong className="tabular-nums">
                  {winterBestScore.toLocaleString("ru-RU")}
                </strong>
              </div>
              <div className="holo-stat-cell is-cert-cell">
                <span>
                  <Award size={11} /> Sertifikat
                </span>
                <strong className="tabular-nums">{certificatesCount} ta</strong>
              </div>
            </div>

            <div className="holo-passport-qr" aria-label={`Pasport QR: ${serial}`}>
              <svg viewBox="0 0 9 9" shapeRendering="crispEdges">
                {qrMatrix.map((row, r) =>
                  row.map((on, c) =>
                    on ? <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" /> : null,
                  ),
                )}
              </svg>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
