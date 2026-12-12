"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Menu,
  X,
  Sparkles,
  Star,
  Trophy,
  Zap,
  Award,
  Sun,
  Moon,
  Monitor,
  FileSpreadsheet,
  BrainCircuit,
  Languages,
  Car,
  Code2,
  Server,
  BookOpen,
  Palette,
  Briefcase,
  Search,
  PlayCircle,
  Building2,
  Check,
  Layers,
  Users,
  CheckCircle2,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Gamepad2,
} from "lucide-react";
import {
  CorporateRequestRecord,
  CourseBundleRecord,
  CourseInfo,
  computeBundlePricing,
  computeCourseRatingStats,
  formatSom,
  getCorporateDiscountPercent,
  loadPortalLessons,
  parsePriceValue,
  savePortalUser,
} from "@/lib/academy-data";
import { auth } from "@/lib/firebase-client";
import { submitCorporateRequestToFirestore } from "@/lib/firebase-sync";
import {
  useAcademyCourses,
  useCourseBundles,
  useCourseReviews,
  usePortalLessons,
} from "@/lib/use-courses";
import CourseModal from "@/app/components/CourseModal";
import CourseCheckoutModal from "@/app/components/CourseCheckoutModal";
import SantaSkyPromo from "@/app/components/SantaSkyPromo";
import {
  GlobalSearchControl,
  HeaderProfileControl,
  NotificationBellControl,
  usePortalAuthState,
  useStickyHeaderScrolled,
} from "@/app/components/HeaderProfileMenu";

const COURSE_ICONS: Record<string, typeof Monitor> = {
  computer: Monitor,
  office: FileSpreadsheet,
  ai: BrainCircuit,
  english: Languages,
  traffic: Car,
  frontend: Code2,
  backend: Server,
  cybersecurity: ShieldCheck,
  book: BookOpen,
  design: Palette,
  business: Briefcase,
};

function splitCourseHeadline(title: string): [string, string] {
  const clean = title.trim();
  const map: Record<string, [string, string]> = {
    "Kompyuter savodxonligi": ["Kompyuter", "savodxonligi"],
    "Office dasturlari": ["Office", "dasturlari"],
    "AI mutaxassisi": ["AI", "mutaxassisi"],
    "Ingliz tili": ["Ingliz", "tili"],
    "Yöl harakati qoidalari": ["Yöl harakati", "qoidalari"],
    "Yo‘l harakati qoidalari": ["Yöl harakati", "qoidalari"],
    Frontend: ["Frontend", "dasturlaş"],
    Backend: ["Backend", "tizimlar"],
    Kiberxavfsizlik: ["Kiber", "xavfsizlik"],
  };
  if (map[clean]) return map[clean];
  const words = clean.split(/\s+/);
  if (words.length <= 1) return [clean, "kursi"];
  return [words.slice(0, -1).join(" "), words[words.length - 1]];
}

