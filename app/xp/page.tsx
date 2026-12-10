"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  CheckCircle2,
  Flame,
  Layers,
  Lock,
  Menu,
  Moon,
  PlayCircle,
  RotateCcw,
  Sliders,
  Sparkles,
  Star,
  Sun,
  TrendingUp,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import {
  GlobalSearchControl,
  HeaderProfileControl,
  NotificationBellControl,
  usePortalAuthState,
  useStickyHeaderScrolled,
} from "@/app/components/HeaderProfileMenu";
import {
  BADGE_DEFINITIONS,
  BadgeDefinition,
  BadgeId,
  XP_DAILY_STREAK,
  XP_PER_CERTIFICATE,
  XP_PER_LESSON,
  XP_PER_QUIZ_PASS,
  XP_PERFECT_QUIZ_BONUS,
  computeLevelFromXp,
  getLevelThresholdXp,
  getLevelTitle,
  recalculateLocalGamification,
} from "@/lib/academy-data";
import { syncGamificationToFirestore } from "@/lib/firebase-sync";
import { useUserGamification } from "@/lib/use-courses";

interface BreakdownItem {
  id: "lessons" | "quizzes" | "perfect" | "streak" | "certs";
  label: string;
  unitLabel: string;
  count: number;
  xp: number;
  color: string;
  darkColor: string;
}

interface RankTierInfo {
  minLevel: number;
  maxLevelLabel: string;
  title: string;
  minXp: number;
  summary: string;
}

const RANK_TIERS: RankTierInfo[] = [
  {
    minLevel: 1,
    maxLevelLabel: "1-daraja",
    title: "Boşlanğiç Öquvçi",
    minXp: getLevelThresholdXp(1),
    summary: "Ilk videodarslar va dastlabki bilimlarni özlaştiriş bosqiçi.",
  },
  {
    minLevel: 2,
    maxLevelLabel: "2-daraja",
    title: "Intiluvçan Öquvçi",
    minXp: getLevelThresholdXp(2),
    summary: "Muntazam darslar va birinçi yakuniy testlarni muvaffaqiyatli topşiriş.",
  },
  {
    minLevel: 3,
    maxLevelLabel: "3–4-daraja",
    title: "Faol Amaliyotçi",
    minXp: getLevelThresholdXp(3),
    summary: "Barqaror kunlik seriya va amaliy könikmalarni mustahkamlaş.",
  },
  {
    minLevel: 5,
    maxLevelLabel: "5–6-daraja",
    title: "Bilim Ustasi",
    minXp: getLevelThresholdXp(5),
    summary: "Bir neça yönaliş böyiça yuqori test natijalari va faollik.",
  },
  {
    minLevel: 7,
    maxLevelLabel: "7–9-daraja",
    title: "Ustoz Darajasi",
    minXp: getLevelThresholdXp(7),
    summary: "100% mukammal testlar, rasmiy sertifikatlar va poyga yetakçiligi.",
  },
  {
    minLevel: 10,
    maxLevelLabel: "10+ daraja",
    title: "LEVEL Afsonasi",
    minXp: getLevelThresholdXp(10),
    summary: "Eng yuqori akademiya maqomi va barça nişonlar kolleksiyasi.",
  },
];

const CURVE_LEVELS = Array.from({ length: 12 }, (_, idx) => {
  const level = idx + 1;
  return {
    level,
    xp: getLevelThresholdXp(level),
    title: getLevelTitle(level),
  };
});

function renderBadgeIcon(iconKey: BadgeDefinition["iconKey"]) {
  switch (iconKey) {
    case "play":
      return <PlayCircle size={19} />;
    case "check":
      return <CheckCircle2 size={19} />;
    case "star":
      return <Star size={19} />;
    case "flame":
      return <Flame size={19} />;
    case "zap":
      return <Zap size={19} />;
    case "layers":
      return <Layers size={19} />;
    case "award":
      return <Award size={19} />;
    case "trophy":
      return <Trophy size={19} />;
  }
}

