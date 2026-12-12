"use client";

import QRCode from "qrcode";
import { jsPDF } from "jspdf";
import { CourseCertificate } from "@/lib/academy-data";

const UZ_MONTHS_LONG = [
  "yanvar",
  "fevral",
  "mart",
  "aprel",
  "may",
  "iyun",
  "iyul",
  "avgust",
  "sentabr",
  "oktabr",
  "noyabr",
  "dekabr",
] as const;

export function formatCertificateDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "15-may, 2026-yil";
  }
  const day = date.getUTCDate();
  const month = UZ_MONTHS_LONG[date.getUTCMonth()] ?? "yanvar";
  const year = date.getUTCFullYear();
  return `${day}-${month}, ${year}-yil`;
}

export function buildCertificateVerifyPath(certificateCode: string): string {
  return `/verify?code=${encodeURIComponent(certificateCode)}`;
}

export function buildCertificateVerifyUrl(certificateCode: string): string {
  const path = buildCertificateVerifyPath(certificateCode);
  if (typeof window === "undefined") return path;
  return `${window.location.origin}${path}`;
}

async function generateQrImageDataUrl(verifyUrl: string): Promise<string> {
  return QRCode.toDataURL(verifyUrl, {
    width: 260,
    margin: 1,
    color: {
      dark: "#0A192F",
      light: "#FFFFFF",
    },
  }).catch(() => "");
}

function drawFittedCenteredText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  startSize: number,
  minSize: number,
  weight = "800",
) {
  let size = startSize;
  while (size > minSize) {
    ctx.font = `${weight} ${size}px Manrope, Arial, sans-serif`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  ctx.font = `${weight} ${size}px Manrope, Arial, sans-serif`;
  ctx.fillText(text, x, y, maxWidth);
}

export async function renderCertificateCanvas(
  certificate: CourseCertificate,
  existingQrDataUrl?: string,
): Promise<HTMLCanvasElement> {
  const verifyUrl = buildCertificateVerifyUrl(certificate.certificateCode);
  const resolvedQrUrl =
    existingQrDataUrl || (await generateQrImageDataUrl(verifyUrl));

  const canvas = document.createElement("canvas");
  canvas.width = 1600;
  canvas.height = 1130;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas context yaratilmadi");
  }

  const formattedDate = formatCertificateDate(certificate.issuedAt);

  // Background luxury gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 1600, 1130);
  bgGrad.addColorStop(0, "#0A192F");
  bgGrad.addColorStop(0.5, "#102A43");
  bgGrad.addColorStop(1, "#081426");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1600, 1130);

  // Subtle cyan center glow
  const glow = ctx.createRadialGradient(800, 520, 60, 800, 520, 700);
  glow.addColorStop(0, "rgba(56, 189, 248, 0.18)");
  glow.addColorStop(1, "rgba(56, 189, 248, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1600, 1130);

  // Subtle corner accents
  ctx.strokeStyle = "#F59E0B";
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 48, 1504, 1034);

  ctx.strokeStyle = "rgba(92, 225, 255, 0.45)";
  ctx.lineWidth = 2;
  ctx.strokeRect(68, 68, 1464, 994);

  // Header brand
  ctx.textAlign = "center";
  ctx.fillStyle = "#5CE1FF";
  ctx.font = "800 26px Manrope, Arial, sans-serif";
  ctx.fillText("LEVEL ACADEMY · RASMIY TA’LIM SERTIFIKATI", 800, 148);

  // Main title
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 76px Manrope, Arial, sans-serif";
  ctx.fillText("SERTIFIKAT", 800, 252);

  // Gold divider
  const lineGrad = ctx.createLinearGradient(420, 294, 1180, 294);
  lineGrad.addColorStop(0, "rgba(245, 158, 11, 0)");
  lineGrad.addColorStop(0.5, "#F59E0B");
  lineGrad.addColorStop(1, "rgba(245, 158, 11, 0)");
  ctx.strokeStyle = lineGrad;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(420, 294);
  ctx.lineTo(1180, 294);
  ctx.stroke();

  // Intro line
  ctx.fillStyle = "#B4CDE0";
  ctx.font = "600 27px Manrope, Arial, sans-serif";
  ctx.fillText(
    "Uşbu sertifikat quyidagi öquvçiga kursni muvaffaqiyatli bitirgani uçun beriladi:",
    800,
    374,
  );

  // Student name (auto-fit)
  ctx.fillStyle = "#FBBF24";
  drawFittedCenteredText(
    ctx,
    certificate.studentName.toUpperCase(),
    800,
    470,
    1320,
    64,
    36,
    "800",
  );

  // Course completion statement (auto-fit)
  ctx.fillStyle = "#E2F1FF";
  drawFittedCenteredText(
    ctx,
    `“${certificate.courseTitle}” kursi dasturini töliq özlaştirdi`,
    800,
    556,
    1320,
    30,
    20,
    "700",
  );

  // Metrics line
  ctx.fillStyle = "#93C5FD";
  ctx.font = "600 24px Manrope, Arial, sans-serif";
  ctx.fillText(
    `Tugallangan darslar: ${certificate.completedLessons}/${certificate.totalLessons} · Örtaça test natijasi: ${certificate.averageScore}%`,
    800,
    616,
  );

  // Footer left: Date & Code
  ctx.textAlign = "left";
  ctx.fillStyle = "#94A3B8";
  ctx.font = "700 18px Manrope, Arial, sans-serif";
  ctx.fillText("BERILGAN SANA", 136, 822);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 26px Manrope, Arial, sans-serif";
  ctx.fillText(formattedDate, 136, 860);

  ctx.fillStyle = "#94A3B8";
  ctx.font = "700 18px Manrope, Arial, sans-serif";
  ctx.fillText("SERTIFIKAT KODI", 136, 928);
  ctx.fillStyle = "#5CE1FF";
  ctx.font = "800 28px Manrope, Arial, sans-serif";
  ctx.fillText(certificate.certificateCode, 136, 968);

  // Center gold seal
  ctx.textAlign = "center";
  ctx.fillStyle = "#F59E0B";
  ctx.beginPath();
  ctx.arc(800, 888, 60, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#FDE68A";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(800, 888, 52, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#081426";
  ctx.font = "800 22px Manrope, Arial, sans-serif";
  ctx.fillText("LEVEL", 800, 883);
  ctx.font = "800 15px Manrope, Arial, sans-serif";
  ctx.fillText("VERIFIED", 800, 907);

  // Right QR block
  if (resolvedQrUrl) {
    const qrImg = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = resolvedQrUrl;
    });
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.roundRect(1284, 778, 180, 180, 16);
    ctx.fill();
    ctx.drawImage(qrImg, 1296, 790, 156, 156);

    ctx.textAlign = "center";
    ctx.fillStyle = "#94A3B8";
    ctx.font = "700 16px Manrope, Arial, sans-serif";
    ctx.fillText("QR ORQALI TEKŞIRIŞ", 1374, 992);
  }

  return canvas;
}

