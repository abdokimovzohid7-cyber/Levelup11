"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Menu,
  Moon,
  Plus,
  Sparkles,
  Sun,
  Users,
  X,
} from "lucide-react";
import { usePortalLessons } from "@/lib/use-courses";
import {
  GlobalSearchControl,
  HeaderProfileControl,
  NotificationBellControl,
  usePortalAuthState,
  useStickyHeaderScrolled,
} from "@/app/components/HeaderProfileMenu";

const TEACHER_PORTRAIT_SRC =
  "/assets/aistudio/file_00000000652c8210842d09c51f239654_a4044eec.png";

function VerifiedCheckSeal() {
  return (
    <span
      className="teacher-verified-seal"
      title="Tasdiqlangan ustoz"
      aria-label="Tasdiqlangan ustoz"
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M12 2L14.4 4.1L17.6 3.7L18.7 6.7L21.5 8.1L20.9 11.2L22.5 14L20.3 16.3L20.6 19.5L17.5 20.5L16 23.2L12.9 22.4L10.1 23.9L7.9 21.6L4.7 21.8L3.8 18.7L1.2 17.1L2.1 14L0.7 11.1L3 8.9L2.8 5.7L5.9 4.8L7.6 2.1L10.7 3L12 2Z"
          fill="#16a34a"
        />
        <path
          d="M8.5 12.6L10.9 15L15.8 9.9"
          stroke="#ffffff"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export default function TeachersPage() {
  const lessons = usePortalLessons();
  const { user } = usePortalAuthState();
  const isScrolled = useStickyHeaderScrolled();

  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("level-academy-theme");
    if (savedTheme === "dark" || savedTheme === "light") {
      setTheme(savedTheme);
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    window.localStorage.setItem("level-academy-theme", theme);
  }, [theme]);

  const toggleTheme = () =>
    setTheme((current) => (current === "light" ? "dark" : "light"));

  const readyLessonsCount = useMemo(
    () => lessons.filter((l) => l.status === "ready").length,
    [lessons],
  );

  const totalDisplayedLessons =
    readyLessonsCount > 0 ? readyLessonsCount : Math.max(lessons.length, 48);

  return (
    <main id="top" className="teachers-page-main">
      <div className="site-background" aria-hidden="true" />

      <div className="announcement">
        <Sparkles size={14} /> LEVEL Academy ustozlar jamoasi va amaliy mentorlik{" "}
        <ArrowRight size={14} />
      </div>

      <header className={`site-header ${isScrolled ? "is-scrolled" : ""}`}>
        <Link
          className="brand level-brand"
          href="/"
          aria-label="LEVEL Academy boş sahifasi"
        >
          <img
            className="level-logo-image"
            src="/images/level-academy-logo.png"
            alt="LEVEL Academy"
          />
        </Link>

        <nav className="desktop-nav" aria-label="Asosiy navigatsiya">
          <Link href="/">Boş sahifa</Link>
          <Link href="/#courses">Kurslar</Link>
          <Link href="/#bundles">Paketlar</Link>
          <Link href="/teachers" className="is-active-nav">
            Ustozlar
          </Link>
          <Link href="/#corporate">Korporativ</Link>
        </nav>

        <div className="header-actions">
          <GlobalSearchControl />

          <button
            className="theme-toggle auth-animated-icon-btn"
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "light"
                ? "Tungi rejimga ötiş"
                : "Kunduzgi rejimga ötiş"
            }
            title={theme === "light" ? "Tungi rejim" : "Kunduzgi rejim"}
          >
            {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
          </button>

          <NotificationBellControl />

          <HeaderProfileControl theme={theme} onToggleTheme={toggleTheme} />

          <button
            className="mobile-menu"
            type="button"
            aria-label={mobileOpen ? "Menyuni yopiş" : "Menyuni oçiş"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((open) => !open)}
          >
            {mobileOpen ? <X /> : <Menu />}
          </button>
        </div>

        <nav
          className={`mobile-nav ${mobileOpen ? "is-open" : ""}`}
          aria-hidden={!mobileOpen}
          aria-label="Mobil navigatsiya"
        >
          <Link href="/" onClick={() => setMobileOpen(false)}>
            Boş sahifa
          </Link>
          <Link href="/#courses" onClick={() => setMobileOpen(false)}>
            Kurslar
          </Link>
          <Link href="/#bundles" onClick={() => setMobileOpen(false)}>
            Paketlar
          </Link>
          <Link
            href="/teachers"
            className="is-active-nav"
            onClick={() => setMobileOpen(false)}
          >
            Ustozlar
          </Link>
          <Link href="/leaderboard" onClick={() => setMobileOpen(false)}>
            Reyting
          </Link>
          <Link href="/xp" onClick={() => setMobileOpen(false)}>
            XP va Level
          </Link>
          <Link href="/quiz" onClick={() => setMobileOpen(false)}>
            Interactive Quiz
          </Link>
          <Link href="/certificates" onClick={() => setMobileOpen(false)}>
            Sertifikatlar
          </Link>
          <button
            className="mobile-theme-toggle"
            type="button"
            onClick={toggleTheme}
          >
            {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
            {theme === "light" ? "Tungi rejim" : "Kunduzgi rejim"}
          </button>
          {user?.role === "instructor" && (
            <Link
              className="mobile-nav-cta"
              href="/admin"
              onClick={() => setMobileOpen(false)}
            >
              Admin paneli <ArrowRight size={15} />
            </Link>
          )}
        </nav>
      </header>

      <section className="section-wrap teachers-section teachers-section-solo">
        <div className="teachers-page-head teachers-page-head-center">
          <div className="teachers-kicker">
            <span>USTOZLAR JAMOASI</span>
            <span aria-hidden="true">·</span>
            <span>LEVEL ACADEMY</span>
          </div>
          <h1>
            Amaliy tajribaga ega <span>ustozlar</span> bilan örganing
          </h1>
        </div>

        <div className="teachers-solo-wrap">
          <Link
            href="/teachers/abdokimov-zoxid"
            className="teacher-portrait-card teacher-portrait-card-link"
            aria-label="Abdokimov Zoxid sahifasini oçiş"
          >
            <div className="teacher-portrait-media">
              {!imgFailed ? (
                <img
                  src={TEACHER_PORTRAIT_SRC}
                  alt="Abdokimov Zoxid"
                  onError={() => setImgFailed(true)}
                />
              ) : (
                <div className="teacher-portrait-fallback" aria-hidden="true">
                  <span>AZ</span>
                </div>
              )}
            </div>

            <div className="teacher-portrait-scrim" aria-hidden="true" />

            <div className="teacher-portrait-body">
              <div className="teacher-name-row">
                <h2>Abdokimov Zoxid</h2>
                <VerifiedCheckSeal />
              </div>

              <p className="teacher-card-bio">
                LEVEL Academy asosçisi · AI, Kompyuter savodxonligi va zamonaviy
                IT amaliyotçi ustozi.
              </p>

              <div className="teacher-card-footer">
                <div
                  className="teacher-card-stats"
                  aria-label="Ustoz körsatkiçlari"
                >
                  <span title="Faol öquvçilar">
                    <Users size={15} />
                    <strong>312+</strong>
                  </span>
                  <span title="Video darslar">
                    <BookOpen size={15} />
                    <strong>{totalDisplayedLessons}</strong>
                  </span>
                </div>

                <span className="teacher-card-cta">
                  <span>Batafsil</span>
                  <Plus size={16} />
                </span>
              </div>
            </div>
          </Link>
        </div>
      </section>

      <footer className="footer">
        <Link className="brand level-brand" href="/">
          <img
            className="level-logo-image footer-level-logo"
            src="/images/level-academy-logo.png"
            alt="LEVEL Academy"
          />
        </Link>
        <span>© 2026 LEVEL Academy · Barça huquqlar himoyalangan</span>
        <Link href="/">Boş sahifaga qaytiş</Link>
      </footer>
    </main>
  );
}
