import { Suspense } from "react";
import type { Metadata } from "next";
import DigitalCertificateWorkspace from "@/app/components/DigitalCertificateWorkspace";

export const metadata: Metadata = {
  title: "Digital Certificate · LEVEL Academy",
  description:
    "LEVEL Academy QR-kodli rasmiy raqamli sertifikatlar, haqiqiylikni tekşiriş va PDF/PNG yuklab oliş sahifasi.",
};

export default function CertificatesPage() {
  return (
    <Suspense
      fallback={
        <div className="portal-loading">
          Raqamli sertifikatlar sahifasi yuklanmoqda...
        </div>
      }
    >
      <DigitalCertificateWorkspace
        initialTab="showcase"
        activeNav="certificates"
      />
    </Suspense>
  );
}
