import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Car,
  CheckCircle2,
  Code2,
  GraduationCap,
  Laptop,
  Lightbulb,
  MessageCircle,
  Monitor,
  MoveUpRight,
  Rocket,
  Sparkles,
  Target,
} from "lucide-react";

const subjects = [
  {
    number: "01",
    icon: Laptop,
    title: "Kompyuter savodxonligi",
    text: "Kompyuter bilan erkin işlaş, fayllar, internet va raqamli kundalik könikmalar.",
    tag: "BOŞLANĞIÇ",
    tone: "sky",
  },
  {
    number: "02",
    icon: Monitor,
    title: "Microsoft Office",
    text: "Word, Excel va PowerPoint’da hujjatlar, jadvallar va taqdimotlar tayyorlaş.",
    tag: "AMALIY TA’LIM",
    tone: "violet",
  },
  {
    number: "03",
    icon: Code2,
    title: "Frontend dasturlaş",
    text: "HTML, CSS va JavaScript asosida zamonaviy veb-sahifalar yaratiş.",
    tag: "IT & CODE",
    tone: "mint",
  },
  {
    number: "04",
    icon: Car,
    title: "Yöl harakati qoidalari",
    text: "Yöl belgilari, harakat qoidalari va vaziyatlarni töğri tahlil qiliş.",
    tag: "NAZARIYA + TEST",
    tone: "amber",
  },
];

const principles = [
  {
    icon: Lightbulb,
    title: "Tuşunarli yondaşuv",
    text: "Murakkab mavzularni sodda, izçil va bosqiçma-bosqiç tuşuntiriş.",
  },
  {
    icon: Rocket,
    title: "Amaliy natija",
    text: "Har bir mavzuni maşq va real vazifalar orqali mustahkamlaş.",
  },
  {
    icon: Target,
    title: "Maqsad sari",
    text: "Öquvçining darajasi va maqsadiga mos öquv yönalişini tanlaş.",
  },
];

