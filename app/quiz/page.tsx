"use client";

import { FormEvent, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  BrainCircuit,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  EyeOff,
  Flame,
  Layers,
  Menu,
  Moon,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  Target,
  Trash2,
  Trophy,
  X,
  XCircle,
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
  CourseId,
  CustomQuizQuestionRecord,
  InteractiveQuizItem,
  QuizDifficulty,
  awardInteractiveQuizXp,
  getBuiltInInteractiveQuizPool,
} from "@/lib/academy-data";
import { auth, isGoogleAdminEmail } from "@/lib/firebase-client";
import {
  deleteCustomQuizQuestionFromFirestore,
  loadCustomQuizQuestionsFromFirestore,
  saveCustomQuizQuestionToFirestore,
  syncGamificationToFirestore,
} from "@/lib/firebase-sync";
import { useAcademyCourses, useCustomQuizQuestions } from "@/lib/use-courses";

type QuizPhase = "setup" | "playing" | "result";
type PageMode = "play" | "manage";
type DifficultyFilter = "all" | QuizDifficulty;

interface AnsweredRecord {
  question: InteractiveQuizItem;
  selectedIndex: number | null;
  timedOut: boolean;
  isCorrect: boolean;
  timeSpentSec: number;
}

const QUESTION_COUNT_OPTIONS = [5, 10, 15, 20] as const;
const OPTION_LETTERS = ["A", "B", "C", "D"] as const;
const TIMER_SECONDS = 30;

