"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Bookmark,
  Camera,
  Candy,
  Check,
  CheckCircle2,
  ChevronDown,
  Cloud,
  Copy,
  Crown,
  Download,
  Eye,
  EyeOff,
  FileDown,
  Flame,
  Gamepad2,
  Gift,
  GraduationCap,
  Lock,
  LogOut,
  Mail,
  Menu,
  Moon,
  Phone,
  Plus,
  Save,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Target,
  Trash2,
  Trophy,
  User,
  X,
  Zap,
} from "lucide-react";
import {
  buildTelegramBotRefUrl,
  buildTelegramShareUrl,
} from "@/lib/viral-sharing";
import { ProfilePageSkeleton } from "@/app/components/AcademySkeletons";
import AvatarCosmeticsShop from "@/app/components/AvatarCosmeticsShop";
import CertificateCardModal from "@/app/components/CertificateCardModal";
import GamificationPanel from "@/app/components/GamificationPanel";
import LevelPassportCard from "@/app/components/LevelPassportCard";
import { dispatchLevelUpCelebration } from "@/app/components/LevelUpCelebration";
import {
  GlobalSearchControl,
  HeaderProfileControl,
  NotificationBellControl,
  usePortalAuthState,
  useStickyHeaderScrolled,
} from "@/app/components/HeaderProfileMenu";
import {
  AVATAR_PRESETS,
  AvatarPresetId,
  CourseCertificate,
  CourseId,
  CourseInfo,
  QuizAttempt,
  computeCourseProgress,
  computeLevelFromXp,
  expandCourseIdsWithBundles,
  formatSom,
  getAvatarGradient,
  getUserInitials,
  hasLifetimeCourseAccess,
  loadQuizAttempts,
  normalizeGiftVoucherCode,
  recalculateLocalGamification,
  redeemLocalGiftVoucher,
  savePortalUser,
  toggleLocalLessonBookmark,
  updatePortalAccountProfile,
  updatePortalStudentPassword,
} from "@/lib/academy-data";
import {
  downloadCertificatePdf,
  downloadCertificatePng,
} from "@/lib/certificate-export";
import {
  auth,
  signInWithGooglePopup,
  signOutFirebase,
} from "@/lib/firebase-client";
import {
  issueCertificateWithSync,
  loadGiftVouchersFromFirestore,
  loadUserCertificatesFromFirestore,
  loadUserProgressFromFirestore,
  redeemGiftVoucherInFirestore,
  syncGamificationToFirestore,
  toggleLessonBookmarkInFirestore,
  updateFirebaseUserProfile,
  upsertFirebaseUserProfile,
} from "@/lib/firebase-sync";
import {
  useAcademyCourses,
  useCertificates,
  useGiftVouchers,
  useLessonBookmarks,
  useLessonProgressMap,
  usePortalLessons,
  useReferralRecord,
  useUserGamification,
  useWinterGameWallet,
} from "@/lib/use-courses";
import {
  SLEIGH_SKINS,
  WINTER_GAME_BADGES,
  getActiveGameCoupons,
  getEarnedWinterBadgesFromStats,
} from "@/lib/winter-game-store";
import { compressAvatarImageFile } from "@/lib/avatar-utils";
import { getTitleLabel, useLevelCosmetics } from "@/lib/level-cosmetics";

type ProfileTab = "profile" | "passport" | "courses" | "gamification" | "security";

function ProfileContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTabParam = searchParams.get("tab");
  const isWelcome = searchParams.get("welcome") === "1";

  const courses = useAcademyCourses();
  const lessons = usePortalLessons();
  const progressMap = useLessonProgressMap();
  const certificates = useCertificates();
  const giftVouchers = useGiftVouchers();
  const bookmarks = useLessonBookmarks();
  const referral = useReferralRecord();
  const gamification = useUserGamification();
  const winterWallet = useWinterGameWallet();
  const activeWinterCoupons = winterWallet ? getActiveGameCoupons(winterWallet) : [];
  const activeWinterSkin =
    SLEIGH_SKINS.find((s) => s.id === (winterWallet?.selectedSkin ?? "classic")) ??
    SLEIGH_SKINS[0];
  const earnedWinterBadges = winterWallet
    ? getEarnedWinterBadgesFromStats({
        totalRuns: winterWallet.totalRuns,
        totalDeliveries: winterWallet.totalDeliveries,
        bestScore: winterWallet.bestScore,
        totalVipDeliveries: winterWallet.totalVipDeliveries,
        bestCombo: winterWallet.bestCombo,
        unlockedSkinsCount: winterWallet.unlockedSkins?.length ?? 1,
      })
    : [];
  const { user, hydrated } = usePortalAuthState();
  const cosmetics = useLevelCosmetics(user?.id);
  const isScrolled = useStickyHeaderScrolled();
  const avatarFileInputRef = useRef<HTMLInputElement | null>(null);

  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileMetaExpanded, setMobileMetaExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<ProfileTab>(
    initialTabParam === "profile"
      ? "profile"
      : initialTabParam === "courses"
        ? "courses"
        : initialTabParam === "gamification"
          ? "gamification"
          : initialTabParam === "security"
            ? "security"
            : "passport",
  );

  useEffect(() => {
    if (
      initialTabParam === "passport" ||
      initialTabParam === "profile" ||
      initialTabParam === "courses" ||
      initialTabParam === "gamification" ||
      initialTabParam === "security"
    ) {
      setActiveTab(initialTabParam);
    }
  }, [initialTabParam]);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [activeCert, setActiveCert] = useState<CourseCertificate | null>(null);
  const [certModalOpen, setCertModalOpen] = useState(false);
  const [issuingCourseId, setIssuingCourseId] = useState<string | null>(null);
  const [exportingCertCode, setExportingCertCode] = useState<string | null>(null);
  const [googleSyncing, setGoogleSyncing] = useState(false);
  const [googleEmailConnected, setGoogleEmailConnected] = useState<string>("");
  const [copiedRefState, setCopiedRefState] = useState<"code" | "link" | null>(null);
  const [giftCodeInput, setGiftCodeInput] = useState("");
  const [giftRedeeming, setGiftRedeeming] = useState(false);
  const [giftFeedback, setGiftFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);
  const [copiedGiftCode, setCopiedGiftCode] = useState<string | null>(null);
  const [todayIsoDate, setTodayIsoDate] = useState<string>("");
  const [clientOrigin, setClientOrigin] = useState<string>("");

  // Editable profile fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [contact, setContact] = useState("");
  const [courseId, setCourseId] = useState<CourseId>("computer");
  const [avatarTheme, setAvatarTheme] = useState<AvatarPresetId>("ocean");
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);
  const [goal, setGoal] = useState("");
  const [profileFeedback, setProfileFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  // Password update fields
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [securityFeedback, setSecurityFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("level-academy-theme");
    if (savedTheme === "dark" || savedTheme === "light") {
      setTheme(savedTheme);
    }
    setAttempts(loadQuizAttempts());
    setTodayIsoDate(new Date().toISOString().slice(0, 10));
    setClientOrigin(window.location.origin);
    auth
      .authStateReady()
      .then(() => {
        setGoogleEmailConnected(auth.currentUser?.email ?? "");
        if (auth.currentUser) {
          loadGiftVouchersFromFirestore(false).catch(() => {});
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    window.localStorage.setItem("level-academy-theme", theme);
  }, [theme]);

  useEffect(() => {
    if (initialTabParam === "courses") {
      setActiveTab("courses");
    } else if (initialTabParam === "gamification") {
      setActiveTab("gamification");
    } else if (initialTabParam === "security" && user?.role === "student") {
      setActiveTab("security");
    } else if (initialTabParam === "profile") {
      setActiveTab("profile");
    }
  }, [initialTabParam, user?.role]);

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setEmail(user.email ?? "");
    setContact(user.contact);
    setCourseId(user.courseId ?? "computer");
    setAvatarTheme(
      user.avatarTheme ?? (user.role === "instructor" ? "cobalt" : "ocean"),
    );
    setAvatarUrl(user.avatarUrl);
    setGoal(user.goal ?? "");
  }, [user]);

  const toggleTheme = () =>
    setTheme((current) => (current === "light" ? "dark" : "light"));

  const handleAvatarPhotoChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !user) return;
    setProfileFeedback(null);
    try {
      const dataUrl = await compressAvatarImageFile(file);
      const res = updatePortalAccountProfile({
        name: name.trim() || user.name,
        email: email.trim() || user.email || "",
        contact: contact.trim() || user.contact,
        courseId,
        avatarTheme,
        avatarUrl: dataUrl,
        goal,
      });
      if (res.ok) {
        setAvatarUrl(dataUrl);
        if (auth.currentUser) {
          updateFirebaseUserProfile(auth.currentUser.uid, {
            name: name.trim() || user.name,
            email: email.trim() || user.email || "",
            contact: contact.trim() || user.contact,
            courseId,
            avatarTheme,
            avatarUrl: dataUrl,
            goal,
          }).catch(() => {});
        }
        setProfileFeedback({
          type: "success",
          text: "Profil rasmingiz saqlandi.",
        });
      } else {
        setProfileFeedback({ type: "error", text: res.error });
      }
    } catch (err) {
      setProfileFeedback({
        type: "error",
        text:
          err instanceof Error ? err.message : "Rasmni yuklaşda xatolik yuz berdi.",
      });
    }
  };

  const handleAvatarPresetClick = (presetId: AvatarPresetId) => {
    setAvatarTheme(presetId);
    if (!user) return;
    const res = updatePortalAccountProfile({
      name: name.trim() || user.name,
      email: email.trim() || user.email || "",
      contact: contact.trim() || user.contact,
      courseId,
      avatarTheme: presetId,
      avatarUrl,
      goal,
    });
    if (res.ok) {
      if (auth.currentUser) {
        updateFirebaseUserProfile(auth.currentUser.uid, {
          name: name.trim() || user.name,
          email: email.trim() || user.email || "",
          contact: contact.trim() || user.contact,
          courseId,
          avatarTheme: presetId,
          avatarUrl,
          goal,
        }).catch(() => {});
      }
      setProfileFeedback({
        type: "success",
        text: "Profil rangi yangilandi.",
      });
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setProfileFeedback(null);
    const res = updatePortalAccountProfile({
      name,
      email,
      contact,
      courseId,
      avatarTheme,
      avatarUrl,
      goal,
    });
    if (!res.ok) {
      setProfileFeedback({ type: "error", text: res.error });
      return;
    }
    if (auth.currentUser) {
      updateFirebaseUserProfile(auth.currentUser.uid, {
        name,
        email,
        contact,
        courseId,
        avatarTheme,
        avatarUrl,
        goal,
      }).catch(() => {});
    }
    setProfileFeedback({
      type: "success",
      text: "Şaxsiy ma’lumotlaringiz muvaffaqiyatli saqlandi.",
    });
  };

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityFeedback(null);
    if (newPassword !== confirmPassword) {
      setSecurityFeedback({
        type: "error",
        text: "Yangi parol va tasdiqlaş paroli mos kelmadi.",
      });
      return;
    }
    const res = updatePortalStudentPassword({
      currentPassword,
      newPassword,
    });
    if (!res.ok) {
      setSecurityFeedback({ type: "error", text: res.error });
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setSecurityFeedback({
      type: "success",
      text: "Parolingiz muvaffaqiyatli yangilandi.",
    });
  };

  const handleConnectGoogleSync = async () => {
    if (!user) return;
    setGoogleSyncing(true);
    setProfileFeedback(null);
    try {
      const fbUser = await signInWithGooglePopup();
      await upsertFirebaseUserProfile(fbUser, {
        name: user.name,
        contact: user.contact,
        courseId: user.courseId,
        goal: user.goal,
      });
      await Promise.all([
        loadUserProgressFromFirestore(fbUser.uid).catch(() => {}),
        loadUserCertificatesFromFirestore(fbUser.uid).catch(() => {}),
      ]);
      setGoogleEmailConnected(fbUser.email ?? "");
      setProfileFeedback({
        type: "success",
        text: "Google hisobingiz markaziy bazaga ulandi! Progress va sertifikatlaringiz endi barça qurilmalarda sinxronlaşadi.",
      });
    } catch {
      setProfileFeedback({
        type: "error",
        text: "Google hisobini ulaşda xatolik yuz berdi.",
      });
    } finally {
      setGoogleSyncing(false);
    }
  };

  const handleOpenOrIssueCourseCertificate = async (course: CourseInfo) => {
    if (!user) return;
    const existing = certificates.find((c) => c.courseId === course.id);
    if (existing) {
      setActiveCert(existing);
      setCertModalOpen(true);
      return;
    }
    const prog = computeCourseProgress(course.id, lessons, progressMap, attempts);
    if (!prog.eligibleForCertificate) return;
    setIssuingCourseId(course.id);
    try {
      const issued = await issueCertificateWithSync({
        studentName: user.name,
        courseId: course.id,
        courseTitle: course.title,
        averageScore: prog.averageQuizPercent || 100,
        completedLessons: prog.completedLessons,
        totalLessons: prog.totalReadyLessons,
      });
      setActiveCert(issued);
      setCertModalOpen(true);
      const gam = recalculateLocalGamification(user, { recordActivityToday: true });
      syncGamificationToFirestore(gam.record).catch(() => {});
    } finally {
      setIssuingCourseId(null);
    }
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
    signOutFirebase().catch(() => {});
    savePortalUser(null);
    router.push("/");
  };

  const handleRedeemGiftVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const clean = normalizeGiftVoucherCode(giftCodeInput);
    if (clean.length < 6) {
      setGiftFeedback({
        type: "error",
        text: "Sovğa kodi kamida 6 ta belgidan iborat bölişi kerak (masalan: GIFT-XXXX-XXXX).",
      });
      return;
    }
    setGiftRedeeming(true);
    setGiftFeedback(null);
    let res = auth.currentUser
      ? await redeemGiftVoucherInFirestore(clean, user)
      : redeemLocalGiftVoucher(clean, user);
    if (!res.ok && auth.currentUser && res.error.includes("topilmadi")) {
      const localCheck = redeemLocalGiftVoucher(clean, user);
      if (localCheck.ok) res = localCheck;
    }
    setGiftRedeeming(false);
    if (!res.ok) {
      setGiftFeedback({ type: "error", text: res.error });
      return;
    }
    setGiftCodeInput("");
    setGiftFeedback({
      type: "success",
      text: `Tabriklaymiz! “${res.voucher.courseTitle}” sovğasi faollaştirildi va umrbod oçildi!`,
    });
  };

  const boughtGiftVouchers = user
    ? giftVouchers.filter(
        (v) =>
          (user.id && v.buyerUid === user.id) ||
          (auth.currentUser?.uid && v.buyerUid === auth.currentUser.uid) ||
          (user.name && v.buyerName === user.name),
      )
    : [];

  const avatarGradient = getAvatarGradient(avatarTheme);
  const initials = getUserInitials(name || user?.name);
  const selectedCourse =
    courses.find((c) => c.id === (user?.courseId ?? courseId)) ?? courses[0];
  const unlockedCount = user
    ? user.role === "instructor"
      ? courses.length
      : expandCourseIdsWithBundles(user.purchasedCourseIds).length
    : 0;
  const xpValue = gamification?.xp ?? 0;
  const levelInfo = computeLevelFromXp(xpValue);
  const xpToNext = Math.max(0, levelInfo.nextLevelXp - xpValue);

  const readyLessonsCount = Math.max(
    1,
    lessons.filter((l) => l.status === "ready").length,
  );
  const completedLessonsFromMap = Object.values(progressMap).filter(
    (p) => p.completedVideo || p.quizCompleted,
  ).length;
  const completedLessonsCount = Math.max(
    completedLessonsFromMap,
    gamification?.lessonsCompleted ?? 0,
  );
  const lessonProgressPercent = Math.min(
    100,
    Math.round((completedLessonsCount / readyLessonsCount) * 100),
  );

  const passedQuizCount = Math.max(
    gamification?.quizzesPassed ?? 0,
    attempts.filter((a) => a.total > 0 && a.score / a.total >= 0.7).length,
  );
  const quizAvgPercent =
    attempts.length > 0
      ? Math.min(
          100,
          Math.round(
            attempts.reduce(
              (acc, a) => acc + (a.total > 0 ? (a.score / a.total) * 100 : 0),
              0,
            ) / attempts.length,
          ),
        )
      : passedQuizCount > 0
        ? 100
        : 0;

  const streakDays = gamification?.streakDays ?? 0;
  const longestStreak = gamification?.longestStreak ?? 0;
  const uzWeekdayShort = ["Ya", "Du", "Se", "Ço", "Pa", "Ju", "Şa"] as const;
  const activityDayKeys = new Set<string>();
  Object.values(progressMap).forEach((rec) => {
    const raw = rec.completedAt || rec.updatedAt;
    if (raw) activityDayKeys.add(raw.slice(0, 10));
  });
  attempts.forEach((a) => {
    if (a.completedAt) activityDayKeys.add(a.completedAt.slice(0, 10));
  });
  if (gamification?.lastActiveDate) {
    activityDayKeys.add(gamification.lastActiveDate.slice(0, 10));
  }
  const todayDate = todayIsoDate
    ? new Date(`${todayIsoDate}T12:00:00Z`)
    : new Date("2026-01-01T12:00:00Z");
  const last7Days = Array.from({ length: 7 }, (_, idx) => {
    const d = new Date(todayDate);
    d.setUTCDate(todayDate.getUTCDate() - (6 - idx));
    const key = d.toISOString().slice(0, 10);
    const daysAgo = 6 - idx;
    const withinStreak =
      Boolean(todayIsoDate) &&
      streakDays > 0 &&
      daysAgo < Math.min(streakDays, 7);
    return {
      key: `${idx}-${key}`,
      label: uzWeekdayShort[d.getUTCDay()],
      active: Boolean(todayIsoDate) && (activityDayKeys.has(key) || withinStreak),
      isToday: Boolean(todayIsoDate) && daysAgo === 0,
    };
  });
  const ringCircumference = 2 * Math.PI * 22;

  return (
    <main className="profile-shell">
      <div className="site-background" aria-hidden="true" />

      <div className="announcement">
        <Sparkles size={14} /> Şaxsiy kabinet, kurslar va rasmiy sertifikatlar bir joyda{" "}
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
          <Link href="/teachers">Ustozlar</Link>
          <Link href="/leaderboard">Reyting</Link>
          <Link href="/xp">XP va Level</Link>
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
          <Link href="/xp" onClick={() => setMobileOpen(false)}>
            XP va Level
          </Link>
          <Link href="/quiz" onClick={() => setMobileOpen(false)}>
            Interactive Quiz
          </Link>
          <Link href="/certificates" onClick={() => setMobileOpen(false)}>
            Sertifikatlar
          </Link>
          <Link
            href="/profile"
            className="is-active-nav"
            onClick={() => setMobileOpen(false)}
          >
            Mening profilim
          </Link>
          <Link href="/profile/settings" onClick={() => setMobileOpen(false)}>
            Profil sozlamalari
          </Link>
          {user?.role === "instructor" && (
            <>
              <Link href="/admin" onClick={() => setMobileOpen(false)}>
                Admin paneli
              </Link>
              <Link href="/portal" onClick={() => setMobileOpen(false)}>
                Ustoz paneli
              </Link>
            </>
          )}
          <button
            className="mobile-theme-toggle"
            type="button"
            onClick={toggleTheme}
          >
            {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
            {theme === "light" ? "Tungi rejim" : "Kunduzgi rejim"}
          </button>
          {user ? (
            <button
              type="button"
              className="mobile-nav-login"
              onClick={handleSignOut}
            >
              Hisobdan çiqiş
            </button>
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

      <div className="profile-container section-wrap">
        {!hydrated ? (
          <ProfilePageSkeleton />
        ) : !user ? (
          <section className="profile-empty-gate" aria-label="Profilga kiriş">
            <div className="section-kicker">01 / ŞAXSIY PROFIL</div>
            <h1>Profilni köriş uçun hisobga kiring</h1>
            <p>
              Şaxsiy ma’lumotlaringiz, tanlangan kurslaringiz va öquv jarayonini
              boşqariş uçun avval hisobingizga kiring yoki yangi profil yarating.
            </p>
            <div className="profile-empty-actions">
              <Link href="/login" className="button-primary auth-animated-btn">
                Hisobga kiriş <ArrowRight size={16} className="btn-icon-shift" />
              </Link>
              <Link href="/register" className="header-login auth-animated-btn">
                Röyxatdan ötiş
              </Link>
            </div>
          </section>
        ) : (
          <div className="profile-workspace page-smooth-enter">
            {isWelcome && (
              <div className="profile-welcome-banner" role="status">
                <CheckCircle2 size={19} />
                <div>
                  <strong>
                    Xuş kelibsiz, {user.name}! Şaxsiy profilingiz yaratildi.
                  </strong>
                  <p>
                    Har bir kurs uçun tölov faqat 1 marta amalga oşiriladi va
                    butun umr qayta tölov qilmaydi. Istalgan kursni oçib
                    yuklangan darslarni körişingiz mumkin.
                  </p>
                </div>
              </div>
            )}

            {/* Visual Growth Map: SVG Progress Rings + 7-Day Streak Activity */}
            <section className="profile-growth-map" aria-label="Vizual ösiş xaritasi">
              <div className="profile-ring-card is-xp">
                <div className="profile-ring-svg-wrap" aria-hidden="true">
                  <svg viewBox="0 0 56 56" className="profile-ring-svg">
                    <circle cx="28" cy="28" r="22" className="profile-ring-track" />
                    <circle
                      cx="28"
                      cy="28"
                      r="22"
                      className="profile-ring-fill is-xp"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={
                        ringCircumference * (1 - levelInfo.progressPercent / 100)
                      }
                    />
                  </svg>
                  <span className="profile-ring-pct tabular-nums">
                    {levelInfo.progressPercent}%
                  </span>
                </div>
                <div className="profile-ring-meta">
                  <span className="profile-kpi-label">
                    <Zap size={13} /> {levelInfo.level}-daraja
                  </span>
                  <strong className="profile-kpi-value tabular-nums">
                    {xpValue.toLocaleString("ru-RU")} XP
                  </strong>
                  <small className="profile-kpi-sub tabular-nums">
                    Keyingisiga {xpToNext.toLocaleString("ru-RU")} XP
                  </small>
                </div>
              </div>

              <div className="profile-ring-card is-lessons">
                <div className="profile-ring-svg-wrap" aria-hidden="true">
                  <svg viewBox="0 0 56 56" className="profile-ring-svg">
                    <circle cx="28" cy="28" r="22" className="profile-ring-track" />
                    <circle
                      cx="28"
                      cy="28"
                      r="22"
                      className="profile-ring-fill is-lessons"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={
                        ringCircumference * (1 - lessonProgressPercent / 100)
                      }
                    />
                  </svg>
                  <span className="profile-ring-pct tabular-nums">
                    {lessonProgressPercent}%
                  </span>
                </div>
                <div className="profile-ring-meta">
                  <span className="profile-kpi-label">
                    <BookOpen size={13} /> Darslar ösişi
                  </span>
                  <strong className="profile-kpi-value tabular-nums">
                    {completedLessonsCount} / {readyLessonsCount} dars
                  </strong>
                  <small className="profile-kpi-sub">
                    {unlockedCount} ta faol kurs · {selectedCourse.title}
                  </small>
                </div>
              </div>

              <div className="profile-ring-card is-quiz">
                <div className="profile-ring-svg-wrap" aria-hidden="true">
                  <svg viewBox="0 0 56 56" className="profile-ring-svg">
                    <circle cx="28" cy="28" r="22" className="profile-ring-track" />
                    <circle
                      cx="28"
                      cy="28"
                      r="22"
                      className="profile-ring-fill is-quiz"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={
                        ringCircumference * (1 - quizAvgPercent / 100)
                      }
                    />
                  </svg>
                  <span className="profile-ring-pct tabular-nums">
                    {quizAvgPercent}%
                  </span>
                </div>
                <div className="profile-ring-meta">
                  <span className="profile-kpi-label">
                    <Award size={13} /> Test va sertifikat
                  </span>
                  <strong className="profile-kpi-value tabular-nums">
                    {passedQuizCount} test · {certificates.length} sertifikat
                  </strong>
                  <Link href="/certificates" className="profile-kpi-link">
                    Sertifikatlar <ArrowRight size={12} />
                  </Link>
                </div>
              </div>

              <div className="profile-ring-card is-streak">
                <div className="profile-streak-head">
                  <span className="profile-kpi-label">
                    <Flame size={13} /> Kunlik seriya
                  </span>
                  <strong className="profile-streak-count tabular-nums">
                    {streakDays} kun
                  </strong>
                  <small className="profile-kpi-sub tabular-nums">
                    Rekord: {longestStreak} kun
                  </small>
                </div>
                <div className="profile-streak-week" aria-label="Oxirgi 7 kunlik faollik">
                  {last7Days.map((day) => (
                    <div
                      key={day.key}
                      className={`profile-streak-day${day.active ? " is-active" : ""}${
                        day.isToday ? " is-today" : ""
                      }`}
                      title={day.active ? `${day.label}: faol kun` : `${day.label}: dam`}
                    >
                      <span className="profile-streak-dot" aria-hidden="true">
                        {day.active && <Check size={9} strokeWidth={3} />}
                      </span>
                      <span className="profile-streak-lbl">{day.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <div className="profile-layout-grid">
              {/* Left Sidebar / Tablet Horizontal Header / Ultra-Compact Mobile Card */}
              <aside className="profile-identity-card">
                <div className={`profile-avatar-stage cosmetic-aura-${cosmetics.equippedAura}`}>
                  <div className={`profile-avatar-circle-wrap cosmetic-frame-${cosmetics.equippedFrame}`}>
                    <div
                      className="profile-avatar-large"
                      style={
                        avatarUrl ? undefined : { background: avatarGradient }
                      }
                    >
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt={name || user.name}
                          className="profile-avatar-photo"
                        />
                      ) : (
                        <span>{initials}</span>
                      )}
                    </div>
                    <button
                      type="button"
                      className="avatar-camera-badge"
                      onClick={() => avatarFileInputRef.current?.click()}
                      aria-label="Galereya yoki xotiradan rasm tanlaş"
                      title="Galereya yoki xotiradan rasm qöyiş"
                    >
                      <Camera size={15} strokeWidth={2.2} />
                      <span className="camera-plus-dot" aria-hidden="true">
                        <Plus size={9} strokeWidth={3} />
                      </span>
                    </button>
                    <input
                      ref={avatarFileInputRef}
                      type="file"
                      accept="image/*"
                      className="sr-only-file-input"
                      onChange={handleAvatarPhotoChange}
                    />
                  </div>
                  <div className="profile-identity-meta">
                    <span className="profile-role-line">
                      {user.role === "instructor" ? (
                        <>
                          <ShieldCheck size={14} /> Ustoz / Admin
                        </>
                      ) : (
                        <>
                          <GraduationCap size={14} /> Öquvçi hisobi
                        </>
                      )}
                    </span>
                    <h1>{user.name}</h1>
                    <button
                      type="button"
                      className="profile-equipped-title-badge"
                      onClick={() => setActiveTab("passport")}
                      title="LEVEL Pasport va bezaklarni sozlaş"
                    >
                      <Crown size={12} />
                      <span>{getTitleLabel(cosmetics.equippedTitle)}</span>
                    </button>
                    <p>{user.email || user.contact}</p>
                    {user.email && user.contact && <small>{user.contact}</small>}
                  </div>

                  {/* Mobile-only compact expand toggle to keep profile super concise above tabs */}
                  <button
                    type="button"
                    className="profile-mobile-collapse-btn"
                    aria-expanded={mobileMetaExpanded}
                    onClick={() => setMobileMetaExpanded((prev) => !prev)}
                  >
                    <span>
                      {mobileMetaExpanded
                        ? "Qisqa körinişga ötiş"
                        : "Profil rangi va amallar"}
                    </span>
                    <ChevronDown
                      size={16}
                      className={mobileMetaExpanded ? "is-rotated" : ""}
                    />
                  </button>
                </div>

                <div
                  className={`profile-identity-collapsible ${
                    mobileMetaExpanded ? "is-expanded" : ""
                  }`}
                >
                  <div className="profile-palette-block">
                    <span>Profil aylanasi rangi</span>
                    <div className="profile-palette-swatches">
                      {AVATAR_PRESETS.map((preset) => {
                        const active = avatarTheme === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            className={`profile-swatch-lg ${active ? "is-active" : ""}`}
                            style={{ background: preset.gradient }}
                            onClick={() => handleAvatarPresetClick(preset.id)}
                            aria-label={`${preset.label} rangini tanlaş`}
                            title={preset.label}
                          >
                            {active && <Check size={14} />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="profile-summary-list">
                    <div className="profile-summary-item">
                      <span>Asosiy yönaliş</span>
                      <strong>{selectedCourse.title}</strong>
                    </div>
                    <div className="profile-summary-item">
                      <span>Darslar holati</span>
                      <strong>
                        {user.role === "instructor"
                          ? "Töliq Ustoz ruxsati"
                          : unlockedCount > 0
                            ? `Faol kurslar: ${unlockedCount} ta`
                            : "Tölov kutilmoqda"}
                      </strong>
                    </div>
                    <div className="profile-summary-item">
                      <span>Daraja va XP</span>
                      <strong className="tabular-nums">
                        {levelInfo.level}-daraja ·{" "}
                        {xpValue.toLocaleString("ru-RU")} XP
                      </strong>
                    </div>
                    <div className="profile-summary-item">
                      <span>Kunlik seriya</span>
                      <strong className="profile-streak-val tabular-nums">
                        <Flame size={14} /> {gamification?.streakDays ?? 0} kun
                      </strong>
                    </div>
                    <div className="profile-summary-item">
                      <span>Sertifikatlar</span>
                      <strong className="tabular-nums">{certificates.length} ta</strong>
                    </div>
                  </div>

                  {googleEmailConnected ? (
                    <div className="profile-cloud-connected">
                      <Cloud size={15} />
                      <span>Markaziy baza ulandi: {googleEmailConnected}</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={googleSyncing}
                      className="google-auth-btn is-compact"
                      onClick={handleConnectGoogleSync}
                    >
                      <Cloud size={15} />
                      {googleSyncing
                        ? "Ulanmoqda..."
                        : "Google bilan qurilmalararo sinxron"}
                    </button>
                  )}

                  <div className="profile-side-actions">
                    {user.role === "instructor" ? (
                      <Link
                        href="/portal"
                        className="button-primary auth-animated-btn"
                      >
                        <ShieldCheck size={16} className="btn-icon-pop" />
                        Ustoz / Admin paneli
                        <ArrowRight size={15} className="btn-icon-shift" />
                      </Link>
                    ) : (
                      <Link
                        href={`/courses/${selectedCourse.id}`}
                        className="button-primary auth-animated-btn"
                      >
                        <BookOpen size={16} className="btn-icon-pop" />
                        Tanlangan kurs darslari
                        <ArrowRight size={15} className="btn-icon-shift" />
                      </Link>
                    )}
                    <Link
                      href="/profile/settings"
                      className="header-login auth-animated-btn"
                    >
                      <SlidersHorizontal size={15} />
                      Profil sozlamalari
                    </Link>
                    <Link href="/" className="header-login auth-animated-btn">
                      <ArrowLeft size={15} className="btn-icon-back" />
                      Boş sahifaga qaytiş
                    </Link>
                    <button
                      type="button"
                      className="profile-signout-btn"
                      onClick={handleSignOut}
                    >
                      <LogOut size={15} /> Hisobdan çiqiş
                    </button>
                  </div>
                </div>
              </aside>

              {/* Right Panel: Tabbed Profile Settings, Courses, Security */}
              <section className="profile-settings-panel">
                <div className="profile-tabs-bar" role="tablist" aria-label="Profil bölimlari">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "passport"}
                    className={`profile-tab-btn ${activeTab === "passport" ? "is-active" : ""}`}
                    onClick={() => setActiveTab("passport")}
                  >
                    <Sparkles size={15} />
                    <span>Pasport va Bezaklar</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "profile"}
                    className={`profile-tab-btn ${activeTab === "profile" ? "is-active" : ""}`}
                    onClick={() => setActiveTab("profile")}
                  >
                    <SlidersHorizontal size={15} />
                    <span>Şaxsiy ma’lumotlar</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "courses"}
                    className={`profile-tab-btn ${activeTab === "courses" ? "is-active" : ""}`}
                    onClick={() => setActiveTab("courses")}
                  >
                    <BookOpen size={15} />
                    <span>Kurslar va tölov</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "gamification"}
                    className={`profile-tab-btn ${activeTab === "gamification" ? "is-active" : ""}`}
                    onClick={() => setActiveTab("gamification")}
                  >
                    <Trophy size={15} />
                    <span>Yutuqlar va Reyting</span>
                  </button>
                  {user.role === "student" && (
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === "security"}
                      className={`profile-tab-btn ${activeTab === "security" ? "is-active" : ""}`}
                      onClick={() => setActiveTab("security")}
                    >
                      <Lock size={15} />
                      <span>Xavfsizlik</span>
                    </button>
                  )}
                </div>

                {activeTab === "profile" && (
                  <form
                    key="tab-profile"
                    className="profile-form-body profile-tab-stage"
                    onSubmit={handleSaveProfile}
                    noValidate
                  >
                    <div className="profile-section-head">
                      <span className="section-kicker">01 / PROFIL SOZLAMALARI</span>
                      <h2>Şaxsiy ma’lumotlarni tahrirlaş</h2>
                      <p>
                        Ismingiz, aloqa ma’lumotlaringiz va öquv yönalişingizni
                        istalgan vaqtda yangilaşingiz mumkin.
                      </p>
                    </div>

                    <div className="profile-form-grid">
                      <label className="enroll-field">
                        <span>Ism va familiya</span>
                        <div className="auth-input-icon-wrap">
                          <User size={16} className="auth-field-icon" aria-hidden="true" />
                          <input
                            type="text"
                            value={name}
                            onChange={(e) => {
                              setName(e.target.value);
                              setProfileFeedback(null);
                            }}
                            placeholder="Ismingizni kiriting"
                            required
                          />
                        </div>
                      </label>

                      <label className="enroll-field">
                        <span>Email manzili</span>
                        <div className="auth-input-icon-wrap">
                          <Mail size={16} className="auth-field-icon" aria-hidden="true" />
                          <input
                            type="email"
                            value={email}
                            onChange={(e) => {
                              setEmail(e.target.value);
                              setProfileFeedback(null);
                            }}
                            placeholder="ism@gmail.com"
                            disabled={user.role === "instructor"}
                          />
                        </div>
                      </label>
                    </div>

                    <div className="profile-form-grid">
                      <label className="enroll-field">
                        <span>Telefon raqam yoki Telegram</span>
                        <div className="auth-input-icon-wrap">
                          <Phone size={16} className="auth-field-icon" aria-hidden="true" />
                          <input
                            type="text"
                            value={contact}
                            onChange={(e) => {
                              setContact(e.target.value);
                              setProfileFeedback(null);
                            }}
                            placeholder="+998 90 123 45 67"
                            disabled={user.role === "instructor"}
                          />
                        </div>
                      </label>

                      <label className="enroll-field">
                        <span>Qiziqqan yönaliş</span>
                        <select
                          value={courseId}
                          onChange={(e) => {
                            setCourseId(e.target.value as CourseId);
                            setProfileFeedback(null);
                          }}
                          disabled={user.role === "instructor"}
                        >
                          {courses.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.number}. {c.title}
                              {c.comingSoon ? " (Tez kunda)" : ""}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <label className="enroll-field">
                      <span>Öquv maqsadingiz (ixtiyoriy)</span>
                      <div className="auth-input-icon-wrap">
                        <Target size={16} className="auth-field-icon" aria-hidden="true" />
                        <input
                          type="text"
                          value={goal}
                          onChange={(e) => {
                            setGoal(e.target.value);
                            setProfileFeedback(null);
                          }}
                          placeholder="Masalan: Excel va AI vositalarini işda qöllaş"
                        />
                      </div>
                    </label>

                    {profileFeedback && (
                      <div
                        className={`studio-feedback ${
                          profileFeedback.type === "error" ? "is-error" : "is-success"
                        }`}
                      >
                        {profileFeedback.text}
                      </div>
                    )}

                    <div className="profile-form-footer">
                      <button
                        type="submit"
                        className="button-primary auth-animated-btn"
                      >
                        <Save size={16} className="btn-icon-pop" />
                        Özgarişlarni saqlaş
                      </button>
                    </div>

                    {referral && (
                      <div className="profile-referral-card">
                        <div className="referral-card-head">
                          <div>
                            <span className="section-kicker">
                              <Gift size={13} /> REFERAL DASTURI VA BONUSLAR
                            </span>
                            <h3>Döstlarni taklif qiling va bonus oling</h3>
                            <p>
                              Döstingiz kodingiz bilan röyxatdan ötsa yoki xarid
                              qilsa <strong>10% çegirma</strong> oladi, sizga esa
                              har bir tasdiqlangan xarid uçun{" "}
                              <strong>+25 000 söm</strong> bonus yoziladi.
                            </p>
                          </div>
                          <div className="referral-stats-row">
                            <div className="referral-stat-pill">
                              <span>Taklif qilinganlar</span>
                              <strong>{referral.usageCount} nafar</strong>
                            </div>
                            <div className="referral-stat-pill is-gold">
                              <span>Bonus balans</span>
                              <strong>{formatSom(referral.bonusBalanceSom)}</strong>
                            </div>
                          </div>
                        </div>

                        <div className="referral-share-grid">
                          <div className="referral-copy-field">
                            <small>Şaxsiy referal kodingiz</small>
                            <div className="referral-copy-row">
                              <code>{referral.code}</code>
                              <button
                                type="button"
                                className="header-login"
                                onClick={async () => {
                                  try {
                                    await navigator.clipboard.writeText(
                                      referral.code,
                                    );
                                    setCopiedRefState("code");
                                    setTimeout(() => setCopiedRefState(null), 2000);
                                  } catch {
                                    // ignore clipboard block
                                  }
                                }}
                              >
                                {copiedRefState === "code" ? (
                                  <>
                                    <Check size={14} /> Nusxalandi
                                  </>
                                ) : (
                                  <>
                                    <Copy size={14} /> Nusxa oliş
                                  </>
                                )}
                              </button>
                            </div>
                          </div>

                          <div className="referral-copy-field">
                            <small>Taklif havolasi (öz öquvçilaringizga yuboring)</small>
                            <div className="referral-copy-row">
                              <code>
                                {clientOrigin
                                  ? `${clientOrigin}/register?ref=${referral.code}`
                                  : `/register?ref=${referral.code}`}
                              </code>
                              <button
                                type="button"
                                className="button-primary"
                                onClick={async () => {
                                  try {
                                    const link =
                                      typeof window !== "undefined"
                                        ? `${window.location.origin}/register?ref=${referral.code}`
                                        : `/register?ref=${referral.code}`;
                                    await navigator.clipboard.writeText(link);
                                    setCopiedRefState("link");
                                    setTimeout(() => setCopiedRefState(null), 2000);
                                  } catch {
                                    // ignore clipboard block
                                  }
                                }}
                              >
                                {copiedRefState === "link" ? (
                                  <>
                                    <Check size={14} /> Nusxalandi
                                  </>
                                ) : (
                                  <>
                                    <Copy size={14} /> Havolani oliş
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        </div>

                        <div className="referral-tg-quick-bar">
                          <a
                            href={buildTelegramShareUrl(
                              buildTelegramBotRefUrl(referral.code),
                              `🎁 LEVEL Academy’da zamonaviy kurslar! Mening havolam orqali kiring va birinçi kursga 10% çegirma oling (Kod: ${referral.code}):`,
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="button-primary is-tg-cta"
                          >
                            <Send size={14} /> Telegramda döstlarga yuboriş
                          </a>
                          <a
                            href={buildTelegramBotRefUrl(referral.code)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="header-login"
                          >
                            @level_course_bot orqali oçiş
                          </a>
                        </div>
                      </div>
                    )}
                  </form>
                )}

                {activeTab === "courses" && (
                  <div key="tab-courses" className="profile-courses-body profile-tab-stage">
                    <div className="profile-section-head">
                      <span className="section-kicker">02 / KURSLAR VA TÖLOV</span>
                      <h2>Kurs darslariga umrbod kiriş</h2>
                      <p>
                        Har bir kurs uçun faqat 1 marta tölov qilinadi — şundan
                        söng hozirgi va keyingi barça yuklangan darslar butun umr
                        bepul oçiq qoladi.
                      </p>
                    </div>

                    <div className="profile-payment-notice">
                      <Sparkles size={18} />
                      <div>
                        <strong>Faqat 1 marta tölov — qayta tölov qilmaydi</strong>
                        <p>
                          Humo yoki Visa orqali 1 martalik tölov qilganingizdan
                          söng barça darslar umrbod oçiladi va kursni 100%
                          tugallagaç rasmiy Sertifikat beriladi. Kompyuter
                          savodxonligi xarid qilinsa, Office dasturlari BEPUL
                          qöşiladi!
                        </p>
                      </div>
                    </div>

                    <div className="profile-winter-game-card">
                      <div className="profile-winter-game-head">
                        <div>
                          <span className="section-kicker">
                            <Gamepad2 size={13} /> YANGI YIL KURYERI 3D · 1-YANVAR AKSIYASI
                          </span>
                          <h3 style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                            <Candy size={18} style={{ color: "#fb7185", flexShrink: 0 }} />
                            <span>
                              Balans: {(winterWallet?.coins ?? 0).toLocaleString("ru-RU")} şirinlik
                              {activeWinterCoupons.length > 0 &&
                                ` · ${activeWinterCoupons.length} ta faol promokod`}
                            </span>
                          </h3>
                          <p>
                            3D Coca-Cola bayram çanasi öyinida şirinliklar yiğing va istalgan kurs
                            yoki paket uçun <strong>3% – 20% promokod</strong> oling. Faol 3D çana:{" "}
                            <strong>{activeWinterSkin.name}</strong>.
                          </p>
                        </div>
                        <Link
                          href="/winter-game"
                          className="button-primary auth-animated-btn"
                        >
                          <Gamepad2 size={15} /> Öyinni oçiş <ArrowRight size={14} />
                        </Link>
                      </div>

                      <div className="profile-winter-badges-block">
                        <div className="profile-winter-badges-head">
                          <span>
                            <Award size={14} /> 3D Kuryer Yutuq Nişonlari ({earnedWinterBadges.length}/
                            {WINTER_GAME_BADGES.length})
                          </span>
                          <small>{activeWinterSkin.name}</small>
                        </div>
                        <div className="profile-winter-badges-strip">
                          {WINTER_GAME_BADGES.map((badge) => {
                            const unlocked = earnedWinterBadges.some((b) => b.id === badge.id);
                            return (
                              <div
                                key={badge.id}
                                className={`profile-winter-badge-chip${unlocked ? " is-unlocked" : " is-locked"}`}
                                title={badge.description}
                                style={
                                  unlocked
                                    ? {
                                        borderColor: badge.accentColor,
                                        boxShadow: `0 6px 18px -8px ${badge.glowColor}`,
                                      }
                                    : undefined
                                }
                              >
                                <Award
                                  size={13}
                                  style={{ color: unlocked ? badge.accentColor : undefined }}
                                />
                                <span>{badge.title}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {winterWallet && winterWallet.redeemedCoupons.length > 0 && (
                        <div className="profile-winter-coupons-row">
                          {winterWallet.redeemedCoupons.slice(0, 6).map((c) => (
                            <div
                              key={c.id}
                              className={`profile-winter-coupon-pill ${c.usedAt ? "is-used" : ""}`}
                            >
                              <code>{c.code}</code>
                              <span>-{c.discountPercent}%</span>
                              <small>{c.usedAt ? "Işlatilgan" : "Faol"}</small>
                              {!c.usedAt && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      await navigator.clipboard.writeText(c.code);
                                      setCopiedGiftCode(c.code);
                                      setTimeout(() => setCopiedGiftCode(null), 1800);
                                    } catch {
                                      // ignore
                                    }
                                  }}
                                >
                                  {copiedGiftCode === c.code ? <Check size={12} /> : <Copy size={12} />}
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="profile-voucher-card">
                      <div className="voucher-card-head">
                        <div>
                          <span className="section-kicker">
                            <Gift size={13} /> SOVĞA SERTIFIKATI (GIFT VOUCHER)
                          </span>
                          <h3>Sovğa kodini faollaştiriş</h3>
                          <p>
                            Yaqinlaringiz yoki işxonangiz taqdim etgan{" "}
                            <code>GIFT-XXXX-XXXX</code> kodini kiriting — tegişli
                            kurs darhol umrbod oçiladi.
                          </p>
                        </div>
                      </div>

                      <form
                        className="voucher-redeem-form"
                        onSubmit={handleRedeemGiftVoucher}
                        noValidate
                      >
                        <input
                          type="text"
                          value={giftCodeInput}
                          onChange={(e) => {
                            setGiftCodeInput(e.target.value.toUpperCase());
                            setGiftFeedback(null);
                          }}
                          placeholder="Masalan: GIFT-7K9P-3M2X"
                          maxLength={32}
                        />
                        <button
                          type="submit"
                          disabled={giftRedeeming}
                          className="button-primary auth-animated-btn"
                        >
                          <Gift size={15} />
                          {giftRedeeming ? "Tekşirilmoqda..." : "Faollaştiriş"}
                        </button>
                      </form>

                      {giftFeedback && (
                        <div
                          className={`studio-feedback ${
                            giftFeedback.type === "error" ? "is-error" : "is-success"
                          }`}
                        >
                          {giftFeedback.text}
                        </div>
                      )}

                      {boughtGiftVouchers.length > 0 && (
                        <div className="voucher-bought-list">
                          <span className="voucher-bought-title">
                            Siz sotib olgan sovğa kodlari ({boughtGiftVouchers.length})
                          </span>
                          <div className="voucher-bought-grid">
                            {boughtGiftVouchers.map((v) => (
                              <div key={v.code} className="voucher-bought-item">
                                <div className="voucher-bought-meta">
                                  <strong>{v.courseTitle}</strong>
                                  <small>
                                    {v.recipientName ? `${v.recipientName} uçun · ` : ""}
                                    {v.status === "redeemed"
                                      ? `Faollaştirilgan (${v.redeemedByName || "Egasi"})`
                                      : "Faol · Kutmoqda"}
                                  </small>
                                </div>
                                <div className="voucher-bought-code-row">
                                  <code>{v.code}</code>
                                  <button
                                    type="button"
                                    className="header-login"
                                    onClick={async () => {
                                      try {
                                        await navigator.clipboard.writeText(v.code);
                                        setCopiedGiftCode(v.code);
                                        setTimeout(() => setCopiedGiftCode(null), 1800);
                                      } catch {
                                        // ignore
                                      }
                                    }}
                                  >
                                    {copiedGiftCode === v.code ? (
                                      <>
                                        <Check size={13} /> Nusxalandi
                                      </>
                                    ) : (
                                      <>
                                        <Copy size={13} /> Nusxa
                                      </>
                                    )}
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="profile-course-rows">
                      {courses.map((course) => {
                        const isSelected = user.courseId === course.id;
                        const isUnlocked = hasLifetimeCourseAccess(
                          user,
                          course.id,
                        );
                        const unlockedViaComputerBonus =
                          course.id === "office" &&
                          user.role !== "instructor" &&
                          Boolean(user.purchasedCourseIds?.includes("computer")) &&
                          !user.purchasedCourseIds?.includes("office");
                        const prog = computeCourseProgress(
                          course.id,
                          lessons,
                          progressMap,
                          attempts,
                        );
                        const issuedCert = certificates.find(
                          (c) => c.courseId === course.id,
                        );
                        return (
                          <div
                            key={course.id}
                            className={`profile-course-row ${
                              isSelected ? "is-highlighted" : ""
                            }`}
                          >
                            <img src={course.image} alt={course.title} />
                            <div className="profile-course-info">
                              <div className="profile-course-meta">
                                <span>{course.number} / YÖNALIŞ</span>
                                <span aria-hidden="true">·</span>
                                <span>{course.oneTimePrice} (1 marta)</span>
                                {isSelected && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="profile-selected-mark">
                                      Tanlangan yönaliş
                                    </span>
                                  </>
                                )}
                              </div>
                              <strong>{course.title}</strong>
                              <small>
                                {unlockedViaComputerBonus
                                  ? "Kompyuter savodxonligi xaridi orqali BEPUL oçilgan — darslar va 20 talik testlar oçiq"
                                  : isUnlocked
                                    ? "Umrbod kiriş faol — yuklangan darslar va 20 talik testlar oçiq"
                                    : course.id === "computer"
                                      ? "1 marta tölov · Xarid qilinsa Office dasturlari BEPUL qöşiladi"
                                      : "1 marta tölov · Yuklangan darslarni köriş uçun faollaştiring"}
                              </small>

                              {prog.totalReadyLessons > 0 && (
                                <div className="profile-row-progress">
                                  <div className="profile-row-progress-meta">
                                    <span>
                                      Progress: {prog.completedLessons}/
                                      {prog.totalReadyLessons} ta dars
                                    </span>
                                    <strong>{prog.percent}%</strong>
                                  </div>
                                  <div className="course-progress-track">
                                    <div
                                      className="course-progress-fill"
                                      style={{ width: `${prog.percent}%` }}
                                    />
                                  </div>
                                </div>
                              )}
                            </div>
                            <div className="profile-course-actions">
                              {prog.eligibleForCertificate && (
                                <button
                                  type="button"
                                  className="header-login auth-animated-btn"
                                  disabled={issuingCourseId === course.id}
                                  onClick={() =>
                                    handleOpenOrIssueCourseCertificate(course)
                                  }
                                >
                                  <Award size={15} />
                                  {issuedCert ? "Sertifikat" : "Sertifikat oliş"}
                                </button>
                              )}
                              {isUnlocked ? (
                                <Link
                                  href={`/courses/${course.id}`}
                                  className="button-primary auth-animated-btn"
                                >
                                  Darslarni köriş{" "}
                                  <ArrowRight size={14} className="btn-icon-shift" />
                                </Link>
                              ) : (
                                <Link
                                  href={`/courses/${course.id}`}
                                  className="header-login auth-animated-btn"
                                >
                                  Yuklangan darslar
                                </Link>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {certificates.length > 0 && (
                      <div className="profile-certificates-block">
                        <div className="profile-section-head">
                          <span className="section-kicker">SERTIFIKATLARIM</span>
                          <h2>Olingan rasmiy sertifikatlar ({certificates.length})</h2>
                        </div>
                        <div className="profile-cert-grid">
                          {certificates.map((cert) => (
                            <div key={cert.id} className="profile-cert-card">
                              <div className="profile-cert-icon">
                                <Award size={20} />
                              </div>
                              <div className="profile-cert-meta">
                                <strong>{cert.courseTitle}</strong>
                                <small>
                                  Kod: {cert.certificateCode} · Natija:{" "}
                                  {cert.averageScore}%
                                </small>
                              </div>
                               <div className="profile-cert-actions cert-action-btn-group">
                                <button
                                  type="button"
                                  className="button-primary"
                                  onClick={() => {
                                    setActiveCert(cert);
                                    setCertModalOpen(true);
                                  }}
                                >
                                  Köriş
                                </button>
                                <button
                                  type="button"
                                  className="header-login"
                                  disabled={exportingCertCode === cert.certificateCode}
                                  onClick={async () => {
                                    setExportingCertCode(cert.certificateCode);
                                    try {
                                      await downloadCertificatePdf(cert);
                                    } finally {
                                      setExportingCertCode(null);
                                    }
                                  }}
                                >
                                  <FileDown size={14} /> PDF
                                </button>
                                <button
                                  type="button"
                                  className="header-login"
                                  disabled={exportingCertCode === cert.certificateCode}
                                  onClick={async () => {
                                    setExportingCertCode(cert.certificateCode);
                                    try {
                                      await downloadCertificatePng(cert);
                                    } finally {
                                      setExportingCertCode(null);
                                    }
                                  }}
                                >
                                  <Download size={14} /> PNG
                                </button>
                                <Link
                                  href={`/verify?code=${encodeURIComponent(cert.certificateCode)}`}
                                  className="header-login"
                                >
                                  QR Tekşiruv
                                </Link>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="profile-bookmarks-block">
                      <div className="profile-section-head">
                        <span className="section-kicker">
                          <Bookmark size={13} /> SAQLANGAN DARSLAR
                        </span>
                        <h2>Saqlab qöygan darslaringiz ({bookmarks.length})</h2>
                      </div>
                      {bookmarks.length === 0 ? (
                        <p className="profile-bookmarks-empty">
                          Hozirça saqlangan darslar yöq. Istalgan kurs sahifasida
                          dars yonidagi xatçöp (bookmark) belgisini bosib saqlaşingiz
                          mumkin.
                        </p>
                      ) : (
                        <div className="profile-bookmarks-grid">
                          {bookmarks.map((bm) => {
                            const parentCourse = courses.find(
                              (c) => c.id === bm.courseId,
                            );
                            return (
                              <div key={bm.lessonId} className="profile-bookmark-card">
                                <div className="profile-bookmark-info">
                                  <span>{parentCourse?.title ?? bm.courseId}</span>
                                  <strong>{bm.lessonTitle}</strong>
                                </div>
                                <div className="profile-bookmark-actions">
                                  <Link
                                    href={`/courses/${bm.courseId}?lesson=${bm.lessonId}`}
                                    className="button-primary"
                                  >
                                    Darsni oçiş <ArrowRight size={14} />
                                  </Link>
                                  <button
                                    type="button"
                                    className="qa-mini-btn is-danger"
                                    title="Saqlanganlardan olib taşlaş"
                                    aria-label="Saqlanganlardan olib taşlaş"
                                    onClick={() => {
                                      toggleLocalLessonBookmark({
                                        lessonId: bm.lessonId,
                                        courseId: bm.courseId,
                                        lessonTitle: bm.lessonTitle,
                                        ownerUid: user.id,
                                      });
                                      toggleLessonBookmarkInFirestore({
                                        lessonId: bm.lessonId,
                                        courseId: bm.courseId,
                                        lessonTitle: bm.lessonTitle,
                                        bookmarked: false,
                                      }).catch(() => {});
                                    }}
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {activeTab === "passport" && (
                  <div key="tab-passport" className="profile-passport-body profile-tab-stage">
                    <div className="passport-celebration-banner">
                      <div>
                        <strong>Anime «Level-Up» bayram effekti faol</strong>
                        <p>
                          Daraja kötarilganda, bezak oçilganda, kurs oçilganda yoki
                          mini-trenajyorda ğalaba qozonilganda avtomatik işga tuşadi.
                        </p>
                      </div>
                      <button
                        type="button"
                        className="button-primary passport-mini-btn"
                        onClick={() =>
                          dispatchLevelUpCelebration({
                            kind: "level_up",
                            kicker: "LEVEL-UP NAMOYIŞI",
                            title: `${levelInfo.level}-Daraja · ${levelInfo.title}`,
                            subtitle: `Ajoyib, ${name || user.name}! Sizda ${xpValue.toLocaleString("ru-RU")} XP va ${streakDays} kunlik faollik seriyasi bor.`,
                            badgeText: `LEVEL ${levelInfo.level}`,
                            levelNumber: levelInfo.level,
                          })
                        }
                      >
                        <Zap size={14} /> Level-Up sinab köriş
                      </button>
                    </div>
                    <LevelPassportCard
                      studentName={name || user.name}
                      memberId={user.id || user.email || user.contact || "level-student"}
                      initials={initials}
                      avatarUrl={avatarUrl}
                      avatarGradient={avatarGradient}
                      level={levelInfo.level}
                      levelTitle={levelInfo.title}
                      xp={xpValue}
                      streakDays={streakDays}
                      unlockedCoursesCount={unlockedCount}
                      certificatesCount={certificates.length}
                      winterBestScore={winterWallet?.bestScore ?? 0}
                      equippedFrame={cosmetics.equippedFrame}
                      equippedAura={cosmetics.equippedAura}
                      equippedTitle={cosmetics.equippedTitle}
                      referralCode={referral?.code}
                    />

                    {referral && (
                      <section
                        className="passport-referral-hub"
                        aria-label="Referal dasturi — 10% çegirma va 25 000 söm bonus"
                      >
                        <div className="passport-referral-head">
                          <div>
                            <span className="section-kicker">
                              <Gift size={13} /> 1+1 REFERAL · 10% ÇEGIRMA + 25 000 SÖM
                            </span>
                            <h3>Döstingizni taklif qiling — ikkalangiz ham yutasiz!</h3>
                            <p>
                              Döstingiz havolangiz bilan birinçi kursni{" "}
                              <strong>10% çegirma</strong> bilan oladi, sizga esa har bir
                              tasdiqlangan xarid uçun <strong>+25 000 söm</strong> bonus
                              puli yoziladi. 3 ta döst uçun eksklyuziv{" "}
                              <strong>«LEVEL Elçisi»</strong> ramkasi bepul oçiladi!
                            </p>
                          </div>
                          <div className="passport-referral-metrics">
                            <div className="referral-stat-pill">
                              <span>Takliflar</span>
                              <strong>{referral.usageCount} / 3 döst</strong>
                            </div>
                            <div className="referral-stat-pill is-gold">
                              <span>Bonus puli</span>
                              <strong>{formatSom(referral.bonusBalanceSom)}</strong>
                            </div>
                          </div>
                        </div>

                        <div className="passport-elchi-progress">
                          <div className="passport-elchi-top">
                            <span>
                              «LEVEL Elçisi» ramkasiga qadam:{" "}
                              <strong>{Math.min(3, referral.usageCount)}/3</strong>
                            </span>
                            <small>
                              {referral.usageCount >= 3
                                ? "Oçildi! Pastdagi dükkondan bepul taqib oling"
                                : `Yana ${3 - referral.usageCount} nafar döst qoldi`}
                            </small>
                          </div>
                          <div className="xp-bar-track">
                            <div
                              className="xp-bar-fill"
                              style={{
                                width: `${Math.min(100, Math.round((referral.usageCount / 3) * 100))}%`,
                              }}
                            />
                          </div>
                        </div>

                        <div className="passport-referral-actions">
                          <a
                            href={buildTelegramShareUrl(
                              buildTelegramBotRefUrl(referral.code),
                              `🎁 LEVEL Academy’da zamonaviy kasblarni örganing! Mening taklif havolam orqali kiring va birinçi kursga 10% çegirma oling (Kod: ${referral.code}):`,
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="button-primary is-tg-cta"
                          >
                            <Send size={15} /> Telegramda döstlarga yuboriş
                          </a>
                          <button
                            type="button"
                            className="header-login"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(
                                  buildTelegramBotRefUrl(referral.code),
                                );
                                setCopiedRefState("link");
                                setTimeout(() => setCopiedRefState(null), 2000);
                              } catch {
                                // ignore
                              }
                            }}
                          >
                            {copiedRefState === "link" ? (
                              <>
                                <Check size={14} /> Bot havolasi nusxalandi
                              </>
                            ) : (
                              <>
                                <Copy size={14} /> @level_course_bot havolasi
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            className="header-login"
                            onClick={async () => {
                              try {
                                const webUrl = clientOrigin
                                  ? `${clientOrigin}/register?ref=${referral.code}`
                                  : `/register?ref=${referral.code}`;
                                await navigator.clipboard.writeText(webUrl);
                                setCopiedRefState("code");
                                setTimeout(() => setCopiedRefState(null), 2000);
                              } catch {
                                // ignore
                              }
                            }}
                          >
                            {copiedRefState === "code" ? (
                              <>
                                <Check size={14} /> Sayt havolasi nusxalandi
                              </>
                            ) : (
                              <>
                                <Copy size={14} /> Sayt havolasi ({referral.code})
                              </>
                            )}
                          </button>
                        </div>
                      </section>
                    )}

                    <AvatarCosmeticsShop
                      uid={user.id}
                      studentName={name || user.name}
                      initials={initials}
                      avatarUrl={avatarUrl}
                      avatarGradient={avatarGradient}
                      userLevel={levelInfo.level}
                      coins={winterWallet?.coins ?? 0}
                      winterRunsCount={winterWallet?.totalRuns ?? 0}
                      referralCount={referral?.usageCount ?? 0}
                      cosmetics={cosmetics}
                    />
                  </div>
                )}

                {activeTab === "gamification" && (
                  <div key="tab-gamification" className="profile-gamification-body profile-tab-stage">
                    <div className="profile-section-head">
                      <span className="section-kicker">
                        03 / GAMIFIKATSIYA VA REYTING
                      </span>
                      <h2>XP ballar, nişonlar va öquvçilar reytingi</h2>
                      <p>
                        Har bir tugallangan videodars, 20 talik test va olingan
                        sertifikat uçun XP ball yiğing hamda kunlik seriyangizni
                        oşiring.
                      </p>
                    </div>
                    <GamificationPanel user={user} />
                  </div>
                )}

                {activeTab === "security" && user.role === "student" && (
                  <form
                    key="tab-security"
                    className="profile-form-body profile-tab-stage"
                    onSubmit={handleUpdatePassword}
                    noValidate
                  >
                    <div className="profile-section-head">
                      <span className="section-kicker">03 / XAVFSIZLIK</span>
                      <h2>Parolni yangilaş</h2>
                      <p>
                        Hisobingiz xavfsizligi uçun kamida 6 ta belgidan iborat
                        mustahkam parol tanlang.
                      </p>
                    </div>

                    <label className="enroll-field">
                      <span>Joriy parol</span>
                      <div className="auth-password-wrap auth-input-icon-wrap">
                        <Lock size={16} className="auth-field-icon" aria-hidden="true" />
                        <input
                          type={showPasswords ? "text" : "password"}
                          value={currentPassword}
                          onChange={(e) => {
                            setCurrentPassword(e.target.value);
                            setSecurityFeedback(null);
                          }}
                          placeholder="Hozirgi parolingiz"
                          autoComplete="current-password"
                          required
                        />
                        <button
                          type="button"
                          className="auth-eye-btn"
                          onClick={() => setShowPasswords((prev) => !prev)}
                          aria-label={
                            showPasswords ? "Parollarni yaşiriş" : "Parollarni körsatiş"
                          }
                        >
                          {showPasswords ? <EyeOff size={17} /> : <Eye size={17} />}
                        </button>
                      </div>
                    </label>

                    <div className="profile-form-grid">
                      <label className="enroll-field">
                        <span>Yangi parol</span>
                        <div className="auth-input-icon-wrap">
                          <Lock size={16} className="auth-field-icon" aria-hidden="true" />
                          <input
                            type={showPasswords ? "text" : "password"}
                            value={newPassword}
                            onChange={(e) => {
                              setNewPassword(e.target.value);
                              setSecurityFeedback(null);
                            }}
                            placeholder="Kamida 6 ta belgi"
                            autoComplete="new-password"
                            required
                          />
                        </div>
                      </label>

                      <label className="enroll-field">
                        <span>Yangi parolni tasdiqlaş</span>
                        <div className="auth-input-icon-wrap">
                          <Lock size={16} className="auth-field-icon" aria-hidden="true" />
                          <input
                            type={showPasswords ? "text" : "password"}
                            value={confirmPassword}
                            onChange={(e) => {
                              setConfirmPassword(e.target.value);
                              setSecurityFeedback(null);
                            }}
                            placeholder="Parolni qayta kiriting"
                            autoComplete="new-password"
                            required
                          />
                        </div>
                      </label>
                    </div>

                    {securityFeedback && (
                      <div
                        className={`studio-feedback ${
                          securityFeedback.type === "error" ? "is-error" : "is-success"
                        }`}
                      >
                        {securityFeedback.text}
                      </div>
                    )}

                    <div className="profile-form-footer">
                      <button
                        type="submit"
                        className="button-primary auth-animated-btn"
                      >
                        <ShieldCheck size={16} className="btn-icon-pop" />
                        Parolni yangilaş
                      </button>
                    </div>
                  </form>
                )}
              </section>
            </div>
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

export default function ProfilePage() {
  return (
    <Suspense fallback={<div className="portal-loading">Profil yuklanmoqda...</div>}>
      <ProfileContent />
    </Suspense>
  );
}
