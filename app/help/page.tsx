"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  ChevronDown,
  CircleHelp,
  CreditCard,
  GraduationCap,
  MessageCircle,
  PlayCircle,
} from "lucide-react";

const FAQ_GROUPS = [
  {
    title: "Kursga yoziliş",
    icon: GraduationCap,
    items: [
      {
        q: "Kursga qanday yozilaman?",
        a: "Boş sahifadagi “Kurslar” bölimidan kerakli yönalişni tanlang va “Kursga yoziliş” tugmasini bosing. Ariza formasidagi ma’lumotlarni yuboring. Jamoamiz keyingi qadamlar böyiça siz bilan boğlanadi.",
      },
      {
        q: "Qaysi kursni tanlaşim kerak?",
        a: "Har bir kurs sahifasida yönaliş, daraja, davomiylik va öquv dasturi körsatilgan. Özingizning maqsadingiz va hozirgi bilim darajangizga mos kursni tanlang. Savolingiz bölsa, Telegram orqali murojaat qilişingiz mumkin.",
      },
      {
        q: "Kurslar kimlar uçun möljallangan?",
        a: "Kursning boşlanğiç darajasi va talablarini uning tavsifidan körişingiz mumkin. Ayrim yönalişlar noldan boşlaş uçun möljallangan.",
      },
    ],
  },
  {
    title: "Tölov va kiriş",
    icon: CreditCard,
    items: [
      {
        q: "Kurs uçun qanday tölov qilaman?",
        a: "Kursga yoziliş jarayonida mavjud tölov usullari körsatiladi. Tölovni faqat sayt körsatgan rasmiy rekvizit yoki usullar orqali amalga oşiring.",
      },
      {
        q: "Tölovdan keyin darslar qaçon oçiladi?",
        a: "Tölov tasdiqlangaç, kursga kiriş huquqi profilingizda faollaştiriladi. Holat yangilanmasa, tölov ma’lumoti bilan yordam xizmatiga murojaat qiling.",
      },
      {
        q: "Tölov holatini qayerdan tekşiraman?",
        a: "Hisobingizga kirib, profil yoki bildirişnomalarni tekşiring. Zarur bölsa, Telegram yordam xizmatiga yozing.",
      },
    ],
  },
  {
    title: "Darslar va öqiş",
    icon: PlayCircle,
    items: [
      {
        q: "Darslarni qayerdan köraman?",
        a: "Kursga kiriş huquqi berilgaç, şaxsiy profilingiz yoki öquv portalidan tegişli kursni oçing. Tayyor videodarslar şu yerda körinadi.",
      },
      {
        q: "Darsni qayta köriş mumkinmi?",
        a: "Portalda mavjud bölgan darslarni özingizga qulay vaqtda qayta oçib körişingiz mumkin.",
      },
      {
        q: "Har bir darsdan keyin test bormi?",
        a: "Kurs portalida test biriktirilgan darslarda mavzu böyiça savollarni yeçişingiz mumkin. Test natijalari öquv jarayonida aks etadi.",
      },
    ],
  },
  {
    title: "Sertifikat",
    icon: Award,
    items: [
      {
        q: "Sertifikatni qanday olaman?",
        a: "Sertifikat kursning yakunlaş talablariga muvofiq beriladi. Şaxsiy kabinetingizdagi kurs progressi va sertifikat bölimini tekşiring.",
      },
      {
        q: "Sertifikat haqiqiyligini tekşiriş mumkinmi?",
        a: "Ha. Saytdagi “Sertifikat tekşiriş” sahifasiga ötib, sertifikat kodini kiriting.",
      },
    ],
  },
];

export default function HelpPage() {
  const [openItem, setOpenItem] = useState("Kursga qanday yozilaman?");

  return (
    <main className="info-page">
      <div className="info-page-shell">
        <Link href="/" className="info-back-link">
          <ArrowLeft size={16} /> Boş sahifa
        </Link>
        <div className="info-hero">
          <span className="info-eyebrow">
            <CircleHelp size={15} /> YORDAM MARKAZI
          </span>
          <h1>
            Savollaringizga <em>javoblar.</em>
          </h1>
          <p>
            Kurslar, röyxatdan ötiş, tölov, darslar va sertifikatlar böyiça kerakli
            ma’lumotlarni şu yerdan toping.
          </p>
        </div>
        <div className="faq-layout">
          <aside className="faq-aside">
            <strong>Tezkor yordam kerakmi?</strong>
            <p>Javob topa olmagan bölsangiz, jamoamizga Telegram orqali yozing.</p>
            <a
              href="https://t.me/level_course"
              target="_blank"
              rel="noreferrer"
              className="button-primary"
            >
              <MessageCircle size={16} /> Telegram orqali boğlaniş
            </a>
            <Link href="/verify" className="faq-verify-link">
              Sertifikatni tekşiriş <ArrowRight size={15} />
            </Link>
          </aside>
          <div className="faq-groups">
            {FAQ_GROUPS.map((group, groupIndex) => {
              const Icon = group.icon;
              return (
                <section className="faq-group" key={group.title}>
                  <div className="faq-group-heading">
                    <span>
                      <Icon size={18} />
                    </span>
                    <div>
                      <small>0{groupIndex + 1} / BÖLIM</small>
                      <h2>{group.title}</h2>
                    </div>
                  </div>
                  <div className="faq-list">
                    {group.items.map((item) => {
                      const isOpen = openItem === item.q;
                      return (
                        <article
                          className={`faq-item ${isOpen ? "is-open" : ""}`}
                          key={item.q}
                        >
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            onClick={() => setOpenItem(isOpen ? "" : item.q)}
                          >
                            <span>{item.q}</span>
                            <ChevronDown size={18} />
                          </button>
                          {isOpen && <p>{item.a}</p>}
                        </article>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
        <div className="info-bottom-cta">
          <div>
            <span>HALI HAM SAVOLINGIZ BORMI?</span>
            <h2>Birgalikda yeçim topamiz.</h2>
          </div>
          <a href="https://t.me/level_course" target="_blank" rel="noreferrer">
            Biz bilan boğlaning <ArrowRight size={16} />
          </a>
        </div>
      </div>
    </main>
  );
}
