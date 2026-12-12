"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function SantaSkyPromo() {
  return (
    <div className="santa-banner-wrap">
      <Link
        href="/winter-game"
        className="santa-banner-card"
        aria-label="Qorbobo sovğa yetkaziş 3D öyinini boşlaş — 20 foizgaça çegirma promokodini yuting"
      >
        <img
          src="/santa-game-banner.jpg"
          alt="Qorbobo çanasida sovğa yetkaziş 3D öyini"
          className="santa-banner-img"
          decoding="async"
        />
        <span className="santa-banner-scrim" aria-hidden="true" />
        <span className="santa-banner-sheen" aria-hidden="true" />

        <span className="santa-banner-content">
          <span className="santa-banner-copy">
            <span className="santa-banner-kicker">
              YANGI YIL 3D ÖYINI · -20% GAÇA PROMOKOD
            </span>
            <strong className="santa-banner-title">Qorbobo Sovğa Yetkaziş</strong>
            <span className="santa-banner-desc">
              Sovğalarni manzilga yetkazing va kurslarga maxsus çegirma yuting
            </span>
          </span>

          <span className="santa-banner-cta">
            <span>Öyinni boşlaş</span>
            <span className="santa-banner-cta-arrow" aria-hidden="true">
              <ArrowRight size={15} />
            </span>
          </span>
        </span>
      </Link>
    </div>
  );
}