function buildSmoothCurvePath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export default function XpSystemPage() {
  const { user, hydrated } = usePortalAuthState();
  const isScrolled = useStickyHeaderScrolled();
  const gamification = useUserGamification();

  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [mobileOpen, setMobileOpen] = useState(false);

  // "actual" displays the signed-in student's real metrics; "simulator" lets anyone explore scenarios live
  const [viewMode, setViewMode] = useState<"actual" | "simulator">("simulator");
  const hasChosenModeRef = useRef(false);

  // Simulator inputs (pre-populated with realistic learning scenario so charts are immediately rich)
  const [simLessons, setSimLessons] = useState(8);
  const [simQuizzes, setSimQuizzes] = useState(5);
  const [simPerfect, setSimPerfect] = useState(2);
  const [simStreak, setSimStreak] = useState(5);
  const [simCerts, setSimCerts] = useState(1);

  const [hoveredCurveLevel, setHoveredCurveLevel] = useState<number | null>(null);
  const [hoveredSegmentId, setHoveredSegmentId] = useState<BreakdownItem["id"] | null>(null);
  const [animatedXp, setAnimatedXp] = useState(0);
  const animatedXpRef = useRef(0);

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

  useEffect(() => {
    if (!user) {
      if (!hasChosenModeRef.current) {
        setViewMode("simulator");
      }
      return;
    }
    const res = recalculateLocalGamification(user);
    syncGamificationToFirestore(res.record).catch(() => {});
    if (!hasChosenModeRef.current) {
      setViewMode("actual");
    }
  }, [user]);

  const toggleTheme = () =>
    setTheme((current) => (current === "light" ? "dark" : "light"));

  const isActualMode = Boolean(user && viewMode === "actual");

  const activeStats = useMemo(() => {
    if (isActualMode && gamification) {
      const lessonsCount = gamification.lessonsCompleted ?? 0;
      const quizzesCount = gamification.quizzesPassed ?? 0;
      const perfectCount = gamification.perfectQuizzes ?? 0;
      const certsCount = gamification.certificatesCount ?? 0;
      const streakDays = gamification.streakDays ?? 0;
      const longestStreak = gamification.longestStreak ?? streakDays;
      const streakBonusXp = gamification.streakBonusXp ?? streakDays * XP_DAILY_STREAK;

      const breakdownXpSum =
        lessonsCount * XP_PER_LESSON +
        quizzesCount * XP_PER_QUIZ_PASS +
        perfectCount * XP_PERFECT_QUIZ_BONUS +
        streakBonusXp +
        certsCount * XP_PER_CERTIFICATE;

      return {
        xp: Math.max(gamification.xp ?? 0, breakdownXpSum),
        lessons: lessonsCount,
        quizzes: quizzesCount,
        perfect: perfectCount,
        streakDays,
        longestStreak,
        streakBonusXp,
        certs: certsCount,
        unlockedBadges: new Set<BadgeId>(gamification.badges ?? []),
      };
    }

    const clampedPerfect = Math.min(simPerfect, simQuizzes);
    const streakBonusXp = simStreak * XP_DAILY_STREAK;
    const totalXp =
      simLessons * XP_PER_LESSON +
      simQuizzes * XP_PER_QUIZ_PASS +
      clampedPerfect * XP_PERFECT_QUIZ_BONUS +
      streakBonusXp +
      simCerts * XP_PER_CERTIFICATE;

    const simulatedBadges = new Set<BadgeId>();
    if (simLessons >= 1 || simQuizzes >= 1) simulatedBadges.add("first_lesson");
    if (simQuizzes >= 1) simulatedBadges.add("quiz_pass");
    if (clampedPerfect >= 1) simulatedBadges.add("quiz_perfect");
    if (simStreak >= 3) simulatedBadges.add("streak_3");
    if (simStreak >= 7) simulatedBadges.add("streak_7");
    if (simLessons >= 6) simulatedBadges.add("multi_course");
    if (simCerts >= 1) simulatedBadges.add("cert_earned");
    if (totalXp >= 1000) simulatedBadges.add("xp_1000");

    return {
      xp: totalXp,
      lessons: simLessons,
      quizzes: simQuizzes,
      perfect: clampedPerfect,
      streakDays: simStreak,
      longestStreak: simStreak,
      streakBonusXp,
      certs: simCerts,
      unlockedBadges: simulatedBadges,
    };
  }, [isActualMode, gamification, simLessons, simQuizzes, simPerfect, simStreak, simCerts]);

  const levelInfo = useMemo(() => computeLevelFromXp(activeStats.xp), [activeStats.xp]);
  const xpRemaining = Math.max(0, levelInfo.nextLevelXp - activeStats.xp);

  // Smooth count-up animation for XP total
  useEffect(() => {
    const startVal = animatedXpRef.current;
    const targetVal = activeStats.xp;
    if (startVal === targetVal) return;

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      animatedXpRef.current = targetVal;
      setAnimatedXp(targetVal);
      return;
    }

    let rafId = 0;
    const duration = 520;
    const startedAt = performance.now();

    const step = (now: number) => {
      const elapsed = now - startedAt;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(startVal + (targetVal - startVal) * eased);
      animatedXpRef.current = next;
      setAnimatedXp(next);
      if (t < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [activeStats.xp]);

  // XP Sources Breakdown for Donut & Bar Charts
  const breakdownItems = useMemo<BreakdownItem[]>(
    () => [
      {
        id: "lessons",
        label: "Videodarslar",
        unitLabel: `+${XP_PER_LESSON} XP / dars`,
        count: activeStats.lessons,
        xp: activeStats.lessons * XP_PER_LESSON,
        color: "#0284c7",
        darkColor: "#38bdf8",
      },
      {
        id: "quizzes",
        label: "Muvaffaqiyatli testlar",
        unitLabel: `+${XP_PER_QUIZ_PASS} XP / test`,
        count: activeStats.quizzes,
        xp: activeStats.quizzes * XP_PER_QUIZ_PASS,
        color: "#2563eb",
        darkColor: "#60a5fa",
      },
      {
        id: "certs",
        label: "Rasmiy sertifikatlar",
        unitLabel: `+${XP_PER_CERTIFICATE} XP / sertifikat`,
        count: activeStats.certs,
        xp: activeStats.certs * XP_PER_CERTIFICATE,
        color: "#0891b2",
        darkColor: "#22d3ee",
      },
      {
        id: "perfect",
        label: "100% mukammal testlar",
        unitLabel: `+${XP_PERFECT_QUIZ_BONUS} XP bonus`,
        count: activeStats.perfect,
        xp: activeStats.perfect * XP_PERFECT_QUIZ_BONUS,
        color: "#d97706",
        darkColor: "#fbbf24",
      },
      {
        id: "streak",
        label: "Kunlik seriya bonusi",
        unitLabel: `+${XP_DAILY_STREAK} XP / kun`,
        count: activeStats.streakDays,
        xp: activeStats.streakBonusXp,
        color: "#059669",
        darkColor: "#34d399",
      },
    ],
    [activeStats],
  );

  const breakdownTotalXp = useMemo(
    () => breakdownItems.reduce((sum, item) => sum + item.xp, 0),
    [breakdownItems],
  );
  const maxBreakdownXp = useMemo(
    () => Math.max(100, ...breakdownItems.map((item) => item.xp)),
    [breakdownItems],
  );

  // Donut Chart geometry
  const donutRadius = 72;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const donutSegments = useMemo(() => {
    if (breakdownTotalXp <= 0) return [];
    let cumulative = 0;
    return breakdownItems
      .filter((item) => item.xp > 0)
      .map((item) => {
        const fraction = item.xp / breakdownTotalXp;
        const length = fraction * donutCircumference;
        const offset = -cumulative;
        cumulative += length;
        return {
          ...item,
          fraction,
          percent: Math.round(fraction * 100),
          dashArray: `${length.toFixed(2)} ${(donutCircumference - length).toFixed(2)}`,
          dashOffset: offset,
        };
      });
  }, [breakdownItems, breakdownTotalXp, donutCircumference]);

  const focusedSegment = useMemo(() => {
    if (hoveredSegmentId) {
      return donutSegments.find((s) => s.id === hoveredSegmentId) ?? null;
    }
    return donutSegments[0] ?? null;
  }, [donutSegments, hoveredSegmentId]);

  // Line / Area Growth Curve Geometry
  const chartWidth = 640;
  const chartHeight = 260;
  const padLeft = 52;
  const padRight = 24;
  const padTop = 26;
  const padBottom = 38;
  const plotWidth = chartWidth - padLeft - padRight;
  const plotHeight = chartHeight - padTop - padBottom;
  const maxCurveXp = CURVE_LEVELS[CURVE_LEVELS.length - 1].xp;

  const curvePoints = useMemo(() => {
    return CURVE_LEVELS.map((pt, idx) => {
      const x = padLeft + (idx / (CURVE_LEVELS.length - 1)) * plotWidth;
      const y = padTop + plotHeight - (pt.xp / maxCurveXp) * plotHeight;
      return { ...pt, x, y };
    });
  }, [plotWidth, plotHeight, maxCurveXp]);

  const linePath = useMemo(() => buildSmoothCurvePath(curvePoints), [curvePoints]);
  const areaPath = useMemo(() => {
    if (curvePoints.length === 0) return "";
    const last = curvePoints[curvePoints.length - 1];
    const first = curvePoints[0];
    return `${linePath} L ${last.x.toFixed(1)} ${(padTop + plotHeight).toFixed(1)} L ${first.x.toFixed(1)} ${(padTop + plotHeight).toFixed(1)} Z`;
  }, [linePath, curvePoints, plotHeight]);

  // Exact marker position along Level X-axis (interpolated linearly between current level and next)
  const activeMarkerPoint = useMemo(() => {
    const exactLevelProgress = Math.min(
      12,
      Math.max(1, levelInfo.level + levelInfo.progressPercent / 100),
    );
    const x = padLeft + ((exactLevelProgress - 1) / (CURVE_LEVELS.length - 1)) * plotWidth;
    const clampedXp = Math.min(maxCurveXp, activeStats.xp);
    const y = padTop + plotHeight - (clampedXp / maxCurveXp) * plotHeight;
    return { x, y };
  }, [levelInfo.level, levelInfo.progressPercent, activeStats.xp, plotWidth, plotHeight, maxCurveXp]);

  const inspectedLevel = useMemo(() => {
    const targetLvl = hoveredCurveLevel ?? levelInfo.level;
    return (
      CURVE_LEVELS.find((l) => l.level === Math.min(12, Math.max(1, targetLvl))) ??
      CURVE_LEVELS[0]
    );
  }, [hoveredCurveLevel, levelInfo.level]);

  // Radial Hero Ring Geometry
  const ringRadius = 84;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (levelInfo.progressPercent / 100) * ringCircumference;

  const handleSelectMode = (nextMode: "actual" | "simulator") => {
    hasChosenModeRef.current = true;
    setViewMode(nextMode);
  };

  const applyPreset = (preset: "starter" | "course" | "legend") => {
    hasChosenModeRef.current = true;
    setViewMode("simulator");
    if (preset === "starter") {
      setSimLessons(4);
      setSimQuizzes(2);
      setSimPerfect(1);
      setSimStreak(3);
      setSimCerts(0);
    } else if (preset === "course") {
      setSimLessons(12);
      setSimQuizzes(10);
      setSimPerfect(4);
      setSimStreak(7);
      setSimCerts(1);
    } else {
      setSimLessons(24);
      setSimQuizzes(20);
      setSimPerfect(10);
      setSimStreak(21);
      setSimCerts(3);
    }
  };

  const syncSimulatorFromActual = () => {
    if (!gamification) return;
    setSimLessons(Math.min(40, gamification.lessonsCompleted ?? 0));
    setSimQuizzes(Math.min(40, gamification.quizzesPassed ?? 0));
    setSimPerfect(Math.min(20, gamification.perfectQuizzes ?? 0));
    setSimStreak(Math.min(30, gamification.streakDays ?? 0));
    setSimCerts(Math.min(6, gamification.certificatesCount ?? 0));
  };

  return (
    <main id="top" className="xp-page-main">
      <div className="site-background" aria-hidden="true" />

      <div className="announcement">
        <Zap size={14} /> XP va Level tizimi — darslar, testlar va sertifikatlar
        orqali darajangizni oşiring <ArrowRight size={14} />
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
          <Link href="/teachers">Ustozlar</Link>
          <Link href="/leaderboard">Reyting</Link>
          <Link href="/xp" className="is-active-nav">
            XP va Level
          </Link>
          <Link href="/quiz">Interactive Quiz</Link>
          <Link href="/certificates">Sertifikatlar</Link>
        </nav>

        <div className="header-actions">
          <GlobalSearchControl />

          <button
            className="theme-toggle auth-animated-icon-btn"
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "light" ? "Tungi rejimga ötiş" : "Kunduzgi rejimga ötiş"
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
          <Link href="/teachers" onClick={() => setMobileOpen(false)}>
            Ustozlar
          </Link>
          <Link href="/leaderboard" onClick={() => setMobileOpen(false)}>
            Reyting
          </Link>
          <Link
            href="/xp"
            className="is-active-nav"
            onClick={() => setMobileOpen(false)}
          >
            XP va Level tizimi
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
          {user ? (
            <Link
              className="mobile-nav-login"
              href="/profile/settings"
              onClick={() => setMobileOpen(false)}
            >
              Profil sozlamalari
            </Link>
          ) : (
            <>
              <Link
                className="mobile-nav-login"
                href="/login"
                onClick={() => setMobileOpen(false)}
              >
                Kiriş
              </Link>
              <Link
                className="mobile-nav-cta"
                href="/register"
                onClick={() => setMobileOpen(false)}
              >
                Röyxatdan ötiş <ArrowRight size={15} />
              </Link>
            </>
          )}
        </nav>
      </header>

      <section className="section-wrap xp-page-section">
        {/* Top Hero Header */}
        <div className="xp-hero-head">
          <div className="xp-hero-copy">
            <div className="xp-breadcrumb">
              <Link href="/" className="xp-back-link">
                <ArrowLeft size={14} /> Boş sahifaga qaytiş
              </Link>
            </div>
            <div className="section-kicker">02 · PROGRESS VA DARAJA ANALITIKASI</div>
            <h1>
              XP va <span>Level tizimi</span>
            </h1>
            <p>
              Har bir tugallangan dars, muvaffaqiyatli test va kunlik intizom
              tajriba ballariga (XP) aylanadi. Darajangiz ösiş egri çiziğini
              kuzating va keyingi bosqiçni rejalaştiring.
            </p>
          </div>

          <div className="xp-hero-controls">
            <div className="xp-mode-switch" role="tablist" aria-label="Köriniş rejimi">
              {hydrated && user && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === "actual"}
                  className={viewMode === "actual" ? "is-active" : ""}
                  onClick={() => handleSelectMode("actual")}
                >
                  <Zap size={14} /> Mening natijam
                </button>
              )}
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === "simulator"}
                className={viewMode === "simulator" ? "is-active" : ""}
                onClick={() => handleSelectMode("simulator")}
              >
                <Sliders size={14} /> Interaktiv simulyator
              </button>
            </div>

            <div className="xp-hero-cta-row">
              <Link href="/leaderboard" className="xp-secondary-cta">
                <Trophy size={15} /> Öquvçilar reytingi
              </Link>
              <Link
                href={hydrated && user ? "/#courses" : "/register"}
                className="button-primary xp-primary-cta"
              >
                {hydrated && user ? "Darsni davom ettiriş" : "XP yiğişni boşlaş"}{" "}
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </div>

        {/* Guest prompt without any Profile Settings clutter */}
        {hydrated && !user && (
          <div className="xp-guest-notice">
            <div className="xp-guest-notice-text">
              <Sparkles size={18} />
              <div>
                <strong>Simulyator rejimi faol</strong>
                <span>
                  Hozir namunaviy raqamlar asosida diagrammalarni sinab
                  körmoqdasiz. Şaxsiy natijangiz saqlanişi uçun hisobga kiring.
                </span>
              </div>
            </div>
            <div className="xp-guest-actions">
              <Link href="/login" className="xp-secondary-cta">
                Kiriş
              </Link>
              <Link href="/register" className="button-primary xp-primary-cta">
                Röyxatdan ötiş
              </Link>
            </div>
          </div>
        )}

        {/* 1. Primary Hero Dashboard Card: Animated XP Summary + Radial Level Ring */}
        <section
          className="xp-stage-card xp-animate-in"
          aria-label="Joriy daraja va XP körsatkiçlari"
        >
          <div className="xp-stage-left">
            <div className="xp-stage-meta-line">
              <span className="xp-rank-label">
                {isActualMode ? "JORIY DARAJA" : "SIMULYATSIYA DARAJASI"}
              </span>
              <span aria-hidden="true">·</span>
              <span>{levelInfo.level}-bosqiç</span>
              <span aria-hidden="true">·</span>
              <span>{activeStats.streakDays} kunlik seriya</span>
            </div>

            <div className="xp-stage-title-row">
              <div>
                <h2>{levelInfo.title}</h2>
                <p className="xp-stage-subtitle">
                  {xpRemaining > 0
                    ? `${levelInfo.level + 1}-darajaga (${getLevelTitle(levelInfo.level + 1)}) ötiş uçun yana ${xpRemaining.toLocaleString("ru-RU")} XP kerak`
                    : "Eng yuqori bosqiç zabt etildi!"}
                </p>
              </div>
              <div className="xp-total-counter">
                <strong className="tabular-nums">
                  {animatedXp.toLocaleString("ru-RU")}
                </strong>
                <span>Jami XP</span>
              </div>
            </div>

            <div className="xp-linear-progress-block">
              <div className="xp-linear-labels tabular-nums">
                <span>
                  {levelInfo.level}-daraja ({levelInfo.currentLevelXp.toLocaleString("ru-RU")} XP)
                </span>
                <strong>{levelInfo.progressPercent}%</strong>
                <span>
                  {levelInfo.level + 1}-daraja ({levelInfo.nextLevelXp.toLocaleString("ru-RU")} XP)
                </span>
              </div>
              <div
                className="xp-linear-track"
                role="progressbar"
                aria-valuenow={levelInfo.progressPercent}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="xp-linear-fill"
                  style={{
                    transform: `scaleX(${Math.max(0.03, levelInfo.progressPercent / 100)})`,
                  }}
                />
              </div>
            </div>

            <div className="xp-kpi-strip">
              <div className="xp-kpi-cell">
                <span>Videodarslar</span>
                <strong className="tabular-nums">{activeStats.lessons}</strong>
                <small className="tabular-nums">
                  +{(activeStats.lessons * XP_PER_LESSON).toLocaleString("ru-RU")} XP
                </small>
              </div>
              <div className="xp-kpi-cell">
                <span>Ötilgan test</span>
                <strong className="tabular-nums">{activeStats.quizzes}</strong>
                <small className="tabular-nums">
                  +{(activeStats.quizzes * XP_PER_QUIZ_PASS).toLocaleString("ru-RU")} XP
                </small>
              </div>
              <div className="xp-kpi-cell">
                <span>100% natija</span>
                <strong className="tabular-nums">{activeStats.perfect}</strong>
                <small className="tabular-nums">
                  +{(activeStats.perfect * XP_PERFECT_QUIZ_BONUS).toLocaleString("ru-RU")} XP
                </small>
              </div>
              <div className="xp-kpi-cell">
                <span>Sertifikatlar</span>
                <strong className="tabular-nums">{activeStats.certs}</strong>
                <small className="tabular-nums">
                  +{(activeStats.certs * XP_PER_CERTIFICATE).toLocaleString("ru-RU")} XP
                </small>
              </div>
            </div>
          </div>

          <div className="xp-stage-right">
            <div className="xp-radial-wrap">
              <svg
                className="xp-radial-svg"
                viewBox="0 0 220 220"
                role="img"
                aria-label={`${levelInfo.level}-daraja progressi ${levelInfo.progressPercent}%`}
              >
                <defs>
                  <linearGradient id="xpRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#0ea5e9" />
                    <stop offset="55%" stopColor="#2563eb" />
                    <stop offset="100%" stopColor="#22d3ee" />
                  </linearGradient>
                </defs>
                {/* Decorative calibrated outer orbit ring */}
                <circle
                  cx="110"
                  cy="110"
                  r="100"
                  className="xp-radial-orbit"
                  strokeDasharray="4 8"
                />
                {/* Background track */}
                <circle cx="110" cy="110" r={ringRadius} className="xp-radial-track" />
                {/* Animated active arc */}
                <circle
                  cx="110"
                  cy="110"
                  r={ringRadius}
                  className="xp-radial-arc"
                  stroke="url(#xpRingGrad)"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  transform="rotate(-90 110 110)"
                />
              </svg>

              <div className="xp-radial-center">
                <span className="xp-radial-kicker">DARAJA</span>
                <strong className="tabular-nums">{levelInfo.level}</strong>
                <em className="tabular-nums">{levelInfo.progressPercent}% bajarildi</em>
                <small className="tabular-nums">
                  {levelInfo.xpInLevel.toLocaleString("ru-RU")} /{" "}
                  {levelInfo.xpSpan.toLocaleString("ru-RU")} XP
                </small>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Dual Interactive Diagrams Section */}
        <div className="xp-diagrams-grid">
          {/* Diagram A: Interactive XP Level Progression Curve */}
          <article className="xp-diagram-card xp-animate-in">
            <div className="xp-card-head">
              <div>
                <div className="xp-card-kicker">
                  <TrendingUp size={14} /> 01 · DARAJA ÖSIŞ DIAGRAMMASI
                </div>
                <h3>1 dan 12-darajagaça XP egri çiziği</h3>
              </div>
              <div className="xp-curve-readout tabular-nums">
                <strong>{inspectedLevel.level}-daraja</strong>
                <span>
                  {inspectedLevel.title} · {inspectedLevel.xp.toLocaleString("ru-RU")} XP
                </span>
              </div>
            </div>

            <div className="xp-curve-svg-wrap">
              <svg
                viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                className="xp-curve-svg"
                role="img"
                aria-label="1 dan 12-darajagaça talab qilinadigan XP egri çiziği"
              >
                <defs>
                  <linearGradient id="xpCurveAreaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.34" />
                    <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.02" />
                  </linearGradient>
                  <linearGradient id="xpCurveLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#0ea5e9" />
                    <stop offset="50%" stopColor="#2563eb" />
                    <stop offset="100%" stopColor="#06b6d4" />
                  </linearGradient>
                </defs>

                {/* Horizontal Grid Lines + Y-axis labels */}
                {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                  const yVal = padTop + plotHeight - ratio * plotHeight;
                  const xpVal = Math.round(ratio * maxCurveXp);
                  return (
                    <g key={ratio}>
                      <line
                        x1={padLeft}
                        y1={yVal}
                        x2={chartWidth - padRight}
                        y2={yVal}
                        className="xp-grid-line"
                      />
                      <text
                        x={padLeft - 8}
                        y={yVal + 4}
                        textAnchor="end"
                        className="xp-axis-text tabular-nums"
                      >
                        {xpVal >= 1000
                          ? `${(xpVal / 1000).toFixed(1).replace(".0", "")}k`
                          : xpVal}
                      </text>
                    </g>
                  );
                })}

                {/* Area Fill */}
                <path d={areaPath} fill="url(#xpCurveAreaGrad)" className="xp-curve-area" />

                {/* Smooth Animated Curve */}
                <path
                  d={linePath}
                  fill="none"
                  stroke="url(#xpCurveLineGrad)"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  className="xp-curve-stroke"
                />

                {/* Horizontal Current XP Guide Line */}
                <line
                  x1={padLeft}
                  y1={activeMarkerPoint.y}
                  x2={activeMarkerPoint.x}
                  y2={activeMarkerPoint.y}
                  className="xp-active-guide"
                />
                <line
                  x1={activeMarkerPoint.x}
                  y1={activeMarkerPoint.y}
                  x2={activeMarkerPoint.x}
                  y2={padTop + plotHeight}
                  className="xp-active-guide"
                />

                {/* Interactive Level Nodes */}
                {curvePoints.map((pt) => {
                  const isPassed = activeStats.xp >= pt.xp;
                  const isHovered = hoveredCurveLevel === pt.level;
                  return (
                    <g
                      key={pt.level}
                      className="xp-curve-node-group"
                      onMouseEnter={() => setHoveredCurveLevel(pt.level)}
                      onMouseLeave={() => setHoveredCurveLevel(null)}
                      onClick={() => setHoveredCurveLevel(pt.level)}
                    >
                      <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isHovered ? 6.5 : isPassed ? 4.5 : 3.5}
                        className={`xp-curve-dot ${isPassed ? "is-passed" : ""} ${
                          isHovered ? "is-hovered" : ""
                        }`}
                      />
                      <text
                        x={pt.x}
                        y={chartHeight - 12}
                        textAnchor="middle"
                        className={`xp-axis-text tabular-nums ${
                          isHovered || pt.level === levelInfo.level ? "is-highlight" : ""
                        }`}
                      >
                        {pt.level}
                      </text>
                    </g>
                  );
                })}

                {/* Active Position Marker */}
                <g
                  className="xp-active-marker"
                  transform={`translate(${activeMarkerPoint.x}, ${activeMarkerPoint.y})`}
                >
                  <circle r="13" className="xp-marker-halo" />
                  <circle r="6" className="xp-marker-core" />
                </g>
              </svg>
            </div>

            <p className="xp-diagram-caption">
              Har bir keyingi daraja uçun kerakli XP miqdori bosqiçma-bosqiç oşib
              boradi. Nuqta ustiga bosing va daraja talabini körişingiz mumkin.
            </p>
          </article>

          {/* Diagram B: XP Sources Donut + Breakdown Bars */}
          <article className="xp-diagram-card xp-animate-in">
            <div className="xp-card-head">
              <div>
                <div className="xp-card-kicker">
                  <BarChart3 size={14} /> 02 · XP MANBALARI TAQSIMOTI
                </div>
                <h3>Ballar qayerdan töplanmoqda?</h3>
              </div>
              <span className="xp-donut-total tabular-nums">
                Jami: {breakdownTotalXp.toLocaleString("ru-RU")} XP
              </span>
            </div>

            <div className="xp-breakdown-layout">
              <div className="xp-donut-wrap">
                <svg
                  viewBox="0 0 190 190"
                  className="xp-donut-svg"
                  role="img"
                  aria-label="XP manbalari uluşi diagrammasi"
                >
                  <circle
                    cx="95"
                    cy="95"
                    r={donutRadius}
                    className="xp-donut-track"
                  />
                  {donutSegments.map((seg) => {
                    const isFocused = focusedSegment?.id === seg.id;
                    return (
                      <circle
                        key={seg.id}
                        cx="95"
                        cy="95"
                        r={donutRadius}
                        className={`xp-donut-slice ${isFocused ? "is-focused" : ""}`}
                        stroke={theme === "dark" ? seg.darkColor : seg.color}
                        strokeDasharray={seg.dashArray}
                        strokeDashoffset={seg.dashOffset}
                        transform="rotate(-90 95 95)"
                        onMouseEnter={() => setHoveredSegmentId(seg.id)}
                        onMouseLeave={() => setHoveredSegmentId(null)}
                      />
                    );
                  })}
                </svg>

                <div className="xp-donut-center">
                  {focusedSegment ? (
                    <>
                      <strong className="tabular-nums">{focusedSegment.percent}%</strong>
                      <span>{focusedSegment.label}</span>
                      <small className="tabular-nums">
                        {focusedSegment.xp.toLocaleString("ru-RU")} XP
                      </small>
                    </>
                  ) : (
                    <>
                      <strong className="tabular-nums">0%</strong>
                      <span>Hali XP yöq</span>
                      <small>Dars boşlang</small>
                    </>
                  )}
                </div>
              </div>

              <div className="xp-bars-list">
                {breakdownItems.map((item) => {
                  const barScale = Math.max(0.04, item.xp / maxBreakdownXp);
                  const pct =
                    breakdownTotalXp > 0
                      ? Math.round((item.xp / breakdownTotalXp) * 100)
                      : 0;
                  const isFocused = hoveredSegmentId === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`xp-bar-row ${isFocused ? "is-focused" : ""}`}
                      onMouseEnter={() => setHoveredSegmentId(item.id)}
                      onMouseLeave={() => setHoveredSegmentId(null)}
                    >
                      <div className="xp-bar-row-top">
                        <span className="xp-bar-name">
                          <i
                            style={{
                              background: theme === "dark" ? item.darkColor : item.color,
                            }}
                            aria-hidden="true"
                          />
                          {item.label}
                        </span>
                        <strong className="tabular-nums">
                          {item.xp.toLocaleString("ru-RU")} XP · {pct}%
                        </strong>
                      </div>
                      <div className="xp-bar-rail">
                        <div
                          className="xp-bar-progress"
                          style={{
                            background: theme === "dark" ? item.darkColor : item.color,
                            transform: `scaleX(${item.xp > 0 ? barScale : 0.02})`,
                          }}
                        />
                      </div>
                      <small className="xp-bar-sub tabular-nums">
                        {item.count} ta · {item.unitLabel}
                      </small>
                    </div>
                  );
                })}
              </div>
            </div>
          </article>
        </div>

        {/* 3. Interactive XP Simulator Deck */}
        <section
          className="xp-simulator-card xp-animate-in"
          aria-label="Interaktiv XP hisoblagich va rejalaştiruvçi"
        >
          <div className="xp-simulator-head">
            <div>
              <div className="xp-card-kicker">
                <Sliders size={14} /> 03 · INTERAKTIV XP HISOBLAGICH
              </div>
              <h3>Keyingi darajangizni hisoblab köring</h3>
              <p>
                Körsatkiçlarni surib, neçta dars yoki testdan söng qaysi darajaga
                çiqişingizni darhol diagrammalarda tekşiring.
              </p>
            </div>

            <div className="xp-presets-row">
              <button
                type="button"
                className="xp-preset-btn"
                onClick={() => applyPreset("starter")}
              >
                Boşlanğiç
              </button>
              <button
                type="button"
                className="xp-preset-btn"
                onClick={() => applyPreset("course")}
              >
                1 ta töliq kurs
              </button>
              <button
                type="button"
                className="xp-preset-btn"
                onClick={() => applyPreset("legend")}
              >
                LEVEL Afsonasi
              </button>
              {user && (
                <button
                  type="button"
                  className="xp-preset-btn is-reset"
                  onClick={() => {
                    syncSimulatorFromActual();
                    handleSelectMode("actual");
                  }}
                >
                  <RotateCcw size={13} /> Real natija
                </button>
              )}
            </div>
          </div>

          <div className="xp-sliders-grid">
            <label className="xp-slider-box">
              <div className="xp-slider-top">
                <span>Videodarslar</span>
                <strong className="tabular-nums">{simLessons} ta</strong>
              </div>
              <input
                type="range"
                min={0}
                max={40}
                value={simLessons}
                onChange={(e) => {
                  hasChosenModeRef.current = true;
                  setViewMode("simulator");
                  setSimLessons(Number(e.target.value));
                }}
              />
              <small className="tabular-nums">
                +{(simLessons * XP_PER_LESSON).toLocaleString("ru-RU")} XP
              </small>
            </label>

            <label className="xp-slider-box">
              <div className="xp-slider-top">
                <span>Ötilgan testlar</span>
                <strong className="tabular-nums">{simQuizzes} ta</strong>
              </div>
              <input
                type="range"
                min={0}
                max={40}
                value={simQuizzes}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  hasChosenModeRef.current = true;
                  setViewMode("simulator");
                  setSimQuizzes(next);
                  if (simPerfect > next) setSimPerfect(next);
                }}
              />
              <small className="tabular-nums">
                +{(simQuizzes * XP_PER_QUIZ_PASS).toLocaleString("ru-RU")} XP
              </small>
            </label>

            <label className="xp-slider-box">
              <div className="xp-slider-top">
                <span>100% mukammal test</span>
                <strong className="tabular-nums">
                  {Math.min(simPerfect, simQuizzes)} ta
                </strong>
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(1, simQuizzes)}
                value={Math.min(simPerfect, simQuizzes)}
                onChange={(e) => {
                  hasChosenModeRef.current = true;
                  setViewMode("simulator");
                  setSimPerfect(Number(e.target.value));
                }}
              />
              <small className="tabular-nums">
                +
                {(
                  Math.min(simPerfect, simQuizzes) * XP_PERFECT_QUIZ_BONUS
                ).toLocaleString("ru-RU")}{" "}
                XP bonus
              </small>
            </label>

            <label className="xp-slider-box">
              <div className="xp-slider-top">
                <span>Kunlik seriya</span>
                <strong className="tabular-nums">{simStreak} kun</strong>
              </div>
              <input
                type="range"
                min={0}
                max={30}
                value={simStreak}
                onChange={(e) => {
                  hasChosenModeRef.current = true;
                  setViewMode("simulator");
                  setSimStreak(Number(e.target.value));
                }}
              />
              <small className="tabular-nums">
                +{(simStreak * XP_DAILY_STREAK).toLocaleString("ru-RU")} XP
              </small>
            </label>

            <label className="xp-slider-box">
              <div className="xp-slider-top">
                <span>Sertifikatlar</span>
                <strong className="tabular-nums">{simCerts} ta</strong>
              </div>
              <input
                type="range"
                min={0}
                max={6}
                value={simCerts}
                onChange={(e) => {
                  hasChosenModeRef.current = true;
                  setViewMode("simulator");
                  setSimCerts(Number(e.target.value));
                }}
              />
              <small className="tabular-nums">
                +{(simCerts * XP_PER_CERTIFICATE).toLocaleString("ru-RU")} XP
              </small>
            </label>
          </div>
        </section>

        {/* 4. Level Roadmap (6 Rank Tiers) */}
        <section
          className="xp-roadmap-section xp-animate-in"
          aria-label="Darajalar xaritasi"
        >
          <div className="xp-section-title-row">
            <div>
              <div className="xp-card-kicker">04 · UNVONLAR XARITASI</div>
              <h3>Akademiya darajalari bosqiçlari</h3>
            </div>
            <span className="xp-section-sub tabular-nums">
              6 ta rasmiy unvon · 1 dan 10+ darajagaça
            </span>
          </div>

          <div className="xp-tiers-grid">
            {RANK_TIERS.map((tier, index) => {
              const isUnlocked = activeStats.xp >= tier.minXp;
              const nextTier = RANK_TIERS[index + 1];
              const isCurrentTier =
                isUnlocked && (!nextTier || activeStats.xp < nextTier.minXp);
              return (
                <div
                  key={tier.minLevel}
                  className={`xp-tier-card ${isUnlocked ? "is-unlocked" : ""} ${
                    isCurrentTier ? "is-current" : ""
                  }`}
                >
                  <div className="xp-tier-top">
                    <span className="xp-tier-level tabular-nums">
                      {tier.maxLevelLabel}
                    </span>
                    <span className="xp-tier-status">
                      {isCurrentTier ? (
                        <>
                          <Zap size={13} /> Joriy bosqiç
                        </>
                      ) : isUnlocked ? (
                        <>
                          <CheckCircle2 size={13} /> Oçilgan
                        </>
                      ) : (
                        <>
                          <Lock size={13} /> Qulfda
                        </>
                      )}
                    </span>
                  </div>
                  <h4>{tier.title}</h4>
                  <p>{tier.summary}</p>
                  <div className="xp-tier-xp tabular-nums">
                    Talab: {tier.minXp.toLocaleString("ru-RU")} XP
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 5. Badges Showcase */}
        <section
          className="xp-badges-section xp-animate-in"
          aria-label="Yutuqlar va nişonlar"
        >
          <div className="xp-section-title-row">
            <div>
              <div className="xp-card-kicker">05 · YUTUQLAR KOLLEKSIYASI</div>
              <h3>XP bilan oçiladigan nişonlar</h3>
            </div>
            <span className="xp-section-sub tabular-nums">
              {activeStats.unlockedBadges.size} / {BADGE_DEFINITIONS.length} oçilgan
            </span>
          </div>

          <div className="badges-showcase-grid">
            {BADGE_DEFINITIONS.map((badge) => {
              const unlocked = activeStats.unlockedBadges.has(badge.id);
              return (
                <div
                  key={badge.id}
                  className={`badge-tile tone-${badge.tone} ${
                    unlocked ? "is-unlocked" : "is-locked"
                  }`}
                >
                  <div className="badge-tile-icon">
                    {unlocked ? renderBadgeIcon(badge.iconKey) : <Lock size={17} />}
                  </div>
                  <div className="badge-tile-body">
                    <div className="badge-tile-title-row">
                      <strong>{badge.title}</strong>
                      <span>{unlocked ? "Oçilgan" : "Qulfda"}</span>
                    </div>
                    <p>{unlocked ? badge.description : badge.criteriaHint}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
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