function shuffleArray<T>(list: T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function formatDifficultyLabel(diff: QuizDifficulty): string {
  if (diff === "easy") return "Oson";
  if (diff === "hard") return "Qiyin";
  return "Örta";
}

function InteractiveQuizContent() {
  const searchParams = useSearchParams();
  const initialModeParam = searchParams.get("mode");
  const initialCourseParam = searchParams.get("course");

  const { user, hydrated } = usePortalAuthState();
  const isScrolled = useStickyHeaderScrolled();
  const courses = useAcademyCourses();
  const customQuestions = useCustomQuizQuestions();

  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [mobileOpen, setMobileOpen] = useState(false);

  const [hasFirebaseStaffAuth, setHasFirebaseStaffAuth] = useState(false);
  const [isFirebaseAdmin, setIsFirebaseAdmin] = useState(false);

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
    const unsub = auth.onAuthStateChanged((fbUser) => {
      const adminMatch = Boolean(fbUser && isGoogleAdminEmail(fbUser.email));
      setIsFirebaseAdmin(adminMatch);
      setHasFirebaseStaffAuth(Boolean(fbUser));
      loadCustomQuizQuestionsFromFirestore(adminMatch).catch(() => {});
    });
    return () => unsub();
  }, []);

  const toggleTheme = () =>
    setTheme((current) => (current === "light" ? "dark" : "light"));

  const isStaff = Boolean(
    hydrated && (user?.role === "instructor" || isFirebaseAdmin),
  );

  const [pageMode, setPageMode] = useState<PageMode>("play");
  const appliedUrlModeRef = useRef(false);

  useEffect(() => {
    if (appliedUrlModeRef.current) return;
    if (initialModeParam === "manage" && isStaff) {
      appliedUrlModeRef.current = true;
      setPageMode("manage");
    }
  }, [initialModeParam, isStaff]);

  useEffect(() => {
    if (!isStaff && pageMode === "manage") {
      setPageMode("play");
    }
  }, [isStaff, pageMode]);

  const courseNameMap = useMemo(() => {
    const map = new Map<string, string>();
    courses.forEach((c) => map.set(c.id, c.title));
    map.set("general", "Umumiy könikmalar");
    return map;
  }, [courses]);

  // Combine active custom questions + built-in pool
  const fullActivePool = useMemo<InteractiveQuizItem[]>(() => {
    const customActive: InteractiveQuizItem[] = customQuestions
      .filter((q) => q.active)
      .map((q) => ({
        id: q.id,
        courseId: q.courseId,
        prompt: q.prompt,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
        difficulty: q.difficulty,
        isCustom: true,
        authorName: q.authorName,
      }));
    const builtIn = getBuiltInInteractiveQuizPool("all");
    return [...customActive, ...builtIn];
  }, [customQuestions]);

  // Topic stats for selector cards
  const topicCounts = useMemo(() => {
    const counts = new Map<string, { total: number; custom: number }>();
    fullActivePool.forEach((q) => {
      const prev = counts.get(q.courseId) ?? { total: 0, custom: 0 };
      counts.set(q.courseId, {
        total: prev.total + 1,
        custom: prev.custom + (q.isCustom ? 1 : 0),
      });
    });
    return counts;
  }, [fullActivePool]);

  // Quiz setup state
  const [selectedCourseFilter, setSelectedCourseFilter] = useState<string>(
    initialCourseParam || "all",
  );
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>("all");
  const [desiredCount, setDesiredCount] = useState<number>(10);
  const [timerEnabled, setTimerEnabled] = useState<boolean>(true);

  const filteredPool = useMemo(() => {
    return fullActivePool.filter((q) => {
      if (selectedCourseFilter !== "all" && q.courseId !== selectedCourseFilter) {
        return false;
      }
      if (difficultyFilter !== "all" && q.difficulty !== difficultyFilter) {
        return false;
      }
      return true;
    });
  }, [fullActivePool, selectedCourseFilter, difficultyFilter]);

  const effectiveQuestionCount = Math.min(desiredCount, filteredPool.length);

  // Active quiz session state
  const [phase, setPhase] = useState<QuizPhase>("setup");
  const [sessionQuestions, setSessionQuestions] = useState<InteractiveQuizItem[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [timeLeft, setTimeLeft] = useState(TIMER_SECONDS);
  const [answersLog, setAnswersLog] = useState<AnsweredRecord[]>([]);
  const [liveStreak, setLiveStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [earnedXpSummary, setEarnedXpSummary] = useState<{
    xpEarned: number;
    unlockedBadgeTitles: string[];
  } | null>(null);
  const [animatedScorePct, setAnimatedScorePct] = useState(0);
  const [showReviewList, setShowReviewList] = useState(false);

  const currentQuestion = sessionQuestions[currentIdx] ?? null;
  const hasAnsweredCurrent = selectedOption !== null || timedOut;

  const finalizeQuizSession = useCallback(
    (finalLog: AnsweredRecord[]) => {
      const correctTotal = finalLog.filter((item) => item.isCorrect).length;
      if (user) {
        const xpRes = awardInteractiveQuizXp(user, correctTotal, finalLog.length);
        syncGamificationToFirestore(xpRes.record).catch(() => {});
        setEarnedXpSummary({
          xpEarned: xpRes.xpEarned,
          unlockedBadgeTitles: xpRes.newlyUnlockedBadges.map((b) => b.title),
        });
      } else {
        const previewPerfect =
          finalLog.length >= 5 && correctTotal === finalLog.length ? 20 : 0;
        setEarnedXpSummary({
          xpEarned: Math.max(0, correctTotal * 6 + previewPerfect),
          unlockedBadgeTitles: [],
        });
      }
      setPhase("result");
      setShowReviewList(false);
    },
    [user],
  );

  const startQuiz = useCallback(() => {
    if (filteredPool.length === 0) return;
    // Prioritize custom staff questions mixed smoothly with built-in bank
    const customItems = shuffleArray(filteredPool.filter((q) => q.isCustom));
    const builtInItems = shuffleArray(filteredPool.filter((q) => !q.isCustom));
    const combined = [...customItems, ...builtInItems].slice(
      0,
      Math.max(1, Math.min(desiredCount, filteredPool.length)),
    );
    const finalDeck = shuffleArray(combined);

    setSessionQuestions(finalDeck);
    setCurrentIdx(0);
    setSelectedOption(null);
    setTimedOut(false);
    setTimeLeft(TIMER_SECONDS);
    setAnswersLog([]);
    setLiveStreak(0);
    setBestStreak(0);
    setEarnedXpSummary(null);
    setAnimatedScorePct(0);
    setPhase("playing");
  }, [filteredPool, desiredCount]);

  const handleSelectOption = useCallback(
    (optIdx: number) => {
      if (!currentQuestion || hasAnsweredCurrent) return;
      const isCorrect = optIdx === currentQuestion.correctIndex;
      const spent = timerEnabled ? Math.max(1, TIMER_SECONDS - timeLeft) : 0;

      setSelectedOption(optIdx);
      const nextStreak = isCorrect ? liveStreak + 1 : 0;
      setLiveStreak(nextStreak);
      setBestStreak((prev) => Math.max(prev, nextStreak));

      setAnswersLog((prev) => [
        ...prev,
        {
          question: currentQuestion,
          selectedIndex: optIdx,
          timedOut: false,
          isCorrect,
          timeSpentSec: spent,
        },
      ]);
    },
    [currentQuestion, hasAnsweredCurrent, timerEnabled, timeLeft, liveStreak],
  );

  const handleAdvanceQuestion = useCallback(() => {
    if (!hasAnsweredCurrent) return;
    if (currentIdx + 1 < sessionQuestions.length) {
      setCurrentIdx((idx) => idx + 1);
      setSelectedOption(null);
      setTimedOut(false);
      setTimeLeft(TIMER_SECONDS);
    } else {
      finalizeQuizSession(answersLog);
    }
  }, [
    hasAnsweredCurrent,
    currentIdx,
    sessionQuestions.length,
    finalizeQuizSession,
    answersLog,
  ]);

  // Countdown timer effect while answering a question
  useEffect(() => {
    if (phase !== "playing" || !timerEnabled || hasAnsweredCurrent || !currentQuestion) {
      return;
    }
    if (timeLeft <= 0) {
      setTimedOut(true);
      setLiveStreak(0);
      setAnswersLog((prev) => {
        if (prev.some((entry) => entry.question.id === currentQuestion.id && prev.length > currentIdx)) {
          return prev;
        }
        return [
          ...prev,
          {
            question: currentQuestion,
            selectedIndex: null,
            timedOut: true,
            isCorrect: false,
            timeSpentSec: TIMER_SECONDS,
          },
        ];
      });
      return;
    }

    const timerId = window.setTimeout(() => {
      setTimeLeft((t) => Math.max(0, t - 1));
    }, 1000);
    return () => window.clearTimeout(timerId);
  }, [phase, timerEnabled, hasAnsweredCurrent, currentQuestion, timeLeft, currentIdx]);

  // Keyboard shortcuts during active quiz (1-4 / Enter)
  useEffect(() => {
    if (phase !== "playing" || pageMode !== "play") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (!hasAnsweredCurrent) {
        if (e.key === "1" || e.key.toLowerCase() === "a") handleSelectOption(0);
        if (e.key === "2" || e.key.toLowerCase() === "b") handleSelectOption(1);
        if (e.key === "3" || e.key.toLowerCase() === "c") handleSelectOption(2);
        if (e.key === "4" || e.key.toLowerCase() === "d") handleSelectOption(3);
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleAdvanceQuestion();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase, pageMode, hasAnsweredCurrent, handleSelectOption, handleAdvanceQuestion]);

  // Result stats + smooth count-up animation
  const resultMetrics = useMemo(() => {
    const total = answersLog.length || sessionQuestions.length || 1;
    const correct = answersLog.filter((a) => a.isCorrect).length;
    const wrong = total - correct;
    const accuracy = Math.round((correct / total) * 100);
    const totalTimeSec = answersLog.reduce((s, a) => s + a.timeSpentSec, 0);
    return { total, correct, wrong, accuracy, totalTimeSec };
  }, [answersLog, sessionQuestions.length]);

  useEffect(() => {
    if (phase !== "result") return;
    const target = resultMetrics.accuracy;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setAnimatedScorePct(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const duration = 680;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedScorePct(Math.round(target * eased));
      if (progress < 1) {
        raf = window.requestAnimationFrame(tick);
      }
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [phase, resultMetrics.accuracy]);

  // ==========================================
  // STAFF / ADMIN QUESTION BUILDER STATE
  // ==========================================
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftCourseId, setDraftCourseId] = useState<CourseId>("computer");
  const [draftDifficulty, setDraftDifficulty] = useState<QuizDifficulty>("medium");
  const [draftPrompt, setDraftPrompt] = useState("");
  const [draftOptions, setDraftOptions] = useState<[string, string, string, string]>([
    "",
    "",
    "",
    "",
  ]);
  const [draftCorrectIndex, setDraftCorrectIndex] = useState<number>(0);
  const [draftExplanation, setDraftExplanation] = useState("");
  const [draftActive, setDraftActive] = useState(true);
  const [savingQuestion, setSavingQuestion] = useState(false);
  const [builderFeedback, setBuilderFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [manageSearch, setManageSearch] = useState("");
  const [manageCourseFilter, setManageCourseFilter] = useState<string>("all");
  const [manageStatusFilter, setManageStatusFilter] = useState<"all" | "active" | "draft">("all");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const resetBuilderForm = () => {
    setEditingId(null);
    setDraftCourseId(courses[0]?.id || "computer");
    setDraftDifficulty("medium");
    setDraftPrompt("");
    setDraftOptions(["", "", "", ""]);
    setDraftCorrectIndex(0);
    setDraftExplanation("");
    setDraftActive(true);
  };

  const handleLoadQuestionToEdit = (q: CustomQuizQuestionRecord) => {
    setEditingId(q.id);
    setDraftCourseId(q.courseId);
    setDraftDifficulty(q.difficulty);
    setDraftPrompt(q.prompt);
    setDraftOptions([...q.options] as [string, string, string, string]);
    setDraftCorrectIndex(q.correctIndex);
    setDraftExplanation(q.explanation);
    setDraftActive(q.active);
    setBuilderFeedback(null);
    window.scrollTo({ top: 140, behavior: "smooth" });
  };

  const handleSaveCustomQuestion = async (e: FormEvent) => {
    e.preventDefault();
    if (!isStaff) return;

    const cleanPrompt = draftPrompt.trim();
    const cleanOptions = draftOptions.map((o) => o.trim()) as [
      string,
      string,
      string,
      string,
    ];
    const cleanExplanation = draftExplanation.trim();

    if (cleanPrompt.length < 5) {
      setBuilderFeedback({
        type: "error",
        text: "Savol matni kamida 5 ta belgidan iborat bölişi kerak.",
      });
      return;
    }
    if (cleanOptions.some((o) => o.length === 0)) {
      setBuilderFeedback({
        type: "error",
        text: "Barça 4 ta javob variantini (A, B, C, D) töldiring.",
      });
      return;
    }

    setSavingQuestion(true);
    setBuilderFeedback(null);
    try {
      const existingItem = editingId
        ? customQuestions.find((q) => q.id === editingId)
        : undefined;
      const nowIso = new Date().toISOString();
      const record: CustomQuizQuestionRecord = {
        id:
          editingId ||
          `quiz-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        courseId: draftCourseId,
        prompt: cleanPrompt,
        options: cleanOptions,
        correctIndex: draftCorrectIndex,
        explanation:
          cleanExplanation ||
          `Töğri javob: ${cleanOptions[draftCorrectIndex]}`,
        difficulty: draftDifficulty,
        active: draftActive,
        authorUid:
          existingItem?.authorUid ||
          auth.currentUser?.uid ||
          user?.id ||
          "local-staff",
        authorName:
          existingItem?.authorName ||
          user?.name?.trim() ||
          auth.currentUser?.displayName ||
          "Ustoz",
        authorRole: isFirebaseAdmin ? "admin" : "instructor",
        createdAt: existingItem?.createdAt || nowIso,
        updatedAt: nowIso,
      };

      const res = await saveCustomQuizQuestionToFirestore(record);
      setBuilderFeedback({
        type: "success",
        text: res.syncedToCloud
          ? editingId
            ? "Savol yangilandi va Firestore bulutiga saqlandi."
            : "Yangi savol qöşildi va barça öquvçilar uçun faol qilindi."
          : editingId
            ? "Savol mahalliy bazada yangilandi (bulutga sinxronlaş uçun Google hisob bilan kiring)."
            : "Savol mahalliy bazaga qöşildi (bulutga yuboriş uçun Google hisob bilan kiring).",
      });
      resetBuilderForm();
    } catch (err) {
      setBuilderFeedback({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Savolni bulutga saqlaşda xatolik yuz berdi. Ustoz yoki Admin Google hisobi bilan tekşiring.",
      });
    } finally {
      setSavingQuestion(false);
    }
  };

  const handleToggleQuestionActive = async (q: CustomQuizQuestionRecord) => {
    try {
      await saveCustomQuizQuestionToFirestore({
        ...q,
        active: !q.active,
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setBuilderFeedback({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Savol holatini özgartișda xatolik yuz berdi.",
      });
    }
  };

  const handleDeleteCustomQuestion = async (id: string) => {
    try {
      await deleteCustomQuizQuestionFromFirestore(id);
      setConfirmDeleteId(null);
      if (editingId === id) {
        resetBuilderForm();
      }
      setBuilderFeedback({
        type: "success",
        text: "Savol bazadan muvaffaqiyatli öçirildi.",
      });
    } catch (err) {
      setBuilderFeedback({
        type: "error",
        text:
          err instanceof Error ? err.message : "Savolni öçirişda xatolik yuz berdi.",
      });
    }
  };

  const filteredManageQuestions = useMemo(() => {
    const queryText = manageSearch.trim().toLowerCase();
    return customQuestions.filter((q) => {
      if (manageCourseFilter !== "all" && q.courseId !== manageCourseFilter) {
        return false;
      }
      if (manageStatusFilter === "active" && !q.active) return false;
      if (manageStatusFilter === "draft" && q.active) return false;
      if (!queryText) return true;
      return (
        q.prompt.toLowerCase().includes(queryText) ||
        q.options.some((o) => o.toLowerCase().includes(queryText)) ||
        q.authorName.toLowerCase().includes(queryText)
      );
    });
  }, [customQuestions, manageSearch, manageCourseFilter, manageStatusFilter]);

  // SVG Ring geometry for timer & result gauge
  const timerRadius = 25;
  const timerCircumference = 2 * Math.PI * timerRadius;
  const timerProgress = Math.max(0, Math.min(1, timeLeft / TIMER_SECONDS));
  const timerDashOffset = timerCircumference * (1 - timerProgress);
  const timerTone =
    timeLeft <= 5 ? "danger" : timeLeft <= 10 ? "warning" : "normal";

  const resultRadius = 74;
  const resultCircumference = 2 * Math.PI * resultRadius;
  const resultDashOffset =
    resultCircumference * (1 - Math.max(0, Math.min(100, animatedScorePct)) / 100);

  return (
    <main id="top" className="quiz-page-main">
      <div className="site-background" aria-hidden="true" />

      <div className="announcement">
        <BrainCircuit size={14} /> Interactive Quiz — mavzular böyiça jonli
        testlar va ustozlar qöşgan maxsus savollar <ArrowRight size={14} />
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
          <Link href="/teachers">Ustozlar</Link>
          <Link href="/leaderboard">Reyting</Link>
          <Link href="/xp">XP va Level</Link>
          <Link href="/quiz" className="is-active-nav">
            Interactive Quiz
          </Link>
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
          <Link href="/xp" onClick={() => setMobileOpen(false)}>
            XP va Level
          </Link>
          <Link
            href="/quiz"
            className="is-active-nav"
            onClick={() => setMobileOpen(false)}
          >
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
            <>
              <Link
                className="mobile-nav-login"
                href="/profile/settings"
                onClick={() => setMobileOpen(false)}
              >
                Profil sozlamalari
              </Link>
              {isStaff && (
                <Link
                  className="mobile-nav-cta"
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                >
                  Admin paneli <ArrowRight size={15} />
                </Link>
              )}
            </>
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

      <section className="section-wrap quiz-page-section">
        {/* Hero Title & Staff Switch */}
        <div className="quiz-hero-head">
          <div className="quiz-hero-copy">
            <div className="xp-breadcrumb">
              <Link href="/" className="xp-back-link">
                <ArrowLeft size={14} /> Boş sahifaga qaytiş
              </Link>
            </div>
            <div className="section-kicker">03 · BILIM VA AMALIY SINOV</div>
            <h1>
              Interactive <span>Quiz</span>
            </h1>
            <p>
              Yönalişni tanlang, vaqt taymeri bilan tezkor test işlang va har bir
              töğri javob uçun tahlil hamda XP ballarini qölga kiriting.
            </p>
          </div>

          <div className="quiz-hero-actions">
            {isStaff && (
              <div className="xp-mode-switch" role="tablist" aria-label="Quiz rejimi">
                <button
                  type="button"
                  role="tab"
                  aria-selected={pageMode === "play"}
                  className={pageMode === "play" ? "is-active" : ""}
                  onClick={() => setPageMode("play")}
                >
                  <BrainCircuit size={14} /> Interaktiv test
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={pageMode === "manage"}
                  className={pageMode === "manage" ? "is-active" : ""}
                  onClick={() => setPageMode("manage")}
                >
                  <Plus size={14} /> Savol qöşiş ({customQuestions.length})
                </button>
              </div>
            )}

            <div className="quiz-meta-summary tabular-nums">
              <span>Jami baza: {fullActivePool.length} ta savol</span>
              <span>·</span>
              <span>
                Ustoz / Admin qöşgan:{" "}
                {customQuestions.filter((q) => q.active).length} ta
              </span>
            </div>
          </div>
        </div>

        {/* ============================================================
            MODE 1: INTERACTIVE QUIZ PLAYER (SETUP -> PLAYING -> RESULT)
           ============================================================ */}
        {pageMode === "play" && (
          <>
            {phase === "setup" && (
              <div className="quiz-setup-shell quiz-animate-in">
                <div className="quiz-setup-block">
                  <div className="quiz-block-head">
                    <div>
                      <span className="xp-card-kicker">1-QADAM · YÖNALIŞNI TANLANG</span>
                      <h2>Qaysi fan böyiça bilimingizni sinaysiz?</h2>
                    </div>
                    <span className="quiz-pool-count tabular-nums">
                      Tanlangan töplamda: {filteredPool.length} ta noyob savol
                    </span>
                  </div>

                  <div className="quiz-topic-grid">
                    <button
                      type="button"
                      className={`quiz-topic-card ${
                        selectedCourseFilter === "all" ? "is-selected" : ""
                      }`}
                      onClick={() => setSelectedCourseFilter("all")}
                    >
                      <span className="quiz-topic-top">
                        <span className="quiz-topic-icon">
                          <Sparkles size={18} />
                        </span>
                        {selectedCourseFilter === "all" && (
                          <CheckCircle2 size={17} className="quiz-topic-check" />
                        )}
                      </span>
                      <strong>Barça fanlar (Aralaş)</strong>
                      <span className="quiz-topic-meta tabular-nums">
                        {fullActivePool.length} ta savol · Umumiy marafon
                      </span>
                    </button>

                    {courses.map((course) => {
                      const info = topicCounts.get(course.id);
                      const count = info?.total ?? 0;
                      const customCount = info?.custom ?? 0;
                      const isSelected = selectedCourseFilter === course.id;
                      return (
                        <button
                          key={course.id}
                          type="button"
                          className={`quiz-topic-card ${
                            isSelected ? "is-selected" : ""
                          }`}
                          onClick={() => setSelectedCourseFilter(course.id)}
                        >
                          <span className="quiz-topic-top">
                            <span className="quiz-topic-icon">
                              <BookOpen size={18} />
                            </span>
                            {isSelected && (
                              <CheckCircle2 size={17} className="quiz-topic-check" />
                            )}
                          </span>
                          <strong>{course.title}</strong>
                          <span className="quiz-topic-meta tabular-nums">
                            {count} ta savol
                            {customCount > 0 ? ` · ${customCount} ta yangi` : ""}
                          </span>
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      className={`quiz-topic-card ${
                        selectedCourseFilter === "general" ? "is-selected" : ""
                      }`}
                      onClick={() => setSelectedCourseFilter("general")}
                    >
                      <span className="quiz-topic-top">
                        <span className="quiz-topic-icon">
                          <Layers size={18} />
                        </span>
                        {selectedCourseFilter === "general" && (
                          <CheckCircle2 size={17} className="quiz-topic-check" />
                        )}
                      </span>
                      <strong>Umumiy könikmalar</strong>
                      <span className="quiz-topic-meta tabular-nums">
                        {topicCounts.get("general")?.total ?? 0} ta savol · Metodika
                      </span>
                    </button>
                  </div>
                </div>

                <div className="quiz-setup-controls-card">
                  <div className="quiz-control-group">
                    <span className="quiz-control-label">Qiyinlik darajasi</span>
                    <div className="quiz-segment-row">
                      {(
                        [
                          { id: "all", label: "Aralaş" },
                          { id: "easy", label: "Oson" },
                          { id: "medium", label: "Örta" },
                          { id: "hard", label: "Qiyin" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          className={`quiz-segment-btn ${
                            difficultyFilter === opt.id ? "is-active" : ""
                          }`}
                          onClick={() => setDifficultyFilter(opt.id)}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="quiz-control-group">
                    <span className="quiz-control-label">Savollar soni</span>
                    <div className="quiz-segment-row tabular-nums">
                      {QUESTION_COUNT_OPTIONS.map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          className={`quiz-segment-btn ${
                            desiredCount === cnt ? "is-active" : ""
                          }`}
                          onClick={() => setDesiredCount(cnt)}
                        >
                          {cnt} ta
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="quiz-control-group">
                    <span className="quiz-control-label">Vaqt rejimi</span>
                    <div className="quiz-segment-row">
                      <button
                        type="button"
                        className={`quiz-segment-btn ${timerEnabled ? "is-active" : ""}`}
                        onClick={() => setTimerEnabled(true)}
                      >
                        <Clock size={14} /> 30 soniya / savol
                      </button>
                      <button
                        type="button"
                        className={`quiz-segment-btn ${!timerEnabled ? "is-active" : ""}`}
                        onClick={() => setTimerEnabled(false)}
                      >
                        Vaqtsiz (erkin)
                      </button>
                    </div>
                  </div>

                  <div className="quiz-start-col">
                    <button
                      type="button"
                      className="button-primary quiz-start-btn"
                      disabled={filteredPool.length === 0}
                      onClick={startQuiz}
                    >
                      <Play size={16} />{" "}
                      {filteredPool.length > 0
                        ? `Testni boşlaş (${effectiveQuestionCount} ta)`
                        : "Bu filtrda savol yöq"}
                    </button>
                    {filteredPool.length === 0 && (
                      <small className="quiz-empty-hint">
                        Boşqa qiyinlik darajasini yoki &ldquo;Barça fanlar&rdquo;ni
                        tanlang.
                      </small>
                    )}
                  </div>
                </div>
              </div>
            )}

            {phase === "playing" && currentQuestion && (
              <div className="quiz-stage-shell">
                {/* Top HUD Bar */}
                <div className="quiz-hud-card">
                  <div className="quiz-hud-left">
                    <div className="quiz-hud-counters tabular-nums">
                      <strong>
                        Savol {String(currentIdx + 1).padStart(2, "0")} /{" "}
                        {String(sessionQuestions.length).padStart(2, "0")}
                      </strong>
                      <span>
                        Töğri: {answersLog.filter((a) => a.isCorrect).length} ta
                      </span>
                    </div>
                    <div className="quiz-linear-track" aria-hidden="true">
                      <div
                        className="quiz-linear-fill"
                        style={{
                          width: `${
                            ((currentIdx + (hasAnsweredCurrent ? 1 : 0)) /
                              sessionQuestions.length) *
                            100
                          }%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="quiz-hud-right">
                    {liveStreak >= 2 && (
                      <div className="quiz-combo-indicator" key={`streak-${liveStreak}`}>
                        <Flame size={15} />
                        <span className="tabular-nums">{liveStreak}x seriya</span>
                      </div>
                    )}

                    {timerEnabled && (
                      <div
                        className={`quiz-timer-ring tone-${timerTone}`}
                        aria-label={`Qolgan vaqt: ${timeLeft} soniya`}
                      >
                        <svg viewBox="0 0 64 64" className="quiz-timer-svg" aria-hidden="true">
                          <circle
                            cx="32"
                            cy="32"
                            r={timerRadius}
                            className="quiz-timer-track"
                          />
                          <circle
                            cx="32"
                            cy="32"
                            r={timerRadius}
                            className="quiz-timer-progress"
                            strokeDasharray={timerCircumference}
                            strokeDashoffset={timerDashOffset}
                          />
                        </svg>
                        <span className="quiz-timer-value tabular-nums">{timeLeft}s</span>
                      </div>
                    )}

                    <button
                      type="button"
                      className="quiz-exit-btn"
                      onClick={() => setPhase("setup")}
                    >
                      Çiqiş
                    </button>
                  </div>
                </div>

                {/* Animated Question Card */}
                <article
                  key={`${currentQuestion.id}-${currentIdx}`}
                  className="quiz-question-stage-card quiz-card-enter"
                >
                  <div className="quiz-q-context-line">
                    <span>
                      {courseNameMap.get(currentQuestion.courseId) ||
                        currentQuestion.courseId}
                    </span>
                    <span>·</span>
                    <span>{formatDifficultyLabel(currentQuestion.difficulty)}</span>
                    <span>·</span>
                    <span>
                      {currentQuestion.isCustom
                        ? `Ustoz savoli (${currentQuestion.authorName || "Ustoz"})`
                        : "Akademiya bazasi"}
                    </span>
                  </div>

                  <h2 className="quiz-q-prompt">{currentQuestion.prompt}</h2>

                  <div className="quiz-stage-options">
                    {currentQuestion.options.map((optionText, optIdx) => {
                      const isCorrectOption = optIdx === currentQuestion.correctIndex;
                      const isSelected = selectedOption === optIdx;

                      let stateClass = "";
                      let statusLabel = "";
                      if (hasAnsweredCurrent) {
                        if (isCorrectOption) {
                          stateClass = "is-correct";
                          statusLabel = "Töğri";
                        } else if (isSelected) {
                          stateClass = "is-wrong";
                          statusLabel = "Xato";
                        } else {
                          stateClass = "is-dimmed";
                        }
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={hasAnsweredCurrent}
                          style={{ animationDelay: `${optIdx * 45}ms` }}
                          className={`quiz-stage-option ${stateClass}`}
                          onClick={() => handleSelectOption(optIdx)}
                        >
                          <span className="quiz-stage-letter">
                            {OPTION_LETTERS[optIdx]}
                          </span>
                          <span className="quiz-stage-option-text">{optionText}</span>
                          {hasAnsweredCurrent && statusLabel && (
                            <span className="quiz-stage-feedback-mark">
                              {isCorrectOption ? (
                                <CheckCircle2 size={17} />
                              ) : (
                                <XCircle size={17} />
                              )}
                              <span>{statusLabel}</span>
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {hasAnsweredCurrent && (
                    <div
                      className={`quiz-explanation-box quiz-reveal-up ${
                        answersLog[answersLog.length - 1]?.isCorrect
                          ? "is-correct"
                          : "is-wrong"
                      }`}
                    >
                      <div className="quiz-explanation-head">
                        {timedOut ? (
                          <>
                            <Clock size={17} />
                            <strong>
                              Vaqt tugadi! Töğri javob:{" "}
                              {OPTION_LETTERS[currentQuestion.correctIndex]}
                            </strong>
                          </>
                        ) : answersLog[answersLog.length - 1]?.isCorrect ? (
                          <>
                            <CheckCircle2 size={17} />
                            <strong>Barakalla! Javobingiz töğri</strong>
                          </>
                        ) : (
                          <>
                            <XCircle size={17} />
                            <strong>
                              Notöğri javob. Töğri variant:{" "}
                              {OPTION_LETTERS[currentQuestion.correctIndex]}
                            </strong>
                          </>
                        )}
                      </div>
                      <p>{currentQuestion.explanation}</p>
                      <div className="quiz-explanation-actions">
                        <button
                          type="button"
                          className="button-primary"
                          onClick={handleAdvanceQuestion}
                        >
                          {currentIdx + 1 < sessionQuestions.length ? (
                            <>
                              Keyingi savol <ArrowRight size={15} />
                            </>
                          ) : (
                            <>
                              Natijani köriş <Trophy size={15} />
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </article>

                {/* Step Indicators */}
                <div className="quiz-step-dots" aria-label="Savollar jarayoni">
                  {sessionQuestions.map((q, idx) => {
                    const log = answersLog[idx];
                    const stepClass = log
                      ? log.isCorrect
                        ? "is-pass"
                        : "is-fail"
                      : idx === currentIdx
                        ? "is-active"
                        : "";
                    return (
                      <span
                        key={q.id}
                        className={`quiz-step-dot tabular-nums ${stepClass}`}
                      >
                        {idx + 1}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {phase === "result" && (
              <div className="quiz-result-shell quiz-animate-in">
                <div className="quiz-result-hero">
                  <div className="quiz-result-gauge-wrap">
                    <svg viewBox="0 0 180 180" className="quiz-result-svg" aria-hidden="true">
                      <defs>
                        <linearGradient id="quizGaugeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#0ea5e9" />
                          <stop offset="100%" stopColor="#10b981" />
                        </linearGradient>
                      </defs>
                      <circle
                        cx="90"
                        cy="90"
                        r={resultRadius}
                        className="quiz-result-track"
                      />
                      <circle
                        cx="90"
                        cy="90"
                        r={resultRadius}
                        className="quiz-result-arc"
                        stroke="url(#quizGaugeGrad)"
                        strokeDasharray={resultCircumference}
                        strokeDashoffset={resultDashOffset}
                      />
                    </svg>
                    <div className="quiz-result-center">
                      <strong className="tabular-nums">{animatedScorePct}%</strong>
                      <span>Aniqlik</span>
                    </div>
                  </div>

                  <div className="quiz-result-copy">
                    <span className="xp-card-kicker">YAKUNIY NATIJA</span>
                    <h2>
                      {resultMetrics.accuracy >= 85
                        ? "Ajoyib natija! Mavzuni mukammal egalladingiz"
                        : resultMetrics.accuracy >= 60
                          ? "Yaxşi harakat! Bilimingiz mustahkamlanmoqda"
                          : "Yaxşi boşlaniş! Xatolarni körisib qayta sinang"}
                    </h2>
                    <p>
                      Siz {resultMetrics.total} ta savoldan{" "}
                      <strong>{resultMetrics.correct} tasiga</strong> töğri javob
                      berdingiz.
                    </p>

                    <div className="quiz-result-kpis tabular-nums">
                      <div className="quiz-result-kpi">
                        <Target size={16} />
                        <div>
                          <small>Töğri / Xato</small>
                          <strong>
                            {resultMetrics.correct} / {resultMetrics.wrong}
                          </strong>
                        </div>
                      </div>
                      <div className="quiz-result-kpi">
                        <Flame size={16} />
                        <div>
                          <small>Eng uzun seriya</small>
                          <strong>{bestStreak} ta</strong>
                        </div>
                      </div>
                      <div className="quiz-result-kpi">
                        <Clock size={16} />
                        <div>
                          <small>Umumiy vaqt</small>
                          <strong>
                            {timerEnabled ? `${resultMetrics.totalTimeSec}s` : "Erkin"}
                          </strong>
                        </div>
                      </div>
                      <div className="quiz-result-kpi is-xp">
                        <Zap size={16} />
                        <div>
                          <small>{user ? "Qöşilgan XP" : "Kutilayotgan XP"}</small>
                          <strong>+{earnedXpSummary?.xpEarned ?? 0} XP</strong>
                        </div>
                      </div>
                    </div>

                    {earnedXpSummary && earnedXpSummary.unlockedBadgeTitles.length > 0 && (
                      <div className="quiz-badge-unlock-note">
                        <Award size={16} />
                        <span>
                          Yangi yutuq oçildi:{" "}
                          {earnedXpSummary.unlockedBadgeTitles.join(", ")}
                        </span>
                      </div>
                    )}

                    <div className="quiz-result-actions">
                      <button
                        type="button"
                        className="button-primary"
                        onClick={startQuiz}
                      >
                        <RotateCcw size={15} /> Qayta topşiriş
                      </button>
                      <button
                        type="button"
                        className="header-login"
                        onClick={() => setPhase("setup")}
                      >
                        Boşqa mavzu tanlaş
                      </button>
                      <button
                        type="button"
                        className="header-login"
                        onClick={() => setShowReviewList((v) => !v)}
                      >
                        {showReviewList ? "Tahlilni yopiş" : "Javoblar tahlili"}
                      </button>
                      {user ? (
                        <Link href="/xp" className="header-login">
                          <Zap size={15} /> XP sahifasiga ötiş
                        </Link>
                      ) : (
                        <Link href="/login" className="header-login">
                          XP saqlaş uçun kiriş
                        </Link>
                      )}
                    </div>
                  </div>
                </div>

                {showReviewList && (
                  <div className="quiz-review-list quiz-reveal-up">
                    {answersLog.map((entry, idx) => (
                      <div
                        key={`${entry.question.id}-${idx}`}
                        className={`quiz-review-item ${
                          entry.isCorrect ? "is-correct" : "is-wrong"
                        }`}
                      >
                        <div className="quiz-review-top">
                          <span className="tabular-nums">
                            {String(idx + 1).padStart(2, "0")}-savol ·{" "}
                            {courseNameMap.get(entry.question.courseId) ||
                              entry.question.courseId}
                          </span>
                          <strong>
                            {entry.isCorrect ? (
                              <>
                                <CheckCircle2 size={15} /> Töğri
                              </>
                            ) : (
                              <>
                                <XCircle size={15} />{" "}
                                {entry.timedOut ? "Vaqt tugadi" : "Xato"}
                              </>
                            )}
                          </strong>
                        </div>
                        <p className="quiz-review-prompt">{entry.question.prompt}</p>
                        <div className="quiz-review-answers">
                          <span>
                            Sizning javobingiz:{" "}
                            <strong>
                              {entry.selectedIndex !== null
                                ? `${OPTION_LETTERS[entry.selectedIndex]}. ${
                                    entry.question.options[entry.selectedIndex]
                                  }`
                                : "Tanlanmagan"}
                            </strong>
                          </span>
                          {!entry.isCorrect && (
                            <span className="quiz-review-correct-line">
                              Töğri javob:{" "}
                              <strong>
                                {OPTION_LETTERS[entry.question.correctIndex]}.{" "}
                                {entry.question.options[entry.question.correctIndex]}
                              </strong>
                            </span>
                          )}
                        </div>
                        <small className="quiz-review-explanation">
                          Izoh: {entry.question.explanation}
                        </small>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* ============================================================
            MODE 2: USTOZ & ADMIN QUESTION MANAGER
           ============================================================ */}
        {pageMode === "manage" && isStaff && (
          <div className="quiz-manage-grid quiz-animate-in">
            <form
              className="quiz-builder-card"
              onSubmit={handleSaveCustomQuestion}
              noValidate
            >
              <div className="quiz-builder-head">
                <div>
                  <span className="xp-card-kicker">
                    {editingId ? "SAVOLNI TAHRIRLAŞ" : "YANGI SAVOL QÖŞIŞ"}
                  </span>
                  <h2>
                    {editingId
                      ? "Tanlangan savolni yangilaş"
                      : "Interactive Quiz bazasiga savol qöşiş"}
                  </h2>
                </div>
                {editingId && (
                  <button
                    type="button"
                    className="header-login"
                    onClick={resetBuilderForm}
                  >
                    <X size={14} /> Bekor qiliş
                  </button>
                )}
              </div>

              <div className="quiz-sync-note">
                {hasFirebaseStaffAuth
                  ? "Firebase Google hisobi ulangan — savollar töğridan-töğri Firestore bulutiga saqlanadi."
                  : "Mahalliy ustoz/admin seansi — savollar şu brauzerda saqlanadi (bulut sinxroni uçun Google bilan kiring)."}
              </div>

              <div className="quiz-form-two-col">
                <label className="enroll-field">
                  <span>Kurs / Yönaliş</span>
                  <select
                    value={draftCourseId}
                    onChange={(e) => setDraftCourseId(e.target.value)}
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                    <option value="general">Umumiy könikmalar</option>
                  </select>
                </label>

                <label className="enroll-field">
                  <span>Qiyinlik darajasi</span>
                  <select
                    value={draftDifficulty}
                    onChange={(e) =>
                      setDraftDifficulty(e.target.value as QuizDifficulty)
                    }
                  >
                    <option value="easy">Oson</option>
                    <option value="medium">Örta</option>
                    <option value="hard">Qiyin</option>
                  </select>
                </label>
              </div>

              <label className="enroll-field">
                <span>
                  Savol matni{" "}
                  <small className="tabular-nums">({draftPrompt.length}/500)</small>
                </span>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={draftPrompt}
                  onChange={(e) => setDraftPrompt(e.target.value)}
                  placeholder="Masalan: React komponentida holatni (state) saqlaş uçun qaysi hook işlatiladi?"
                  required
                />
              </label>

              <div className="quiz-options-builder">
                <span className="quiz-control-label">
                  Javob variantlari (töğri variantni belgilang)
                </span>
                <div className="quiz-options-builder-grid">
                  {OPTION_LETTERS.map((letter, optIdx) => {
                    const isRight = draftCorrectIndex === optIdx;
                    return (
                      <div
                        key={letter}
                        className={`quiz-option-editor ${isRight ? "is-right" : ""}`}
                      >
                        <div className="quiz-option-editor-top">
                          <button
                            type="button"
                            className={`quiz-correct-radio ${
                              isRight ? "is-right" : ""
                            }`}
                            onClick={() => setDraftCorrectIndex(optIdx)}
                          >
                            {isRight ? <Check size={13} /> : letter}
                            <span>
                              {isRight ? `${letter} · Töğri javob` : `${letter} varianti`}
                            </span>
                          </button>
                        </div>
                        <input
                          type="text"
                          maxLength={240}
                          value={draftOptions[optIdx]}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDraftOptions((prev) => {
                              const next = [...prev] as [string, string, string, string];
                              next[optIdx] = val;
                              return next;
                            });
                          }}
                          placeholder={`${letter} variant matnini yozing...`}
                          required
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              <label className="enroll-field">
                <span>Javob izohi (öquvçiga körsatiladigan qisqa tuşuntiriş)</span>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={draftExplanation}
                  onChange={(e) => setDraftExplanation(e.target.value)}
                  placeholder="Nima uçun aynan şu javob töğriligini qisqaça yozing..."
                />
              </label>

              <label className="quiz-active-checkbox">
                <input
                  type="checkbox"
                  checked={draftActive}
                  onChange={(e) => setDraftActive(e.target.checked)}
                />
                <span>Faol holatda saqlaş (öquvçilar uçun testlarda körinadi)</span>
              </label>

              {builderFeedback && (
                <div
                  className={`quiz-builder-feedback ${
                    builderFeedback.type === "success" ? "is-success" : "is-error"
                  }`}
                >
                  {builderFeedback.text}
                </div>
              )}

              <div className="quiz-builder-submit-row">
                <button
                  type="submit"
                  className="button-primary"
                  disabled={savingQuestion}
                >
                  {savingQuestion ? (
                    "Saqlanmoqda..."
                  ) : editingId ? (
                    <>
                      <Check size={16} /> Özgarişlarni saqlaş
                    </>
                  ) : (
                    <>
                      <Plus size={16} /> Savolni bazaga qöşiş
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Right: Custom Questions Bank List */}
            <div className="quiz-bank-panel">
              <div className="quiz-bank-head">
                <div>
                  <span className="xp-card-kicker">QÖŞILGAN SAVOLLAR BAZASI</span>
                  <h3 className="tabular-nums">
                    Ustoz va admin savollari ({filteredManageQuestions.length})
                  </h3>
                </div>
              </div>

              <div className="quiz-bank-filters">
                <div className="quiz-bank-search">
                  <Search size={15} />
                  <input
                    type="text"
                    value={manageSearch}
                    onChange={(e) => setManageSearch(e.target.value)}
                    placeholder="Savol yoki variant böyiça qidiriş..."
                  />
                </div>
                <select
                  value={manageCourseFilter}
                  onChange={(e) => setManageCourseFilter(e.target.value)}
                  aria-label="Kurs böyiça filtr"
                >
                  <option value="all">Barça kurslar</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                  <option value="general">Umumiy könikmalar</option>
                </select>
                <select
                  value={manageStatusFilter}
                  onChange={(e) =>
                    setManageStatusFilter(
                      e.target.value as "all" | "active" | "draft",
                    )
                  }
                  aria-label="Holat böyiça filtr"
                >
                  <option value="all">Barça holat</option>
                  <option value="active">Faol</option>
                  <option value="draft">Yaşirin</option>
                </select>
              </div>

              {filteredManageQuestions.length === 0 ? (
                <div className="quiz-bank-empty">
                  <BrainCircuit size={26} />
                  <strong>Hozirça qöşilgan savollar topilmadi</strong>
                  <p>
                    Çap tarafdagi şakl orqali birinçi savolni yarating — u darhol
                    Interaktiv Quiz testlariga qöşiladi.
                  </p>
                </div>
              ) : (
                <div className="quiz-bank-list">
                  {filteredManageQuestions.map((q) => (
                    <article
                      key={q.id}
                      className={`quiz-bank-item ${q.active ? "" : "is-draft"}`}
                    >
                      <div className="quiz-bank-item-meta">
                        <span>
                          {courseNameMap.get(q.courseId) || q.courseId} ·{" "}
                          {formatDifficultyLabel(q.difficulty)} · {q.authorName} ·{" "}
                          {q.active ? "Faol" : "Yaşirin"}
                        </span>
                      </div>
                      <h4>{q.prompt}</h4>
                      <div className="quiz-bank-options-preview">
                        {q.options.map((opt, oIdx) => (
                          <span
                            key={oIdx}
                            className={
                              oIdx === q.correctIndex ? "is-correct-opt" : ""
                            }
                          >
                            {OPTION_LETTERS[oIdx]}. {opt}
                          </span>
                        ))}
                      </div>
                      <div className="quiz-bank-item-actions">
                        <button
                          type="button"
                          className="header-login"
                          onClick={() => handleToggleQuestionActive(q)}
                        >
                          {q.active ? <EyeOff size={14} /> : <Eye size={14} />}
                          {q.active ? "Yaşiriş" : "Faollaştiriş"}
                        </button>
                        <button
                          type="button"
                          className="header-login"
                          onClick={() => handleLoadQuestionToEdit(q)}
                        >
                          <Edit3 size={14} /> Tahrirlaş
                        </button>

                        {confirmDeleteId === q.id ? (
                          <div className="quiz-delete-confirm">
                            <button
                              type="button"
                              className="admin-danger-outline-btn"
                              onClick={() => handleDeleteCustomQuestion(q.id)}
                            >
                              Tasdiqlaş
                            </button>
                            <button
                              type="button"
                              className="header-login"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Bekor
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="admin-danger-outline-btn"
                            onClick={() => setConfirmDeleteId(q.id)}
                          >
                            <Trash2 size={14} /> Öçiriş
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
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

export default function InteractiveQuizPage() {
  return (
    <Suspense fallback={<div className="section-wrap" style={{ padding: "80px 24px" }}>Yuklanmoqda...</div>}>
      <InteractiveQuizContent />
    </Suspense>
  );
}
