"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bell,
  BellRing,
  BookOpen,
  Bookmark,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  FastForward,
  FileVideo,
  Flame,
  Gauge,
  Gift,
  Lock,
  Menu,
  Moon,
  PlayCircle,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Sun,
  Ticket,
  Trophy,
  Unlock,
  Upload,
  Users,
  X,
  XCircle,
} from "lucide-react";
import CertificateCardModal from "@/app/components/CertificateCardModal";
import {
  GlobalSearchControl,
  HeaderProfileControl,
  NotificationBellControl,
  usePortalAuthState,
  useStickyHeaderScrolled,
} from "@/app/components/HeaderProfileMenu";
import {
  CheckoutPaymentMethod,
  PAYMENT_PROVIDERS,
} from "@/app/components/CourseCheckoutModal";
import CourseReviewsSection from "@/app/components/CourseReviewsSection";
import CourseForumSection from "@/app/components/CourseForumSection";
import CourseMiniTrainer from "@/app/components/CourseMiniTrainer";
import { dispatchLevelUpCelebration } from "@/app/components/LevelUpCelebration";
import LessonCommentsSection from "@/app/components/LessonCommentsSection";
import PaymentProviderLogo from "@/app/components/PaymentProviderLogo";
import PreOrderWaitingRoom from "@/app/components/PreOrderWaitingRoom";
import {
  GUEST_PASS_DURATION_MS,
  GuestLessonPass,
  buildTelegramShareUrl,
  decodeGuestPassToken,
  encodeGuestPassToken,
  formatRemainingPassTime,
  getActiveGuestLessonPass,
  saveUnlockedGuestLesson,
} from "@/lib/viral-sharing";
import {
  CourseCertificate,
  CourseId,
  PortalLesson,
  QUIZ_LENGTH,
  QuizAttempt,
  addLocalNotification,
  computeCourseProgress,
  computeCourseRatingStats,
  hasLifetimeCourseAccess,
  isLessonCompleted,
  loadQuizAttempts,
  loadVideoPlayerPrefs,
  normalizeGiftVoucherCode,
  recalculateLocalGamification,
  redeemLocalGiftVoucher,
  savePortalUser,
  saveQuizAttempts,
  saveVideoPlayerPrefs,
  toggleLocalLessonBookmark,
} from "@/lib/academy-data";
import { auth } from "@/lib/firebase-client";
import {
  issueCertificateWithSync,
  pushNotificationToFirestore,
  redeemGiftVoucherInFirestore,
  saveLessonProgressWithSync,
  syncGamificationToFirestore,
  toggleLessonBookmarkInFirestore,
} from "@/lib/firebase-sync";
import {
  useAcademyCourses,
  useCertificates,
  useCourseReviews,
  useLessonBookmarks,
  useLessonProgressMap,
  usePortalLessons,
  useUserGamification,
} from "@/lib/use-courses";
import { loadVideoBlob } from "@/lib/video-storage";

