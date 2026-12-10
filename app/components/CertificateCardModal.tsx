"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  Award,
  Check,
  CheckCircle2,
  Download,
  ExternalLink,
  FileDown,
  Printer,
  Share2,
  ShieldCheck,
  X,
} from "lucide-react";
import { CourseCertificate } from "@/lib/academy-data";
import {
  buildCertificateVerifyPath,
  buildCertificateVerifyUrl,
  downloadCertificatePdf,
  downloadCertificatePng,
  formatCertificateDate,
  shareOrCopyCertificateLink,
} from "@/lib/certificate-export";
import { ensureCertificateVerificationSynced } from "@/lib/firebase-sync";

interface CertificateCardModalProps {
  isOpen: boolean;
  certificate: CourseCertificate | null;
  onClose: () => void;
}

export default function CertificateCardModal({
  isOpen,
  certificate,
  onClose,
}: CertificateCardModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [exportState, setExportState] = useState<"idle" | "png" | "pdf">("idle");
  const [shareLabel, setShareLabel] = useState<string>("");

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !certificate) return;
    let active = true;

    ensureCertificateVerificationSynced(certificate).catch(() => {});

    const verifyUrl = buildCertificateVerifyUrl(certificate.certificateCode);

    QRCode.toDataURL(verifyUrl, {
      width: 260,
      margin: 1,
      color: {
        dark: "#0A192F",
        light: "#FFFFFF",
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl("");
      });

    return () => {
      active = false;
    };
  }, [isOpen, certificate]);

  if (!isOpen || !certificate) return null;

  const formattedDate = formatCertificateDate(certificate.issuedAt);
  const verifyHref = buildCertificateVerifyPath(certificate.certificateCode);

  const handleDownloadPng = async () => {
    setExportState("png");
    try {
      await downloadCertificatePng(certificate, qrDataUrl);
    } finally {
      setExportState("idle");
    }
  };

  const handleDownloadPdf = async () => {
    setExportState("pdf");
    try {
      await downloadCertificatePdf(certificate, qrDataUrl);
    } finally {
      setExportState("idle");
    }
  };

  const handleShare = async () => {
    const outcome = await shareOrCopyCertificateLink(certificate);
    if (outcome === "shared") {
      setShareLabel("Ulaşildi!");
    } else if (outcome === "copied") {
      setShareLabel("Havola nusxalandi!");
    }
    if (outcome !== "failed") {
      setTimeout(() => setShareLabel(""), 2400);
    }
  };

  return (
    <div
      className="academy-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="academy-modal certificate-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cert-modal-title"
      >
        <div className="academy-modal-header">
          <div className="checkout-header-title">
            <span className="section-kicker">
              <Award size={13} /> RASMIY SERTIFIKAT
            </span>
            <h2 id="cert-modal-title">{certificate.courseTitle}</h2>
          </div>
          <button
            type="button"
            className="academy-modal-close"
            aria-label="Oynani yopiş"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>

        <div className="academy-modal-body certificate-modal-body">
          <div className="certificate-preview-sheet">
            <div className="certificate-sheet-inner">
              <div className="certificate-sheet-top">
                <span>LEVEL ACADEMY · TA’LIM PLATFORMASI</span>
                <span className="certificate-verified-chip">
                  <ShieldCheck size={14} /> Tasdiqlangan
                </span>
              </div>

              <div className="certificate-sheet-heading">
                <Award size={36} />
                <h3>SERTIFIKAT</h3>
              </div>

              <p className="certificate-sheet-intro">
                Uşbu sertifikat quyidagi öquvçiga kursni muvaffaqiyatli yakunlagani
                uçun taqdim etildi:
              </p>

              <div className="certificate-student-name">
                {certificate.studentName}
              </div>

              <p className="certificate-course-line">
                <strong>“{certificate.courseTitle}”</strong> yönalişidagi{" "}
                {certificate.totalLessons} ta videodars va amaliy 20 talik
                testlarni töliq topşirdi.
              </p>

              <div className="certificate-stats-row">
                <span>
                  <CheckCircle2 size={14} /> Tugallangan darslar:{" "}
                  <strong>
                    {certificate.completedLessons}/{certificate.totalLessons}
                  </strong>
                </span>
                <span>
                  Örtaça test natijasi: <strong>{certificate.averageScore}%</strong>
                </span>
              </div>

              <div className="certificate-sheet-footer">
                <div>
                  <small>Berilgan sana</small>
                  <strong>{formattedDate}</strong>
                </div>
                <div className="certificate-seal">
                  <span>LEVEL</span>
                  <small>ACADEMY</small>
                </div>
                <div className="certificate-qr-verify-block">
                  <div>
                    <small>Sertifikat kodi</small>
                    <strong>{certificate.certificateCode}</strong>
                  </div>
                  {qrDataUrl && (
                    <Link
                      href={verifyHref}
                      className="certificate-qr-box"
                      title="QR kodni bosib haqiqiylikni tekşiring"
                    >
                      <img
                        src={qrDataUrl}
                        alt={`QR kod ${certificate.certificateCode}`}
                      />
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="certificate-modal-actions">
            <button
              type="button"
              className="button-primary auth-animated-btn"
              disabled={exportState !== "idle"}
              onClick={handleDownloadPdf}
            >
              <FileDown size={16} />{" "}
              {exportState === "pdf" ? "PDF tayyorlanmoqda..." : "PDF yuklab oliş"}
            </button>
            <button
              type="button"
              className="header-login auth-animated-btn"
              disabled={exportState !== "idle"}
              onClick={handleDownloadPng}
            >
              <Download size={16} />{" "}
              {exportState === "png" ? "PNG tayyorlanmoqda..." : "PNG yuklab oliş"}
            </button>
            <button
              type="button"
              className="header-login auth-animated-btn"
              onClick={handleShare}
            >
              {shareLabel ? <Check size={15} /> : <Share2 size={15} />}{" "}
              {shareLabel || "Ulaşiş"}
            </button>
            <button
              type="button"
              className="header-login auth-animated-btn"
              onClick={() => window.print()}
            >
              <Printer size={15} /> Çop etiş
            </button>
            <Link
              href={verifyHref}
              className="header-login auth-animated-btn"
              onClick={onClose}
            >
              <ExternalLink size={15} /> Haqiqiylikni tekşiriş
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