export async function downloadCertificatePng(
  certificate: CourseCertificate,
  existingQrDataUrl?: string,
): Promise<void> {
  const canvas = await renderCertificateCanvas(certificate, existingQrDataUrl);
  const dataUrl = canvas.toDataURL("image/png", 1.0);
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = `LEVEL-Academy-Sertifikat-${certificate.certificateCode}.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export async function downloadCertificatePdf(
  certificate: CourseCertificate,
  existingQrDataUrl?: string,
): Promise<void> {
  const canvas = await renderCertificateCanvas(certificate, existingQrDataUrl);
  const imgData = canvas.toDataURL("image/png", 1.0);

  const pdf = new jsPDF({
    orientation: "landscape",
    unit: "px",
    format: [1600, 1130],
    hotfixes: ["px_scaling"],
  });

  pdf.addImage(imgData, "PNG", 0, 0, 1600, 1130, undefined, "FAST");
  pdf.save(`LEVEL-Academy-Sertifikat-${certificate.certificateCode}.pdf`);
}

export async function shareOrCopyCertificateLink(
  certificate: CourseCertificate,
): Promise<"shared" | "copied" | "failed"> {
  const verifyUrl = buildCertificateVerifyUrl(certificate.certificateCode);
  const shareText = `LEVEL Academy — “${certificate.courseTitle}” kursi rasmiy sertifikati (${certificate.studentName}, kod: ${certificate.certificateCode})`;

  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({
        title: `LEVEL Academy Sertifikat · ${certificate.courseTitle}`,
        text: shareText,
        url: verifyUrl,
      });
      return "shared";
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return "failed";
      }
    }
  }

  if (typeof navigator !== "undefined" && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(verifyUrl);
      return "copied";
    } catch {
      return "failed";
    }
  }

  return "failed";
}