export default function Home() {
  const courses = useAcademyCourses();
  const bundles = useCourseBundles();
  const lessons = usePortalLessons();
  const allReviews = useCourseReviews();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [searchQuery, setSearchQuery] = useState("");
  const [courseFilter, setCourseFilter] = useState<
    "all" | "active" | "freeTrial" | "aiTech" | "officeLang" | "soon"
  >("all");
  const [mobileDeckIdx, setMobileDeckIdx] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [isDraggingMarquee, setIsDraggingMarquee] = useState(false);
  const marqueeTrackRef = useRef<HTMLDivElement | null>(null);
  const marqueeOffsetRef = useRef(0);
  const marqueeNudgeRef = useRef(0);
  const marqueePausedRef = useRef(false);
  const marqueeDragRef = useRef({
    active: false,
    startX: 0,
    startOffset: 0,
    moved: false,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [modalCourse, setModalCourse] = useState<CourseInfo>(courses[0]);
  const [modalTab, setModalTab] = useState<"details" | "enroll">("details");
  const [checkoutBundle, setCheckoutBundle] =
    useState<CourseBundleRecord | null>(null);
  const [corpModalOpen, setCorpModalOpen] = useState(false);
  const [corpOrgName, setCorpOrgName] = useState("");
  const [corpContactName, setCorpContactName] = useState("");
  const [corpContactPhone, setCorpContactPhone] = useState("");
  const [corpCourseId, setCorpCourseId] = useState("computer");
  const [corpSeats, setCorpSeats] = useState(10);
  const [corpNote, setCorpNote] = useState("");
  const [corpSubmitting, setCorpSubmitting] = useState(false);
  const [corpError, setCorpError] = useState("");
  const [corpSubmitted, setCorpSubmitted] =
    useState<CorporateRequestRecord | null>(null);
  const { user } = usePortalAuthState();
  const isScrolled = useStickyHeaderScrolled();

  const activeBundles = useMemo(
    () => bundles.filter((b) => b.active),
    [bundles],
  );

  const corpCourse =
    courses.find((c) => c.id === corpCourseId) ?? courses[0];
  const corpDiscountPercent = getCorporateDiscountPercent(corpSeats);
  const corpBaseUnitSom = parsePriceValue(corpCourse?.oneTimePrice ?? "290 000");
  const corpGrossSom = corpBaseUnitSom * Math.max(3, corpSeats);
  const corpFinalSom = Math.round(
    (corpGrossSom * (100 - corpDiscountPercent)) / 100,
  );
  const corpSavingsSom = Math.max(0, corpGrossSom - corpFinalSom);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const courseIdsWithTrial = useMemo(() => {
    const set = new Set<string>();
    lessons.forEach((l) => {
      if (l.status === "ready") set.add(l.courseId);
    });
    courses.forEach((c) => {
      if (!c.comingSoon && c.trialVideoRef) set.add(c.id);
    });
    return set;
  }, [courses, lessons]);

  const filterCounts = useMemo(() => {
    const aiTechIds = new Set(["ai", "frontend", "backend", "cybersecurity", "computer"]);
    const officeLangIds = new Set(["office", "english", "traffic"]);
    return {
      all: courses.length,
      active: courses.filter((c) => !c.comingSoon).length,
      freeTrial: courses.filter((c) => !c.comingSoon && courseIdsWithTrial.has(c.id)).length,
      aiTech: courses.filter((c) => aiTechIds.has(c.id)).length,
      officeLang: courses.filter((c) => officeLangIds.has(c.id)).length,
      soon: courses.filter((c) => Boolean(c.comingSoon)).length,
    };
  }, [courses, courseIdsWithTrial]);

  const filteredCourses = useMemo(() => {
    const aiTechIds = new Set(["ai", "frontend", "backend", "cybersecurity", "computer"]);
    const officeLangIds = new Set(["office", "english", "traffic"]);
    const byStatus = courses.filter((course) => {
      if (courseFilter === "active") return !course.comingSoon;
      if (courseFilter === "freeTrial")
        return !course.comingSoon && courseIdsWithTrial.has(course.id);
      if (courseFilter === "aiTech") return aiTechIds.has(course.id);
      if (courseFilter === "officeLang") return officeLangIds.has(course.id);
      if (courseFilter === "soon") return Boolean(course.comingSoon);
      return true;
    });
    if (!normalizedQuery) return byStatus;
    return byStatus.filter((course) => {
      const textHit =
        course.title.toLowerCase().includes(normalizedQuery) ||
        course.description.toLowerCase().includes(normalizedQuery) ||
        course.tag.toLowerCase().includes(normalizedQuery) ||
        course.modules.some(
          (m) =>
            m.title.toLowerCase().includes(normalizedQuery) ||
            m.summary.toLowerCase().includes(normalizedQuery),
        );
      const lessonHit = lessons.some(
        (l) =>
          l.courseId === course.id &&
          (l.title.toLowerCase().includes(normalizedQuery) ||
            l.shortDescription.toLowerCase().includes(normalizedQuery)),
      );
      return textHit || lessonHit;
    });
  }, [courses, courseFilter, courseIdsWithTrial, lessons, normalizedQuery]);

  const matchingLessons = useMemo(() => {
    if (normalizedQuery.length < 2) return [];
    return lessons
      .filter(
        (l) =>
          l.title.toLowerCase().includes(normalizedQuery) ||
          l.shortDescription.toLowerCase().includes(normalizedQuery),
      )
      .sort((a, b) => (a.status === b.status ? 0 : a.status === "ready" ? -1 : 1))
      .slice(0, 6);
  }, [lessons, normalizedQuery]);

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

  // Smooth scroll-reveal for sections & staggered cards (GPU-accelerated, respects reduced motion)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const nodes = Array.from(
      document.querySelectorAll<HTMLElement>("[data-reveal]"),
    );
    if (nodes.length === 0) return;

    const prefersReduced = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (prefersReduced || typeof IntersectionObserver === "undefined") {
      nodes.forEach((el) => el.classList.add("is-revealed"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -32px 0px" },
    );

    nodes.forEach((el) => {
      if (el.classList.contains("is-revealed")) return;
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.96) {
        el.classList.add("is-revealed");
      } else {
        observer.observe(el);
      }
    });

    return () => observer.disconnect();
  }, [activeBundles.length, filteredCourses.length]);

  const handleCardTiltMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === "touch") return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = ((px - 0.5) * 9).toFixed(2);
    const rx = ((0.5 - py) * 7.5).toFixed(2);
    el.style.setProperty("--tilt-rx", `${rx}deg`);
    el.style.setProperty("--tilt-ry", `${ry}deg`);
    el.style.setProperty("--shine-x", `${(px * 100).toFixed(1)}%`);
    el.style.setProperty("--shine-y", `${(py * 100).toFixed(1)}%`);
  };

  const handleCardTiltLeave = (e: React.PointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    el.style.setProperty("--tilt-rx", "0deg");
    el.style.setProperty("--tilt-ry", "0deg");
    el.style.setProperty("--shine-x", "50%");
    el.style.setProperty("--shine-y", "50%");
  };

  const isMarqueeLoopActive =
    filteredCourses.length > 2 && !normalizedQuery && courseFilter === "all";

  useEffect(() => {
    marqueeOffsetRef.current = 0;
    marqueeNudgeRef.current = 0;
    if (marqueeTrackRef.current) {
      marqueeTrackRef.current.style.transform = "translate3d(0px, 0, 0)";
    }
  }, [courseFilter, filteredCourses.length, isMarqueeLoopActive]);

  useEffect(() => {
    if (!isMarqueeLoopActive) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const track = marqueeTrackRef.current;
      if (track) {
        const halfWidth = track.scrollWidth / 2;
        if (halfWidth > 0) {
          if (!marqueeDragRef.current.active) {
            if (!marqueePausedRef.current && !prefersReducedMotion) {
              marqueeOffsetRef.current -= 46 * dt;
            }
            if (Math.abs(marqueeNudgeRef.current) > 0.4) {
              const delta = marqueeNudgeRef.current * Math.min(1, dt * 11);
              marqueeOffsetRef.current += delta;
              marqueeNudgeRef.current -= delta;
            } else {
              marqueeNudgeRef.current = 0;
            }
          }

          while (marqueeOffsetRef.current <= -halfWidth) {
            marqueeOffsetRef.current += halfWidth;
          }
          while (marqueeOffsetRef.current > 0) {
            marqueeOffsetRef.current -= halfWidth;
          }

          track.style.transform = `translate3d(${marqueeOffsetRef.current.toFixed(2)}px, 0, 0)`;
        }
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [isMarqueeLoopActive]);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const drag = marqueeDragRef.current;
      if (!drag.active) return;
      const dx = e.clientX - drag.startX;
      if (Math.abs(dx) > 5) {
        drag.moved = true;
      }
      marqueeOffsetRef.current = drag.startOffset + dx;
    };

    const stopDrag = () => {
      if (!marqueeDragRef.current.active) return;
      marqueeDragRef.current.active = false;
      setIsDraggingMarquee(false);
      window.setTimeout(() => {
        marqueeDragRef.current.moved = false;
      }, 80);
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", stopDrag);
    window.addEventListener("pointercancel", stopDrag);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", stopDrag);
      window.removeEventListener("pointercancel", stopDrag);
    };
  }, []);

  useEffect(() => {
    if (!corpModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCorpModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [corpModalOpen]);

  const toggleTheme = () =>
    setTheme((current) => (current === "light" ? "dark" : "light"));

  const openCourseModal = (
    course: CourseInfo,
    tab: "details" | "enroll" = "details",
  ) => {
    loadPortalLessons();
    setModalCourse(course);
    setModalTab(tab);
    setModalOpen(true);
    setMobileOpen(false);
  };

  return (
    <main id="top">
      <div className="site-background" aria-hidden="true" />
      <Link href="/winter-game" className="announcement announcement-game-link">
        <Gamepad2 size={14} />
        <span>
          Yangi Yil Kuryeri 3D · 1-yanvar pre-order uçun -20% gaça promokod yuting
        </span>
        <ArrowRight size={14} />
      </Link>

      <header className={`site-header ${isScrolled ? "is-scrolled" : ""}`}>
        <a
          className="brand level-brand"
          href="#top"
          aria-label="LEVEL Academy boş sahifasi"
        >
          <img
            className="level-logo-image"
            src="/images/level-academy-logo.png"
            alt="LEVEL Academy"
          />
        </a>

        <nav className="desktop-nav" aria-label="Asosiy navigatsiya">
          <a href="#about">Akademiya haqida</a>
          <a href="#courses">Kurslar</a>
          <a href="#bundles">Paketlar</a>
          <Link href="/teachers">Ustozlar</Link>
          <a href="#corporate">Korporativ</a>
          <a href="#join">Boğlaniş</a>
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
          <a href="#about" onClick={() => setMobileOpen(false)}>
            Akademiya
          </a>
          <a href="#courses" onClick={() => setMobileOpen(false)}>
            Kurslar
          </a>
          <a href="#bundles" onClick={() => setMobileOpen(false)}>
            Paketlar
          </a>
          <Link href="/teachers" onClick={() => setMobileOpen(false)}>
            Ustozlar
          </Link>
          <Link href="/leaderboard" onClick={() => setMobileOpen(false)}>
            Reyting
          </Link>
          <Link href="/xp" onClick={() => setMobileOpen(false)}>
            XP va Level
          </Link>
          <Link href="/quiz" onClick={() => setMobileOpen(false)}>
            Quiz testlar
          </Link>
          <Link href="/certificates" onClick={() => setMobileOpen(false)}>
            Sertifikatlar
          </Link>
          <a href="#corporate" onClick={() => setMobileOpen(false)}>
            Korporativ
          </a>
          <a href="#join" onClick={() => setMobileOpen(false)}>
            Boğlaniş
          </a>
          <Link
            href="/winter-game"
            className="mobile-nav-featured"
            onClick={() => setMobileOpen(false)}
          >
            <span className="mobile-nav-featured-label">
              <Gamepad2 size={14} />
              3D Öyin (-20%)
            </span>
            <ArrowRight size={13} />
          </Link>
          {user && (
            <>
              <Link
                className="mobile-nav-login"
                href="/profile?tab=passport"
                onClick={() => setMobileOpen(false)}
              >
                LEVEL Pasport
              </Link>
              <Link
                className="mobile-nav-login"
                href="/profile/settings"
                onClick={() => setMobileOpen(false)}
              >
                Sozlamalar
              </Link>
              {user.role === "instructor" && (
                <>
                  <Link
                    className="mobile-nav-cta"
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                  >
                    Admin <ArrowRight size={13} />
                  </Link>
                  <Link
                    className="mobile-nav-login"
                    href="/portal"
                    onClick={() => setMobileOpen(false)}
                  >
                    Ustoz
                  </Link>
                </>
              )}
              <button
                type="button"
                className="mobile-nav-login"
                onClick={() => {
                  setMobileOpen(false);
                  if (user.role === "instructor") {
                    fetch("/api/auth/admin", {
                      method: "DELETE",
                      headers: { "X-Requested-With": "fetch" },
                      credentials: "same-origin",
                    }).catch(() => {});
                  }
                  savePortalUser(null);
                }}
              >
                Çiqiş
              </button>
            </>
          )}
        </nav>
      </header>

      <section className="hero hero-with-sky-promo">
        <SantaSkyPromo />
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="eyebrow-dot" /> KELAJAK SARI BIRINÇI QADAM
          </div>
          <h1 className="hero-title-shine">
            BILIM SARI
            <br />
            <span>YANGI</span> <em>UFQLAR.</em>
          </h1>
          <p className="hero-description">
            Orzularingiz sari yöl oçadigan bilimlar, ilhomlantiruvçi ustozlar va
            siz kabi izlanuvçilar bilan birga rivojlaning.
          </p>
          <div className="hero-actions">
            <a className="button-primary" href="#courses">
              Kurslarni köriş <ArrowRight size={17} />
            </a>
            <a className="button-quiet" href="#about">
              <span className="play-icon">▶</span> Akademiya bilan tanişiş
            </a>
          </div>
          <div className="hero-proof">
            <div className="avatar-stack">
              <span>あ</span>
              <span>学</span>
              <span>夢</span>
              <b>+</b>
            </div>
            <div>
              <strong>Birgalikda örganamiz</strong>
              <small>Har bir qadam — yangi imkoniyat</small>
            </div>
          </div>
        </div>

        <div
          className="hero-art"
          aria-label="Anime-ilhomlantirilgan akademiya tasviri"
        >
          <div className="art-sun" />
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="floating-note note-top">
            <Sparkles size={15} /> KATTA ORZU QILING
          </div>
          <div className="floating-note note-bottom">
            <span className="note-star">✦</span> HIKOYAINGIZ — ÖZ OSMONINGIZ
          </div>
          <div className="art-stage">
            <svg
              className="character-outline-filter"
              aria-hidden="true"
              width="0"
              height="0"
              style={{ position: "absolute" }}
            >
              <defs>
                <filter
                  id="character-outline-stroke"
                  x="-20%"
                  y="-20%"
                  width="140%"
                  height="140%"
                  colorInterpolationFilters="sRGB"
                >
                  <feMorphology
                    in="SourceAlpha"
                    operator="dilate"
                    radius="2.2"
                    result="expandedAlpha"
                  />
                  <feComposite
                    in="expandedAlpha"
                    in2="SourceAlpha"
                    operator="out"
                    result="outerEdge"
                  />
                  <feFlood floodColor="#f2feff" result="coreColor" />
                  <feComposite
                    in="coreColor"
                    in2="outerEdge"
                    operator="in"
                    result="whiteCore"
                  />
                  <feFlood floodColor="#3be0ff" result="cyanGlowColor" />
                  <feComposite
                    in="cyanGlowColor"
                    in2="outerEdge"
                    operator="in"
                    result="cyanEdge"
                  />
                  <feGaussianBlur
                    in="cyanEdge"
                    stdDeviation="3.4"
                    result="softCyanGlow"
                  />
                  <feMerge>
                    <feMergeNode in="softCyanGlow" />
                    <feMergeNode in="whiteCore" />
                  </feMerge>
                </filter>
              </defs>
            </svg>

            <div className="stage-halo" />
            <div className="academy-building">
              <div className="building-roof" />
              <div className="building-top">
                <span />
                <span />
                <span />
              </div>
              <div className="building-body">
                <i />
                <i />
                <i />
                <i />
                <i />
              </div>
              <div className="building-door" />
            </div>

            <div className="hero-anime-wrap">
              <img
                className="hero-anime-image"
                src="/images/hero-anime.png"
                alt="LEVEL Academy anime qahramoni"
              />
              <img
                className="hero-anime-edge-light"
                src="/images/hero-anime.png"
                alt=""
                aria-hidden="true"
              />
            </div>

            <div className="cloud cloud-left" />
            <div className="cloud cloud-right" />
            <div className="art-caption">
              <span>LEVEL</span>
              <small>OSMON SIZNIKI</small>
            </div>
          </div>
          <div className="art-index">ILLUSTRATION / 001</div>
        </div>

        <a href="#about" className="scroll-cue">
          <span>
            <ArrowDown size={15} />
          </span>{" "}
          PASTGA ÖTIB, KAŞF ETING
        </a>
      </section>

      <section className="intro section-wrap reveal-block" id="about" data-reveal="up">
        <div className="section-kicker">01 / BIZNING FALSAFAMIZ</div>
        <div className="intro-content">
          <h2>
            Örganiş — bu
            <br />
            <span>öz olamingizni</span> yaratiş.
          </h2>
          <div className="intro-text">
            <p>
              Har bir katta hikoya kiçik bir qadamdan boşlanadi. Biz bu yölni
              ilhom, amaliy bilim va hamjamiyat yordamida osonlaştiramiz.
            </p>
            <a href="#experience" className="text-link">
              Akademiya haqida batafsil <ArrowRight size={16} />
            </a>
          </div>
        </div>
      </section>

      <section className="courses section-wrap reveal-block" id="courses" data-reveal="up">
        <div className="section-heading">
          <div>
            <div className="section-kicker">02 / ÖZ YÖLINGIZNI TOPING</div>
            <h2>
              Qaysi yöl <span>sizni çorlaydi?</span>
            </h2>
          </div>
          <button
            type="button"
            className="text-link course-all-btn"
            onClick={() => openCourseModal(courses[0], "details")}
          >
            Barça kurslar <ArrowRight size={16} />
          </button>
        </div>

        <div className="home-search-panel">
          <div className="home-search-input-wrap">
            <Search size={18} className="home-search-icon" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setMobileDeckIdx(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape" && searchQuery) {
                  setSearchQuery("");
                }
              }}
              placeholder="Kurs yoki dars mavzusini qidiring (Excel, AI, Kompyuter, Frontend)..."
              aria-label="Kurslar va darslarni qidiriş"
            />
            {searchQuery && (
              <button
                type="button"
                className="home-search-clear"
                onClick={() => setSearchQuery("")}
                aria-label="Qidiruvni tozalaş"
              >
                <X size={15} />
              </button>
            )}
          </div>

          <div className="home-quick-topics" role="group" aria-label="Tezkor mavzular">
            <span className="home-quick-topics-label">Tezkor:</span>
            {["Kompyuter", "Excel", "AI", "Frontend", "Ingliz tili"].map((topic) => {
              const active = normalizedQuery === topic.toLowerCase();
              return (
                <button
                  key={topic}
                  type="button"
                  className={`home-quick-topic-btn${active ? " is-active" : ""}`}
                  onClick={() => {
                    setSearchQuery(active ? "" : topic);
                    setCourseFilter("all");
                    setMobileDeckIdx(0);
                  }}
                >
                  {topic}
                </button>
              );
            })}
          </div>

          {normalizedQuery && (
            <div className="home-search-meta-row">
              <span>
                {filteredCourses.length} ta kurs
                {matchingLessons.length > 0
                  ? ` · ${matchingLessons.length} ta dars mavzusi topildi`
                  : ""}
              </span>
              <button
                type="button"
                className="home-search-reset-link"
                onClick={() => {
                  setSearchQuery("");
                  setCourseFilter("all");
                }}
              >
                Tozalaş
              </button>
            </div>
          )}

          {normalizedQuery && filteredCourses.length > 0 && (
            <div className="home-search-quick-courses" aria-label="Mos kurslar">
              {filteredCourses.slice(0, 4).map((course) => (
                <button
                  key={course.id}
                  type="button"
                  className="home-search-course-hit"
                  onClick={() => openCourseModal(course, "details")}
                >
                  <span className="home-search-course-title">{course.title}</span>
                  <span className="home-search-course-meta tabular-nums">
                    {course.comingSoon ? "Tez kunda" : course.oneTimePrice}
                    <ArrowRight size={12} />
                  </span>
                </button>
              ))}
            </div>
          )}

          {matchingLessons.length > 0 && (
            <div className="home-search-lessons">
              {matchingLessons.map((lesson) => {
                const parentCourse = courses.find((c) => c.id === lesson.courseId);
                return (
                  <Link
                    key={lesson.id}
                    href={`/courses/${lesson.courseId}?lesson=${lesson.id}`}
                    className="home-search-lesson-chip"
                  >
                    <PlayCircle size={14} />
                    <span>
                      <strong>{lesson.title}</strong>
                      <small>{parentCourse?.title ?? lesson.courseId}</small>
                    </span>
                    <ArrowRight size={13} />
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div className="course-filter-bar" role="tablist" aria-label="Kurslarni saralaş">
          {(
            [
              { id: "all", label: `Barçasi (${filterCounts.all})` },
              { id: "active", label: `Faol (${filterCounts.active})` },
              { id: "freeTrial", label: `Bepul sinov (${filterCounts.freeTrial})` },
              { id: "aiTech", label: `AI va IT (${filterCounts.aiTech})` },
              { id: "officeLang", label: `Ofis va Til (${filterCounts.officeLang})` },
              { id: "soon", label: `Tez kunda (${filterCounts.soon})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={courseFilter === tab.id}
              className={courseFilter === tab.id ? "is-active" : ""}
              onClick={() => {
                setCourseFilter(tab.id);
                setMobileDeckIdx(0);
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {filteredCourses.length === 0 ? (
          <div className="home-search-empty">
            <Search size={26} />
            <h3>“{searchQuery.trim() || "Tanlangan filter"}” böyiça kurs yoki dars topilmadi</h3>
            <p>
              Boşqa kalit söz kiriting yoki barça yönalişlarni qayta köriş uçun
              qidiruvni tozalang.
            </p>
            <button
              type="button"
              className="button-primary"
              onClick={() => {
                setSearchQuery("");
                setCourseFilter("all");
                setMobileDeckIdx(0);
              }}
            >
              Barça kurslarni köriş
            </button>
          </div>
        ) : (
          <>
            {/* Desktop & Tablet (> 760px): Continuous rotating + draggable tilted marquee (Image 2 design) */}
            <div className="course-desktop-marquee-wrap">
              {isMarqueeLoopActive ? (
                <>
                  <div
                    className={`course-marquee-viewport${isDraggingMarquee ? " is-dragging" : ""}`}
                    onMouseEnter={() => {
                      marqueePausedRef.current = true;
                    }}
                    onMouseLeave={() => {
                      marqueePausedRef.current = false;
                    }}
                    onFocusCapture={() => {
                      marqueePausedRef.current = true;
                    }}
                    onBlurCapture={() => {
                      marqueePausedRef.current = false;
                    }}
                    onPointerDown={(e) => {
                      if (e.button !== 0) return;
                      marqueeNudgeRef.current = 0;
                      marqueeDragRef.current = {
                        active: true,
                        startX: e.clientX,
                        startOffset: marqueeOffsetRef.current,
                        moved: false,
                      };
                      setIsDraggingMarquee(true);
                    }}
                    onWheel={(e) => {
                      if (
                        Math.abs(e.deltaX) > Math.abs(e.deltaY) &&
                        Math.abs(e.deltaX) > 1
                      ) {
                        marqueeOffsetRef.current -= e.deltaX;
                      }
                    }}
                  >
                    <div className="course-marquee-track" ref={marqueeTrackRef}>
                      {[0, 1].map((copyIdx) =>
                        filteredCourses.map((course) => {
                          const readyLessons = lessons.filter(
                            (l) => l.courseId === course.id && l.status === "ready",
                          ).length;
                          const [titleMain, titleSub] = splitCourseHeadline(course.title);
                          const statusText = course.comingSoon ? "Tez kunda" : "Faol kurs";

                          return (
                            <article
                              className={`course-marquee-card tilt-card${course.comingSoon ? " is-soon" : ""}`}
                              key={`${copyIdx}-${course.id}`}
                              aria-hidden={copyIdx === 1}
                              onPointerMove={handleCardTiltMove}
                              onPointerLeave={handleCardTiltLeave}
                            >
                              <Link
                                href={`/courses/${course.id}`}
                                tabIndex={copyIdx === 1 ? -1 : undefined}
                                draggable={false}
                                className="course-marquee-trigger"
                                aria-label={`${course.title} — yuklangan darslarni köriş`}
                                onClick={(e) => {
                                  if (marqueeDragRef.current.moved) {
                                    e.preventDefault();
                                  }
                                }}
                              >
                                <div className="course-marquee-copy">
                                  <div className="course-marquee-meta">
                                    <span>{course.number}</span>
                                    <span aria-hidden="true"> · </span>
                                    <span className={course.comingSoon ? "is-soon-label" : ""}>
                                      {statusText}
                                    </span>
                                  </div>

                                  <h3 className="course-marquee-title">
                                    <span className="course-title-main">{titleMain}</span>
                                    <span className="course-title-sub">{titleSub}</span>
                                  </h3>

                                  <div className="course-card-znachoks">
                                    <span className="course-price-znachok">
                                      {course.oneTimePrice}
                                    </span>
                                    {course.id === "computer" && (
                                      <span className="course-bonus-znachok">
                                        +Office bepul
                                      </span>
                                    )}
                                  </div>

                                  <div className="course-marquee-cta">
                                    <span className="course-circle-arrow" aria-hidden="true">
                                      <ArrowUpRight size={15} />
                                    </span>
                                    <span className="course-cta-text">
                                      {course.comingSoon ? "TEZ KUNDA" : "BATAFSIL"}
                                    </span>
                                    {readyLessons > 0 && (
                                      <span className="course-desktop-price">
                                        · {readyLessons} dars
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <div className="course-marquee-media">
                                  <img
                                    src={course.image}
                                    alt={copyIdx === 1 ? "" : course.title}
                                    draggable={false}
                                  />
                                </div>
                              </Link>
                            </article>
                          );
                        }),
                      )}
                    </div>
                  </div>
                  <div className="course-marquee-controls">
                    <button
                      type="button"
                      className="course-marquee-nav-btn"
                      onClick={() => {
                        marqueeNudgeRef.current += 348;
                      }}
                      aria-label="Kurslarni çapga suriş"
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <button
                      type="button"
                      className="course-marquee-nav-btn"
                      onClick={() => {
                        marqueeNudgeRef.current -= 348;
                      }}
                      aria-label="Kurslarni öngga suriş"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                </>
              ) : (
                <div className="course-marquee-static">
                  {filteredCourses.map((course) => {
                    const readyLessons = lessons.filter(
                      (l) => l.courseId === course.id && l.status === "ready",
                    ).length;
                    const [titleMain, titleSub] = splitCourseHeadline(course.title);
                    const statusText = course.comingSoon ? "Tez kunda" : "Faol kurs";

                    return (
                      <article
                        className={`course-marquee-card tilt-card${course.comingSoon ? " is-soon" : ""}`}
                        key={`static-${course.id}`}
                        onPointerMove={handleCardTiltMove}
                        onPointerLeave={handleCardTiltLeave}
                      >
                        <Link
                          href={`/courses/${course.id}`}
                          className="course-marquee-trigger"
                          aria-label={`${course.title} — yuklangan darslarni köriş`}
                        >
                          <div className="course-marquee-copy">
                            <div className="course-marquee-meta">
                              <span>{course.number}</span>
                              <span aria-hidden="true"> · </span>
                              <span className={course.comingSoon ? "is-soon-label" : ""}>
                                {statusText}
                              </span>
                            </div>

                            <h3 className="course-marquee-title">
                              <span className="course-title-main">{titleMain}</span>
                              <span className="course-title-sub">{titleSub}</span>
                            </h3>

                            <div className="course-card-znachoks">
                              <span className="course-price-znachok">
                                {course.oneTimePrice}
                              </span>
                              {course.id === "computer" && (
                                <span className="course-bonus-znachok">
                                  +Office bepul
                                </span>
                              )}
                            </div>

                            <div className="course-marquee-cta">
                              <span className="course-circle-arrow" aria-hidden="true">
                                <ArrowUpRight size={15} />
                              </span>
                              <span className="course-cta-text">
                                {course.comingSoon ? "TEZ KUNDA" : "BATAFSIL"}
                              </span>
                              {readyLessons > 0 && (
                                <span className="course-desktop-price">
                                  · {readyLessons} dars
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="course-marquee-media">
                            <img src={course.image} alt={course.title} />
                          </div>
                        </Link>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Mobile (<= 760px): Stacked overlapping card deck (Image 1 design) */}
            <div className="course-mobile-deck-section">
              {normalizedQuery ? (
                <div className="course-mobile-search-list">
                  {filteredCourses.map((course) => {
                    const Icon =
                      COURSE_ICONS[course.iconKey ?? course.id] ?? BookOpen;
                    const ratingStats = computeCourseRatingStats(course.id, allReviews);
                    const statusText = course.comingSoon ? "Tez kunda" : "Faol kurs";
                    return (
                      <article
                        className={`course-deck-card is-front${course.comingSoon ? " is-soon" : ""}`}
                        key={`msearch-${course.id}`}
                      >
                        <Link href={`/courses/${course.id}`} className="course-deck-link">
                          <div className="course-deck-stage">
                            <div className="course-deck-stage-top">
                              <span className="course-deck-status">
                                {course.number} · {statusText}
                                {ratingStats.count > 0 ? ` · ★ ${ratingStats.average.toFixed(1)}` : ""}
                              </span>
                              <span className="course-deck-icon" aria-hidden="true">
                                <Icon size={17} />
                              </span>
                            </div>
                            <div className="course-deck-img-wrap">
                              <img src={course.image} alt={course.title} />
                            </div>
                          </div>
                          <div className="course-deck-footer">
                            <div className="course-deck-copy">
                              <h3>{course.title}</h3>
                              <div className="course-deck-znachoks">
                                <span className="course-price-znachok">
                                  {course.oneTimePrice}
                                </span>
                                {course.id === "computer" && (
                                  <span className="course-bonus-znachok">
                                    +Office bepul
                                  </span>
                                )}
                              </div>
                            </div>
                            <span className="course-deck-cta">
                              <PlayCircle size={14} />
                              <span>{course.comingSoon ? "Batafsil" : "Boşlaş"}</span>
                            </span>
                          </div>
                        </Link>
                      </article>
                    );
                  })}
                </div>
              ) : (
                (() => {
                  const total = filteredCourses.length;
                  const safeActive = ((mobileDeckIdx % total) + total) % total;
                  const visibleOffsets = Array.from(
                    { length: Math.min(3, total) },
                    (_, i) => i,
                  );

                  const goPrev = () =>
                    setMobileDeckIdx((prev) => (prev - 1 + total) % total);
                  const goNext = () =>
                    setMobileDeckIdx((prev) => (prev + 1) % total);

                  return (
                    <>
                      <div
                        className="course-mobile-deck"
                        onTouchStart={(e) =>
                          setTouchStartX(e.touches[0]?.clientX ?? null)
                        }
                        onTouchEnd={(e) => {
                          if (touchStartX === null) return;
                          const endX = e.changedTouches[0]?.clientX ?? touchStartX;
                          const diff = endX - touchStartX;
                          if (diff < -36) goNext();
                          else if (diff > 36) goPrev();
                          setTouchStartX(null);
                        }}
                      >
                        {visibleOffsets
                          .slice()
                          .reverse()
                          .map((offset) => {
                            const courseIdx = (safeActive + offset) % total;
                            const course = filteredCourses[courseIdx];
                            const Icon =
                              COURSE_ICONS[course.iconKey ?? course.id] ?? BookOpen;
                            const ratingStats = computeCourseRatingStats(
                              course.id,
                              allReviews,
                            );
                            const statusText = course.comingSoon
                              ? "Tez kunda"
                              : "Faol kurs";
                            const isFront = offset === 0;

                            return (
                              <article
                                key={course.id}
                                className={`course-deck-card deck-pos-${offset}${isFront ? " is-front" : ""}${course.comingSoon ? " is-soon" : ""}`}
                              >
                                {isFront ? (
                                  <Link
                                    href={`/courses/${course.id}`}
                                    className="course-deck-link"
                                    aria-label={`${course.title} — darslarni köriş`}
                                  >
                                    <div className="course-deck-stage">
                                      <div className="course-deck-stage-top">
                                        <span className="course-deck-status">
                                          {course.number} · {statusText}
                                          {ratingStats.count > 0
                                            ? ` · ★ ${ratingStats.average.toFixed(1)}`
                                            : ""}
                                        </span>
                                        <span
                                          className="course-deck-icon"
                                          aria-hidden="true"
                                        >
                                          <Icon size={17} />
                                        </span>
                                      </div>
                                      <div className="course-deck-img-wrap">
                                        <img src={course.image} alt={course.title} />
                                      </div>
                                    </div>
                                    <div className="course-deck-footer">
                                      <div className="course-deck-copy">
                                        <h3>{course.title}</h3>
                                        <div className="course-deck-znachoks">
                                          <span className="course-price-znachok">
                                            {course.oneTimePrice}
                                          </span>
                                          {course.id === "computer" && (
                                            <span className="course-bonus-znachok">
                                              +Office bepul
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                      <span className="course-deck-cta">
                                        <PlayCircle size={14} />
                                        <span>
                                          {course.comingSoon ? "Batafsil" : "Boşlaş"}
                                        </span>
                                      </span>
                                    </div>
                                  </Link>
                                ) : (
                                  <div
                                    role="button"
                                    tabIndex={0}
                                    className="course-deck-link course-deck-peek-btn"
                                    onClick={() => setMobileDeckIdx(courseIdx)}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter" || e.key === " ") {
                                        e.preventDefault();
                                        setMobileDeckIdx(courseIdx);
                                      }
                                    }}
                                    aria-label={`${course.title} kursini oldinga çiqariş`}
                                  >
                                    <div className="course-deck-stage">
                                      <div className="course-deck-stage-top">
                                        <span className="course-deck-status">
                                          {course.number} · {statusText}
                                        </span>
                                        <span
                                          className="course-deck-icon"
                                          aria-hidden="true"
                                        >
                                          <Icon size={17} />
                                        </span>
                                      </div>
                                      <div className="course-deck-img-wrap">
                                        <img src={course.image} alt="" />
                                      </div>
                                    </div>
                                    <div className="course-deck-footer">
                                      <div className="course-deck-copy">
                                        <h3>{course.title}</h3>
                                        <div className="course-deck-znachoks">
                                          <span className="course-price-znachok">
                                            {course.oneTimePrice}
                                          </span>
                                          {course.id === "computer" && (
                                            <span className="course-bonus-znachok">
                                              +Office bepul
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                      <span className="course-deck-cta">
                                        <PlayCircle size={14} />
                                        <span>
                                          {course.comingSoon ? "Batafsil" : "Boşlaş"}
                                        </span>
                                      </span>
                                    </div>
                                  </div>
                                )}
                              </article>
                            );
                          })}
                      </div>

                      {total > 1 && (
                        <div className="course-mobile-deck-nav">
                          <button
                            type="button"
                            className="course-deck-arrow-btn"
                            onClick={goPrev}
                            aria-label="Oldingi kurs"
                          >
                            <ChevronLeft size={18} />
                          </button>
                          <div className="course-deck-dots" role="tablist" aria-label="Kurslar raqami">
                            {filteredCourses.map((c, idx) => (
                              <button
                                key={c.id}
                                type="button"
                                role="tab"
                                aria-selected={idx === safeActive}
                                aria-label={`${c.title} (${idx + 1}/${total})`}
                                className={`course-deck-dot${idx === safeActive ? " is-active" : ""}`}
                                onClick={() => setMobileDeckIdx(idx)}
                              />
                            ))}
                          </div>
                          <button
                            type="button"
                            className="course-deck-arrow-btn"
                            onClick={goNext}
                            aria-label="Keyingi kurs"
                          >
                            <ChevronRight size={18} />
                          </button>
                        </div>
                      )}
                    </>
                  );
                })()
              )}
            </div>
          </>
        )}
      </section>

      {activeBundles.length > 0 && (
        <section className="bundles-section section-wrap reveal-block" id="bundles" data-reveal="up">
          <div className="section-heading">
            <div>
              <div className="section-kicker">03 / SUPER TOPLAMLAR</div>
              <h2>
                Çegirmali kurs <span>paketlari</span>
              </h2>
            </div>
            <span className="bundles-section-note">
              Bir neçta kursni birga olib, 25% gaça tejang
            </span>
          </div>

          <div className="bundles-grid">
            {activeBundles.map((bundle, bundleIdx) => {
              const pricing = computeBundlePricing(bundle, courses);
              return (
                <article
                  key={bundle.id}
                  className={`bundle-card tilt-card reveal-block reveal-stagger-${Math.min(bundleIdx + 1, 5)}`}
                  data-reveal="card"
                  onPointerMove={handleCardTiltMove}
                  onPointerLeave={handleCardTiltLeave}
                >
                  <div className="bundle-card-top">
                    <span className="bundle-badge">
                      <Layers size={13} /> {bundle.badge}
                    </span>
                    <span className="bundle-course-count">
                      {pricing.includedCourses.length} ta kurs · Umrbod kiriş
                    </span>
                  </div>

                  <h3>{bundle.title}</h3>
                  <p className="bundle-subtitle">{bundle.subtitle}</p>

                  <ul className="bundle-courses-list">
                    {pricing.includedCourses.map((c) => (
                      <li key={c.id}>
                        <Check size={14} />
                        <span>{c.title}</span>
                        <small>{c.oneTimePrice}</small>
                      </li>
                    ))}
                  </ul>

                  <div className="bundle-card-footer">
                    <div className="bundle-price-col">
                      <del>{pricing.originalText}</del>
                      <strong>{pricing.finalText}</strong>
                      <small>Tejov: {pricing.savingsText}</small>
                    </div>
                    <button
                      type="button"
                      className="button-primary auth-animated-btn"
                      onClick={() => setCheckoutBundle(bundle)}
                    >
                      Paketni harid qiliş <ArrowRight size={15} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      <section className="corporate-section section-wrap reveal-block" id="corporate" data-reveal="up">
        <div className="corporate-compact-card">
          <div className="corporate-compact-main">
            <div className="section-kicker">04 / KORPORATIV TA’LIM VA JAMOAVIY XARID</div>
            <h2>
              Jamoangizni birgalikda <span>yangi bosqiçga</span> olib çiqing
            </h2>
            <p className="corporate-lead">
              Kompaniyalar, öquv markazlari va maktablar uçun hajmli çegirmalar
              hamda har bir xodim uçun alohida vauçer kodlari taqdim etiladi.
            </p>
            <div className="corporate-compact-tiers">
              <span className="corp-tier-pill">5–9 ta örin · <strong>-15%</strong></span>
              <span className="corp-tier-pill">10–24 ta örin · <strong>-25%</strong></span>
              <span className="corp-tier-pill">25+ ta örin · <strong>-35%</strong></span>
            </div>
          </div>

          <div className="corporate-compact-cta-box">
            <div className="corp-compact-estimate">
              <span>{corpSeats} nafar öquvçi · {corpCourse?.title}</span>
              <strong>{formatSom(corpFinalSom)}</strong>
              {corpSavingsSom > 0 && (
                <small>Tejov: {formatSom(corpSavingsSom)} (-{corpDiscountPercent}%)</small>
              )}
            </div>
            <button
              type="button"
              className="button-primary auth-animated-btn corporate-open-btn"
              onClick={() => setCorpModalOpen(true)}
            >
              <Building2 size={16} />
              <span>Ariza va hisob-kitob</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </section>

      <section
        className="platform-features-section section-wrap reveal-block"
        aria-labelledby="platform-features-title"
        data-reveal="up"
      >
        <div className="platform-features-heading">
          <div>
            <div className="section-kicker">05 / BILIMDAN NATIJAGAÇA</div>
            <h2 id="platform-features-title">
              Örganing. Rivojlaning. <span>Natijangizni köring.</span>
            </h2>
            <p>
              LEVEL Academy’da har bir yutuğingiz qayd etiladi va keyingi
              bosqiç sari yöl oçadi.
            </p>
          </div>
          <span className="platform-features-mark" aria-hidden="true">
            LEVEL <b>✦</b>
          </span>
        </div>
        <div className="platform-features-grid">
          <Link
            href="/leaderboard"
            className="platform-feature-card feature-leaderboard tilt-card reveal-block reveal-stagger-1"
            data-reveal="card"
            onPointerMove={handleCardTiltMove}
            onPointerLeave={handleCardTiltLeave}
          >
            <span className="platform-feature-icon">
              <Trophy size={23} />
            </span>
            <span className="platform-feature-number">01 / RATING</span>
            <strong>Leaderboard</strong>
            <span className="platform-feature-description">
              Öquvçilar reytingini kuzating va TOP-10 safiga kiriş uçun
              harakat qiling.
            </span>
            <span className="platform-feature-link">
              Reytingni köriş <ArrowRight size={15} />
            </span>
          </Link>
          <Link
            href="/xp"
            className="platform-feature-card feature-xp tilt-card reveal-block reveal-stagger-2"
            data-reveal="card"
            onPointerMove={handleCardTiltMove}
            onPointerLeave={handleCardTiltLeave}
          >
            <span className="platform-feature-icon">
              <Zap size={23} />
            </span>
            <span className="platform-feature-number">02 / PROGRESS</span>
            <strong>XP va Level tizimi</strong>
            <span className="platform-feature-description">
              Darslar, testlar va faollik orqali XP yiğing, yangi darajalarga
              kötariling.
            </span>
            <span className="platform-feature-link">
              Progressni köriş <ArrowRight size={15} />
            </span>
          </Link>
          <Link
            href="/quiz"
            className="platform-feature-card feature-quiz tilt-card reveal-block reveal-stagger-3"
            data-reveal="card"
            onPointerMove={handleCardTiltMove}
            onPointerLeave={handleCardTiltLeave}
          >
            <span className="platform-feature-icon">
              <BrainCircuit size={23} />
            </span>
            <span className="platform-feature-number">03 / KNOWLEDGE</span>
            <strong>Interactive Quiz</strong>
            <span className="platform-feature-description">
              Yönalişlar böyiça interaktiv testlarda bilimingizni sinab köring va
              XP ballarini töplang.
            </span>
            <span className="platform-feature-link">
              Testni boşlaş <ArrowRight size={15} />
            </span>
          </Link>
          <Link
            href="/certificates"
            className="platform-feature-card feature-certificate tilt-card reveal-block reveal-stagger-4"
            data-reveal="card"
            onPointerMove={handleCardTiltMove}
            onPointerLeave={handleCardTiltLeave}
          >
            <span className="platform-feature-icon">
              <Award size={23} />
            </span>
            <span className="platform-feature-number">04 / ACHIEVEMENT</span>
            <strong>Digital Certificate</strong>
            <span className="platform-feature-description">
              Kursni muvaffaqiyatli yakunlang va QR-kodli raqamli sertifikatingizni
              oling.
            </span>
            <span className="platform-feature-link">
              Sertifikatlarni köriş <ArrowRight size={15} />
            </span>
          </Link>
          <Link
            href="/winter-game"
            className="platform-feature-card feature-winter-game tilt-card reveal-block reveal-stagger-5"
            data-reveal="card"
            onPointerMove={handleCardTiltMove}
            onPointerLeave={handleCardTiltLeave}
          >
            <span className="platform-feature-icon">
              <Gamepad2 size={23} />
            </span>
            <span className="platform-feature-number">05 / YANGI YIL 3D</span>
            <strong>Yangi Yil Kuryeri</strong>
            <span className="platform-feature-description">
              Coca-Cola bayram çanasida şirinlik yiğing va 1-yanvar kurslari uçun
              3%–20% promokod oling.
            </span>
            <span className="platform-feature-link">
              Öyinni boşlaş <ArrowRight size={15} />
            </span>
          </Link>
        </div>
      </section>

      <section className="join section-wrap reveal-block" id="experience" data-reveal="up">
        <span id="join" className="section-anchor-offset" aria-hidden="true" />
        <div className="join-card experience-unified-card">
          <div className="join-copy">
            <div className="join-kicker-row">
              <span className="join-spark" aria-hidden="true">✦</span>
              <div className="section-kicker">06 / LEVEL TAJRIBASI VA KELAJAK</div>
            </div>
            <h2>
              Faqat dars emas — <em>kelajagingizni</em> kaşf eting.
            </h2>
            <p>
              Har bir kursni amaliy loyihalar bilan özlaştiring, 1 marta tölov
              bilan umrbod foydalaning va yangi imkoniyatlar eşigini oçing.
            </p>
            <ul className="unified-exp-points">
              <li>
                <span>✦</span> Amaliy loyihalar va bosqiçma-bosqiç video darslar
              </li>
              <li>
                <span>✦</span> Har bir mavzudan söng 20 talik interaktiv test
              </li>
              <li>
                <span>✦</span> QR-kodli rasmiy sertifikat va ustozlar yordami
              </li>
            </ul>
            <div className="join-actions-row">
              <button
                type="button"
                className="button-primary"
                onClick={() => openCourseModal(courses[0], "enroll")}
              >
                Kursga röyxatdan ötiş <ArrowRight size={15} />
              </button>
              <a
                className="header-login"
                href="https://t.me/zoxidbe"
                target="_blank"
                rel="noreferrer"
              >
                Telegram
              </a>
            </div>
            <span className="join-foot">
              QIZIQIŞ BILAN ÖRGANING · KELAJAGINGIZ UÇUN YARATILGAN <Star size={12} />
            </span>
          </div>

          <div className="join-media">
            <img
              src="/images/hero-academy-bg.png"
              alt="LEVEL Academy binosi — kunduzgi köriniş"
              className="join-media-img join-media-light"
            />
            <img
              src="/images/hero-academy-bg-night.jpg"
              alt="LEVEL Academy binosi — tungi köriniş"
              className="join-media-img join-media-dark"
            />
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="footer-inner">
          <div className="footer-compact-grid">
            <div className="footer-brand-col">
              <a
                className="footer-slogan-link"
                href="#top"
                aria-label="LEVEL Academy — Level Up Your Skills"
              >
                <img
                  className="footer-slogan-banner footer-slogan-light"
                  src="/images/level-slogan-light.png"
                  alt="LEVEL Academy — Level Up Your Skills"
                />
                <img
                  className="footer-slogan-banner footer-slogan-dark"
                  src="/images/level-slogan-dark.png"
                  alt="LEVEL Academy — Level Up Your Skills"
                />
              </a>
              <p className="footer-tagline">
                Zamonaviy kasblar, AI va IT yönalişlarida amaliy onlayn ta’lim
                platformasi.
              </p>
            </div>

            <div className="footer-links-2col">
              <div className="footer-links-col">
                <h3>Platforma</h3>
                <nav className="footer-nav" aria-label="Platforma havolalari">
                  <a href="#about">Akademiya haqida</a>
                  <a href="#courses">Kurslar</a>
                  <a href="#bundles">Çegirmali paketlar</a>
                  <Link href="/teachers">Ustozlar</Link>
                  <a href="#corporate">Korporativ ta’lim</a>
                </nav>
              </div>

              <div className="footer-links-col">
                <h3>Hisob va Aloqa</h3>
                <nav className="footer-nav" aria-label="Hisob va aloqa havolalari">
                  {user ? (
                    <Link href="/profile">Şaxsiy profil</Link>
                  ) : (
                    <>
                      <Link href="/login">Hisobga kiriş</Link>
                      <Link href="/register">Röyxatdan ötiş</Link>
                    </>
                  )}
                  <Link href="/verify">Sertifikat tekşiriş</Link>
                  <Link href="/help">Yordam va FAQ</Link>
                  <a
                    href="https://t.me/zoxidbe"
                    target="_blank"
                    rel="noreferrer"
                    className="footer-telegram-link"
                  >
                    Telegram aloqa <ArrowRight size={14} />
                  </a>
                </nav>
              </div>
            </div>
          </div>

          <div className="footer-bottom-bar">
            <span>© 2026 LEVEL Academy · Barça huquqlar himoyalangan</span>
            <a className="footer-back-top" href="#top">
              Yuqoriga qaytiş ↑
            </a>
          </div>
        </div>
      </footer>

      {corpModalOpen && (
        <div
          className="academy-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Korporativ ariza va hisob-kitob"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCorpModalOpen(false);
          }}
        >
          <div className="academy-modal corporate-modal-shell">
            <div className="academy-modal-header">
              <div className="corporate-modal-title">
                <Building2 size={18} />
                <div>
                  <strong>Korporativ ariza va hisob-kitob</strong>
                  <small>Jamoaviy çegirma va vauçer kodlarini hisoblang</small>
                </div>
              </div>
              <button
                type="button"
                className="academy-modal-close"
                onClick={() => setCorpModalOpen(false)}
                aria-label="Yopiş"
              >
                <X size={18} />
              </button>
            </div>

            <div className="academy-modal-body">
              <div className="corporate-grid corp-modal-grid">
                <div className="corporate-info-col">
                  <div className="corporate-tiers-grid">
                    <div className={`corporate-tier-card ${corpSeats >= 5 && corpSeats < 10 ? "is-active" : ""}`}>
                      <span>5 – 9 ta örin</span>
                      <strong>-15% çegirma</strong>
                      <small>Kiçik jamoalar uçun</small>
                    </div>
                    <div className={`corporate-tier-card ${corpSeats >= 10 && corpSeats < 25 ? "is-active" : ""}`}>
                      <span>10 – 24 ta örin</span>
                      <strong>-25% çegirma</strong>
                      <small>Örta biznes va jamoalar</small>
                    </div>
                    <div className={`corporate-tier-card ${corpSeats >= 25 ? "is-active" : ""}`}>
                      <span>25+ ta örin</span>
                      <strong>-35% çegirma</strong>
                      <small>Yirik taşkilotlar uçun</small>
                    </div>
                  </div>

                  <div className="corporate-live-calc">
                    <div className="corp-calc-row">
                      <span>Tanlangan kurs ({corpCourse?.title}):</span>
                      <strong>{corpCourse?.oneTimePrice} / kişi</strong>
                    </div>
                    <div className="corp-calc-row">
                      <span>Örinlar soni va hajmli çegirma:</span>
                      <strong>
                        {corpSeats} nafar · {corpDiscountPercent > 0 ? `-${corpDiscountPercent}%` : "Standart narx"}
                      </strong>
                    </div>
                    <div className="corp-calc-total">
                      <div>
                        <span>Jami taxminiy qiymat</span>
                        {corpSavingsSom > 0 && (
                          <small>Tejab qolasiz: {formatSom(corpSavingsSom)}</small>
                        )}
                      </div>
                      <strong>{formatSom(corpFinalSom)}</strong>
                    </div>
                  </div>
                </div>

                <div className="corporate-form-card">
                  {corpSubmitted ? (
                    <div className="corporate-submitted-box">
                      <CheckCircle2 size={36} className="enroll-success-icon" />
                      <h3>Korporativ sörovingiz qabul qilindi!</h3>
                      <p>
                        <strong>{corpSubmitted.organizationName}</strong> uçun{" "}
                        <strong>{corpSubmitted.seatsCount} nafar</strong> öquvçiga{" "}
                        <strong>{corpSubmitted.courseTitle}</strong> böyiça ariza
                        yuborildi. Menejerimiz tez orada {corpSubmitted.contactPhone}{" "}
                        orqali boğlanib şartnoma va vauçerlarni tayyorlaydi.
                      </p>
                      <div className="corporate-submitted-meta">
                        <span>Sörov ID: {corpSubmitted.id.slice(0, 12).toUpperCase()}</span>
                        <span>Çegirma: -{corpSubmitted.discountPercent}%</span>
                        <strong>{formatSom(corpSubmitted.estimatedTotalSom)}</strong>
                      </div>
                      <button
                        type="button"
                        className="button-primary"
                        onClick={() => setCorpSubmitted(null)}
                      >
                        Yangi hisob-kitob qiliş
                      </button>
                    </div>
                  ) : (
                    <form
                      className="corporate-form"
                      onSubmit={async (e) => {
                        e.preventDefault();
                        setCorpError("");
                        if (corpOrgName.trim().length < 2) {
                          setCorpError("Taşkilot yoki kompaniya nomini kiriting.");
                          return;
                        }
                        if (corpContactName.trim().length < 2) {
                          setCorpError("Mas’ul şaxs ismini kiriting.");
                          return;
                        }
                        if (corpContactPhone.trim().length < 4) {
                          setCorpError("Aloqa telefon raqami yoki Telegram kiriting.");
                          return;
                        }
                        setCorpSubmitting(true);
                        const nowIso = new Date().toISOString();
                        const reqRecord: CorporateRequestRecord = {
                          id: `corp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                          ownerUid: auth.currentUser?.uid || user?.id || "guest",
                          organizationName: corpOrgName.trim(),
                          contactName: corpContactName.trim(),
                          contactPhone: corpContactPhone.trim(),
                          courseId: corpCourse.id,
                          courseTitle: corpCourse.title,
                          seatsCount: corpSeats,
                          discountPercent: corpDiscountPercent,
                          estimatedTotalSom: corpFinalSom,
                          note: corpNote.trim() || undefined,
                          status: "new",
                          voucherCodes: [],
                          createdAt: nowIso,
                          updatedAt: nowIso,
                        };
                        try {
                          await submitCorporateRequestToFirestore(reqRecord);
                        } catch {
                          // Local save already persisted inside helper
                        }
                        fetch("/api/notify/telegram", {
                          method: "POST",
                          headers: {
                            "Content-Type": "application/json",
                            "X-Requested-With": "fetch",
                          },
                          body: JSON.stringify({
                            notificationType: "corporate",
                            organizationName: reqRecord.organizationName,
                            contactName: reqRecord.contactName,
                            contactPhone: reqRecord.contactPhone,
                            courseTitle: reqRecord.courseTitle,
                            seatsCount: reqRecord.seatsCount,
                            discountPercent: reqRecord.discountPercent,
                            estimatedTotalText: formatSom(reqRecord.estimatedTotalSom),
                            note: reqRecord.note,
                          }),
                        }).catch(() => {});

                        setCorpSubmitting(false);
                        setCorpSubmitted(reqRecord);
                        setCorpOrgName("");
                        setCorpContactName("");
                        setCorpContactPhone("");
                        setCorpNote("");
                      }}
                      noValidate
                    >
                      <div className="corporate-form-head">
                        <Building2 size={18} />
                        <div>
                          <strong>Tijoriy taklif va hisob-faktura oliş</strong>
                          <small>Ma’lumotlarni qoldiring — 15 daqiqada javob beramiz</small>
                        </div>
                      </div>

                      <label className="enroll-field">
                        <span>Taşkilot / Kompaniya nomi</span>
                        <input
                          type="text"
                          value={corpOrgName}
                          onChange={(e) => setCorpOrgName(e.target.value)}
                          placeholder="Masalan: TechnoSoft MÇJ"
                          maxLength={140}
                          required
                        />
                      </label>

                      <div className="enroll-form-grid">
                        <label className="enroll-field">
                          <span>Mas’ul şaxs ismi</span>
                          <input
                            type="text"
                            value={corpContactName}
                            onChange={(e) => setCorpContactName(e.target.value)}
                            placeholder="Ism familiyangiz"
                            maxLength={100}
                            required
                          />
                        </label>

                        <label className="enroll-field">
                          <span>Telefon yoki Telegram</span>
                          <input
                            type="text"
                            value={corpContactPhone}
                            onChange={(e) => setCorpContactPhone(e.target.value)}
                            placeholder="+998 90 123 45 67"
                            maxLength={120}
                            required
                          />
                        </label>
                      </div>

                      <div className="enroll-form-grid">
                        <label className="enroll-field">
                          <span>Kurs yönalişi</span>
                          <select
                            value={corpCourse.id}
                            onChange={(e) => setCorpCourseId(e.target.value)}
                          >
                            {courses.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.title} ({c.oneTimePrice})
                              </option>
                            ))}
                          </select>
                        </label>

                        <label className="enroll-field">
                          <span>Öquvçilar soni ({corpSeats} ta)</span>
                          <div className="corp-seats-input-wrap">
                            <Users size={15} />
                            <input
                              type="number"
                              min={3}
                              max={500}
                              value={corpSeats}
                              onChange={(e) =>
                                setCorpSeats(
                                  Math.max(3, Math.min(500, Number(e.target.value) || 3)),
                                )
                              }
                            />
                          </div>
                        </label>
                      </div>

                      <input
                        type="range"
                        min={3}
                        max={60}
                        value={Math.min(60, corpSeats)}
                        onChange={(e) => setCorpSeats(Number(e.target.value))}
                        className="corp-seats-range"
                        aria-label="Öquvçilar soni slayderi"
                      />

                      <label className="enroll-field">
                        <span>Qöşimça izoh (ixtiyoriy)</span>
                        <input
                          type="text"
                          value={corpNote}
                          onChange={(e) => setCorpNote(e.target.value)}
                          placeholder="Masalan: Xodimlarga vauçer kodlari şaklida kerak"
                          maxLength={400}
                        />
                      </label>

                      {corpError && <p className="enroll-error">{corpError}</p>}

                      <button
                        type="submit"
                        disabled={corpSubmitting}
                        className="button-primary auth-animated-btn corporate-submit-btn"
                      >
                        {corpSubmitting
                          ? "Yuborilmoqda..."
                          : `Ariza yuboriş (${formatSom(corpFinalSom)})`}{" "}
                        <ArrowRight size={15} />
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <CourseModal
        isOpen={modalOpen}
        initialCourse={modalCourse}
        initialTab={modalTab}
        lessons={lessons}
        onClose={() => setModalOpen(false)}
      />

      <CourseCheckoutModal
        isOpen={Boolean(checkoutBundle)}
        course={
          checkoutBundle
            ? courses.find((c) => c.id === checkoutBundle.courseIds[0]) ??
              courses[0]
            : null
        }
        bundle={checkoutBundle}
        user={user}
        onClose={() => setCheckoutBundle(null)}
      />
    </main>
  );
}