export default function CourseLessonsPage() {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const rawId = Array.isArray(params?.id) ? params.id[0] : params?.id;
  const courses = useAcademyCourses();
  const course = courses.find((c) => c.id === (rawId as CourseId)) ?? null;

  const { user, hydrated } = usePortalAuthState();
  const isScrolled = useStickyHeaderScrolled();

  const lessons = usePortalLessons();
  const progressMap = useLessonProgressMap();
  const certificates = useCertificates();
  const bookmarks = useLessonBookmarks();
  const gamification = useUserGamification();
  const courseReviews = useCourseReviews(course?.id);
  const ratingStats = useMemo(
    () =>
      course
        ? computeCourseRatingStats(course.id, courseReviews)
        : { average: 0, count: 0, breakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } },
    [course, courseReviews],
  );

  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [selectedLessonId, setSelectedLessonId] = useState<string>("");
  const [lessonSearch, setLessonSearch] = useState("");
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [xpRewardToast, setXpRewardToast] = useState<string | null>(null);

  const [videoPlaybackUrl, setVideoPlaybackUrl] = useState<string>("");
  const [trialVideoPlaybackUrl, setTrialVideoPlaybackUrl] =
    useState<string>("");
  const [resumeBanner, setResumeBanner] = useState<string>("");
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [autoPlayNext, setAutoPlayNext] = useState<boolean>(true);
  const [nextLessonCountdown, setNextLessonCountdown] = useState<{
    lessonId: string;
    title: string;
    secondsLeft: number;
  } | null>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const lastSavedSecRef = useRef<number>(0);

  const [certModalOpen, setCertModalOpen] = useState(false);
  const [activeCert, setActiveCert] = useState<CourseCertificate | null>(null);
  const [issuingCert, setIssuingCert] = useState(false);
  const [gateGiftOpen, setGateGiftOpen] = useState(false);
  const [gateGiftCode, setGateGiftCode] = useState("");
  const [gateGiftRedeeming, setGateGiftRedeeming] = useState(false);
  const [gateGiftError, setGateGiftError] = useState("");

  const [waitlistEntries, setWaitlistEntries] = useState<
    Array<{ courseId: string; name: string; contact: string; createdAt: string }>
  >([]);
  const [waitlistFormOpen, setWaitlistFormOpen] = useState(false);
  const [waitlistName, setWaitlistName] = useState("");
  const [waitlistContact, setWaitlistContact] = useState("");
  const [waitlistError, setWaitlistError] = useState("");
  const [waitlistSubmitting, setWaitlistSubmitting] = useState(false);

  const [quizAnswers, setQuizAnswers] = useState<number[]>(
    Array(QUIZ_LENGTH).fill(-1),
  );
  const [activeQuestionIdx, setActiveQuestionIdx] = useState(0);
  const [submittedAttempt, setSubmittedAttempt] = useState<QuizAttempt | null>(
    null,
  );
  const [guestPassRefreshTick, setGuestPassRefreshTick] = useState(0);
  const [guestPassShareOpen, setGuestPassShareOpen] = useState(false);
  const [copiedGuestLink, setCopiedGuestLink] = useState(false);
  const [incomingDuoCode, setIncomingDuoCode] = useState<string | null>(null);
  const [nowClockMs, setNowClockMs] = useState<number>(0);
  const [clientOrigin, setClientOrigin] = useState("https://level-academy.uz");

  useEffect(() => {
    setClientOrigin(window.location.origin);
    const savedTheme = window.localStorage.getItem("level-academy-theme");
    if (savedTheme === "dark" || savedTheme === "light") {
      setTheme(savedTheme);
    }
    setAttempts(loadQuizAttempts());
    const prefs = loadVideoPlayerPrefs();
    setPlaybackRate(prefs.playbackRate);
    setAutoPlayNext(prefs.autoPlayNext);
    try {
      const rawWaitlist = window.localStorage.getItem("level-course-waitlist");
      if (rawWaitlist) {
        const parsed = JSON.parse(rawWaitlist);
        if (Array.isArray(parsed)) {
          setWaitlistEntries(parsed);
        }
      }
    } catch {
      // Ignore invalid local waitlist JSON
    }
    setNowClockMs(Date.now());
    try {
      const sp = new URLSearchParams(window.location.search);
      const duo = sp.get("duo");
      if (duo && duo.trim()) {
        setIncomingDuoCode(duo.trim().toUpperCase().slice(0, 24));
      }
      const gp = sp.get("guestPass");
      const decodedPass = decodeGuestPassToken(gp);
      if (decodedPass) {
        saveUnlockedGuestLesson(decodedPass);
        setSelectedLessonId(decodedPass.lessonId);
        setGuestPassRefreshTick((t) => t + 1);
      }
    } catch {
      // Ignore query parse error
    }
    const clockTimer = window.setInterval(() => {
      setNowClockMs(Date.now());
    }, 60_000);
    return () => window.clearInterval(clockTimer);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    window.localStorage.setItem("level-academy-theme", theme);
  }, [theme]);

  useEffect(() => {
    if (videoElRef.current) {
      videoElRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate, videoPlaybackUrl]);

  const toggleTheme = () =>
    setTheme((current) => (current === "light" ? "dark" : "light"));

  const isWaitlistSubscribed = Boolean(
    course && waitlistEntries.some((entry) => entry.courseId === course.id),
  );

  const submitWaitlist = async (subscriberName: string, subscriberContact: string) => {
    if (!course) return;
    const cleanContact = subscriberContact.trim();
    if (cleanContact.length < 4) {
      setWaitlistError("Telefon raqamingiz yoki Telegram username kiriting.");
      return;
    }
    setWaitlistError("");
    setWaitlistSubmitting(true);
    const nextEntry = {
      courseId: course.id,
      name: subscriberName.trim() || "Mehmon öquvçi",
      contact: cleanContact,
      createdAt: new Date().toISOString(),
    };
    const nextList = [
      nextEntry,
      ...waitlistEntries.filter((entry) => entry.courseId !== course.id),
    ];
    setWaitlistEntries(nextList);
    try {
      window.localStorage.setItem("level-course-waitlist", JSON.stringify(nextList));
    } catch {
      // Ignore storage quota errors
    }

    const notif = addLocalNotification({
      ownerUid: auth.currentUser?.uid || user?.id,
      type: "system",
      title: `“${course.title}” oçilganda xabar beramiz`,
      message: `Kurs işga tuşişi bilan ${cleanContact} orqali birinçilardan bölib xabardor qilinasiz.`,
      href: `/courses/${course.id}`,
    });
    if (auth.currentUser && user) {
      pushNotificationToFirestore({
        ownerUid: auth.currentUser.uid,
        id: notif.id,
        type: "system",
        title: notif.title,
        message: notif.message,
        href: notif.href,
      }).catch(() => {});
    }
    fetch("/api/notify/telegram", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Requested-With": "fetch",
      },
      body: JSON.stringify({
        notificationType: "waitlist",
        courseTitle: course.title,
        subscriberName: nextEntry.name,
        subscriberContact: cleanContact,
      }),
    }).catch(() => {});

    setWaitlistSubmitting(false);
    setWaitlistFormOpen(false);
    setWaitlistName("");
    setWaitlistContact("");
  };

  const cancelWaitlist = () => {
    if (!course) return;
    const nextList = waitlistEntries.filter((entry) => entry.courseId !== course.id);
    setWaitlistEntries(nextList);
    try {
      window.localStorage.setItem("level-course-waitlist", JSON.stringify(nextList));
    } catch {
      // Ignore storage errors
    }
  };

  const courseLessons = useMemo(() => {
    if (!course) return [];
    const filtered = lessons.filter((l) => l.courseId === course.id);
    // Show uploaded ("ready") lessons first, then preparing modules in order
    return [...filtered].sort((a, b) => {
      if (a.status === b.status) return a.moduleNumber - b.moduleNumber;
      return a.status === "ready" ? -1 : 1;
    });
  }, [lessons, course]);

  const bookmarkedIdSet = useMemo(
    () => new Set(bookmarks.map((b) => b.lessonId)),
    [bookmarks],
  );

  const courseBookmarkCount = useMemo(
    () => courseLessons.filter((l) => bookmarkedIdSet.has(l.id)).length,
    [courseLessons, bookmarkedIdSet],
  );

  const filteredSidebarLessons = useMemo(() => {
    const q = lessonSearch.trim().toLowerCase();
    return courseLessons.filter((l) => {
      if (onlyBookmarked && !bookmarkedIdSet.has(l.id)) return false;
      if (!q) return true;
      return (
        l.title.toLowerCase().includes(q) ||
        l.shortDescription.toLowerCase().includes(q)
      );
    });
  }, [courseLessons, lessonSearch, onlyBookmarked, bookmarkedIdSet]);

  const readyLessons = useMemo(
    () => filteredSidebarLessons.filter((l) => l.status === "ready"),
    [filteredSidebarLessons],
  );
  const preparingLessons = useMemo(
    () => filteredSidebarLessons.filter((l) => l.status !== "ready"),
    [filteredSidebarLessons],
  );

  useEffect(() => {
    if (courseLessons.length === 0) return;
    if (typeof window !== "undefined") {
      const requestedLesson = new URLSearchParams(window.location.search).get(
        "lesson",
      );
      if (
        requestedLesson &&
        courseLessons.some((l) => l.id === requestedLesson) &&
        selectedLessonId === ""
      ) {
        setSelectedLessonId(requestedLesson);
        return;
      }
    }
    if (!courseLessons.some((l) => l.id === selectedLessonId)) {
      setSelectedLessonId(courseLessons[0].id);
    }
  }, [courseLessons, selectedLessonId]);

  const activeLesson = useMemo(
    () =>
      courseLessons.find((l) => l.id === selectedLessonId) ??
      courseLessons[0] ??
      null,
    [courseLessons, selectedLessonId],
  );

  const handleToggleBookmark = (lesson: PortalLesson) => {
    if (!course) return;
    const { bookmarked } = toggleLocalLessonBookmark({
      lessonId: lesson.id,
      courseId: course.id,
      lessonTitle: lesson.title,
      ownerUid: user?.id,
    });
    toggleLessonBookmarkInFirestore({
      lessonId: lesson.id,
      courseId: course.id,
      lessonTitle: lesson.title,
      bookmarked,
    }).catch(() => {});
  };

  const isUnlocked = Boolean(
    course && user && hasLifetimeCourseAccess(user, course.id),
  );

  const activeGuestPass: GuestLessonPass | null = useMemo(() => {
    void guestPassRefreshTick;
    if (!course || !activeLesson || isUnlocked) return null;
    return getActiveGuestLessonPass(course.id, activeLesson.id);
  }, [course, activeLesson, isUnlocked, guestPassRefreshTick]);

  const isActiveLessonPlayable = isUnlocked || Boolean(activeGuestPass);

  // Resolve video playback URL ONLY when unlocked (or 24h guest pass active) and lesson is ready
  useEffect(() => {
    let revokedUrl = "";
    let cancelled = false;

    async function resolveVideo() {
      setVideoPlaybackUrl("");
      if (!isActiveLessonPlayable || !activeLesson || activeLesson.status !== "ready") {
        return;
      }

      if (activeLesson.videoSourceType === "url") {
        setVideoPlaybackUrl(activeLesson.videoRef);
        return;
      }

      if (
        activeLesson.videoSourceType === "indexeddb" &&
        activeLesson.videoRef
      ) {
        const blob = await loadVideoBlob(activeLesson.videoRef);
        if (!cancelled && blob) {
          const objectUrl = URL.createObjectURL(blob);
          revokedUrl = objectUrl;
          setVideoPlaybackUrl(objectUrl);
        }
      }
    }

    resolveVideo();

    return () => {
      cancelled = true;
      if (revokedUrl) URL.revokeObjectURL(revokedUrl);
    };
  }, [activeLesson, isActiveLessonPlayable]);

  // Resolve public Trial Video playback URL for everyone clicking the course
  useEffect(() => {
    let revokedUrl = "";
    let cancelled = false;

    async function resolveTrialVideo() {
      setTrialVideoPlaybackUrl("");
      if (!course || !course.trialVideoSourceType || !course.trialVideoRef) {
        return;
      }

      if (course.trialVideoSourceType === "url") {
        setTrialVideoPlaybackUrl(course.trialVideoRef);
        return;
      }

      if (course.trialVideoSourceType === "indexeddb") {
        const blob = await loadVideoBlob(course.trialVideoRef);
        if (!cancelled && blob) {
          const objectUrl = URL.createObjectURL(blob);
          revokedUrl = objectUrl;
          setTrialVideoPlaybackUrl(objectUrl);
        }
      }
    }

    resolveTrialVideo();

    return () => {
      cancelled = true;
      if (revokedUrl) URL.revokeObjectURL(revokedUrl);
    };
  }, [course]);

  const openCheckout = (method: CheckoutPaymentMethod | null = null) => {
    if (!course) return;
    router.push(
      `/checkout?course=${course.id}${method ? `&method=${method}` : ""}`,
    );
  };

  const openDuoCheckout = (duoCodeParam?: string | null) => {
    if (!course) return;
    const codeQuery =
      duoCodeParam && duoCodeParam !== "OPEN"
        ? `&duo=${encodeURIComponent(duoCodeParam)}`
        : "";
    router.push(`/checkout?course=${course.id}&mode=duo${codeQuery}`);
  };

  const buildActiveLessonGuestShare = () => {
    if (!course || !activeLesson) return { url: "", telegramHref: "" };
    const token = encodeGuestPassToken({
      courseId: course.id,
      lessonId: activeLesson.id,
      lessonTitle: activeLesson.title,
      hostName: user?.name || "LEVEL Öquvçisi",
      exp: Date.now() + GUEST_PASS_DURATION_MS,
    });
    const url = `${clientOrigin}/courses/${course.id}?lesson=${encodeURIComponent(activeLesson.id)}&guestPass=${encodeURIComponent(token)}`;
    const text = `🎟 Mehmon çiptasi! Men senga LEVEL Academy’ning «${course.title}» kursidagi «${activeLesson.title}» yopiq darsini 24 soatga BEPUL oçib berdim! Kirib kör:`;
    return {
      url,
      telegramHref: buildTelegramShareUrl(url, text),
    };
  };

  const courseTelegramShareHref = useMemo(() => {
    if (!course) return "https://t.me/level_course_bot";
    const url = `${clientOrigin}/courses/${course.id}`;
    const text = `🚀 «${course.title}» — LEVEL Academy’da 1 martalik tölov bilan umrbod kiriş, 30s Mini-Trenajyor va rasmiy Sertifikat! Kirib kör:`;
    return buildTelegramShareUrl(url, text);
  }, [course, clientOrigin]);

  const courseProgress = useMemo(() => {
    if (!course) return null;
    return computeCourseProgress(course.id, lessons, progressMap, attempts);
  }, [course, lessons, progressMap, attempts]);

  const existingCourseCert = useMemo(() => {
    if (!course) return null;
    return certificates.find((c) => c.courseId === course.id) ?? null;
  }, [certificates, course]);

  const activeLessonProgress = activeLesson
    ? progressMap[activeLesson.id]
    : undefined;

  const nextReadyLesson = useMemo(() => {
    if (!activeLesson) return null;
    const readyList = courseLessons.filter((l) => l.status === "ready");
    const idx = readyList.findIndex((l) => l.id === activeLesson.id);
    if (idx === -1 || idx + 1 >= readyList.length) return null;
    return readyList[idx + 1];
  }, [courseLessons, activeLesson]);

  useEffect(() => {
    setQuizAnswers(Array(QUIZ_LENGTH).fill(-1));
    setActiveQuestionIdx(0);
    setSubmittedAttempt(null);
    setResumeBanner("");
    setNextLessonCountdown(null);
    lastSavedSecRef.current = 0;
  }, [selectedLessonId]);

  useEffect(() => {
    if (!nextLessonCountdown) return;
    if (nextLessonCountdown.secondsLeft <= 0) {
      setSelectedLessonId(nextLessonCountdown.lessonId);
      setNextLessonCountdown(null);
      return;
    }
    const timer = window.setTimeout(() => {
      setNextLessonCountdown((prev) =>
        prev ? { ...prev, secondsLeft: prev.secondsLeft - 1 } : null,
      );
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [nextLessonCountdown]);

  const handleSpeedChange = (nextRate: number) => {
    setPlaybackRate(nextRate);
    saveVideoPlayerPrefs({ playbackRate: nextRate, autoPlayNext });
    if (videoElRef.current) {
      videoElRef.current.playbackRate = nextRate;
    }
  };

  const handleToggleAutoPlayNext = () => {
    const next = !autoPlayNext;
    setAutoPlayNext(next);
    saveVideoPlayerPrefs({ playbackRate, autoPlayNext: next });
    if (!next) setNextLessonCountdown(null);
  };

  const formatMmSs = (seconds: number): string => {
    const s = Math.max(0, Math.floor(seconds));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  };

  const handleVideoLoadedMetadata = () => {
    const video = videoElRef.current;
    if (!video) return;
    video.playbackRate = playbackRate;
    if (!activeLessonProgress) return;
    const savedSec = activeLessonProgress.watchedSeconds;
    const dur = video.duration || 0;
    if (savedSec > 3 && (!dur || savedSec < dur - 4)) {
      video.currentTime = savedSec;
      lastSavedSecRef.current = savedSec;
      setResumeBanner(`${formatMmSs(savedSec)} dan davom ettirildi`);
    }
  };

  const rewardLearningProgress = () => {
    if (!user) return;
    const res = recalculateLocalGamification(user, { recordActivityToday: true });
    syncGamificationToFirestore(res.record).catch(() => {});

    res.newlyUnlockedBadges.forEach((badge) => {
      const notifId = `notif-badge-${badge.id}-${user.id || "local"}`;
      addLocalNotification({
        id: notifId,
        ownerUid: user.id || "local",
        type: "system",
        title: `Yangi nişon: ${badge.title}!`,
        message: badge.description,
        href: "/xp",
      });
      if (user.id) {
        pushNotificationToFirestore({
          id: notifId,
          ownerUid: user.id,
          type: "system",
          title: `Yangi nişon: ${badge.title}!`,
          message: badge.description,
          href: "/xp",
        }).catch(() => {});
      }
    });

    if (res.newlyUnlockedBadges.length > 0) {
      const names = res.newlyUnlockedBadges.map((b) => b.title).join(", ");
      setXpRewardToast(
        `${res.xpDelta > 0 ? `+${res.xpDelta} XP · ` : ""}Yangi nişon oçildi: ${names}!`,
      );
      window.setTimeout(() => setXpRewardToast(null), 5000);
    } else if (res.xpDelta > 0) {
      setXpRewardToast(
        `+${res.xpDelta} XP qöşildi! Jami: ${res.record.xp.toLocaleString("ru-RU")} XP (${res.record.streakDays} kun seriya)`,
      );
      window.setTimeout(() => setXpRewardToast(null), 4000);
    }
  };

  const persistVideoProgress = (force = false, completedOverride = false) => {
    const video = videoElRef.current;
    if (!video || !activeLesson || !isUnlocked) return;
    const current = Math.floor(video.currentTime || 0);
    const duration = Math.floor(video.duration || 0);
    if (!force && Math.abs(current - lastSavedSecRef.current) < 15) return;
    lastSavedSecRef.current = current;
    const reachedEnd =
      completedOverride || (duration > 5 && current / duration >= 0.85);
    const wasVideoCompleted = Boolean(activeLessonProgress?.completedVideo);
    saveLessonProgressWithSync({
      lessonId: activeLesson.id,
      courseId: activeLesson.courseId,
      watchedSeconds: current,
      durationSeconds: duration,
      completedVideo: reachedEnd,
    })
      .then(() => {
        if (reachedEnd && !wasVideoCompleted) {
          rewardLearningProgress();
        }
      })
      .catch(() => {});
  };

  const handleIssueOrOpenCertificate = async () => {
    if (!course || !courseProgress || !user) return;
    if (existingCourseCert) {
      setActiveCert(existingCourseCert);
      setCertModalOpen(true);
      return;
    }
    setIssuingCert(true);
    try {
      const issued = await issueCertificateWithSync({
        studentName: user.name,
        courseId: course.id,
        courseTitle: course.title,
        averageScore: courseProgress.averageQuizPercent,
        completedLessons: courseProgress.completedLessons,
        totalLessons: courseProgress.totalReadyLessons,
      });
      setActiveCert(issued);
      setCertModalOpen(true);
      dispatchLevelUpCelebration({
        kind: "certificate",
        kicker: "RASMIY SERTIFIKAT BERILDI",
        title: course.title,
        subtitle: `Tabriklaymiz, ${user.name}! Sertifikat kodi: ${issued.certificateCode} (${issued.averageScore}%).`,
        badgeText: "SERTIFIKAT",
      });
      rewardLearningProgress();
    } finally {
      setIssuingCert(false);
    }
  };

  const handleSubmitQuiz = async () => {
    if (!activeLesson || activeLesson.questions.length !== QUIZ_LENGTH) return;
    const score = activeLesson.questions.reduce((acc, q, idx) => {
      return acc + (quizAnswers[idx] === q.correctIndex ? 1 : 0);
    }, 0);

    const attempt: QuizAttempt = {
      id: `att-${Date.now()}`,
      lessonId: activeLesson.id,
      courseId: activeLesson.courseId,
      studentName: user?.name ?? "Öquvçi",
      score,
      total: QUIZ_LENGTH,
      answers: [...quizAnswers],
      completedAt: new Date().toISOString(),
    };

    const nextAttempts = [attempt, ...attempts];
    setAttempts(nextAttempts);
    saveQuizAttempts(nextAttempts);
    setSubmittedAttempt(attempt);

    try {
      await saveLessonProgressWithSync({
        lessonId: activeLesson.id,
        courseId: activeLesson.courseId,
        bestQuizScore: score,
        quizCompleted: score >= 12,
      });
    } catch {
      // Saved locally even if offline
    }
    rewardLearningProgress();
  };

  const handleSignOut = () => {
    setMobileOpen(false);
    if (user?.role === "instructor") {
      fetch("/api/auth/admin", {
        method: "DELETE",
        headers: { "X-Requested-With": "fetch" },
        credentials: "same-origin",
      }).catch(() => {});
    }
    savePortalUser(null);
  };

  const answeredCount = quizAnswers.filter((a) => a !== -1).length;

  return (
    <main className="course-page-shell">
      <div className="site-background" aria-hidden="true" />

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
          <Link href="/#courses" className="is-current-nav">
            Kurslar
          </Link>
          <Link href="/#experience">Afzalliklar</Link>
          <Link href="/#join">Boğlaniş</Link>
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
          <Link href="/#experience" onClick={() => setMobileOpen(false)}>
            Afzalliklar
          </Link>
          <Link href="/#join" onClick={() => setMobileOpen(false)}>
            Boğlaniş
          </Link>
          <button
            className="mobile-theme-toggle"
            type="button"
            onClick={toggleTheme}
          >
            {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
            {theme === "light" ? "Tungi rejim" : "Kunduzgi rejim"}
          </button>
          {user && (
            <>
              <Link
                className="mobile-nav-login"
                href="/profile/settings"
                onClick={() => setMobileOpen(false)}
              >
                Profil sozlamalari
              </Link>
              {user.role === "instructor" && (
                <>
                  <Link
                    className="mobile-nav-cta"
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                  >
                    Admin paneli <ArrowRight size={15} />
                  </Link>
                  <Link
                    className="mobile-nav-login"
                    href={`/portal?course=${course?.id ?? "computer"}`}
                    onClick={() => setMobileOpen(false)}
                  >
                    Ustoz paneli
                  </Link>
                </>
              )}
              <button
                type="button"
                className="mobile-nav-login"
                onClick={handleSignOut}
              >
                Hisobdan çiqiş
              </button>
            </>
          )}
        </nav>
      </header>

      <div className="course-page-container section-wrap">
        {!course ? (
          <section className="profile-empty-gate">
            <span className="section-kicker">KURS TOPILMADI</span>
            <h1>Bunday kurs yőnalişi mavjud emas</h1>
            <p>
              Iltimos, mavjud yőnalişlardan birini tanlang va yuklangan
              darslarni kőring.
            </p>
            <div className="profile-empty-actions">
              <Link href="/#courses" className="button-primary">
                <ArrowLeft size={16} /> Kurslarga qaytiş
              </Link>
            </div>
          </section>
        ) : (
          <div className="course-page-workspace">
            <div className="course-top-nav-row">
              <Link href="/#courses" className="portal-back-link auth-animated-btn">
                <ArrowLeft size={15} className="btn-icon-back" /> Barça kurslar
              </Link>

              <div
                className="course-switcher-pills"
                role="navigation"
                aria-label="Kurs yőnalişini almaştiriş"
              >
                {courses.map((item) => (
                  <Link
                    key={item.id}
                    href={`/courses/${item.id}`}
                    className={`course-switch-pill ${
                      item.id === course.id ? "is-active" : ""
                    }`}
                  >
                    <span>{item.number}</span>
                    <span>{item.title}</span>
                  </Link>
                ))}
              </div>
            </div>

            {/* Course Overview & Launch / Price Banner */}
            <section className={`course-hero-card${course.comingSoon ? " is-soon-hero" : ""}`}>
              <div className="course-hero-media">
                <img src={course.image} alt={course.title} />
              </div>

              <div className="course-hero-info">
                <div className="course-hero-kicker-row">
                  <span className="section-kicker">
                    {course.number} / {course.tag}
                  </span>
                  <span className="course-hero-meta-chip">{course.level}</span>
                  <span className="course-hero-meta-chip">
                    {course.duration}
                  </span>
                  {ratingStats.count > 0 && (
                    <span className="course-rating-pill">
                      <Star size={12} /> {ratingStats.average.toFixed(1)}{" "}
                      <small>({ratingStats.count} şarh)</small>
                    </span>
                  )}
                </div>

                <h1>{course.title}</h1>
                <p className="course-hero-desc">{course.fullDescription}</p>

                <div className={`course-lifetime-banner${course.comingSoon ? " is-soon-banner" : ""}`}>
                  <div className="lifetime-banner-left">
                    {course.comingSoon && (
                      <span className="course-soon-hero-badge">
                        <BellRing size={14} />
                        TEZ KUNDA OCHILADI
                      </span>
                    )}
                    <div className="course-hero-znachoks">
                      <span className="course-price-znachok is-lg">
                        {course.oneTimePrice}
                      </span>
                      {course.id === "computer" && (
                        <span className="course-bonus-znachok">
                          +Office bepul
                        </span>
                      )}
                    </div>
                    <div className="lifetime-price-row">
                      <small>
                        {course.comingSoon
                          ? "Uşbu yönaliş böyiça videodarslar va 20 talik testlar tayyorlanmoqda. Kurs oçilişi bilan birinçilardan bölib xabar oling."
                          : "Kursdagi barça yuklangan va keyin qöşiladigan yangi videodarslar hamda 20 talik testlar oçiladi."}
                      </small>
                    </div>
                  </div>

                  <div className="lifetime-banner-right">
                    {hydrated && isUnlocked ? (
                      <div className="lifetime-status-pill is-unlocked">
                        <Unlock size={16} />
                        <span>
                          {user?.role === "instructor"
                            ? "Ustoz ruxsati faol"
                            : "Kurs kirişi faol"}
                        </span>
                      </div>
                    ) : course.comingSoon ? (
                      isWaitlistSubscribed ? (
                        <div className="waitlist-status-wrap">
                          <div className="waitlist-confirmed-pill">
                            <CheckCircle2 size={16} />
                            <span>Xabardor qilinasiz</span>
                          </div>
                          <button
                            type="button"
                            className="waitlist-cancel-btn"
                            onClick={cancelWaitlist}
                          >
                            Bekor qiliş
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="button-primary auth-animated-btn waitlist-notify-btn"
                          disabled={waitlistSubmitting}
                          onClick={() => {
                            if (user?.contact) {
                              void submitWaitlist(user.name, user.contact);
                            } else {
                              setWaitlistFormOpen((o) => !o);
                              setWaitlistError("");
                            }
                          }}
                        >
                          <Bell size={16} /> Kurs oçilganda xabar beriş
                        </button>
                      )
                    ) : (
                      <>
                        <button
                          type="button"
                          className="button-primary auth-animated-btn"
                          onClick={() => openCheckout(null)}
                        >
                          <ShoppingBag size={16} /> Harid qiliş · {course.oneTimePrice}
                        </button>
                        <button
                          type="button"
                          className="header-login auth-animated-btn is-duo-cta"
                          onClick={() => openDuoCheckout(incomingDuoCode)}
                        >
                          <Users size={15} /> Döst bilan Duo (-20%)
                        </button>
                      </>
                    )}

                    <a
                      href="#mini-trainer"
                      className="header-login auth-animated-btn"
                    >
                      <Sparkles size={15} /> Mini-Trenajyor (30s)
                    </a>

                    <a
                      href={courseTelegramShareHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="header-login auth-animated-btn is-tg-btn"
                    >
                      <Send size={15} /> Telegramda ulaşiş
                    </a>

                    {user?.role === "instructor" && (
                      <Link
                        href={`/portal?course=${course.id}`}
                        className="header-login auth-animated-btn"
                      >
                        <Upload size={15} /> Dars / Sinov video yuklaş
                      </Link>
                    )}
                  </div>

                  {incomingDuoCode && !isUnlocked && !course.comingSoon && (
                    <div className="course-duo-invite-alert" role="status">
                      <Users size={16} />
                      <span>
                        Sizga <strong>{incomingDuoCode}</strong> Duo taklifi keldi —
                        döstingiz bilan birga <strong>-20% çegirma</strong> bilan
                        xarid qilişingiz mumkin!
                      </span>
                      <button
                        type="button"
                        className="button-primary"
                        onClick={() => openDuoCheckout(incomingDuoCode)}
                      >
                        -20% bilan oçiş
                      </button>
                    </div>
                  )}

                  {course.comingSoon && !isUnlocked && waitlistFormOpen && !isWaitlistSubscribed && (
                    <form
                      className="waitlist-inline-form"
                      onSubmit={(e) => {
                        e.preventDefault();
                        void submitWaitlist(waitlistName, waitlistContact);
                      }}
                      noValidate
                    >
                      <div className="waitlist-inline-inputs">
                        <input
                          type="text"
                          value={waitlistName}
                          onChange={(e) => setWaitlistName(e.target.value)}
                          placeholder="Ismingiz (ixtiyoriy)"
                          maxLength={80}
                        />
                        <input
                          type="text"
                          value={waitlistContact}
                          onChange={(e) => {
                            setWaitlistContact(e.target.value);
                            setWaitlistError("");
                          }}
                          placeholder="Telefon (+998...) yoki @telegram"
                          maxLength={100}
                          required
                        />
                        <button
                          type="submit"
                          disabled={waitlistSubmitting}
                          className="button-primary"
                        >
                          {waitlistSubmitting ? "Saqlanmoqda..." : "Tasdiqlaş"}
                        </button>
                      </div>
                      {waitlistError && <p className="enroll-error">{waitlistError}</p>}
                    </form>
                  )}
                </div>
              </div>
            </section>

            {/* Free Course Trial / Intro Video Section */}
            <section
              id="trial-video-preview"
              className={`course-trial-video-card${trialVideoPlaybackUrl ? "" : " has-no-trial-video"}`}
              aria-label="Sinov video roligi"
            >
              <div className="trial-video-media-col">
                {trialVideoPlaybackUrl ? (
                  <div className="lesson-video-frame trial-video-frame">
                    <video
                      key={trialVideoPlaybackUrl}
                      src={trialVideoPlaybackUrl}
                      controls
                      playsInline
                      className="lesson-video-element"
                    />
                  </div>
                ) : (
                  <div className="trial-video-placeholder">
                    <div className="preparing-icon-wrap course-ico-play-halo">
                      <PlayCircle size={30} />
                    </div>
                    <strong>Sinov video roligi tayyorlanmoqda</strong>
                    <p>
                      Ustoz tomonidan kurs uçun qisqa sinov videosi yuklanişi
                      bilan şu yerda bepul tomoşa qilişingiz mumkin.
                    </p>
                    {user?.role === "instructor" && (
                      <Link
                        href={`/portal?course=${course.id}#trial-video`}
                        className="button-primary auth-animated-btn"
                      >
                        <Upload size={15} /> Sinov video roligini yuklaş
                      </Link>
                    )}
                  </div>
                )}
              </div>

              <div className="trial-video-info-col">
                <div className="trial-kicker-row">
                  <span className="trial-free-badge">
                    <PlayCircle size={13} /> BEPUL SINOV VIDEO ROLIGI
                  </span>
                  {course.trialVideoFileName && (
                    <span className="course-hero-meta-chip">
                      {course.trialVideoFileName}
                    </span>
                  )}
                </div>

                <h2>
                  {course.trialVideoTitle ||
                    `${course.title} — kurs bilan tanişuv`}
                </h2>
                <p>
                  {course.trialVideoDescription ||
                    "Uşbu sinov video roligida kurs dasturi, örganiladigan amaliy könikmalar va 20 talik test tizimi qanday işlaşi haqida qisqaça ma’lumot olasiz."}
                </p>

                {!isUnlocked ? (
                  course.comingSoon ? (
                    <div className="trial-purchase-box is-soon-box">
                      <div className="trial-purchase-top">
                        <div>
                          <span>Rejalaştirilgan kurs narxi</span>
                          <div className="course-hero-znachoks">
                            <span className="course-price-znachok is-lg">
                              {course.oneTimePrice}
                            </span>
                          </div>
                        </div>
                        {isWaitlistSubscribed ? (
                          <div className="waitlist-confirmed-pill">
                            <CheckCircle2 size={16} />
                            <span>Xabardor qilinasiz</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="button-primary auth-animated-btn waitlist-notify-btn"
                            onClick={() => {
                              if (user?.contact) {
                                void submitWaitlist(user.name, user.contact);
                              } else {
                                setWaitlistFormOpen(true);
                                window.scrollTo({ top: 0, behavior: "smooth" });
                              }
                            }}
                          >
                            <Bell size={16} /> Kurs oçilganda xabar beriş
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="trial-purchase-box">
                      <div className="trial-purchase-top">
                        <div>
                          <span>Töliq kurs narxi</span>
                          <div className="course-hero-znachoks">
                            <span className="course-price-znachok is-lg">
                              {course.oneTimePrice}
                            </span>
                            {course.id === "computer" && (
                              <span className="course-bonus-znachok">
                                +Office bepul
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="button-primary auth-animated-btn"
                          onClick={() => openCheckout(null)}
                        >
                          <ShoppingBag size={16} /> Harid qiliş{" "}
                          <ArrowRight size={15} className="btn-icon-shift" />
                        </button>
                      </div>

                      {course.id === "computer" && (
                        <div className="checkout-bonus-banner">
                          <Gift size={16} className="bonus-inline-icon" />
                          <span>
                            Bonus: Kompyuter savodxonligi harid qilinsa,{" "}
                            <strong>Office dasturlari</strong> kursi BEPUL qöşib
                            beriladi!
                          </span>
                        </div>
                      )}
                      {course.id === "office" && (
                        <div className="checkout-bonus-banner">
                          <Sparkles size={16} className="bonus-inline-icon" />
                          <span>
                            Maslahat: <strong>Kompyuter savodxonligi</strong>{" "}
                            kursini harid qilsangiz, uşbu Office dasturlari kursi
                            BEPUL qöşib beriladi!
                          </span>
                        </div>
                      )}

                      <div className="trial-payment-badges">
                        <span className="trial-pay-label">Tölov usullari:</span>
                        <div className="trial-pay-chips">
                          {PAYMENT_PROVIDERS.map((provider) => (
                            <button
                              key={provider.id}
                              type="button"
                              className="pay-chip-logo-btn"
                              title={`${provider.name} bilan tölov qiliş`}
                              aria-label={`${provider.name} bilan tölov qiliş`}
                              onClick={() => openCheckout(provider.id)}
                            >
                              <PaymentProviderLogo provider={provider.id} size="sm" />
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )
                ) : (
                  <div className="trial-unlocked-note">
                    <CheckCircle2 size={18} className="course-ico-shield" />
                    <span>
                      Sizda uşbu kursga kiriş huquqi faol. Quyidan
                      barça yuklangan darslarni körişingiz mumkin.
                    </span>
                  </div>
                )}
              </div>
            </section>

            {/* Course Progress & Automatic Certificate Bar */}
            {courseProgress && courseProgress.totalReadyLessons > 0 && (isUnlocked || courseProgress.completedLessons > 0) && (
              <section className="course-progress-banner" aria-label="Kurs progressi">
                <div className="progress-banner-left">
                  <div className="progress-title-row">
                    <span className="section-kicker">SIZNING PROGRESSINGIZ</span>
                    <strong>
                      {courseProgress.completedLessons} / {courseProgress.totalReadyLessons} ta dars tugallandi ({courseProgress.percent}%)
                    </strong>
                  </div>
                  <div className="course-progress-track" role="progressbar" aria-valuenow={courseProgress.percent} aria-valuemin={0} aria-valuemax={100}>
                    <div
                      className="course-progress-fill"
                      style={{ width: `${courseProgress.percent}%` }}
                    />
                  </div>
                </div>

                <div className="progress-banner-right">
                  {user && gamification && (
                    <Link
                      href="/xp"
                      className="gamification-xp-pill"
                      title="XP va Level tizimi diagrammalarini köriş"
                    >
                      <Trophy size={14} />
                      <span>{gamification.xp.toLocaleString("ru-RU")} XP</span>
                      <small className="xp-pill-streak">
                        <Flame size={13} /> {gamification.streakDays} kun
                      </small>
                    </Link>
                  )}
                  {courseProgress.eligibleForCertificate && user ? (
                    <button
                      type="button"
                      className="button-primary auth-animated-btn"
                      disabled={issuingCert}
                      onClick={handleIssueOrOpenCertificate}
                    >
                      <Award size={16} />{" "}
                      {existingCourseCert
                        ? "Sertifikatni köriş"
                        : "Sertifikatni oliş"}
                    </button>
                  ) : (
                    <span className="cert-locked-hint">
                      <Award size={15} /> Kursni 100% tugallang — Sertifikat beriladi
                    </span>
                  )}
                </div>
              </section>
            )}

            {xpRewardToast && (
              <div className="gamification-toast" role="status">
                <Trophy size={17} />
                <span>{xpRewardToast}</span>
                <Link href="/leaderboard">Reytingni köriş</Link>
              </div>
            )}

            <div id="mini-trainer">
              <CourseMiniTrainer
                courseId={course.id}
                courseTitle={course.title}
                userId={user?.id}
                userName={user?.name}
              />
            </div>

            {/* Lessons Workspace: Uploaded Lessons List + Active Lesson Viewer */}
            <div className="course-lessons-layout">
              <aside className="portal-lesson-sidebar">
                <div className="sidebar-head">
                  <h2>Kurs darslari</h2>
                  <span className="course-ready-count-badge">
                    {courseLessons.filter((l) => l.status === "ready").length} ta yuklangan
                  </span>
                </div>

                <div className="lesson-sidebar-tools">
                  <div className="lesson-sidebar-search">
                    <Search size={14} />
                    <input
                      type="search"
                      value={lessonSearch}
                      onChange={(e) => setLessonSearch(e.target.value)}
                      placeholder="Dars qidiriş..."
                      aria-label="Kurs ičidan dars qidiriş"
                    />
                    {lessonSearch && (
                      <button
                        type="button"
                        className="sidebar-clear-btn"
                        onClick={() => setLessonSearch("")}
                        aria-label="Tozalaş"
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    className={`lesson-bookmark-filter-btn ${
                      onlyBookmarked ? "is-active" : ""
                    }`}
                    onClick={() => setOnlyBookmarked((prev) => !prev)}
                  >
                    <Bookmark size={13} />
                    <span>Saqlanganlar ({courseBookmarkCount})</span>
                  </button>
                </div>

                {readyLessons.length > 0 ? (
                  <div className="lesson-group-block">
                    <div className="lesson-group-label">
                      <PlayCircle size={14} /> Yuklangan darslar ({readyLessons.length})
                    </div>
                    <div className="portal-lesson-list">
                      {readyLessons.map((lesson) => {
                        const isSelected = lesson.id === activeLesson?.id;
                        const bestAttempt = attempts.find(
                          (a) => a.lessonId === lesson.id,
                        );
                        const lp = progressMap[lesson.id];
                        const done = isLessonCompleted(lp, attempts, lesson.id);
                        const savedBookmark = bookmarkedIdSet.has(lesson.id);
                        return (
                          <div
                            key={lesson.id}
                            className={`portal-lesson-item ${
                              isSelected ? "is-active" : ""
                            }`}
                          >
                            <button
                              type="button"
                              className="lesson-item-select-btn"
                              onClick={() => setSelectedLessonId(lesson.id)}
                            >
                              <div className="lesson-item-top">
                                <span className="lesson-item-num">
                                  {String(lesson.moduleNumber).padStart(2, "0")}-DARS
                                </span>
                                <span className={`lesson-badge ${done ? "is-done" : "is-ready"}`}>
                                  {done ? (
                                    <>
                                      <CheckCircle2 size={11} /> Tugallandi
                                    </>
                                  ) : isUnlocked ? (
                                    <>
                                      <Unlock size={11} /> Oçiq · 20 test
                                    </>
                                  ) : (
                                    <>
                                      <Lock size={11} /> Tölovli
                                    </>
                                  )}
                                </span>
                              </div>
                              <strong>{lesson.title}</strong>
                              {(bestAttempt || (lp && lp.watchedSeconds > 5)) && (
                                <small className="lesson-attempt-score">
                                  {bestAttempt
                                    ? `Test: ${bestAttempt.score}/${bestAttempt.total}`
                                    : `Video: ${formatMmSs(lp?.watchedSeconds ?? 0)}`}
                                </small>
                              )}
                            </button>
                            <button
                              type="button"
                              className={`lesson-bookmark-icon-btn ${
                                savedBookmark ? "is-saved" : ""
                              }`}
                              onClick={() => handleToggleBookmark(lesson)}
                              aria-label={
                                savedBookmark
                                  ? "Saqlanganlardan olib taşlaş"
                                  : "Darsni saqlaş"
                              }
                              title={
                                savedBookmark
                                  ? "Saqlanganlardan çiqariş"
                                  : "Keyinroq köriş uçun saqlaş"
                              }
                            >
                              <Bookmark size={14} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="course-no-uploads-note">
                    <Sparkles size={16} />
                    <span>
                      {onlyBookmarked || lessonSearch.trim()
                        ? "Filter böyiça mos yuklangan dars topilmadi."
                        : "Hozirça bu kursga videodars yuklanmoqda. Quyida dars rejalari bilan tanişişingiz mumkin."}
                    </span>
                  </div>
                )}

                {preparingLessons.length > 0 && (
                  <div className="lesson-group-block">
                    <div className="lesson-group-label is-muted">
                      <BookOpen size={14} /> Dasturdagi darslar (
                      {preparingLessons.length})
                    </div>
                    <div className="portal-lesson-list">
                      {preparingLessons.map((lesson) => {
                        const isSelected = lesson.id === activeLesson?.id;
                        const savedBookmark = bookmarkedIdSet.has(lesson.id);
                        return (
                          <div
                            key={lesson.id}
                            className={`portal-lesson-item ${
                              isSelected ? "is-active" : ""
                            }`}
                          >
                            <button
                              type="button"
                              className="lesson-item-select-btn"
                              onClick={() => setSelectedLessonId(lesson.id)}
                            >
                              <div className="lesson-item-top">
                                <span className="lesson-item-num">
                                  {String(lesson.moduleNumber).padStart(2, "0")}-DARS
                                </span>
                                <span className="lesson-badge is-preparing">
                                  Tayyorlanmoqda
                                </span>
                              </div>
                              <strong>{lesson.title}</strong>
                            </button>
                            <button
                              type="button"
                              className={`lesson-bookmark-icon-btn ${
                                savedBookmark ? "is-saved" : ""
                              }`}
                              onClick={() => handleToggleBookmark(lesson)}
                              aria-label={
                                savedBookmark
                                  ? "Saqlanganlardan olib taşlaş"
                                  : "Darsni saqlaş"
                              }
                              title={
                                savedBookmark
                                  ? "Saqlanganlardan çiqariş"
                                  : "Saqlaş"
                              }
                            >
                              <Bookmark size={14} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </aside>

              <section className="portal-stage-card">
                {!activeLesson ? (
                  <div className="portal-empty-box">
                    <BookOpen size={30} />
                    <p>Iltimos, çap tarafdan darsni tanlang.</p>
                  </div>
                ) : activeLesson.status !== "ready" ? (
                  <PreOrderWaitingRoom
                    course={course}
                    activeLesson={activeLesson}
                    isUnlocked={isUnlocked}
                    user={user}
                    hasTrialVideo={Boolean(trialVideoPlaybackUrl)}
                    onWatchTrialVideo={() => {
                      const el = document.getElementById("trial-video-preview");
                      el?.scrollIntoView({ behavior: "smooth", block: "center" });
                    }}
                    onOpenCheckout={() => openCheckout(null)}
                  />
                ) : !isActiveLessonPlayable ? (
                  /* ONE-TIME LIFETIME PAYMENT GATE FOR UPLOADED LESSONS */
                  <div className="course-payment-gate">
                    <div className="preparing-icon-wrap">
                      <Lock size={30} />
                    </div>
                    <span className="preparing-kicker">
                      {course.title} · YUKLANGAN DARS
                    </span>
                    <h2>{activeLesson.title}</h2>
                    <p className="payment-gate-lead">
                      Uşbu yuklangan videodarsni tomoşa qiliş va mavzu böyiça{" "}
                      <strong>20 ta test</strong>ni yeçiş uçun kursga{" "}
                      <strong>faqat 1 marta</strong> tölov qiliş kifoya —
                      keyinçalik butun umr qayta tölov qilmaydi.
                    </p>

                    <div className="payment-gate-offer-card">
                      <div className="offer-price-col">
                        <span>Bir martalik tölov</span>
                        <strong>{course.oneTimePrice}</strong>
                        <small>Qayta oylik yoki yillik tölanmaydi</small>
                      </div>
                      <ul className="offer-benefits-list">
                        <li>
                          <CheckCircle2 size={15} /> Hozirgi barça yuklangan
                          videodarslar oçiladi
                        </li>
                        <li>
                          <CheckCircle2 size={15} /> Keyin qöşiladigan yangi
                          darslar ham umrbod bepul
                        </li>
                        <li>
                          <CheckCircle2 size={15} /> Har bir dars söngida 20
                          talik bilim sinovi
                        </li>
                      </ul>
                    </div>

                    <div className="preparing-preview-summary">
                      <strong>Yuklangan darsning qisqa izohi:</strong>
                      <p>{activeLesson.shortDescription}</p>
                    </div>

                    <div className="portal-locked-actions">
                      <button
                        type="button"
                        className="button-primary auth-animated-btn"
                        onClick={() => openCheckout(null)}
                      >
                        <ShoppingBag size={16} /> Harid qiliş ({course.oneTimePrice}){" "}
                        <ArrowRight size={15} className="btn-icon-shift" />
                      </button>
                      <button
                        type="button"
                        className="header-login auth-animated-btn is-duo-cta"
                        onClick={() => openDuoCheckout(incomingDuoCode)}
                      >
                        <Users size={15} /> Döst bilan Duo (-20%)
                      </button>
                      {!user ? (
                        <Link
                          href={`/register?course=${course.id}`}
                          className="header-login auth-animated-btn"
                        >
                          Röyxatdan ötiş
                        </Link>
                      ) : (
                        <Link
                          href="/profile?tab=courses"
                          className="header-login auth-animated-btn"
                        >
                          Profil va kurslarim
                        </Link>
                      )}
                    </div>

                    <div className="gate-payment-strip">
                      <span>Qulay tölov usullari:</span>
                      <div className="trial-pay-chips">
                        {PAYMENT_PROVIDERS.map((provider) => (
                          <button
                            key={provider.id}
                            type="button"
                            className="pay-chip-logo-btn"
                            title={`${provider.name} bilan tölov qiliş`}
                            aria-label={`${provider.name} bilan tölov qiliş`}
                            onClick={() => openCheckout(provider.id)}
                          >
                            <PaymentProviderLogo provider={provider.id} size="sm" />
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="gate-gift-redeem-box">
                      <button
                        type="button"
                        className="gate-gift-toggle-btn"
                        onClick={() => {
                          setGateGiftOpen((o) => !o);
                          setGateGiftError("");
                        }}
                      >
                        <Gift size={15} /> Sovğa kodingiz bormi? (Vauçer faollaştiriş)
                      </button>

                      {gateGiftOpen && (
                        <div className="gate-gift-inline-panel">
                          {!user ? (
                            <p className="gate-gift-auth-note">
                              Sovğa kodini faollaştiriş uçun avval{" "}
                              <Link href={`/login?redirect=/courses/${course.id}`}>
                                hisobingizga kiring
                              </Link>{" "}
                              yoki{" "}
                              <Link href={`/register?course=${course.id}`}>
                                röyxatdan öting
                              </Link>
                              .
                            </p>
                          ) : (
                            <form
                              className="gate-gift-inline-form"
                              onSubmit={async (e) => {
                                e.preventDefault();
                                const clean = normalizeGiftVoucherCode(gateGiftCode);
                                if (clean.length < 6) {
                                  setGateGiftError("Sovğa kodi kamida 6 ta belgi bölişi kerak.");
                                  return;
                                }
                                setGateGiftRedeeming(true);
                                setGateGiftError("");
                                let res = auth.currentUser
                                  ? await redeemGiftVoucherInFirestore(clean, user)
                                  : redeemLocalGiftVoucher(clean, user);
                                if (!res.ok && auth.currentUser && res.error.includes("topilmadi")) {
                                  const localCheck = redeemLocalGiftVoucher(clean, user);
                                  if (localCheck.ok) res = localCheck;
                                }
                                setGateGiftRedeeming(false);
                                if (!res.ok) {
                                  setGateGiftError(res.error);
                                  return;
                                }
                                setGateGiftCode("");
                                setGateGiftOpen(false);
                              }}
                            >
                              <input
                                type="text"
                                value={gateGiftCode}
                                onChange={(e) => {
                                  setGateGiftCode(e.target.value.toUpperCase());
                                  setGateGiftError("");
                                }}
                                placeholder="GIFT-XXXX-XXXX"
                                maxLength={32}
                              />
                              <button
                                type="submit"
                                disabled={gateGiftRedeeming}
                                className="button-primary"
                              >
                                {gateGiftRedeeming ? "Tekşirilmoqda..." : "Faollaştiriş"}
                              </button>
                            </form>
                          )}
                          {gateGiftError && <p className="enroll-error">{gateGiftError}</p>}
                        </div>
                      )}
                    </div>

                    <p className="payment-gate-footnote">
                      <ShieldCheck size={14} />
                      <span>
                        Humo yoki Visa kartasi orqali 1 martalik tölovni tanlab
                        buyurtma yuboring — tasdiqlangaç barça darslar umrbod
                        oçiladi.
                      </span>
                    </p>
                  </div>
                ) : (
                  /* UNLOCKED UPLOADED LESSON PLAYER + 20-QUESTION QUIZ */
                  <div className="student-lesson-view">
                    {activeGuestPass && !isUnlocked && (
                      <div className="guest-pass-active-banner" role="status">
                        <div className="guest-pass-banner-copy">
                          <Ticket size={18} />
                          <div>
                            <strong>
                              Mehmon çiptasi faol · {activeGuestPass.hostName} sizga
                              uşbu darsni 24 soatga bepul oçdi!
                            </strong>
                            <small>
                              Qolgan vaqt:{" "}
                              {formatRemainingPassTime(
                                activeGuestPass.exp,
                                nowClockMs || activeGuestPass.exp - 1000,
                              )}
                            </small>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="button-primary"
                          onClick={() => openCheckout(null)}
                        >
                          Töliq kursni oçiş
                        </button>
                      </div>
                    )}

                    <div className="lesson-player-header">
                      <div>
                        <span className="section-kicker">
                          {course.title} ·{" "}
                          {String(activeLesson.moduleNumber).padStart(2, "0")}
                          -DARS ·{" "}
                          {activeGuestPass && !isUnlocked
                            ? "24 SOATLIK MEHMON ÇIPTASI"
                            : "UMRBOD KIRIŞ FAOL"}
                        </span>
                        <h2>{activeLesson.title}</h2>
                      </div>
                      <div className="lesson-header-actions">
                        {isUnlocked && (
                          <button
                            type="button"
                            className={`lesson-bookmark-pill-btn is-guest-ticket-btn ${
                              guestPassShareOpen ? "is-saved" : ""
                            }`}
                            onClick={() => {
                              setGuestPassShareOpen((o) => !o);
                              setCopiedGuestLink(false);
                            }}
                          >
                            <Ticket size={15} />
                            <span>Döstga 24s bepul oçiş</span>
                          </button>
                        )}
                        <button
                          type="button"
                          className={`lesson-bookmark-pill-btn ${
                            bookmarkedIdSet.has(activeLesson.id) ? "is-saved" : ""
                          }`}
                          onClick={() => handleToggleBookmark(activeLesson)}
                        >
                          <Bookmark size={15} />
                          <span>
                            {bookmarkedIdSet.has(activeLesson.id)
                              ? "Saqlangan"
                              : "Darsni saqlaş"}
                          </span>
                        </button>
                        {user?.role === "instructor" && (
                          <Link
                            href={`/portal?course=${course.id}`}
                            className="header-login"
                          >
                            Ustoz panelida tahrirlaş
                          </Link>
                        )}
                      </div>
                    </div>

                    {isUnlocked && guestPassShareOpen && (() => {
                      const guestShare = buildActiveLessonGuestShare();
                      return (
                        <div className="guest-pass-share-box">
                          <div className="guest-pass-share-copy">
                            <strong>
                              <Ticket size={15} /> Sovğali «Mehmon çiptasi» (24 soat)
                            </strong>
                            <p>
                              Bu havolani döstingizga yuborsangiz, u kursni sotib
                              olmasdan ham aynan uşbu «{activeLesson.title}» darsini
                              24 soat davomida bepul körib çiqişi mumkin!
                            </p>
                          </div>
                          <div className="guest-pass-share-actions">
                            <button
                              type="button"
                              className="header-login"
                              onClick={async () => {
                                try {
                                  await navigator.clipboard.writeText(guestShare.url);
                                  setCopiedGuestLink(true);
                                  window.setTimeout(() => setCopiedGuestLink(false), 2200);
                                } catch {
                                  // Ignore clipboard errors
                                }
                              }}
                            >
                              {copiedGuestLink ? <Check size={14} /> : <Copy size={14} />}
                              {copiedGuestLink ? "Çipta havolasi nusxalandi" : "Havolani nusxalaş"}
                            </button>
                            <a
                              href={guestShare.telegramHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="button-primary is-tg-cta"
                            >
                              <Send size={14} /> Telegramda döstga yuboriş
                            </a>
                          </div>
                        </div>
                      );
                    })()}

                    {resumeBanner && (
                      <div className="video-resume-pill">
                        <Clock size={14} /> {resumeBanner}
                      </div>
                    )}

                    <div className="lesson-video-frame">
                      {videoPlaybackUrl ? (
                        <>
                          <video
                            ref={videoElRef}
                            key={videoPlaybackUrl}
                            src={videoPlaybackUrl}
                            controls
                            playsInline
                            className="lesson-video-element"
                            onLoadedMetadata={handleVideoLoadedMetadata}
                            onTimeUpdate={() => persistVideoProgress(false, false)}
                            onPause={() => persistVideoProgress(true, false)}
                            onEnded={() => {
                              persistVideoProgress(true, true);
                              if (autoPlayNext && nextReadyLesson) {
                                setNextLessonCountdown({
                                  lessonId: nextReadyLesson.id,
                                  title: nextReadyLesson.title,
                                  secondsLeft: 5,
                                });
                              }
                            }}
                          />
                          {nextLessonCountdown && (
                            <div className="video-autonext-overlay" role="status">
                              <span className="autonext-kicker">
                                <FastForward size={14} /> KEYINGI DARSGA ÖTILMOQDA ({nextLessonCountdown.secondsLeft}s)
                              </span>
                              <strong>{nextLessonCountdown.title}</strong>
                              <div className="autonext-actions">
                                <button
                                  type="button"
                                  className="button-primary"
                                  onClick={() => {
                                    setSelectedLessonId(nextLessonCountdown.lessonId);
                                    setNextLessonCountdown(null);
                                  }}
                                >
                                  Hozir ötiş <ArrowRight size={14} />
                                </button>
                                <button
                                  type="button"
                                  className="header-login"
                                  onClick={() => setNextLessonCountdown(null)}
                                >
                                  Bekor qiliş
                                </button>
                              </div>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="lesson-video-fallback">
                          <FileVideo size={28} />
                          <p>
                            Video yuklanmoqda yoki uşbu qurilma xotirasidan
                            topilmadi.
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="video-player-controls-bar" role="region" aria-label="Video pleyer sozlamalari">
                      <div className="player-speed-group">
                        <span className="player-ctrl-label">
                          <Gauge size={14} /> Tezlik:
                        </span>
                        <div className="player-speed-pills" role="group" aria-label="Ijro tezligi">
                          {[0.75, 1, 1.25, 1.5, 2].map((rate) => (
                            <button
                              key={rate}
                              type="button"
                              className={`player-speed-btn ${
                                playbackRate === rate ? "is-active" : ""
                              }`}
                              onClick={() => handleSpeedChange(rate)}
                            >
                              {rate}x
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="player-autonext-group">
                        <button
                          type="button"
                          className={`player-autonext-toggle ${
                            autoPlayNext ? "is-on" : ""
                          }`}
                          onClick={handleToggleAutoPlayNext}
                          aria-pressed={autoPlayNext}
                        >
                          <FastForward size={14} />
                          <span>Keyingi darsga avto-ötiş</span>
                          <strong>{autoPlayNext ? "YOQILGAN" : "ÖÇIK"}</strong>
                        </button>
                        {nextReadyLesson && (
                          <button
                            type="button"
                            className="header-login player-next-btn"
                            onClick={() => setSelectedLessonId(nextReadyLesson.id)}
                          >
                            Keyingi dars <ArrowRight size={14} />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="lesson-summary-box">
                      <h3>Qisqa izoh</h3>
                      <p>{activeLesson.shortDescription}</p>
                    </div>

                    {/* 20-Question Interactive Test */}
                    <div className="lesson-quiz-section">
                      <div className="quiz-header-bar">
                        <div>
                          <span className="section-kicker">
                            BILIMNI MUSTAHKAMLAŞ
                          </span>
                          <h3>Dars böyiça 20 ta test</h3>
                        </div>
                        <div className="quiz-counter-pill">
                          <ClipboardCheck size={15} /> Javob berildi:{" "}
                          {answeredCount} / {QUIZ_LENGTH}
                        </div>
                      </div>

                      {submittedAttempt ? (
                        <div className="quiz-result-panel">
                          <div className="quiz-score-banner">
                            <div>
                              <span className="section-kicker">
                                TEST YAKUNLANDI
                              </span>
                              <h4>
                                Natijangiz: {submittedAttempt.score} /{" "}
                                {submittedAttempt.total} (
                                {Math.round(
                                  (submittedAttempt.score /
                                    submittedAttempt.total) *
                                    100,
                                )}
                                %)
                              </h4>
                              <p>
                                {submittedAttempt.score >= 16
                                  ? "A’lo natija! Dars mavzularini juda yaxşi özlaştirdingiz."
                                  : submittedAttempt.score >= 12
                                    ? "Yaxşi natija! Xatolarni közdan keçirib bilimingizni yanada mustahkamlang."
                                    : "Videodars va qisqa izohni qayta körib, testni yana bir bor topşirib köring."}
                              </p>
                            </div>
                            <button
                              type="button"
                              className="button-primary"
                              onClick={() => {
                                setQuizAnswers(Array(QUIZ_LENGTH).fill(-1));
                                setActiveQuestionIdx(0);
                                setSubmittedAttempt(null);
                              }}
                            >
                              <RotateCcw size={16} /> Qayta topşiriş
                            </button>
                          </div>

                          <div className="quiz-review-list">
                            {activeLesson.questions.map((q, idx) => {
                              const userChoice = submittedAttempt.answers[idx];
                              const isCorrect = userChoice === q.correctIndex;
                              return (
                                <div
                                  key={q.id}
                                  className={`quiz-review-item ${
                                    isCorrect ? "is-correct" : "is-wrong"
                                  }`}
                                >
                                  <div className="review-item-head">
                                    <strong>
                                      {String(idx + 1).padStart(2, "0")}.{" "}
                                      {q.prompt}
                                    </strong>
                                    <span className="review-status-label">
                                      {isCorrect ? (
                                        <>
                                          <CheckCircle2 size={15} /> Töğri
                                        </>
                                      ) : (
                                        <>
                                          <XCircle size={15} /> Xato
                                        </>
                                      )}
                                    </span>
                                  </div>
                                  <p className="review-answer-line">
                                    Sizning javobingiz:{" "}
                                    <strong>
                                      {userChoice >= 0
                                        ? q.options[userChoice]
                                        : "Belgilanmagan"}
                                    </strong>{" "}
                                    · Töğri javob:{" "}
                                    <strong>{q.options[q.correctIndex]}</strong>
                                  </p>
                                  {q.explanation && (
                                    <p className="review-explanation">
                                      {q.explanation}
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <div className="quiz-runner">
                          <div
                            className="quiz-number-grid"
                            role="navigation"
                            aria-label="20 ta savol navigatsiyasi"
                          >
                            {activeLesson.questions.map((q, idx) => (
                              <button
                                key={q.id}
                                type="button"
                                className={`quiz-num-btn ${
                                  idx === activeQuestionIdx ? "is-current" : ""
                                } ${quizAnswers[idx] !== -1 ? "is-answered" : ""}`}
                                onClick={() => setActiveQuestionIdx(idx)}
                              >
                                {String(idx + 1).padStart(2, "0")}
                              </button>
                            ))}
                          </div>

                          {activeLesson.questions[activeQuestionIdx] && (
                            <div className="quiz-question-box">
                              <div className="quiz-q-meta">
                                Savol{" "}
                                {String(activeQuestionIdx + 1).padStart(2, "0")}{" "}
                                / {QUIZ_LENGTH}
                              </div>
                              <h4>
                                {activeLesson.questions[activeQuestionIdx].prompt}
                              </h4>
                              <div className="quiz-options-list">
                                {activeLesson.questions[
                                  activeQuestionIdx
                                ].options.map((opt, optIdx) => {
                                  const selected =
                                    quizAnswers[activeQuestionIdx] === optIdx;
                                  const letter = ["A", "B", "C", "D"][optIdx];
                                  return (
                                    <button
                                      key={optIdx}
                                      type="button"
                                      className={`quiz-option-btn ${
                                        selected ? "is-selected" : ""
                                      }`}
                                      onClick={() => {
                                        setQuizAnswers((prev) => {
                                          const next = [...prev];
                                          next[activeQuestionIdx] = optIdx;
                                          return next;
                                        });
                                      }}
                                    >
                                      <span className="quiz-opt-letter">
                                        {letter}
                                      </span>
                                      <span>{opt}</span>
                                    </button>
                                  );
                                })}
                              </div>

                              <div className="quiz-nav-actions">
                                <button
                                  type="button"
                                  className="header-login"
                                  disabled={activeQuestionIdx === 0}
                                  onClick={() =>
                                    setActiveQuestionIdx((i) =>
                                      Math.max(0, i - 1),
                                    )
                                  }
                                >
                                  Oldingi savol
                                </button>

                                {activeQuestionIdx < QUIZ_LENGTH - 1 ? (
                                  <button
                                    type="button"
                                    className="button-primary"
                                    onClick={() =>
                                      setActiveQuestionIdx((i) =>
                                        Math.min(QUIZ_LENGTH - 1, i + 1),
                                      )
                                    }
                                  >
                                    Keyingi savol <ArrowRight size={15} />
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    className="button-primary"
                                    onClick={handleSubmitQuiz}
                                  >
                                    Testni yakunlaş ({answeredCount}/20)
                                  </button>
                                )}
                              </div>
                            </div>
                          )}

                          {answeredCount === QUIZ_LENGTH &&
                            activeQuestionIdx < QUIZ_LENGTH - 1 && (
                              <div className="quiz-finish-bar">
                                <span>
                                  Barça 20 ta savolga javob berdingiz!
                                </span>
                                <button
                                  type="button"
                                  className="button-primary"
                                  onClick={handleSubmitQuiz}
                                >
                                  Testni yakunlaş va natijani köriş
                                </button>
                              </div>
                            )}
                        </div>
                      )}
                    </div>

                    {/* Student & Instructor Lesson Q&A */}
                    <LessonCommentsSection lesson={activeLesson} user={user} />
                  </div>
                )}
              </section>
            </div>

            <CourseReviewsSection
              course={course}
              user={user}
              isUnlocked={isUnlocked}
            />

            <CourseForumSection
              course={course}
              user={user}
              isUnlocked={isUnlocked}
            />
          </div>
        )}
      </div>

      <CertificateCardModal
        isOpen={certModalOpen}
        certificate={activeCert}
        onClose={() => setCertModalOpen(false)}
      />
    </main>
  );
}
