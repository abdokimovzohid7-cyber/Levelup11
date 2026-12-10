import { Suspense } from "react";
import type { Metadata } from "next";
import DigitalCertificateWorkspace from "@/app/components/DigitalCertificateWorkspace";

export const metadata: Metadata = {
  title: "Sertifikat tekşiriş · LEVEL Academy",
  description:
    "LEVEL Academy elektron reestri orqali sertifikat kodini va QR haqiqiyligini tekşiriş sahifasi.",
};

export default function VerifyPage() {
  return (
    <Suspense
      fallback={
        <div className="portal-loading">
          Sertifikat tekşiruv sahifasi yuklanmoqda...
        </div>
      }
    >
      <DigitalCertificateWorkspace initialTab="verify" activeNav="verify" />
    </Suspense>
  );
}