export default function TeacherAbdokimovZoxidPage() {
  return (
    <main className="info-page teachers-page">
      <div className="teachers-shell">
        <header className="teachers-topbar">
          <Link href="/teachers" className="teachers-back">
            <ArrowLeft size={16} /> Ustozlar
          </Link>
          <Link href="/" className="teachers-brand">
            <span>LEVEL</span>
            <i>ACADEMY</i>
          </Link>
          <a
            className="teachers-top-contact"
            href="https://t.me/level_course"
            target="_blank"
            rel="noreferrer"
          >
            Boğlaniş <MoveUpRight size={15} />
          </a>
        </header>

        <section className="teachers-hero-v2">
          <div className="teachers-hero-copy">
            <span className="teachers-overline">
              <span /> BIZNING JAMOA <i>•</i> LEVEL ACADEMY
            </span>
            <h1>
              Bilimni ulaşamiz.
              <br />
              <em>Imkoniyatlarni</em> oçamiz.
            </h1>
            <p>
              Har bir katta natija töğri yöl körsatuvçi ustozdan boşlanadi. Bizning
              maqsad — bilimni amaliy könikmaga aylantiriş.
            </p>
            <div className="teachers-hero-actions">
              <a href="#ustoz" className="teachers-primary-btn">
                Ustoz bilan tanişing <ArrowRight size={17} />
              </a>
              <a href="#yonalishlar" className="teachers-secondary-btn">
                Yönalişlarni köriş
              </a>
            </div>
            <div className="teachers-proof-row">
              <div className="teachers-proof-icon">
                <GraduationCap size={18} />
              </div>
              <div>
                <strong>Ta’lim + amaliyot</strong>
                <span>Könikmaga yönaltirilgan darslar</span>
              </div>
            </div>
          </div>

          <div
            className="teachers-hero-art"
            aria-label="LEVEL Academy ustoz konsept tasviri"
          >
            <div className="teachers-art-orbit orbit-one" />
            <div className="teachers-art-orbit orbit-two" />
            <div className="teachers-art-glow" />
            <div className="teachers-art-panel">
              <div className="teachers-art-panel-top">
                <span>
                  <i /> TEACHER PROFILE
                </span>
                <Sparkles size={17} />
              </div>
              <div className="teachers-art-avatar">
                <img
                  src="/teachers/abdokimov-zoxid.webp"
                  alt="Abdokimov Zoxid"
                />
                <b>
                  <CheckCircle2 size={16} />
                </b>
              </div>
              <div className="teachers-art-name">Abdokimov Zoxid</div>
              <div className="teachers-art-role">DIGITAL SKILLS &amp; DEVELOPMENT</div>
              <div className="teachers-art-divider" />
              <div className="teachers-art-metrics">
                <div>
                  <strong>6+</strong>
                  <span>YIL TAJRIBA</span>
                </div>
                <div>
                  <strong>04</strong>
                  <span>TA’LIM YÖNALIŞI</span>
                </div>
              </div>
            </div>
            <div className="teachers-float-chip chip-top">
              <span>
                <Award size={16} />
              </span>
              <div>
                <b>Amaliy ta’lim</b>
                <small>Natijaga yönaltirilgan</small>
              </div>
            </div>
            <div className="teachers-float-chip chip-bottom">
              <span>
                <BookOpen size={16} />
              </span>
              <div>
                <b>4 ta yönaliş</b>
                <small>Bilimdan könikmagaça</small>
              </div>
            </div>
            <div className="teachers-art-caption">
              LEARN <i>•</i> PRACTICE <i>•</i> GROW
            </div>
          </div>
          <div className="teachers-hero-index">
            <span>01</span>
            <i /> USTOZLAR VA TA’LIM
          </div>
        </section>

        <section className="teachers-mentor-section" id="ustoz">
          <div className="teachers-section-intro">
            <div>
              <span className="teachers-section-kicker">USTOZ PROFILI / 01</span>
              <h2>
                Ta’lim ortida
                <br />
                <em>tajriba va iştiyoq.</em>
              </h2>
            </div>
            <p>
              Örgatiş — bu faqat ma’lumot beriş emas. Bu öquvçiga mustaqil fikrlaş va
              yangi imkoniyatlarni kaşf etişga yordam berişdir.
            </p>
          </div>
          <article className="teachers-mentor-card">
            <div className="teachers-mentor-visual">
              <div className="teachers-mentor-grid" />
              <img
                className="teachers-mentor-photo"
                src="/teachers/abdokimov-zoxid.webp"
                alt="Abdokimov Zoxid"
              />
              <div className="teachers-mentor-vertical">
                LEVEL ACADEMY <i>•</i> INSTRUCTOR
              </div>
              <div className="teachers-mentor-number">
                01<span>/01</span>
              </div>
            </div>
            <div className="teachers-mentor-info">
              <div className="teachers-mentor-topline">
                <span>
                  <i /> ASOSIY USTOZ
                </span>
                <span className="teachers-mentor-verified">
                  <CheckCircle2 size={14} /> PROFIL
                </span>
              </div>
              <h3>
                Abdokimov
                <br />
                <em>Zoxid</em>
              </h3>
              <p className="teachers-mentor-title">
                Dasturçi · Raqamli savodxonlik ustozi
              </p>
              <p className="teachers-mentor-bio">
                Kompyuter savodxonligi, Microsoft Office, Frontend dasturlaş hamda yöl
                harakati qoidalari böyiça bilim va amaliy könikmalarni örgatadi.
              </p>
              <div className="teachers-mentor-facts">
                <div>
                  <strong>6+</strong>
                  <span>YILLIK TAJRIBA</span>
                </div>
                <div>
                  <strong>04</strong>
                  <span>YÖNALIŞLAR</span>
                </div>
                <div>
                  <strong>100%</strong>
                  <span>AMALIY YONDAŞUV</span>
                </div>
              </div>
              <a
                className="teachers-mentor-cta"
                href="https://t.me/level_course"
                target="_blank"
                rel="noreferrer"
              >
                Ustoz bilan boğlaniş <ArrowRight size={17} />
              </a>
            </div>
          </article>
        </section>

        <section className="teachers-subjects-section" id="yonalishlar">
          <div className="teachers-section-intro subjects-intro">
            <div>
              <span className="teachers-section-kicker">BILIM XARITASI / 02</span>
              <h2>
                Ustoz qaysi
                <br />
                <em>yönalişlarda dars beradi?</em>
              </h2>
            </div>
            <p>
              Har bir yönaliş aniq maqsad, tuşunarli dastur va amaliy maşğulotlar
              asosida taşkil etiladi.
            </p>
          </div>
          <div className="teachers-subjects-grid">
            {subjects.map(({ number, icon: Icon, title, text, tag, tone }) => (
              <article className={`teachers-subject-tile tone-${tone}`} key={number}>
                <div className="teachers-subject-tile-top">
                  <span>{number} / COURSE</span>
                  <Icon size={21} />
                </div>
                <div className="teachers-subject-symbol">
                  <Icon size={27} />
                </div>
                <h3>{title}</h3>
                <p>{text}</p>
                <div className="teachers-subject-tile-bottom">
                  <span>{tag}</span>
                  <MoveUpRight size={17} />
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="teachers-method-section">
          <div className="teachers-method-heading">
            <span className="teachers-section-kicker">BIZNING YONDAŞUV / 03</span>
            <h2>
              Örganiş jarayoni
              <br />
              <em>mazmunli bölişi kerak.</em>
            </h2>
          </div>
          <div className="teachers-method-grid">
            {principles.map(({ icon: Icon, title, text }, index) => (
              <article className="teachers-method-card" key={title}>
                <span className="teachers-method-index">0{index + 1}</span>
                <div className="teachers-method-icon">
                  <Icon size={21} />
                </div>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="teachers-bottom-banner">
          <div className="teachers-banner-orb" />
          <div>
            <span>KEYINGI QADAMINGIZNI BUGUN BOŞLANG</span>
            <h2>Bilim olişga tayyormisiz?</h2>
            <p>Özingizga mos yönalişni tanlang va biz bilan boğlaning.</p>
          </div>
          <a href="https://t.me/level_course" target="_blank" rel="noreferrer">
            Telegram orqali yoziş <MessageCircle size={17} />
          </a>
        </section>

        <footer className="teachers-footer">
          <Link href="/">
            LEVEL <span>ACADEMY</span>
          </Link>
          <p>© {new Date().getFullYear()} LEVEL Academy. Barça huquqlar himoyalangan.</p>
          <a href="https://t.me/level_course" target="_blank" rel="noreferrer">
            Telegram <ArrowRight size={14} />
          </a>
        </footer>
      </div>
    </main>
  );
}
