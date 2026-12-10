"use client";

import { useEffect, useState } from "react";
import {
  Award,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  ClipboardCheck,
  MessageCircle,
  PlayCircle,
  Sparkles,
} from "lucide-react";
import { AUTH_PROMO_SLIDES } from "@/lib/academy-data";

interface AuthPromoShowcaseProps {
  mode: "login" | "register";
}

export default function AuthPromoShowcase({ mode }: AuthPromoShowcaseProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % AUTH_PROMO_SLIDES.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  const currentSlide = AUTH_PROMO_SLIDES[activeIndex];

  const handlePrev = () => {
    setActiveIndex(
      (prev) => (prev - 1 + AUTH_PROMO_SLIDES.length) % AUTH_PROMO_SLIDES.length,
    );
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % AUTH_PROMO_SLIDES.length);
  };

  return (
    <aside
      className="auth-showcase-card"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="auth-visual-frame auth-promo-carousel">
        {AUTH_PROMO_SLIDES.map((slide, idx) => (
          <img
            key={slide.id}
            src={slide.image}
            alt={slide.title}
            className={`auth-promo-slide-img ${
              idx === activeIndex ? "is-active" : ""
            }`}
          />
        ))}
        <div className="auth-visual-scrim" aria-hidden="true" />

        <div className="auth-promo-top-bar">
          <span className="auth-promo-kicker">{currentSlide.kicker}</span>
          <div className="auth-promo-controls">
            <button
              type="button"
              className="auth-carousel-arrow"
              onClick={handlePrev}
              aria-label="Oldingi kurs reklamasi"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              className="auth-carousel-arrow"
              onClick={handleNext}
              aria-label="Keyingi kurs reklamasi"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div className="auth-visual-caption" key={currentSlide.id}>
          <h2>
            {currentSlide.title} <span>{currentSlide.highlight}</span>
          </h2>
          <p className="auth-promo-sub">{currentSlide.subtitle}</p>
        </div>

        <div className="auth-promo-dots" role="tablist" aria-label="Kurs reklamalari">
          {AUTH_PROMO_SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              role="tab"
              aria-selected={idx === activeIndex}
              aria-label={`${slide.title} slaydi`}
              className={`auth-promo-dot ${idx === activeIndex ? "is-active" : ""}`}
              onClick={() => setActiveIndex(idx)}
            />
          ))}
        </div>
      </div>

      <div className="auth-showcase-body">
        <div className="auth-promo-headline-bar">
          <span className="section-kicker">
            {mode === "register"
              ? "NEGA LEVEL ACADEMY?"
              : "ŞAXSIY KABINET IMKONIYATLARI"}
          </span>
          <h3>
            0 dan professional darajagaça — zamonaviy ta’lim va doimiy qöllab-quvvatlaş
          </h3>
        </div>

        <ul className="auth-perks-list">
          <li>
            <span className="auth-perk-icon">
              <Sparkles size={16} />
            </span>
            <span>
              <strong>0 dan boşlab</strong> örganiş — heç qanday boşlanğiç tajriba talab
              qilinmaydi
            </span>
          </li>
          <li>
            <span className="auth-perk-icon">
              <Clapperboard size={16} />
            </span>
            <span>
              <strong>Professional video montaj</strong> va har bir mavzuning sodda,
              aniq tuşuntirilişi
            </span>
          </li>
          <li>
            <span className="auth-perk-icon">
              <PlayCircle size={16} />
            </span>
            <span>
              Röyxatdan ötgaç darhol <strong>şaxsiy kabinet va kurs darslariga kiriş</strong>{" "}
              hamda qisqa izohlarni öqiş
            </span>
          </li>
          <li>
            <span className="auth-perk-icon">
              <ClipboardCheck size={16} />
            </span>
            <span>
              Har bir videodarsdan söng ötilgan mavzulardan{" "}
              <strong>20 talik bilim sinovi</strong>
            </span>
          </li>
          <li>
            <span className="auth-perk-icon">
              <MessageCircle size={16} />
            </span>
            <span>
              <strong>Yopiq Telegram kanal va guruhda</strong> barça savollarga tezkor
              javob oliş imkoniyati
            </span>
          </li>
          <li>
            <span className="auth-perk-icon">
              <Award size={16} />
            </span>
            <span>
              Amaliy maşqlar va real loyihalar bilan könikmalarni mustahkamlaş
            </span>
          </li>
        </ul>
      </div>
    </aside>
  );
}
