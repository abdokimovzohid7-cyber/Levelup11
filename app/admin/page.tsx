"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  BrainCircuit,
  Building2,
  Check,
  CheckCircle2,
  ClipboardList,
  Cloud,
  Copy,
  CreditCard,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Gift,
  GraduationCap,
  Layers,
  LayoutDashboard,
  Lock,
  Megaphone,
  Moon,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Tag,
  Trash2,
  TrendingUp,
  Unlock,
  Upload,
  UserCheck,
  Users,
  Wallet,
  X,
} from "lucide-react";
import {
  GlobalSearchControl,
  HeaderProfileControl,
  NotificationBellControl,
  usePortalAuthState,
  useStickyHeaderScrolled,
} from "@/app/components/HeaderProfileMenu";
import {
  AvatarPresetId,
  BroadcastAnnouncement,
  COURSE_BUNDLES,
  COURSE_PRESET_IMAGES,
  CorporateRequestRecord,
  CourseBundleRecord,
  CourseId,
  CourseInfo,
  DEFAULT_PAYMENT_SETTINGS,
  EnrollmentRecord,
  PORTAL_PAYMENTS_EVENT,
  PORTAL_REFERRALS_EVENT,
  PaymentRecord,
  PaymentSettings,
  PortalAccount,
  PortalLesson,
  PromoCodeRecord,
  QuizAttempt,
  ReferralRecord,
  addPaymentRecord,
  applyAnnouncementsToLocalNotifications,
  computeBundlePricing,
  confirmPaymentRecord,
  createCourseSlug,
  createLocalGiftVoucher,
  deleteEnrollmentRecord,
  deleteLocalAnnouncement,
  deleteLocalCorporateRequest,
  deleteLocalCourseBundle,
  deleteLocalPromoCode,
  deletePaymentRecord,
  deletePortalAccount,
  downloadCsvFile,
  expandCourseIdsWithBundles,
  formatSom,
  getAvatarGradient,
  getUserInitials,
  loadEnrollments,
  loadLocalReferrals,
  loadPaymentRecords,
  loadPaymentSettings,
  loadPortalAccounts,
  loadPortalLessons,
  loadQuizAttempts,
  normalizePromoCode,
  parsePriceValue,
  rejectPaymentRecord,
  resetDefaultCourses,
  saveCourses,
  savePaymentSettings,
  savePortalUser,
  saveQuizAttempts,
  setStudentLifetimeCourseAccess,
  upsertLocalAnnouncement,
  upsertLocalCourseBundle,
  upsertLocalPromoCode,
} from "@/lib/academy-data";
import {
  buildAdminAuthHeaders,
  setMemoryAdminToken,
} from "@/lib/admin-session-memory";
import {
  auth,
  isGoogleAdminEmail,
  signInWithGooglePopup,
} from "@/lib/firebase-client";
import {
  confirmPaymentOrderInFirestore,
  createAdminConfirmedPaymentOrderInFirestore,
  deleteBroadcastAnnouncementFromFirestore,
  deleteCorporateRequestFromFirestore,
  deleteCourseBundleFromFirestore,
  deleteCourseFromFirestore,
  deleteGiftVoucherFromFirestore,
  deletePaymentOrderInFirestore,
  deletePromoCodeFromFirestore,
  grantCourseAccessInFirestore,
  loadAllFirestoreUsersForAdmin,
  loadAllReferralsForAdmin,
  loadBroadcastAnnouncementsFromFirestore,
  loadCorporateRequestsFromFirestore,
  loadCourseBundlesFromFirestore,
  loadGiftVouchersFromFirestore,
  loadPaymentOrdersFromFirestore,
  rejectPaymentOrderInFirestore,
  savePromoCodeToFirestore,
  syncAllCatalogToFirestore,
  syncBroadcastAnnouncementToFirestore,
  syncCourseBundleToFirestore,
  syncCourseToFirestore,
  syncGiftVoucherCreateToFirestore,
  syncPaymentConfigToFirestore,
  syncPromoCodesFromFirestore,
  syncPublicCatalogFromFirestore,
  updateCorporateRequestInFirestore,
  upsertFirebaseUserProfile,
} from "@/lib/firebase-sync";
import {
  useAcademyCourses,
  useAnnouncements,
  useCorporateRequests,
  useCourseBundles,
  useGiftVouchers,
  usePromoCodes,
} from "@/lib/use-courses";
import { compressCourseImageFile } from "@/lib/avatar-utils";
import { deleteVideoBlob, saveVideoBlob } from "@/lib/video-storage";

type AdminTab = "overview" | "courses" | "accounts" | "teachers" | "payments" | "tools";

interface CourseDraft {
  id: CourseId | null;
  title: string;
  tag: string;
  oneTimePrice: string;
  duration: string;
  level: string;
  format: string;
  iconKey: string;
  image: string;
  comingSoon: boolean;
  description: string;
  fullDescription: string;
  outcomesText: string;
  modulesText: string;
  trialVideoTitle: string;
  trialVideoDescription: string;
  trialVideoMode: "file" | "url";
  trialVideoUrl: string;
  trialVideoFile: File | null;
  trialVideoFileName: string;
  trialVideoCleared: boolean;
}

const ICON_OPTIONS: Array<{ key: string; label: string }> = [
  { key: "computer", label: "Kompyuter" },
  { key: "office", label: "Ofis / Jadvallar" },
  { key: "ai", label: "Sun’iy intellekt" },
  { key: "english", label: "Xorijiy til" },
  { key: "traffic", label: "Yöl harakati" },
  { key: "frontend", label: "Frontend kod" },
  { key: "backend", label: "Backend server" },
  { key: "cybersecurity", label: "Kiberxavfsizlik" },
  { key: "book", label: "Umumiy fan" },
  { key: "design", label: "Dizayn" },
  { key: "business", label: "Biznes" },
];

function createEmptyCourseDraft(): CourseDraft {
  return {
    id: null,
    title: "",
    tag: "KURS",
    oneTimePrice: "299 000 söm",
    duration: "8 hafta · 24 ta dars",
    level: "Boşlanğiç",
    format: "Videodars + 20 talik test",
    iconKey: "book",
    image: COURSE_PRESET_IMAGES[0].url,
    comingSoon: false,
    description: "",
    fullDescription: "",
    outcomesText:
      "Noldan amaliy könikma hosil qiliş\nHar bir dars söngida 20 ta test yeçiş\nReal loyihalar ustida işlaş",
    modulesText:
      "01. Kiriş va asosiy tuşunçalar\n02. Amaliy maşğulotlar va vositalar\n03. Mustaqil loyiha ustida işlaş\n04. Yakuniy sinov va 20 talik test",
    trialVideoTitle: "",
    trialVideoDescription: "",
    trialVideoMode: "file",
    trialVideoUrl: "",
    trialVideoFile: null,
    trialVideoFileName: "",
    trialVideoCleared: false,
  };
}

function courseToDraft(course: CourseInfo): CourseDraft {
  return {
    id: course.id,
    title: course.title,
    tag: course.tag,
    oneTimePrice: course.oneTimePrice,
    duration: course.duration,
    level: course.level,
    format: course.format,
    iconKey: course.iconKey ?? course.id,
    image: course.image,
    comingSoon: Boolean(course.comingSoon),
    description: course.description,
    fullDescription: course.fullDescription,
    outcomesText: course.outcomes.join("\n"),
    modulesText: course.modules.map((m) => m.title).join("\n"),
    trialVideoTitle: course.trialVideoTitle ?? "",
    trialVideoDescription: course.trialVideoDescription ?? "",
    trialVideoMode: course.trialVideoSourceType === "url" ? "url" : "file",
    trialVideoUrl:
      course.trialVideoSourceType === "url" ? course.trialVideoRef ?? "" : "",
    trialVideoFile: null,
    trialVideoFileName: course.trialVideoFileName ?? "",
    trialVideoCleared: false,
  };
}

function formatDateShort(iso: string): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("uz-UZ", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return iso.slice(0, 10);
  }
}

function AdminPanelContent() {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab") as AdminTab | null;

  const [theme, setTheme] = useState<"light" | "dark">("light");
  const { user, hydrated } = usePortalAuthState();
  const isScrolled = useStickyHeaderScrolled();
  const courses = useAcademyCourses();
  const promoCodes = usePromoCodes();
  const bundles = useCourseBundles();
  const announcements = useAnnouncements();
  const giftVouchers = useGiftVouchers();
  const corporateRequests = useCorporateRequests();

  const [activeTab, setActiveTab] = useState<AdminTab>(
    tabParam &&
      ["overview", "courses", "accounts", "teachers", "payments", "tools"].includes(
        tabParam,
      )
      ? tabParam
      : "courses",
  );

  const [lessons, setLessons] = useState<PortalLesson[]>([]);
  const [accounts, setAccounts] = useState<PortalAccount[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([]);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings>(
    DEFAULT_PAYMENT_SETTINGS,
  );
  const [promoCodeInput, setPromoCodeInput] = useState("");
  const [promoDiscountInput, setPromoDiscountInput] = useState("20");
  const [promoCourseId, setPromoCourseId] = useState("all");
  const [promoExpiresAt, setPromoExpiresAt] = useState("");
  const [promoDescription, setPromoDescription] = useState("");
  const [promoFeedback, setPromoFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  // Courses management state
  const [courseSearch, setCourseSearch] = useState("");
  const [courseDraft, setCourseDraft] = useState<CourseDraft | null>(null);
  const [courseFeedback, setCourseFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);
  const [pendingDeleteCourseId, setPendingDeleteCourseId] = useState<
    string | null
  >(null);

  // Accounts management state
  const [accountSearch, setAccountSearch] = useState("");
  const [accountFilter, setAccountFilter] = useState<
    "all" | "unlocked" | "locked" | "enrollments"
  >("all");
  const [pendingDeleteAccountId, setPendingDeleteAccountId] = useState<
    string | null
  >(null);

  // Teacher account management
  const [teachers, setTeachers] = useState<
    Array<{
      id: string;
      login: string;
      displayName: string;
      active: boolean;
      createdAt?: string | null;
    }>
  >([]);
  const [teacherName, setTeacherName] = useState("");
  const [teacherLogin, setTeacherLogin] = useState("");
  const [teacherPassword, setTeacherPassword] = useState("");
  const [teacherFeedback, setTeacherFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);
  const [teachersLoading, setTeachersLoading] = useState(false);
  const [adminSessionReady, setAdminSessionReady] = useState(false);
  const [adminSessionValid, setAdminSessionValid] = useState(false);
  const [adminSessionLogin, setAdminSessionLogin] = useState<string | null>(null);
  const [adminAuthStatus, setAdminAuthStatus] = useState<{
    configured: boolean;
    claimed: boolean;
  }>({ configured: true, claimed: false });
  const [firebaseAuthReady, setFirebaseAuthReady] = useState(false);
  const [firebaseAdminEmail, setFirebaseAdminEmail] = useState<string | null>(null);
  const [inlineLogin, setInlineLogin] = useState("");
  const [inlinePassword, setInlinePassword] = useState("");
  const [showInlinePassword, setShowInlinePassword] = useState(false);
  const [inlineAuthLoading, setInlineAuthLoading] = useState(false);
  const [inlineAuthError, setInlineAuthError] = useState("");

  // Payments management state
  const [priceEdits, setPriceEdits] = useState<Record<string, string>>({});
  const [paymentStudentSearch, setPaymentStudentSearch] = useState("");
  const [manualStudentId, setManualStudentId] = useState("");
  const [manualCourseId, setManualCourseId] = useState("");
  const [manualAmount, setManualAmount] = useState("");
  const [manualMethod, setManualMethod] =
    useState<PaymentRecord["method"]>("humo");
  const [manualNote, setManualNote] = useState("");
  const [telegramSyncing, setTelegramSyncing] = useState(false);
  const [webhookActivating, setWebhookActivating] = useState(false);
  const [paymentFeedback, setPaymentFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);
  const [settingsFeedback, setSettingsFeedback] = useState<string>("");
  const [cloudAdminEmail, setCloudAdminEmail] = useState<string>("");
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [cloudFeedback, setCloudFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);
  const [remoteStudents, setRemoteStudents] = useState<
    Array<PortalAccount & { isFirestore?: boolean }>
  >([]);
  const [previewReceipt, setPreviewReceipt] = useState<{
    url: string;
    studentName: string;
    courseTitle: string;
    fileName?: string;
  } | null>(null);
  const [referrals, setReferrals] = useState<ReferralRecord[]>([]);
  const [analyticsRange, setAnalyticsRange] = useState<7 | 30>(7);

  // #6 Broadcast Announcements form state
  const [annTitle, setAnnTitle] = useState("");
  const [annMessage, setAnnMessage] = useState("");
  const [annAudience, setAnnAudience] = useState<CourseId | "all">("all");
  const [annHref, setAnnHref] = useState("");
  const [annFeedback, setAnnFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  // #9 Gift Voucher generator state
  const [voucherTargetCourseId, setVoucherTargetCourseId] = useState("computer");
  const [voucherRecipient, setVoucherRecipient] = useState("");
  const [voucherMessage, setVoucherMessage] = useState("");
  const [voucherFeedback, setVoucherFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);
  const [copiedVoucherCode, setCopiedVoucherCode] = useState<string | null>(null);

  // #10 Course Bundles CRUD state
  const [bundleDraftId, setBundleDraftId] = useState<string | undefined>(undefined);
  const [bundleTitle, setBundleTitle] = useState("");
  const [bundleSubtitle, setBundleSubtitle] = useState("");
  const [bundleBadge, setBundleBadge] = useState("SUPER PAKET");
  const [bundleDiscount, setBundleDiscount] = useState("25");
  const [bundleCourseIds, setBundleCourseIds] = useState<CourseId[]>(["computer", "office"]);
  const [bundleActive, setBundleActive] = useState(true);
  const [bundleFeedback, setBundleFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  // #17 Corporate request feedback
  const [corpAdminFeedback, setCorpAdminFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const refreshCloudAdminData = async () => {
    await auth.authStateReady().catch(() => {});
    const email = auth.currentUser?.email ?? "";
    if (!auth.currentUser || !isGoogleAdminEmail(email)) {
      setCloudAdminEmail("");
      return;
    }
    setCloudAdminEmail(email);
    try {
      const [orders, fbUsers, , fbReferrals] = await Promise.all([
        loadPaymentOrdersFromFirestore(true).catch(() => []),
        loadAllFirestoreUsersForAdmin().catch(() => []),
        syncPromoCodesFromFirestore().catch(() => []),
        loadAllReferralsForAdmin().catch(() => []),
        loadBroadcastAnnouncementsFromFirestore(true).catch(() => []),
        loadCourseBundlesFromFirestore(true).catch(() => []),
        loadGiftVouchersFromFirestore(true).catch(() => []),
        loadCorporateRequestsFromFirestore(true).catch(() => []),
      ]);
      if (orders.length > 0) {
        setPayments(loadPaymentRecords());
      }
      if (fbReferrals.length > 0) {
        setReferrals(loadLocalReferrals());
      }
      if (fbUsers.length > 0) {
        const mapped: Array<PortalAccount & { isFirestore?: boolean }> = fbUsers
          .filter((u) => u.role !== "instructor")
          .map((u) => ({
            id: u.uid,
            name: u.name,
            email: u.email,
            contact: u.contact,
            password: "",
            role: "student",
            courseId: u.courseId,
            purchasedCourseIds: u.purchasedCourseIds,
            avatarTheme: u.avatarTheme as AvatarPresetId | undefined,
            avatarUrl: u.avatarUrl,
            createdAt: u.createdAt,
            isFirestore: true,
          }));
        setRemoteStudents(mapped);
      }
    } catch {
      // Non-fatal fallback to local records
    }
  };

  const syncTelegramDecisions = async (showNotice = false) => {
    setTelegramSyncing(true);
    try {
      const res = await fetch("/api/telegram/sync", {
        method: "GET",
        headers: { "X-Requested-With": "fetch" },
        cache: "no-store",
      });
      if (!res.ok) return;
      const json = (await res.json()) as {
        configured?: boolean;
        decisions?: Record<
          string,
          { orderId: string; status: "confirmed" | "rejected"; note?: string }
        >;
      };
      const decisions = json.decisions ?? {};
      const currentPayments = loadPaymentRecords();
      let changedCount = 0;

      for (const order of currentPayments) {
        const decision = decisions[order.id];
        if (!decision || order.status === decision.status) continue;
        changedCount += 1;
        if (decision.status === "confirmed") {
          const updated = confirmPaymentRecord(order.id);
          setPayments(updated.payments);
          setAccounts(updated.accounts);
          setReferrals(loadLocalReferrals());
          if (auth.currentUser && isGoogleAdminEmail(auth.currentUser.email)) {
            if (updated.generatedGiftVoucher) {
              syncGiftVoucherCreateToFirestore(updated.generatedGiftVoucher).catch(
                () => {},
              );
            }
            confirmPaymentOrderInFirestore({
              ...order,
              note: decision.note || order.note,
            }).catch(() => {});
          }
        } else if (decision.status === "rejected") {
          const updated = rejectPaymentRecord(order.id, decision.note);
          setPayments(updated.payments);
          setAccounts(updated.accounts);
          if (auth.currentUser && isGoogleAdminEmail(auth.currentUser.email)) {
            rejectPaymentOrderInFirestore(order, decision.note).catch(() => {});
          }
        }
      }

      if (showNotice) {
        setPaymentFeedback({
          type: "success",
          text:
            changedCount > 0
              ? `Telegram botdan ${changedCount} ta buyurtma qarori sinxronlandi.`
              : json.configured
                ? "Telegram botda yangi tasdiqlaş/rad etiş qarorlari topilmadi."
                : "Telegram bot hali serverga ulanmagan.",
        });
      }
    } catch {
      if (showNotice) {
        setPaymentFeedback({
          type: "error",
          text: "Telegram bot qarorlarini olişda xatolik yuz berdi.",
        });
      }
    } finally {
      setTelegramSyncing(false);
    }
  };

  const activateTelegramBotWebhook = async () => {
    setWebhookActivating(true);
    try {
      const res = await fetch("/api/telegram/setup-webhook", {
        method: "POST",
        headers: { "X-Requested-With": "fetch" },
      });
      const data = (await res.json()) as {
        ok?: boolean;
        mode?: "webhook" | "polling";
        webhookUrl?: string;
        description?: string;
        error?: string;
      };
      if (res.ok && data.ok) {
        setPaymentFeedback({
          type: "success",
          text:
            data.mode === "polling"
              ? data.description ||
                "@level_course_bot jonli polling rejimida işga tuşdi! Endi /start bosilganda rasm, ma’lumot va inline tugmalar darhol çiqadi."
              : `@level_course_bot webhooki muvaffaqiyatli ulandi (${data.webhookUrl || "/api/telegram/webhook"}). Endi botda /start bosilganda rasm, ma’lumot va inline tugmalar çiqadi!`,
        });
      } else {
        setPaymentFeedback({
          type: "error",
          text:
            data.description ||
            data.error ||
            "Bot ulanmadi. Server Secrets / Environment Variables bölimida TELEGRAM_BOT_TOKEN kiritilganini tekşiring.",
        });
      }
    } catch {
      setPaymentFeedback({
        type: "error",
        text: "Telegram bot webhookini ulaşda tarmoq xatosi yuz berdi.",
      });
    } finally {
      setWebhookActivating(false);
    }
  };

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("level-academy-theme");
    if (savedTheme === "dark" || savedTheme === "light") {
      setTheme(savedTheme);
    }
    setLessons(loadPortalLessons());
    setAccounts(loadPortalAccounts());
    setEnrollments(loadEnrollments());
    setAttempts(loadQuizAttempts());
    setPayments(loadPaymentRecords());
    setPaymentSettings(loadPaymentSettings());
    setReferrals(loadLocalReferrals());
    refreshCloudAdminData().then(() => syncTelegramDecisions(false));

    const tgTimer = window.setInterval(() => {
      syncTelegramDecisions(false);
    }, 6000);

    const syncPayments = () => {
      setPayments(loadPaymentRecords());
      setPaymentSettings(loadPaymentSettings());
      setReferrals(loadLocalReferrals());
    };
    const syncReferralsOnly = () => setReferrals(loadLocalReferrals());
    window.addEventListener(PORTAL_PAYMENTS_EVENT, syncPayments);
    window.addEventListener(PORTAL_REFERRALS_EVENT, syncReferralsOnly);
    window.addEventListener("storage", syncPayments);
    return () => {
      window.clearInterval(tgTimer);
      window.removeEventListener(PORTAL_PAYMENTS_EVENT, syncPayments);
      window.removeEventListener(PORTAL_REFERRALS_EVENT, syncReferralsOnly);
      window.removeEventListener("storage", syncPayments);
    };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    window.localStorage.setItem("level-academy-theme", theme);
  }, [theme]);

  useEffect(() => {
    const map: Record<string, string> = {};
    courses.forEach((c) => {
      map[c.id] = c.oneTimePrice;
    });
    setPriceEdits(map);
    if (!manualCourseId && courses.length > 0) {
      setManualCourseId(courses[0].id);
      setManualAmount(courses[0].oneTimePrice);
    }
  }, [courses, manualCourseId]);

  useEffect(() => {
    if (!manualStudentId && accounts.length > 0) {
      setManualStudentId(accounts[0].id);
    }
  }, [accounts, manualStudentId]);

  const toggleTheme = () =>
    setTheme((current) => (current === "light" ? "dark" : "light"));

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setFirebaseAdminEmail(
        fbUser?.email && isGoogleAdminEmail(fbUser.email) ? fbUser.email : null,
      );
      setFirebaseAuthReady(true);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    let active = true;
    async function checkAdminSession() {
      try {
        const [sessionRes, statusRes] = await Promise.all([
          fetch("/api/auth/admin?session=1", {
            credentials: "same-origin",
            cache: "no-store",
            headers: buildAdminAuthHeaders(),
          }),
          fetch("/api/auth/admin", {
            credentials: "same-origin",
            cache: "no-store",
            headers: buildAdminAuthHeaders(),
          }),
        ]);
        const data = (await sessionRes.json().catch(() => ({}))) as {
          authenticated?: boolean;
          login?: string;
          role?: string;
        };
        const statusData = (await statusRes.json().catch(() => ({}))) as {
          configured?: boolean;
          claimed?: boolean;
        };
        if (active) {
          setAdminAuthStatus({
            configured: Boolean(statusData.configured),
            claimed: Boolean(statusData.claimed),
          });
          const valid = Boolean(
            sessionRes.ok && data.authenticated && data.role === "admin",
          );
          setAdminSessionValid(valid);
          if (valid && typeof data.login === "string" && data.login.trim()) {
            setAdminSessionLogin(data.login.trim());
          }
          setAdminSessionReady(true);
        }
      } catch {
        if (active) {
          setAdminSessionValid(false);
          setAdminSessionReady(true);
        }
      }
    }
    checkAdminSession();
    return () => {
      active = false;
    };
  }, []);

  const handleInlineAdminSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    setInlineAuthError("");
    const isInitialClaim =
      !adminAuthStatus.configured && !adminAuthStatus.claimed;
    if (inlineLogin.trim().length < 3) {
      setInlineAuthError("Admin login kamida 3 ta belgidan iborat bölsin.");
      return;
    }
    if (inlinePassword.length < (isInitialClaim ? 6 : 4)) {
      setInlineAuthError(
        isInitialClaim
          ? "Birinçi sozlaşda admin paroli kamida 6 ta belgidan iborat bölişi kerak."
          : "Admin parolni töliq kiriting.",
      );
      return;
    }
    setInlineAuthLoading(true);
    try {
      const action = isInitialClaim ? "claim" : "verify";
      const response = await fetch("/api/auth/admin", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          login: inlineLogin.trim(),
          password: inlinePassword,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        role?: "admin" | "instructor";
        displayLogin?: string;
        token?: string;
        error?: string;
        notConfigured?: boolean;
      };
      if (!response.ok || !data.ok || data.role !== "admin") {
        if (response.status === 409 && isInitialClaim) {
          setAdminAuthStatus((prev) => ({ ...prev, claimed: true }));
        }
        if (data.notConfigured) {
          setAdminAuthStatus({ configured: false, claimed: false });
        }
        setInlineAuthError(data.error || "Admin login yoki parol notöğri.");
        return;
      }
      const displayName = data.displayLogin ?? inlineLogin.trim();
      setMemoryAdminToken(data.token ?? null);
      setAdminSessionLogin(displayName);
      savePortalUser({
        name: displayName,
        contact: displayName,
        role: "instructor",
        avatarTheme: "cobalt",
      });
      setAdminSessionValid(true);
      setAdminSessionReady(true);
      setAdminAuthStatus((prev) => ({ ...prev, claimed: true }));
      setInlinePassword("");
    } catch {
      setInlineAuthError("Serverga ulanib bölmadi. Qaytadan urinib köring.");
    } finally {
      setInlineAuthLoading(false);
    }
  };

  const handleInlineGoogleAdminSignIn = async () => {
    setInlineAuthError("");
    setInlineAuthLoading(true);
    try {
      const fbUser = await signInWithGooglePopup();
      if (!isGoogleAdminEmail(fbUser.email)) {
        setInlineAuthError(
          `Bu Google hisob (${fbUser.email ?? ""}) Admin röyxatida yöq.`,
        );
        return;
      }
      const portalUser = await upsertFirebaseUserProfile(fbUser);
      savePortalUser({
        ...portalUser,
        role: "instructor",
      });
      setFirebaseAdminEmail(fbUser.email ?? null);
      await syncPublicCatalogFromFirestore().catch(() => {});
      await refreshCloudAdminData();
    } catch (err) {
      const code =
        err && typeof err === "object" && "code" in err
          ? String((err as { code?: string }).code ?? "")
          : "";
      if (code.includes("unauthorized-domain")) {
        setInlineAuthError(
          "Vercel domeni Firebase Authorized domains bölimiga qöşilmagan. Firebase Console → Authentication → Settings → Authorized domains bölimiga sayt domenini qöşing.",
        );
      } else {
        setInlineAuthError("Google orqali Admin kirişi amalga oşmadi.");
      }
    } finally {
      setInlineAuthLoading(false);
    }
  };

  const loadTeachers = useCallback(async () => {
    setTeachersLoading(true);
    try {
      const response = await fetch("/api/admin/teachers", {
        credentials: "same-origin",
        cache: "no-store",
        headers: buildAdminAuthHeaders({ "X-Requested-With": "fetch" }),
      });
      const data = (await response.json()) as {
        teachers?: Array<{
          id: string;
          login: string;
          displayName: string;
          active: boolean;
          createdAt?: string | null;
        }>;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error || "Ustozlar röyxatini olib bölmadi.");
      }
      setTeachers(data.teachers ?? []);
    } catch (error) {
      setTeacherFeedback({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Ustozlar röyxatini olib bölmadi.",
      });
    } finally {
      setTeachersLoading(false);
    }
  }, []);

  useEffect(() => {
    if (adminSessionValid) loadTeachers();
  }, [adminSessionValid, loadTeachers]);

  const createTeacher = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTeacherFeedback(null);
    try {
      const response = await fetch("/api/admin/teachers", {
        method: "POST",
        credentials: "same-origin",
        headers: buildAdminAuthHeaders({
          "Content-Type": "application/json",
          "X-Requested-With": "fetch",
        }),
        body: JSON.stringify({
          displayName: teacherName,
          login: teacherLogin,
          password: teacherPassword,
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(data.error || "Ustoz hisobini yaratib bölmadi.");
      }
      setTeacherName("");
      setTeacherLogin("");
      setTeacherPassword("");
      setTeacherFeedback({
        type: "success",
        text: "Ustoz hisobi yaratildi. Login va vaqtinçalik parolni xavfsiz yetkazing.",
      });
      await loadTeachers();
    } catch (error) {
      setTeacherFeedback({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Ustoz hisobini yaratib bölmadi.",
      });
    }
  };

  const toggleTeacher = async (login: string, active: boolean) => {
    try {
      const response = await fetch("/api/admin/teachers", {
        method: "PATCH",
        credentials: "same-origin",
        headers: buildAdminAuthHeaders({
          "Content-Type": "application/json",
          "X-Requested-With": "fetch",
        }),
        body: JSON.stringify({ login, active }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(data.error || "Ustoz holatini özgartirib bölmadi.");
      }
      await loadTeachers();
    } catch (error) {
      setTeacherFeedback({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Ustoz holatini özgartirib bölmadi.",
      });
    }
  };

  const readyLessonsCount = useMemo(
    () => lessons.filter((l) => l.status === "ready").length,
    [lessons],
  );

  const mergedAccounts = useMemo<
    Array<PortalAccount & { isFirestore?: boolean }>
  >(() => {
    const byKey = new Map<string, PortalAccount & { isFirestore?: boolean }>();
    accounts.forEach((acc) => {
      byKey.set(acc.id, { ...acc, isFirestore: false });
    });
    remoteStudents.forEach((remote) => {
      const byId = byKey.get(remote.id);
      if (byId) {
        byKey.set(remote.id, {
          ...byId,
          purchasedCourseIds: expandCourseIdsWithBundles([
            ...(byId.purchasedCourseIds ?? []),
            ...(remote.purchasedCourseIds ?? []),
          ]),
          isFirestore: true,
        });
      } else {
        byKey.set(remote.id, {
          ...remote,
          purchasedCourseIds: expandCourseIdsWithBundles(
            remote.purchasedCourseIds,
          ),
        });
      }
    });
    return Array.from(byKey.values());
  }, [accounts, remoteStudents]);

  const totalUnlockedSeats = useMemo(
    () =>
      mergedAccounts.reduce(
        (acc, st) =>
          acc + expandCourseIdsWithBundles(st.purchasedCourseIds).length,
        0,
      ),
    [mergedAccounts],
  );

  const confirmedPaymentsTotal = useMemo(
    () =>
      payments
        .filter((p) => p.status === "confirmed")
        .reduce((sum, p) => sum + p.amountValue, 0),
    [payments],
  );

  const revenueAnalytics = useMemo(() => {
    const confirmed = payments.filter((p) => p.status === "confirmed");
    const bucketMap = new Map<
      string,
      { key: string; label: string; total: number; count: number }
    >();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const orderedKeys: string[] = [];
    for (let offset = analyticsRange - 1; offset >= 0; offset -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - offset);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      const key = `${yyyy}-${mm}-${dd}`;
      orderedKeys.push(key);
      bucketMap.set(key, {
        key,
        label: `${dd}.${mm}`,
        total: 0,
        count: 0,
      });
    }

    confirmed.forEach((p) => {
      if (!p.createdAt) return;
      const d = new Date(p.createdAt);
      if (Number.isNaN(d.getTime())) return;
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      const key = `${yyyy}-${mm}-${dd}`;
      const bucket = bucketMap.get(key);
      if (bucket) {
        bucket.total += p.amountValue || 0;
        bucket.count += 1;
      }
    });

    const series = orderedKeys.map((k) => bucketMap.get(k)!);
    const maxTotal = series.reduce((m, item) => Math.max(m, item.total), 0);
    const periodTotal = series.reduce((sum, item) => sum + item.total, 0);
    const periodOrders = series.reduce((sum, item) => sum + item.count, 0);
    const pendingCount = payments.filter((p) => p.status === "pending").length;

    return { series, maxTotal, periodTotal, periodOrders, pendingCount };
  }, [payments, analyticsRange]);

  const courseBreakdown = useMemo(() => {
    const confirmed = payments.filter((p) => p.status === "confirmed");
    const rows = courses.map((course) => {
      const coursePayments = confirmed.filter((p) => p.courseId === course.id);
      const revenue = coursePayments.reduce((sum, p) => sum + p.amountValue, 0);
      const studentsCount = mergedAccounts.filter((acc) =>
        expandCourseIdsWithBundles(acc.purchasedCourseIds).includes(course.id),
      ).length;
      return {
        course,
        ordersCount: coursePayments.length,
        revenue,
        studentsCount,
      };
    });
    const maxRevenue = rows.reduce((m, r) => Math.max(m, r.revenue), 0);
    const maxStudents = rows.reduce((m, r) => Math.max(m, r.studentsCount), 0);
    const sorted = [...rows].sort(
      (a, b) => b.revenue - a.revenue || b.studentsCount - a.studentsCount,
    );
    return { rows: sorted, maxRevenue, maxStudents };
  }, [courses, payments, mergedAccounts]);

  const promoReferralAnalytics = useMemo(() => {
    const confirmed = payments.filter((p) => p.status === "confirmed");
    const promoOrders = confirmed.filter((p) => Boolean(p.promoCode));
    const promoSavings = promoOrders.reduce((sum, p) => {
      if (p.originalAmountText) {
        const orig = parsePriceValue(p.originalAmountText);
        if (orig > p.amountValue) return sum + (orig - p.amountValue);
      }
      if (p.discountPercent && p.discountPercent > 0 && p.discountPercent < 100) {
        const estimatedOriginal = Math.round(
          p.amountValue / (1 - p.discountPercent / 100),
        );
        return sum + Math.max(0, estimatedOriginal - p.amountValue);
      }
      return sum;
    }, 0);

    const referralOrders = confirmed.filter((p) => Boolean(p.referralCode));
    const totalReferralBonuses = referrals.reduce(
      (sum, r) => sum + (r.bonusBalanceSom || 0),
      0,
    );
    const totalReferralUses = referrals.reduce(
      (sum, r) => sum + (r.usageCount || 0),
      0,
    );
    const topReferrers = [...referrals]
      .filter((r) => r.usageCount > 0 || r.bonusBalanceSom > 0)
      .sort(
        (a, b) =>
          b.bonusBalanceSom - a.bonusBalanceSom || b.usageCount - a.usageCount,
      )
      .slice(0, 5);

    const winterGameOrders = promoOrders.filter((p) =>
      /^NY\d+-/i.test(p.promoCode || ""),
    );
    const winterGameRevenue = winterGameOrders.reduce(
      (sum, p) => sum + (p.amountValue || 0),
      0,
    );

    return {
      activePromoCount: promoCodes.filter((p) => p.active).length,
      promoOrdersCount: promoOrders.length,
      promoSavings,
      winterGameOrdersCount: winterGameOrders.length,
      winterGameRevenue,
      referralOrdersCount: referralOrders.length,
      totalReferralBonuses,
      totalReferralUses,
      topReferrers,
    };
  }, [payments, promoCodes, referrals]);

  const quizAnalytics = useMemo(() => {
    const map = new Map<
      string,
      { total: number; passed: number; sumPercent: number }
    >();
    attempts.forEach((att) => {
      if (!att.total) return;
      const pct = Math.round((att.score / att.total) * 100);
      const curr = map.get(att.courseId) ?? {
        total: 0,
        passed: 0,
        sumPercent: 0,
      };
      curr.total += 1;
      if (pct >= 60) curr.passed += 1;
      curr.sumPercent += pct;
      map.set(att.courseId, curr);
    });

    const rows = Array.from(map.entries())
      .map(([courseId, stats]) => {
        const course = courses.find((c) => c.id === courseId);
        return {
          courseId,
          title: course?.title ?? courseId,
          attemptsCount: stats.total,
          avgPercent: Math.round(stats.sumPercent / stats.total),
          passRate: Math.round((stats.passed / stats.total) * 100),
        };
      })
      .sort((a, b) => b.attemptsCount - a.attemptsCount);

    const totalAttempts = attempts.length;
    const totalPassed = attempts.filter(
      (a) => a.total > 0 && Math.round((a.score / a.total) * 100) >= 60,
    ).length;
    const overallPassRate =
      totalAttempts > 0 ? Math.round((totalPassed / totalAttempts) * 100) : 0;
    const overallAvgScore =
      totalAttempts > 0
        ? Math.round(
            attempts.reduce(
              (sum, a) => sum + (a.total > 0 ? (a.score / a.total) * 100 : 0),
              0,
            ) / totalAttempts,
          )
        : 0;

    return { rows, totalAttempts, overallPassRate, overallAvgScore };
  }, [attempts, courses]);

  const filteredCourses = useMemo(() => {
    const q = courseSearch.trim().toLowerCase();
    if (!q) return courses;
    return courses.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.oneTimePrice.toLowerCase().includes(q),
    );
  }, [courses, courseSearch]);

  const filteredAccounts = useMemo(() => {
    const q = accountSearch.trim().toLowerCase();
    return mergedAccounts.filter((acc) => {
      const matchesQuery =
        !q ||
        acc.name.toLowerCase().includes(q) ||
        acc.email.toLowerCase().includes(q) ||
        acc.contact.toLowerCase().includes(q);
      if (!matchesQuery) return false;
      const unlockedCount = expandCourseIdsWithBundles(
        acc.purchasedCourseIds,
      ).length;
      if (accountFilter === "unlocked") return unlockedCount > 0;
      if (accountFilter === "locked") return unlockedCount === 0;
      return true;
    });
  }, [mergedAccounts, accountSearch, accountFilter]);

  const paymentFilteredAccounts = useMemo(() => {
    const q = paymentStudentSearch.trim().toLowerCase();
    if (!q) return mergedAccounts;
    return mergedAccounts.filter(
      (acc) =>
        acc.name.toLowerCase().includes(q) ||
        acc.email.toLowerCase().includes(q) ||
        acc.contact.toLowerCase().includes(q),
    );
  }, [mergedAccounts, paymentStudentSearch]);

  const handleSaveCourseDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseDraft) return;

    const cleanTitle = courseDraft.title.trim();
    const cleanPrice = courseDraft.oneTimePrice.trim();
    const cleanDesc = courseDraft.description.trim();

    if (cleanTitle.length < 2) {
      setCourseFeedback({
        type: "error",
        text: "Kurs nomini kamida 2 ta harf bilan kiriting.",
      });
      return;
    }
    if (cleanPrice.length < 2) {
      setCourseFeedback({
        type: "error",
        text: "Kurs narxini kiriting (masalan: 299 000 söm).",
      });
      return;
    }
    if (cleanDesc.length < 8) {
      setCourseFeedback({
        type: "error",
        text: "Qisqa tavsif kamida 8 ta belgidan iborat bölişi kerak.",
      });
      return;
    }

    const parsedOutcomes = courseDraft.outcomesText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    const outcomes =
      parsedOutcomes.length > 0
        ? parsedOutcomes
        : ["Amaliy videodarslar", "Har mavzuda 20 talik test", "Umrbod kiriş"];

    const existingCourse = courseDraft.id
      ? courses.find((c) => c.id === courseDraft.id)
      : undefined;

    const slugId =
      courseDraft.id ?? createCourseSlug(cleanTitle, courses);

    const parsedModuleTitles = courseDraft.modulesText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    const modules =
      parsedModuleTitles.length > 0
        ? parsedModuleTitles.map((mTitle, idx) => {
            const oldMod = existingCourse?.modules[idx];
            return {
              id: oldMod?.id ?? `${slugId}-${idx + 1}`,
              title: mTitle,
              summary:
                oldMod?.summary ??
                `${cleanTitle} kursi böyiça ${idx + 1}-amaliy modul va testlar.`,
              duration: oldMod?.duration ?? "45 daqiqa",
            };
          })
        : existingCourse?.modules ?? [
            {
              id: `${slugId}-1`,
              title: "01. Kiriş va asosiy tuşunçalar",
              summary: `${cleanTitle} kursi böyiça birinçi videodars.`,
              duration: "40 daqiqa",
            },
          ];

    let trialVideoSourceType: "indexeddb" | "url" | null =
      existingCourse?.trialVideoSourceType ?? null;
    let trialVideoRef = existingCourse?.trialVideoRef ?? "";
    let trialVideoFileName = existingCourse?.trialVideoFileName;

    if (courseDraft.trialVideoCleared) {
      if (trialVideoSourceType === "indexeddb" && trialVideoRef) {
        await deleteVideoBlob(trialVideoRef);
      }
      trialVideoSourceType = null;
      trialVideoRef = "";
      trialVideoFileName = undefined;
    } else if (courseDraft.trialVideoMode === "file") {
      if (courseDraft.trialVideoFile) {
        const storageKey = `trial-${slugId}`;
        await saveVideoBlob(storageKey, courseDraft.trialVideoFile);
        trialVideoSourceType = "indexeddb";
        trialVideoRef = storageKey;
        trialVideoFileName = courseDraft.trialVideoFile.name;
      }
    } else if (courseDraft.trialVideoUrl.trim()) {
      trialVideoSourceType = "url";
      trialVideoRef = courseDraft.trialVideoUrl.trim();
      trialVideoFileName = undefined;
    }

    const builtCourse: CourseInfo = {
      id: slugId,
      number: existingCourse?.number ?? String(courses.length + 1).padStart(2, "0"),
      title: cleanTitle,
      tag: courseDraft.tag.trim() || (courseDraft.comingSoon ? "YANGI KURS" : "KURS"),
      description: cleanDesc,
      fullDescription:
        courseDraft.fullDescription.trim() || cleanDesc,
      image: courseDraft.image.trim() || COURSE_PRESET_IMAGES[0].url,
      iconKey: courseDraft.iconKey || "book",
      duration: courseDraft.duration.trim() || "8 hafta · 24 ta dars",
      level: courseDraft.level.trim() || "Boşlanğiç",
      format: courseDraft.format.trim() || "Videodars + Testlar",
      oneTimePrice: cleanPrice,
      comingSoon: courseDraft.comingSoon,
      trialVideoTitle: courseDraft.trialVideoTitle.trim() || undefined,
      trialVideoDescription:
        courseDraft.trialVideoDescription.trim() || undefined,
      trialVideoSourceType,
      trialVideoRef: trialVideoRef || undefined,
      trialVideoFileName,
      outcomes,
      modules,
    };

    const nextCourses = existingCourse
      ? courses.map((c) => (c.id === existingCourse.id ? builtCourse : c))
      : [...courses, builtCourse];

    saveCourses(nextCourses);
    setLessons(loadPortalLessons());
    const cloudConnected = Boolean(
      auth.currentUser && isGoogleAdminEmail(auth.currentUser.email),
    );
    if (cloudConnected) {
      syncCourseToFirestore(builtCourse).catch(() => {});
    }
    setCourseDraft(null);
    setCourseFeedback({
      type: "success",
      text: `${
        existingCourse
          ? `“${builtCourse.title}” kursi yangilandi va asosiy sahifada darhol aks etdi.`
          : `“${builtCourse.title}” yangi kursi qöşildi va asosiy sahifaga çiqarildi.`
      }${cloudConnected ? " (Markaziy bazaga saqlandi)" : " (Barça qurilmalarda saqlanişi uçun Google Admin hisobini ulang)"}`,
    });
  };

  const handleDeleteCourse = (courseId: CourseId) => {
    if (courses.length <= 1) {
      setCourseFeedback({
        type: "error",
        text: "Saytda kamida 1 ta kurs qolişi kerak.",
      });
      setPendingDeleteCourseId(null);
      return;
    }
    const target = courses.find((c) => c.id === courseId);
    const remaining = courses.filter((c) => c.id !== courseId);
    saveCourses(remaining);
    if (auth.currentUser && isGoogleAdminEmail(auth.currentUser.email)) {
      deleteCourseFromFirestore(courseId).catch(() => {});
    }
    setPendingDeleteCourseId(null);
    setCourseFeedback({
      type: "success",
      text: `“${target?.title ?? "Kurs"}” röyxatdan olib taşlandi.`,
    });
  };

  const handleCourseImageUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !courseDraft) return;
    try {
      const dataUrl = await compressCourseImageFile(file);
      setCourseDraft({ ...courseDraft, image: dataUrl });
    } catch (err) {
      setCourseFeedback({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Rasmni yuklaşda xatolik yuz berdi.",
      });
    }
  };

  const handleQuickSavePrice = (course: CourseInfo) => {
    const nextPrice = (priceEdits[course.id] ?? course.oneTimePrice).trim();
    if (!nextPrice) return;
    const updated = { ...course, oneTimePrice: nextPrice };
    const nextCourses = courses.map((c) =>
      c.id === course.id ? updated : c,
    );
    saveCourses(nextCourses);
    const cloudConnected = Boolean(
      auth.currentUser && isGoogleAdminEmail(auth.currentUser.email),
    );
    if (cloudConnected) {
      syncCourseToFirestore(updated).catch(() => {});
    }
    setPaymentFeedback({
      type: "success",
      text: `“${course.title}” narxi ${nextPrice} ga yangilandi.${
        cloudConnected
          ? " Markaziy bazaga saqlandi."
          : " Eslatma: barça qurilmalarda saqlanişi uçun yuqorida Google Admin hisobini ulang."
      }`,
    });
  };

  const handleToggleComingSoon = (course: CourseInfo) => {
    const updated = {
      ...course,
      comingSoon: !course.comingSoon,
      tag: !course.comingSoon ? "YANGI KURS" : "KURS",
    };
    const nextCourses = courses.map((c) =>
      c.id === course.id ? updated : c,
    );
    saveCourses(nextCourses);
    if (auth.currentUser && isGoogleAdminEmail(auth.currentUser.email)) {
      syncCourseToFirestore(updated).catch(() => {});
    }
  };

  const handleConnectGoogleAdmin = async () => {
    setCloudSyncing(true);
    setCloudFeedback(null);
    try {
      const fbUser = await signInWithGooglePopup();
      if (!isGoogleAdminEmail(fbUser.email)) {
        setCloudFeedback({
          type: "error",
          text: `Markaziy bazani boşqariş uçun faqat Admin Google hisobi (${fbUser.email} emas) bilan ulaniş mumkin.`,
        });
        setCloudSyncing(false);
        return;
      }
      await upsertFirebaseUserProfile(fbUser);
      // CRITICAL: Pull existing cloud catalog FIRST so we never overwrite saved cloud prices/courses on a fresh device
      const catalogInfo = await syncPublicCatalogFromFirestore();
      await loadCourseBundlesFromFirestore(true).catch(() => {});
      let summaryText = "";
      if (catalogInfo.remoteCoursesCount === 0) {
        const seeded = await syncAllCatalogToFirestore();
        summaryText = `Baza birinçi marta töldirildi: ${seeded.coursesCount} ta kurs va ${seeded.lessonsCount} ta dars saqlandi.`;
      } else {
        summaryText = `Markaziy bazadan ${catalogInfo.remoteCoursesCount} ta kurs, narxlar, hisoblar va buyurtmalar muvaffaqiyatli yuklandi.`;
      }
      await refreshCloudAdminData();
      setLessons(loadPortalLessons());
      setPaymentSettings(loadPaymentSettings());
      setCloudFeedback({
        type: "success",
        text: `Google Admin (${fbUser.email}) ulandi! ${summaryText}`,
      });
    } catch {
      setCloudFeedback({
        type: "error",
        text: "Google Admin hisobini ulaşda xatolik yuz berdi.",
      });
    } finally {
      setCloudSyncing(false);
    }
  };

  const handleManualCloudSync = async () => {
    setCloudSyncing(true);
    setCloudFeedback(null);
    try {
      const summary = await syncAllCatalogToFirestore();
      await refreshCloudAdminData();
      setCloudFeedback({
        type: "success",
        text: `Markaziy baza yangilandi: ${summary.coursesCount} ta kurs, ${summary.lessonsCount} ta dars va buyurtmalar sinxronlaşdi.`,
      });
    } catch (err) {
      setCloudFeedback({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Markaziy bazaga sinxronlaşda xatolik yuz berdi.",
      });
    } finally {
      setCloudSyncing(false);
    }
  };

  const handleToggleStudentAccess = (
    acc: PortalAccount & { isFirestore?: boolean },
    course: CourseInfo,
    currentlyUnlocked: boolean,
  ) => {
    if (accounts.some((a) => a.id === acc.id)) {
      const nextAccounts = setStudentLifetimeCourseAccess(
        acc.id,
        course.id,
        !currentlyUnlocked,
      );
      setAccounts(nextAccounts);
    }

    setRemoteStudents((prev) =>
      prev.map((st) => {
        if (st.id !== acc.id) return st;
        const curr = new Set(st.purchasedCourseIds ?? []);
        if (currentlyUnlocked) {
          curr.delete(course.id);
        } else {
          curr.add(course.id);
          (COURSE_BUNDLES[course.id] ?? []).forEach((b) => curr.add(b));
        }
        return { ...st, purchasedCourseIds: Array.from(curr) };
      }),
    );

    if (auth.currentUser && isGoogleAdminEmail(auth.currentUser.email)) {
      grantCourseAccessInFirestore(acc.id, course.id, !currentlyUnlocked).catch(
        () => {},
      );
    }

    if (!currentlyUnlocked) {
      const nextPayments = addPaymentRecord({
        ownerUid: acc.isFirestore ? acc.id : undefined,
        studentId: acc.id,
        studentName: acc.name,
        studentContact: acc.contact || acc.email,
        courseId: course.id,
        courseTitle: course.title,
        amountText: course.oneTimePrice,
        amountValue: parsePriceValue(course.oneTimePrice),
        method: "admin",
        status: "confirmed",
        note: "Admin paneli orqali 1 martalik umrbod kiriş faollaştirildi",
      });
      setPayments(nextPayments);
      if (
        nextPayments[0] &&
        auth.currentUser &&
        isGoogleAdminEmail(auth.currentUser.email)
      ) {
        createAdminConfirmedPaymentOrderInFirestore(nextPayments[0]).catch(
          () => {},
        );
      }
    }
  };

  const handleManualPaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const student = mergedAccounts.find((a) => a.id === manualStudentId);
    const course = courses.find((c) => c.id === manualCourseId);
    if (!student || !course) {
      setPaymentFeedback({
        type: "error",
        text: "Öquvçi va kursni tanlang.",
      });
      return;
    }

    const amountStr = manualAmount.trim() || course.oneTimePrice;
    const nextPayments = addPaymentRecord({
      ownerUid: student.isFirestore ? student.id : undefined,
      studentId: student.id,
      studentName: student.name,
      studentContact: student.contact || student.email,
      courseId: course.id,
      courseTitle: course.title,
      amountText: amountStr,
      amountValue: parsePriceValue(amountStr),
      method: manualMethod,
      status: "confirmed",
      note: manualNote.trim() || "1 martalik umrbod tölov tasdiqlandi",
    });
    setPayments(nextPayments);

    if (accounts.some((a) => a.id === student.id)) {
      const nextAccounts = setStudentLifetimeCourseAccess(
        student.id,
        course.id,
        true,
      );
      setAccounts(nextAccounts);
    }
    const cloudConnected = Boolean(
      auth.currentUser && isGoogleAdminEmail(auth.currentUser.email),
    );
    if (cloudConnected) {
      grantCourseAccessInFirestore(student.id, course.id, true).catch(() => {});
      if (nextPayments[0]) {
        createAdminConfirmedPaymentOrderInFirestore(nextPayments[0]).catch(
          () => {},
        );
      }
    }
    setManualNote("");
    setPaymentFeedback({
      type: "success",
      text: `${student.name} uçun “${course.title}” tölovi qayd etildi va umrbod kiriş oçildi.${
        course.id === "computer" ? " (Office dasturlari kursi ham bepul qöşildi)" : ""
      }${cloudConnected ? " Markaziy bazaga saqlandi." : ""}`,
    });
  };

  const handleSavePromoCode = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = normalizePromoCode(promoCodeInput);
    const pct = Number(promoDiscountInput);
    if (cleanCode.length < 2) {
      setPromoFeedback({
        type: "error",
        text: "Promokod kamida 2 ta harf yoki raqamdan iborat bölişi kerak.",
      });
      return;
    }
    if (!Number.isFinite(pct) || pct < 3 || pct > 95) {
      setPromoFeedback({
        type: "error",
        text: "Çegirma foizi 3% dan 95% gaça bölişi kerak.",
      });
      return;
    }

    const saved = upsertLocalPromoCode({
      code: cleanCode,
      discountPercent: pct,
      courseId: promoCourseId,
      description: promoDescription,
      active: true,
      expiresAt: promoExpiresAt || undefined,
    });

    if (auth.currentUser && isGoogleAdminEmail(auth.currentUser.email)) {
      savePromoCodeToFirestore(saved).catch(() => {});
    }

    setPromoCodeInput("");
    setPromoDescription("");
    setPromoExpiresAt("");
    setPromoFeedback({
      type: "success",
      text: `${saved.code} (-${saved.discountPercent}%) promokodi yaratildi va faollaştirildi.`,
    });
  };

  const handleTogglePromoActive = (promo: PromoCodeRecord) => {
    const updated = upsertLocalPromoCode({
      ...promo,
      active: !promo.active,
    });
    if (auth.currentUser && isGoogleAdminEmail(auth.currentUser.email)) {
      savePromoCodeToFirestore(updated).catch(() => {});
    }
  };

  const handleDeletePromo = (promoId: string) => {
    deleteLocalPromoCode(promoId);
    if (auth.currentUser && isGoogleAdminEmail(auth.currentUser.email)) {
      deletePromoCodeFromFirestore(promoId).catch(() => {});
    }
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      courses,
      bundles,
      lessonsCount: lessons.length,
      accounts,
      enrollments,
      payments,
      promoCodes,
      giftVouchers,
      announcements,
      corporateRequests,
      paymentSettings,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `level-academy-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPaymentsCsv = () => {
    const headers = [
      "Buyurtma ID",
      "Sana",
      "Öquvçi",
      "Aloqa",
      "Kurs / Paket",
      "Summa (söm)",
      "Usul",
      "Holati",
      "Turi",
      "Promokod / Referal",
      "Sovğa kodi",
      "Izoh",
    ];
    const rows = payments.map((p) => [
      p.id,
      formatDateShort(p.createdAt),
      p.studentName,
      p.studentContact,
      p.courseTitle,
      p.amountValue || parsePriceValue(p.amountText),
      p.method.toUpperCase(),
      p.status,
      p.isGift ? "Sovğa" : p.bundleCourseIds?.length ? "Paket" : "Kurs",
      p.promoCode || p.referralCode || "",
      p.generatedGiftCode || "",
      p.note || "",
    ]);
    downloadCsvFile(
      `level-payments-${new Date().toISOString().slice(0, 10)}.csv`,
      headers,
      rows,
    );
  };

  const handleExportStudentsCsv = () => {
    const headers = [
      "ID",
      "Ism familiya",
      "Email",
      "Telefon / Telegram",
      "Tanlangan kurs",
      "Oçilgan kurslar",
      "Röyxatdan ötgan sana",
    ];
    const rows = mergedAccounts.map((acc) => {
      const unlocked = expandCourseIdsWithBundles(acc.purchasedCourseIds);
      return [
        acc.id,
        acc.name,
        acc.email,
        acc.contact,
        courses.find((c) => c.id === acc.courseId)?.title ?? acc.courseId ?? "",
        unlocked
          .map((cid) => courses.find((c) => c.id === cid)?.title ?? cid)
          .join("; "),
        formatDateShort(acc.createdAt),
      ];
    });
    downloadCsvFile(
      `level-students-${new Date().toISOString().slice(0, 10)}.csv`,
      headers,
      rows,
    );
  };

  const handleExportReferralsCsv = () => {
    const headers = [
      "Referal kodi",
      "Egasi",
      "UID",
      "Foydalanişlar soni",
      "Bonus balans (söm)",
      "Çegirma (%)",
    ];
    const rows = referrals.map((r) => [
      r.code,
      r.ownerName,
      r.ownerUid,
      r.usageCount,
      r.bonusBalanceSom,
      r.discountPercent,
    ]);
    downloadCsvFile(
      `level-referrals-${new Date().toISOString().slice(0, 10)}.csv`,
      headers,
      rows,
    );
  };

  const handleExportPromoCodesCsv = () => {
    const headers = [
      "Promokod",
      "Çegirma (%)",
      "Kurs qamrovi",
      "Manba",
      "Holati",
      "Bir martalik",
      "Amal qiliş muddati",
      "Işlatilgan sana",
      "Tavsif",
    ];
    const rows = promoCodes.map((p) => [
      p.code,
      p.discountPercent,
      p.courseId === "all" ? "Barça kurslar" : p.courseId,
      p.source === "winter_game" ? "Yangi Yil 3D öyini" : "Admin",
      p.usedAt ? "Işlatilgan" : p.active ? "Faol" : "Faol emas",
      p.singleUse ? "Ha" : "Yöq",
      p.expiresAt || "Muddatsiz",
      p.usedAt ? formatDateShort(p.usedAt) : "",
      p.description || "",
    ]);
    downloadCsvFile(
      `level-promocodes-${new Date().toISOString().slice(0, 10)}.csv`,
      headers,
      rows,
    );
  };

  const handleExportGiftAndCorporateCsv = () => {
    const headers = [
      "Turi",
      "Kod / ID",
      "Taşkilot / Qabul qiluvçi",
      "Kurs",
      "Örinlar / Holat",
      "Summa / Egasi",
      "Yaratilgan sana",
    ];
    const voucherRows = giftVouchers.map((v) => [
      "Sovğa Vauçer",
      v.code,
      v.recipientName || "Belgilanmagan",
      v.courseTitle,
      v.status === "redeemed" ? "Faollaştirilgan" : "Faol",
      v.redeemedByName || v.buyerName || "Admin",
      formatDateShort(v.createdAt),
    ]);
    const corpRows = corporateRequests.map((r) => [
      "Korporativ Sörov",
      r.id,
      `${r.organizationName} (${r.contactName} · ${r.contactPhone})`,
      r.courseTitle,
      `${r.seatsCount} ta (-${r.discountPercent}%) · ${r.status}`,
      formatSom(r.estimatedTotalSom),
      formatDateShort(r.createdAt),
    ]);
    downloadCsvFile(
      `level-vouchers-corporate-${new Date().toISOString().slice(0, 10)}.csv`,
      headers,
      [...voucherRows, ...corpRows],
    );
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setAnnFeedback(null);
    if (annTitle.trim().length < 3 || annMessage.trim().length < 5) {
      setAnnFeedback({
        type: "error",
        text: "E’lon sarlavhasi va matnini töliq kiriting.",
      });
      return;
    }
    const saved = upsertLocalAnnouncement({
      title: annTitle,
      message: annMessage,
      audience: annAudience,
      href: annHref.trim() || "/",
      active: true,
      createdByName: user?.name || "Admin",
    });
    applyAnnouncementsToLocalNotifications([saved], user);
    if (auth.currentUser && isGoogleAdminEmail(auth.currentUser.email)) {
      syncBroadcastAnnouncementToFirestore(saved).catch(() => {});
    }
    setAnnTitle("");
    setAnnMessage("");
    setAnnHref("");
    setAnnFeedback({
      type: "success",
      text: `“${saved.title}” ommaviy e’loni yuborildi va öquvçilar qöngiroqçasida paydo böldi!`,
    });
  };

  const handleCreateAdminGiftVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    setVoucherFeedback(null);
    const selectedCourse = courses.find((c) => c.id === voucherTargetCourseId);
    const selectedBundle = bundles.find((b) => b.id === voucherTargetCourseId);
    if (!selectedCourse && !selectedBundle) {
      setVoucherFeedback({
        type: "error",
        text: "Kurs yoki paketni tanlang.",
      });
      return;
    }
    const voucher = createLocalGiftVoucher({
      courseId: selectedBundle
        ? selectedBundle.courseIds[0] || "computer"
        : selectedCourse!.id,
      courseIds: selectedBundle
        ? selectedBundle.courseIds
        : [selectedCourse!.id],
      courseTitle: selectedBundle ? selectedBundle.title : selectedCourse!.title,
      recipientName: voucherRecipient.trim() || undefined,
      message: voucherMessage.trim() || undefined,
      buyerUid: auth.currentUser?.uid || user?.id,
      buyerName: user?.name || "Admin",
    });
    if (auth.currentUser && isGoogleAdminEmail(auth.currentUser.email)) {
      syncGiftVoucherCreateToFirestore(voucher).catch(() => {});
    }
    setVoucherRecipient("");
    setVoucherMessage("");
    setVoucherFeedback({
      type: "success",
      text: `Yangi sovğa vauçeri yaratildi: ${voucher.code}`,
    });
  };

  const handleSaveCourseBundle = async (e: React.FormEvent) => {
    e.preventDefault();
    setBundleFeedback(null);
    if (bundleTitle.trim().length < 3) {
      setBundleFeedback({
        type: "error",
        text: "Paket nomini kamida 3 ta harf bilan kiriting.",
      });
      return;
    }
    if (bundleCourseIds.length < 2) {
      setBundleFeedback({
        type: "error",
        text: "Paketda kamida 2 ta kurs tanlanişi kerak.",
      });
      return;
    }
    const discountNum = Number(bundleDiscount);
    if (!Number.isFinite(discountNum) || discountNum < 5 || discountNum > 80) {
      setBundleFeedback({
        type: "error",
        text: "Çegirma foizi 5% dan 80% gaça bölişi kerak.",
      });
      return;
    }
    const saved = upsertLocalCourseBundle({
      id: bundleDraftId,
      title: bundleTitle,
      subtitle:
        bundleSubtitle.trim() ||
        `${bundleCourseIds.length} ta kursdan iborat maxsus amaliy paket.`,
      badge: bundleBadge.trim() || `-${Math.round(discountNum)}%`,
      courseIds: bundleCourseIds,
      discountPercent: discountNum,
      active: bundleActive,
    });
    if (auth.currentUser && isGoogleAdminEmail(auth.currentUser.email)) {
      syncCourseBundleToFirestore(saved).catch(() => {});
    }
    setBundleDraftId(undefined);
    setBundleTitle("");
    setBundleSubtitle("");
    setBundleBadge("SUPER PAKET");
    setBundleDiscount("25");
    setBundleCourseIds(["computer", "office"]);
    setBundleActive(true);
    setBundleFeedback({
      type: "success",
      text: `“${saved.title}” paketi saqlandi va boş sahifada aks etdi.`,
    });
  };

  const handleApproveCorporateAndGenerateVouchers = async (
    reqRecord: CorporateRequestRecord,
  ) => {
    setCorpAdminFeedback(null);
    const existingCodes = reqRecord.voucherCodes ?? [];
    const targetCount = Math.max(1, Math.min(50, reqRecord.seatsCount));
    const codes = [...existingCodes];

    if (codes.length === 0) {
      for (let i = 0; i < targetCount; i++) {
        const voucher = createLocalGiftVoucher({
          courseId: reqRecord.courseId,
          courseIds: [reqRecord.courseId],
          courseTitle: `${reqRecord.courseTitle} (${reqRecord.organizationName})`,
          recipientName: `${reqRecord.organizationName} #${i + 1}`,
          message: `Korporativ ta’lim dasturi (${reqRecord.organizationName})`,
          buyerUid: reqRecord.ownerUid || auth.currentUser?.uid,
          buyerName: reqRecord.organizationName,
          orderId: reqRecord.id,
        });
        codes.push(voucher.code);
        if (auth.currentUser && isGoogleAdminEmail(auth.currentUser.email)) {
          syncGiftVoucherCreateToFirestore(voucher).catch(() => {});
        }
      }
    }

    const updatedReq: CorporateRequestRecord = {
      ...reqRecord,
      status: "approved",
      voucherCodes: codes,
      updatedAt: new Date().toISOString(),
    };
    await updateCorporateRequestInFirestore(updatedReq).catch(() => {});
    setCorpAdminFeedback({
      type: "success",
      text: `${reqRecord.organizationName} uçun ${codes.length} ta korporativ vauçer kodi yaratildi va tasdiqlandi!`,
    });
  };

  return (
    <main className="portal-shell admin-shell">
      <div className="site-background" aria-hidden="true" />

      <header
        className={`site-header portal-header ${isScrolled ? "is-scrolled" : ""}`}
      >
        <div className="portal-header-left">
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
          <Link href="/" className="portal-back-link auth-animated-btn">
            <ArrowLeft size={16} className="btn-icon-back" /> Boş sahifa
          </Link>
        </div>

        <div className="portal-header-right">
          {user && user.role === "instructor" && (
            <Link href="/portal" className="admin-switch-panel-btn">
              <GraduationCap size={16} />
              <span>Ustoz paneli</span>
              <ArrowRight size={14} />
            </Link>
          )}
          <GlobalSearchControl />
          <button
            className="theme-toggle auth-animated-icon-btn"
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "light" ? "Tungi rejimga ötiş" : "Kunduzgi rejimga ötiş"
            }
          >
            {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
          </button>

          <NotificationBellControl />

          <HeaderProfileControl theme={theme} onToggleTheme={toggleTheme} />
        </div>
      </header>

      <div className="portal-container section-wrap admin-container">
        {!hydrated || !adminSessionReady || !firebaseAuthReady ? (
          <div className="portal-loading">Admin paneli yuklanmoqda...</div>
        ) : (!adminSessionValid && !firebaseAdminEmail) ? (
          <section className="portal-auth-layout" aria-label="Admin paneliga kiriş">
            <div className="portal-auth-intro">
              <div className="section-kicker">LEVEL ACADEMY / ADMIN PANELI</div>
              <h1>
                Akademiyani töliq
                <br />
                <span>boşqariş markazi.</span>
              </h1>
              <p>
                Bu bölim faqat Admin uçun möljallangan: kurslar nomi va narxini
                özgartiriş, yangi kurs qöşiş, öquvçi hisoblarini nazorat qiliş
                hamda 1 martalik tölovlarni tasdiqlaş.
              </p>
              <div className="portal-auth-highlights">
                <div>
                  <BookOpen size={18} />
                  <span>Kurslar narxi, nomi va röyxatini boşqariş</span>
                </div>
                <div>
                  <Users size={18} />
                  <span>Hisoblar va röyxatdan ötgan arizalar</span>
                </div>
                <div>
                  <Wallet size={18} />
                  <span>Tölovlarni tasdiqlaş va tölov sozlamalari</span>
                </div>
              </div>
            </div>

            <div className="portal-auth-card">
              <h2>
                {!adminAuthStatus.configured && !adminAuthStatus.claimed
                  ? "Admin hisobini birinçi marta sozlaş"
                  : "Admin hisobiga kiriş"}
              </h2>
              <p className="portal-auth-note">
                {!adminAuthStatus.configured && !adminAuthStatus.claimed
                  ? "Serverda ADMIN_LOGIN va ADMIN_PASSWORD hali belgilanmagan. Hozir birinçi admin login/parolini örnating (Vercel’da doimiy saqlanişi uçun Settings → Environment Variables bölimiga ham qöşing) yoki Google Admin orqali kiring."
                  : "Admin paneliga kiriş uçun maxsus admin login va parolingizni kiriting yoki Admin Google hisobingiz bilan davom eting."}
              </p>

              <form onSubmit={handleInlineAdminSubmit} className="admin-inline-auth-form">
                <label className="enroll-field">
                  <span>Admin login</span>
                  <input
                    type="text"
                    value={inlineLogin}
                    onChange={(e) => {
                      setInlineLogin(e.target.value);
                      setInlineAuthError("");
                    }}
                    placeholder="Admin loginingiz"
                    autoComplete="username"
                    required
                  />
                </label>

                <label className="enroll-field">
                  <span>Admin parol</span>
                  <div className="auth-input-icon-wrap">
                    <input
                      type={showInlinePassword ? "text" : "password"}
                      value={inlinePassword}
                      onChange={(e) => {
                        setInlinePassword(e.target.value);
                        setInlineAuthError("");
                      }}
                      placeholder={
                        !adminAuthStatus.configured && !adminAuthStatus.claimed
                          ? "Kamida 6 ta belgi"
                          : "Admin parolingiz"
                      }
                      autoComplete="current-password"
                      className="pr-11"
                      required
                    />
                    <button
                      type="button"
                      className="auth-pass-toggle"
                      onClick={() => setShowInlinePassword((prev) => !prev)}
                      aria-label={
                        showInlinePassword ? "Parolni yaşiriş" : "Parolni körsatiş"
                      }
                    >
                      {showInlinePassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </label>

                {inlineAuthError && (
                  <div className="auth-error-box" role="alert">
                    <p>{inlineAuthError}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={inlineAuthLoading}
                  className="button-primary auth-animated-btn"
                >
                  <ShieldCheck size={16} className="btn-icon-pop" />
                  {inlineAuthLoading
                    ? "Tekşirilmoqda..."
                    : !adminAuthStatus.configured && !adminAuthStatus.claimed
                      ? "Admin hisobini faollaştiriş"
                      : "Admin paneliga kiriş"}
                  <ArrowRight size={16} className="btn-icon-shift" />
                </button>
              </form>

              <div className="portal-gate-actions" style={{ marginTop: "12px" }}>
                <button
                  type="button"
                  disabled={inlineAuthLoading}
                  onClick={handleInlineGoogleAdminSignIn}
                  className="google-auth-btn auth-animated-btn"
                >
                  <Cloud size={16} />
                  Google Admin bilan kiriş
                </button>
                <Link
                  href="/portal"
                  className="header-login auth-animated-btn"
                >
                  <UserCheck size={15} />
                  Ustoz paneliga ötiş
                </Link>
              </div>
            </div>
          </section>
        ) : (
          <div className="admin-workspace">
            {/* Hero / Top Bar */}
            <div className="admin-hero-bar">
              <div>
                <span className="section-kicker">
                  ADMIN PANELI · {user?.name || adminSessionLogin || firebaseAdminEmail || "Admin"}
                </span>
                <h1>Akademiya boşqaruv markazi</h1>
                <p>
                  Kurslar, öquvçi hisoblari va tölovlarni yagona qulay
                  panelda boşqaring. Dars yuklaş uçun alohida Ustoz paneli
                  faol.
                </p>
              </div>

              <div className="admin-hero-actions">
                <button
                  type="button"
                  className="button-primary auth-animated-btn"
                  onClick={() => {
                    setActiveTab("courses");
                    setCourseDraft(createEmptyCourseDraft());
                    setCourseFeedback(null);
                  }}
                >
                  <Plus size={16} /> Yangi kurs qöşiş
                </button>
                <Link href="/portal" className="header-login auth-animated-btn">
                  <GraduationCap size={16} /> Ustoz paneliga ötiş
                </Link>
              </div>
            </div>

            <div className="admin-cloud-sync-bar">
              <div className="cloud-sync-info">
                <Cloud size={18} />
                <div>
                  <strong>
                    {cloudAdminEmail
                      ? `Firebase Markaziy Baza faol (${cloudAdminEmail})`
                      : "Firebase Markaziy Baza — Qurilmalararo sinxron"}
                  </strong>
                  <small>
                    {cloudAdminEmail
                      ? "Kurslar, narxlar, öquvçi ruxsatlari va tölov çeklari barça qurilmalarda sinxronlaşadi."
                      : "Barça qurilmalarda yagona baza işlaşi uçun Admin Google hisobingiz bilan ulaning."}
                  </small>
                </div>
              </div>
              <div className="cloud-sync-actions">
                {cloudAdminEmail ? (
                  <button
                    type="button"
                    className="button-primary admin-compact-save"
                    disabled={cloudSyncing}
                    onClick={handleManualCloudSync}
                  >
                    <RefreshCw size={14} />{" "}
                    {cloudSyncing ? "Sinxronlanmoqda..." : "Bazaga sinxronlaş"}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="button-primary admin-compact-save"
                    disabled={cloudSyncing}
                    onClick={handleConnectGoogleAdmin}
                  >
                    <Cloud size={14} />{" "}
                    {cloudSyncing
                      ? "Ulanmoqda..."
                      : "Google bilan ulaniş (Markaziy baza)"}
                  </button>
                )}
              </div>
            </div>

            {cloudFeedback && (
              <div
                className={`studio-feedback ${
                  cloudFeedback.type === "error" ? "is-error" : "is-success"
                }`}
              >
                {cloudFeedback.text}
              </div>
            )}

            {/* Admin Main Navigation Tabs */}
            <nav
              className="admin-nav-tabs"
              role="tablist"
              aria-label="Admin paneli bölimlari"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "overview"}
                className={`admin-nav-btn ${activeTab === "overview" ? "is-active" : ""}`}
                onClick={() => setActiveTab("overview")}
              >
                <LayoutDashboard size={17} />
                <span>Umumiy</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "courses"}
                className={`admin-nav-btn ${activeTab === "courses" ? "is-active" : ""}`}
                onClick={() => setActiveTab("courses")}
              >
                <BookOpen size={17} />
                <span>Kurslar</span>
                <em className="admin-nav-count">{courses.length}</em>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "accounts"}
                className={`admin-nav-btn ${activeTab === "accounts" ? "is-active" : ""}`}
                onClick={() => setActiveTab("accounts")}
              >
                <Users size={17} />
                <span>Öquvçilar</span>
                <em className="admin-nav-count">{mergedAccounts.length}</em>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "teachers"}
                className={`admin-nav-btn ${activeTab === "teachers" ? "is-active" : ""}`}
                onClick={() => setActiveTab("teachers")}
              >
                <UserCheck size={17} />
                <span>Ustozlar</span>
                <em className="admin-nav-count">{teachers.length}</em>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "payments"}
                className={`admin-nav-btn ${activeTab === "payments" ? "is-active" : ""}`}
                onClick={() => setActiveTab("payments")}
              >
                <CreditCard size={17} />
                <span>Tölovlar</span>
                <em className="admin-nav-count">{payments.length}</em>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "tools"}
                className={`admin-nav-btn ${activeTab === "tools" ? "is-active" : ""}`}
                onClick={() => setActiveTab("tools")}
              >
                <Settings size={17} />
                <span>Natijalar & Qulayliklar</span>
              </button>
            </nav>

            {/* TAB 1: OVERVIEW */}
            {activeTab === "overview" && (
              <div className="admin-section-stack">
                <div className="admin-kpi-grid">
                  <div className="admin-kpi-card">
                    <div className="admin-kpi-icon">
                      <BookOpen size={20} />
                    </div>
                    <div>
                      <span>Jami kurslar</span>
                      <strong>{courses.length} ta</strong>
                      <small>
                        {courses.filter((c) => !c.comingSoon).length} faol ·{" "}
                        {courses.filter((c) => c.comingSoon).length} Tez kunda
                      </small>
                    </div>
                  </div>
                  <div className="admin-kpi-card">
                    <div className="admin-kpi-icon">
                      <Users size={20} />
                    </div>
                    <div>
                      <span>Öquvçi hisoblari</span>
                      <strong>{mergedAccounts.length} ta</strong>
                      <small>{enrollments.length} ta yozilgan ariza</small>
                    </div>
                  </div>
                  <div className="admin-kpi-card">
                    <div className="admin-kpi-icon">
                      <Wallet size={20} />
                    </div>
                    <div>
                      <span>Tasdiqlangan tuşum</span>
                      <strong>{formatSom(confirmedPaymentsTotal)}</strong>
                      <small>{totalUnlockedSeats} ta umrbod kiriş faol</small>
                    </div>
                  </div>
                  <div className="admin-kpi-card">
                    <div className="admin-kpi-icon">
                      <Award size={20} />
                    </div>
                    <div>
                      <span>Videodarslar holati</span>
                      <strong>
                        {readyLessonsCount} / {lessons.length}
                      </strong>
                      <small>{attempts.length} ta topşirilgan test</small>
                    </div>
                  </div>
                </div>

                {/* Live Analytics & Charts Dashboard */}
                <div className="admin-analytics-section">
                  <div className="admin-card-panel">
                    <div className="admin-panel-head">
                      <div>
                        <span className="section-kicker">
                          <TrendingUp size={13} /> TUŞUM DINAMIKASI VA TEZKOR EKSPORT
                        </span>
                        <h2>Tasdiqlangan tölovlar grafigi</h2>
                      </div>
                      <div className="admin-analytics-head-right">
                        <div className="admin-analytics-summary-pills">
                          <span>
                            Jami ({analyticsRange} kun):{" "}
                            <strong>{formatSom(revenueAnalytics.periodTotal)}</strong>
                          </span>
                          <span>
                            Buyurtmalar:{" "}
                            <strong>{revenueAnalytics.periodOrders} ta</strong>
                          </span>
                          {revenueAnalytics.pendingCount > 0 && (
                            <span className="is-pending">
                              Kutilmoqda:{" "}
                              <strong>{revenueAnalytics.pendingCount} ta</strong>
                            </span>
                          )}
                        </div>
                        <div
                          className="admin-filter-pills"
                          role="group"
                          aria-label="Grafik davri"
                        >
                          <button
                            type="button"
                            className={analyticsRange === 7 ? "is-active" : ""}
                            onClick={() => setAnalyticsRange(7)}
                          >
                            7 kun
                          </button>
                          <button
                            type="button"
                            className={analyticsRange === 30 ? "is-active" : ""}
                            onClick={() => setAnalyticsRange(30)}
                          >
                            30 kun
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="admin-quick-export-bar">
                      <span className="admin-quick-export-label">
                        <Download size={14} /> 1 bosişda Excel / CSV eksport:
                      </span>
                      <div className="admin-quick-export-btns">
                        <button
                          type="button"
                          className="header-login admin-export-mini-btn"
                          onClick={handleExportPaymentsCsv}
                        >
                          Tölovlar ({payments.length})
                        </button>
                        <button
                          type="button"
                          className="header-login admin-export-mini-btn"
                          onClick={handleExportStudentsCsv}
                        >
                          Öquvçilar ({mergedAccounts.length})
                        </button>
                        <button
                          type="button"
                          className="header-login admin-export-mini-btn"
                          onClick={handleExportPromoCodesCsv}
                        >
                          Promokodlar ({promoCodes.length})
                        </button>
                        <button
                          type="button"
                          className="header-login admin-export-mini-btn"
                          onClick={handleExportReferralsCsv}
                        >
                          Referallar ({referrals.length})
                        </button>
                      </div>
                    </div>

                    {revenueAnalytics.periodOrders === 0 ? (
                      <div className="course-no-uploads-note">
                        <BarChart3 size={16} />
                        <span>
                          Tanlangan oxirgi {analyticsRange} kun içida tasdiqlangan
                          tölovlar hali qayd etilmagan. Tölovlar tasdiqlanişi
                          bilan jonli grafik avtomatik şakllanadi.
                        </span>
                      </div>
                    ) : (
                      <div className="admin-chart-wrap">
                        <svg
                          className="admin-revenue-svg"
                          viewBox={`0 0 ${Math.max(420, revenueAnalytics.series.length * 36)} 190`}
                          role="img"
                          aria-label={`Oxirgi ${analyticsRange} kunlik tuşum grafigi`}
                        >
                          <defs>
                            <linearGradient
                              id="levelRevenueBarGrad"
                              x1="0"
                              y1="0"
                              x2="0"
                              y2="1"
                            >
                              <stop offset="0%" stopColor="#0ea5e9" />
                              <stop offset="100%" stopColor="#0284c7" stopOpacity="0.68" />
                            </linearGradient>
                          </defs>
                          <line
                            x1="12"
                            y1="146"
                            x2={Math.max(408, revenueAnalytics.series.length * 36 - 12)}
                            y2="146"
                            className="admin-chart-baseline"
                          />
                          {revenueAnalytics.series.map((pt, idx) => {
                            const svgWidth = Math.max(
                              420,
                              revenueAnalytics.series.length * 36,
                            );
                            const innerWidth = svgWidth - 24;
                            const step = innerWidth / revenueAnalytics.series.length;
                            const barWidth = Math.max(
                              8,
                              Math.min(26, step * 0.62),
                            );
                            const x = 12 + idx * step + (step - barWidth) / 2;
                            const heightRatio =
                              revenueAnalytics.maxTotal > 0
                                ? pt.total / revenueAnalytics.maxTotal
                                : 0;
                            const barHeight =
                              pt.total > 0 ? Math.max(8, heightRatio * 116) : 3;
                            const y = 146 - barHeight;
                            const showTick =
                              analyticsRange === 7 ||
                              idx === 0 ||
                              idx === revenueAnalytics.series.length - 1 ||
                              idx % 5 === 0;

                            return (
                              <g key={pt.key} className="admin-chart-bar-group">
                                <title>
                                  {pt.key}: {formatSom(pt.total)} ({pt.count} ta tölov)
                                </title>
                                <rect
                                  x={x}
                                  y={y}
                                  width={barWidth}
                                  height={barHeight}
                                  rx={4}
                                  fill={
                                    pt.total > 0
                                      ? "url(#levelRevenueBarGrad)"
                                      : "rgba(148, 184, 208, 0.25)"
                                  }
                                />
                                {pt.total > 0 && analyticsRange === 7 && (
                                  <text
                                    x={x + barWidth / 2}
                                    y={Math.max(16, y - 6)}
                                    textAnchor="middle"
                                    className="admin-chart-val-label"
                                  >
                                    {Math.round(pt.total / 1000)}k
                                  </text>
                                )}
                                {showTick && (
                                  <text
                                    x={x + barWidth / 2}
                                    y="168"
                                    textAnchor="middle"
                                    className="admin-chart-axis-label"
                                  >
                                    {pt.label}
                                  </text>
                                )}
                              </g>
                            );
                          })}
                        </svg>
                      </div>
                    )}
                  </div>

                  <div className="admin-analytics-grid">
                    {/* Course Distribution */}
                    <div className="admin-card-panel">
                      <div className="admin-panel-head">
                        <div>
                          <span className="section-kicker">
                            <BarChart3 size={13} /> KURSLAR KESIMI
                          </span>
                          <h2>Kurslar böyiça tuşum va öquvçilar</h2>
                        </div>
                      </div>
                      <div className="admin-bar-list">
                        {courseBreakdown.rows.map((item) => {
                          const basisMax =
                            courseBreakdown.maxRevenue > 0
                              ? courseBreakdown.maxRevenue
                              : Math.max(1, courseBreakdown.maxStudents);
                          const itemVal =
                            courseBreakdown.maxRevenue > 0
                              ? item.revenue
                              : item.studentsCount;
                          const pct = Math.min(
                            100,
                            Math.round((itemVal / Math.max(1, basisMax)) * 100),
                          );
                          return (
                            <div key={item.course.id} className="admin-bar-row">
                              <div className="admin-bar-meta">
                                <strong>
                                  {item.course.number}. {item.course.title}
                                </strong>
                                <span>
                                  {item.studentsCount} öquvçi ·{" "}
                                  {formatSom(item.revenue)}
                                </span>
                              </div>
                              <div className="admin-bar-track">
                                <div
                                  className="admin-bar-fill"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Promo & Referral Stats */}
                    <div className="admin-card-panel">
                      <div className="admin-panel-head">
                        <div>
                          <span className="section-kicker">
                            <Gift size={13} /> PROMO & REFERAL SAMARADORLIGI
                          </span>
                          <h2>Çegirmalar va taklif bonuslari</h2>
                        </div>
                      </div>

                      <div className="admin-mini-stats-grid">
                        <div className="admin-mini-stat">
                          <span>Faol promokodlar</span>
                          <strong>{promoReferralAnalytics.activePromoCount} ta</strong>
                        </div>
                        <div className="admin-mini-stat">
                          <span>Promokodli tölovlar</span>
                          <strong>{promoReferralAnalytics.promoOrdersCount} ta</strong>
                        </div>
                        <div className="admin-mini-stat">
                          <span>Tejalgan çegirma</span>
                          <strong>{formatSom(promoReferralAnalytics.promoSavings)}</strong>
                        </div>
                        <div className="admin-mini-stat">
                          <span>Referal tölovlar</span>
                          <strong>
                            {promoReferralAnalytics.referralOrdersCount} ta ·{" "}
                            {formatSom(promoReferralAnalytics.totalReferralBonuses)}
                          </strong>
                        </div>
                        <div className="admin-mini-stat">
                          <span>3D Öyin kupon sotuvlari</span>
                          <strong>
                            {promoReferralAnalytics.winterGameOrdersCount} ta ·{" "}
                            {formatSom(promoReferralAnalytics.winterGameRevenue)}
                          </strong>
                        </div>
                      </div>

                      {promoReferralAnalytics.topReferrers.length === 0 ? (
                        <div className="course-no-uploads-note">
                          <Tag size={15} />
                          <span>
                            Hali referal kodi orqali tasdiqlangan haridlar
                            bölgani yöq. Öquvçilar öz havolasini ulaşganda
                            top-reyting şu yerda körinadi.
                          </span>
                        </div>
                      ) : (
                        <div className="admin-top-referrers">
                          <span className="admin-sub-label">
                            Faol taklif qiluvçilar ({promoReferralAnalytics.totalReferralUses} ta foydalaniş)
                          </span>
                          {promoReferralAnalytics.topReferrers.map((ref) => (
                            <div key={ref.code} className="admin-referrer-row">
                              <div>
                                <strong>{ref.ownerName}</strong>
                                <small>{ref.code}</small>
                              </div>
                              <span className="checkout-promo-chip">
                                {ref.usageCount} ta · {formatSom(ref.bonusBalanceSom)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Quiz Pass Rates */}
                  <div className="admin-card-panel">
                    <div className="admin-panel-head">
                      <div>
                        <span className="section-kicker">
                          <ClipboardList size={13} /> TEST STATISTIKASI
                        </span>
                        <h2>20 talik testlar natijasi va ötiş foizi (≥ 60%)</h2>
                      </div>
                      {quizAnalytics.totalAttempts > 0 && (
                        <div className="admin-analytics-summary-pills">
                          <span>
                            Örtaça ball: <strong>{quizAnalytics.overallAvgScore}%</strong>
                          </span>
                          <span>
                            Ötiş darajasi: <strong>{quizAnalytics.overallPassRate}%</strong>
                          </span>
                        </div>
                      )}
                    </div>

                    {quizAnalytics.rows.length === 0 ? (
                      <div className="course-no-uploads-note">
                        <ClipboardList size={16} />
                        <span>
                          Hali öquvçilar tomonidan topşirilgan test natijalari yöq.
                        </span>
                      </div>
                    ) : (
                      <div className="admin-bar-list">
                        {quizAnalytics.rows.map((row) => (
                          <div key={row.courseId} className="admin-bar-row">
                            <div className="admin-bar-meta">
                              <strong>{row.title}</strong>
                              <span>
                                {row.attemptsCount} uriniş · Örtaça{" "}
                                {row.avgPercent}% · Ötiş {row.passRate}%
                              </span>
                            </div>
                            <div className="admin-bar-track">
                              <div
                                className="admin-bar-fill is-emerald"
                                style={{ width: `${row.passRate}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="admin-card-panel">
                  <div className="admin-panel-head">
                    <div>
                      <span className="section-kicker">TEZKOR AMALLAR</span>
                      <h2>Qulay boşqaruv tugmalari</h2>
                    </div>
                  </div>
                  <div className="admin-quick-grid">
                    <button
                      type="button"
                      className="admin-quick-btn"
                      onClick={() => {
                        setActiveTab("courses");
                        setCourseDraft(createEmptyCourseDraft());
                      }}
                    >
                      <Plus size={18} />
                      <div>
                        <strong>Yangi kurs yaratiş</strong>
                        <small>Nomi, narxi va rasmini qöşiş</small>
                      </div>
                    </button>
                    <button
                      type="button"
                      className="admin-quick-btn"
                      onClick={() => setActiveTab("payments")}
                    >
                      <CreditCard size={18} />
                      <div>
                        <strong>Narxlar va tölovlar</strong>
                        <small>Kurs narxlarini tez ögartiriş</small>
                      </div>
                    </button>
                    <button
                      type="button"
                      className="admin-quick-btn"
                      onClick={() => setActiveTab("accounts")}
                    >
                      <Users size={18} />
                      <div>
                        <strong>Hisoblarni tekşiriş</strong>
                        <small>Öquvçilar va arizalarni boşqariş</small>
                      </div>
                    </button>
                    <Link href="/portal" className="admin-quick-btn">
                      <GraduationCap size={18} />
                      <div>
                        <strong>Ustoz paneliga ötiş</strong>
                        <small>Videodars va 20 ta test yuklaş</small>
                      </div>
                    </Link>
                    <Link href="/quiz?mode=manage" className="admin-quick-btn">
                      <BrainCircuit size={18} />
                      <div>
                        <strong>Interactive Quiz savollari</strong>
                        <small>Yangi savol qöşiş va tahrirlaş</small>
                      </div>
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: COURSES CRUD */}
            {activeTab === "courses" && (
              <div className="admin-section-stack">
                <div className="admin-toolbar-row">
                  <div className="admin-search-box">
                    <Search size={16} />
                    <input
                      type="text"
                      value={courseSearch}
                      onChange={(e) => setCourseSearch(e.target.value)}
                      placeholder="Kurs nomi yoki narxi böyiça qidiriş..."
                    />
                  </div>
                  <div className="admin-toolbar-actions">
                    <button
                      type="button"
                      className="button-primary"
                      onClick={() => {
                        setCourseDraft(createEmptyCourseDraft());
                        setCourseFeedback(null);
                      }}
                    >
                      <Plus size={16} /> Yangi kurs qöşiş
                    </button>
                    <button
                      type="button"
                      className="header-login"
                      onClick={() => {
                        resetDefaultCourses();
                        setLessons(loadPortalLessons());
                        if (auth.currentUser && isGoogleAdminEmail(auth.currentUser.email)) {
                          syncAllCatalogToFirestore().catch(() => {});
                        }
                        setCourseFeedback({
                          type: "success",
                          text: "Standart 7 ta akademiya kursi tiklandi.",
                        });
                      }}
                    >
                      <RotateCcw size={15} /> Standart kurslarni tiklaş
                    </button>
                  </div>
                </div>

                {courseFeedback && (
                  <div
                    className={`studio-feedback ${
                      courseFeedback.type === "error" ? "is-error" : "is-success"
                    }`}
                  >
                    {courseFeedback.text}
                  </div>
                )}

                {courseDraft && (
                  <form
                    className="admin-card-panel admin-course-form"
                    onSubmit={handleSaveCourseDraft}
                    noValidate
                  >
                    <div className="admin-panel-head">
                      <div>
                        <span className="section-kicker">
                          {courseDraft.id
                            ? "KURSNI TAHRIRLAŞ"
                            : "YANGI KURS YARATIŞ"}
                        </span>
                        <h2>
                          {courseDraft.id
                            ? `“${courseDraft.title || "Kurs"}” ma’lumotlari`
                            : "Yangi yönaliş qöşiş"}
                        </h2>
                      </div>
                      <button
                        type="button"
                        className="header-login"
                        onClick={() => setCourseDraft(null)}
                      >
                        <X size={15} /> Yopiş
                      </button>
                    </div>

                    <div className="admin-form-grid">
                      <label className="enroll-field">
                        <span>Kurs nomi</span>
                        <input
                          type="text"
                          value={courseDraft.title}
                          onChange={(e) =>
                            setCourseDraft({
                              ...courseDraft,
                              title: e.target.value,
                            })
                          }
                          placeholder="Masalan: Grafik dizayn"
                          required
                        />
                      </label>

                      <label className="enroll-field">
                        <span>1 martalik narxi</span>
                        <input
                          type="text"
                          value={courseDraft.oneTimePrice}
                          onChange={(e) =>
                            setCourseDraft({
                              ...courseDraft,
                              oneTimePrice: e.target.value,
                            })
                          }
                          placeholder="Masalan: 349 000 söm"
                          required
                        />
                      </label>

                      <label className="enroll-field">
                        <span>Teg (yörliq)</span>
                        <input
                          type="text"
                          value={courseDraft.tag}
                          onChange={(e) =>
                            setCourseDraft({
                              ...courseDraft,
                              tag: e.target.value,
                            })
                          }
                          placeholder="KURS yoki YANGI KURS"
                        />
                      </label>

                      <label className="enroll-field">
                        <span>Davomiyligi</span>
                        <input
                          type="text"
                          value={courseDraft.duration}
                          onChange={(e) =>
                            setCourseDraft({
                              ...courseDraft,
                              duration: e.target.value,
                            })
                          }
                          placeholder="8 hafta · 24 ta dars"
                        />
                      </label>

                      <label className="enroll-field">
                        <span>Darajasi</span>
                        <input
                          type="text"
                          value={courseDraft.level}
                          onChange={(e) =>
                            setCourseDraft({
                              ...courseDraft,
                              level: e.target.value,
                            })
                          }
                          placeholder="Boşlanğiç → Pro"
                        />
                      </label>

                      <label className="enroll-field">
                        <span>Ikonka turi</span>
                        <select
                          value={courseDraft.iconKey}
                          onChange={(e) =>
                            setCourseDraft({
                              ...courseDraft,
                              iconKey: e.target.value,
                            })
                          }
                        >
                          {ICON_OPTIONS.map((opt) => (
                            <option key={opt.key} value={opt.key}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <div className="admin-image-picker-row">
                      <div className="admin-image-preview">
                        <img
                          src={courseDraft.image}
                          alt={courseDraft.title || "Kurs rasmi"}
                        />
                      </div>
                      <div className="admin-image-controls">
                        <label className="enroll-field">
                          <span>Kurs rasmi havolasi (yoki pastdan tanlang)</span>
                          <input
                            type="text"
                            value={courseDraft.image}
                            onChange={(e) =>
                              setCourseDraft({
                                ...courseDraft,
                                image: e.target.value,
                              })
                            }
                            placeholder="/images/..."
                          />
                        </label>
                        <div className="admin-image-preset-row">
                          <label className="header-login admin-upload-label">
                            <Upload size={14} /> Qurilmadan rasm yuklaş
                            <input
                              type="file"
                              accept="image/*"
                              className="sr-only-file-input"
                              onChange={handleCourseImageUpload}
                            />
                          </label>
                          {COURSE_PRESET_IMAGES.map((preset) => (
                            <button
                              key={preset.url}
                              type="button"
                              className={`admin-preset-chip ${
                                courseDraft.image === preset.url ? "is-active" : ""
                              }`}
                              onClick={() =>
                                setCourseDraft({
                                  ...courseDraft,
                                  image: preset.url,
                                })
                              }
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <label className="enroll-field">
                      <span>Qisqa tavsif (kartada körinadi)</span>
                      <input
                        type="text"
                        value={courseDraft.description}
                        onChange={(e) =>
                          setCourseDraft({
                            ...courseDraft,
                            description: e.target.value,
                          })
                        }
                        placeholder="Kurs haqida 1 jumlalik qisqa tavsif..."
                        required
                      />
                    </label>

                    <label className="enroll-field">
                      <span>Batafsil tavsif</span>
                      <textarea
                        rows={3}
                        value={courseDraft.fullDescription}
                        onChange={(e) =>
                          setCourseDraft({
                            ...courseDraft,
                            fullDescription: e.target.value,
                          })
                        }
                        placeholder="Öquvçilar nimalarni örganişini batafsil yozing..."
                      />
                    </label>

                    <div className="admin-form-grid">
                      <label className="enroll-field">
                        <span>Kutilayotgan natijalar (har biri yangi qatordan)</span>
                        <textarea
                          rows={4}
                          value={courseDraft.outcomesText}
                          onChange={(e) =>
                            setCourseDraft({
                              ...courseDraft,
                              outcomesText: e.target.value,
                            })
                          }
                        />
                      </label>

                      <label className="enroll-field">
                        <span>Boşlanğiç modullar (har biri yangi qatordan)</span>
                        <textarea
                          rows={4}
                          value={courseDraft.modulesText}
                          onChange={(e) =>
                            setCourseDraft({
                              ...courseDraft,
                              modulesText: e.target.value,
                            })
                          }
                        />
                      </label>
                    </div>

                    <div className="admin-trial-editor-block">
                      <div className="studio-section-head">
                        <div>
                          <h3>Sinov video roligi (kurs bosilganda bepul körinadi)</h3>
                          <p className="studio-subnote">
                            Harid qilişdan oldin öquvçi körişi uçun qisqa sinov
                            video yuklang.
                          </p>
                        </div>
                        <div className="format-toggle-group">
                          <button
                            type="button"
                            className={
                              courseDraft.trialVideoMode === "file"
                                ? "is-active"
                                : ""
                            }
                            onClick={() =>
                              setCourseDraft({
                                ...courseDraft,
                                trialVideoMode: "file",
                              })
                            }
                          >
                            Video fayl
                          </button>
                          <button
                            type="button"
                            className={
                              courseDraft.trialVideoMode === "url"
                                ? "is-active"
                                : ""
                            }
                            onClick={() =>
                              setCourseDraft({
                                ...courseDraft,
                                trialVideoMode: "url",
                              })
                            }
                          >
                            Video URL
                          </button>
                        </div>
                      </div>

                      <div className="admin-form-grid">
                        <label className="enroll-field">
                          <span>Sinov video sarlavhasi</span>
                          <input
                            type="text"
                            value={courseDraft.trialVideoTitle}
                            onChange={(e) =>
                              setCourseDraft({
                                ...courseDraft,
                                trialVideoTitle: e.target.value,
                              })
                            }
                            placeholder="Masalan: Kurs bilan bepul tanişuv"
                          />
                        </label>
                        <label className="enroll-field">
                          <span>Sinov video izohi</span>
                          <input
                            type="text"
                            value={courseDraft.trialVideoDescription}
                            onChange={(e) =>
                              setCourseDraft({
                                ...courseDraft,
                                trialVideoDescription: e.target.value,
                              })
                            }
                            placeholder="Sinov roligida nimalar körsatiladi..."
                          />
                        </label>
                      </div>

                      {courseDraft.trialVideoMode === "file" ? (
                        <div className="admin-image-preset-row">
                          <label className="header-login admin-upload-label">
                            <Upload size={14} />{" "}
                            {courseDraft.trialVideoFile
                              ? `Tanlandi: ${courseDraft.trialVideoFile.name}`
                              : courseDraft.trialVideoFileName &&
                                  !courseDraft.trialVideoCleared
                                ? `Yuklangan: ${courseDraft.trialVideoFileName}`
                                : "Sinov video faylini yuklaş (.mp4)"}
                            <input
                              type="file"
                              accept="video/*"
                              className="sr-only-file-input"
                              onChange={(e) => {
                                const file = e.target.files?.[0] ?? null;
                                if (!file) return;
                                setCourseDraft({
                                  ...courseDraft,
                                  trialVideoFile: file,
                                  trialVideoFileName: file.name,
                                  trialVideoCleared: false,
                                });
                              }}
                            />
                          </label>
                          {(courseDraft.trialVideoFileName ||
                            courseDraft.trialVideoFile ||
                            courseDraft.trialVideoUrl) && (
                            <button
                              type="button"
                              className="admin-danger-outline-btn"
                              onClick={() =>
                                setCourseDraft({
                                  ...courseDraft,
                                  trialVideoFile: null,
                                  trialVideoFileName: "",
                                  trialVideoUrl: "",
                                  trialVideoCleared: true,
                                })
                              }
                            >
                              <Trash2 size={14} /> Sinov videosini oçiriş
                            </button>
                          )}
                        </div>
                      ) : (
                        <label className="enroll-field">
                          <span>Sinov video havolasi (.mp4 / .webm URL)</span>
                          <input
                            type="url"
                            value={courseDraft.trialVideoUrl}
                            onChange={(e) =>
                              setCourseDraft({
                                ...courseDraft,
                                trialVideoUrl: e.target.value,
                                trialVideoCleared: false,
                              })
                            }
                            placeholder="https://example.com/sinov.mp4"
                          />
                        </label>
                      )}
                    </div>

                    <label className="admin-checkbox-row">
                      <input
                        type="checkbox"
                        checked={courseDraft.comingSoon}
                        onChange={(e) =>
                          setCourseDraft({
                            ...courseDraft,
                            comingSoon: e.target.checked,
                            tag: e.target.checked ? "YANGI KURS" : "KURS",
                          })
                        }
                      />
                      <span>
                        Kartada bürçakda <strong>TEZ KUNDA</strong> lentasini
                        körsatiş
                      </span>
                    </label>

                    <div className="admin-form-footer">
                      <button type="submit" className="button-primary">
                        <Save size={16} />{" "}
                        {courseDraft.id ? "Özgarişlarni saqlaş" : "Kursni qöşiş"}
                      </button>
                      <button
                        type="button"
                        className="header-login"
                        onClick={() => setCourseDraft(null)}
                      >
                        Bekor qiliş
                      </button>
                    </div>
                  </form>
                )}

                <div className="admin-course-cards-list">
                  {filteredCourses.map((course) => {
                    const readyCount = lessons.filter(
                      (l) => l.courseId === course.id && l.status === "ready",
                    ).length;
                    const totalModules = lessons.filter(
                      (l) => l.courseId === course.id,
                    ).length;
                    const isDeleting = pendingDeleteCourseId === course.id;

                    return (
                      <article key={course.id} className="admin-course-row-card">
                        <div className="admin-course-thumb">
                          <img src={course.image} alt={course.title} />
                        </div>

                        <div className="admin-course-details">
                          <div className="admin-course-badges">
                            <span className="admin-num-badge">
                              {course.number}
                            </span>
                            <span className="admin-price-badge">
                              {course.oneTimePrice}
                            </span>
                            <button
                              type="button"
                              className={`admin-status-toggle ${
                                course.comingSoon ? "is-soon" : "is-live"
                              }`}
                              onClick={() => handleToggleComingSoon(course)}
                              title="Holatni bir bosişda almaştiriş"
                            >
                              {course.comingSoon ? "TEZ KUNDA" : "FAOL KURS"}
                            </button>
                          </div>

                          <h3>{course.title}</h3>
                          <p>{course.description}</p>
                          <div className="admin-course-submeta">
                            <span>{course.duration}</span>
                            <span>·</span>
                            <span>
                              {readyCount} / {totalModules || course.modules.length}{" "}
                              ta videodars tayyor
                            </span>
                          </div>
                        </div>

                        <div className="admin-course-actions">
                          <button
                            type="button"
                            className="header-login"
                            onClick={() => {
                              setCourseDraft(courseToDraft(course));
                              setCourseFeedback(null);
                            }}
                          >
                            <Edit3 size={15} /> Tahrirlaş
                          </button>
                          <Link
                            href={`/portal?course=${course.id}`}
                            className="header-login"
                          >
                            <GraduationCap size={15} /> Darslar
                          </Link>
                          <Link
                            href={`/courses/${course.id}`}
                            className="header-login"
                            title="Saytdagi sahifasini köriş"
                          >
                            <ExternalLink size={15} />
                          </Link>
                          {isDeleting ? (
                            <div className="admin-inline-confirm">
                              <button
                                type="button"
                                className="admin-danger-btn"
                                onClick={() => handleDeleteCourse(course.id)}
                              >
                                Ha, oçiriş
                              </button>
                              <button
                                type="button"
                                className="header-login"
                                onClick={() => setPendingDeleteCourseId(null)}
                              >
                                Yöq
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              className="admin-danger-outline-btn"
                              onClick={() => setPendingDeleteCourseId(course.id)}
                              title="Kursni olib taşlaş"
                            >
                              <Trash2 size={15} /> Oçiriş
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>

                {/* #10 Course Bundles CRUD Card */}
                <div className="admin-card-panel">
                  <div className="admin-panel-head">
                    <div>
                      <span className="section-kicker">
                        <Layers size={13} /> ÇEGIRMALI KURS PAKETLARI
                      </span>
                      <h2>Kurs paketlarini (Bundles) boşqariş</h2>
                    </div>
                  </div>

                  <form className="admin-bundle-form" onSubmit={handleSaveCourseBundle}>
                    <div className="admin-form-grid">
                      <label className="enroll-field">
                        <span>Paket nomi</span>
                        <input
                          type="text"
                          value={bundleTitle}
                          onChange={(e) => setBundleTitle(e.target.value)}
                          placeholder="Masalan: Ofis + AI Super Paketi"
                          maxLength={120}
                        />
                      </label>
                      <label className="enroll-field">
                        <span>Belgisi (Badge)</span>
                        <input
                          type="text"
                          value={bundleBadge}
                          onChange={(e) => setBundleBadge(e.target.value)}
                          placeholder="Masalan: SUPER PAKET · -25%"
                          maxLength={40}
                        />
                      </label>
                      <label className="enroll-field">
                        <span>Çegirma (%)</span>
                        <input
                          type="number"
                          min={5}
                          max={80}
                          value={bundleDiscount}
                          onChange={(e) => setBundleDiscount(e.target.value)}
                        />
                      </label>
                    </div>

                    <label className="enroll-field">
                      <span>Qisqa tavsif</span>
                      <input
                        type="text"
                        value={bundleSubtitle}
                        onChange={(e) => setBundleSubtitle(e.target.value)}
                        placeholder="Uşbu paketga kiruvçi kurslar va afzalliklar..."
                        maxLength={240}
                      />
                    </label>

                    <div className="admin-bundle-courses-picker">
                      <span>Paketga kiruvçi kurslarni tanlang (kamida 2 ta):</span>
                      <div className="admin-bundle-checkboxes">
                        {courses.map((c) => {
                          const checked = bundleCourseIds.includes(c.id);
                          return (
                            <label
                              key={c.id}
                              className={`admin-bundle-check-chip ${checked ? "is-checked" : ""}`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setBundleCourseIds((prev) =>
                                      Array.from(new Set([...prev, c.id])),
                                    );
                                  } else {
                                    setBundleCourseIds((prev) =>
                                      prev.filter((id) => id !== c.id),
                                    );
                                  }
                                }}
                              />
                              <span>{c.title}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    <div className="admin-bundle-form-actions">
                      <label className="admin-checkbox-row">
                        <input
                          type="checkbox"
                          checked={bundleActive}
                          onChange={(e) => setBundleActive(e.target.checked)}
                        />
                        <span>Boş sahifada faol körsatiş</span>
                      </label>
                      <div className="admin-toolbar-actions">
                        <button type="submit" className="button-primary admin-compact-save">
                          <Save size={14} />{" "}
                          {bundleDraftId ? "Paketni yangilaş" : "Yangi paket qöşiş"}
                        </button>
                        {bundleDraftId && (
                          <button
                            type="button"
                            className="header-login"
                            onClick={() => {
                              setBundleDraftId(undefined);
                              setBundleTitle("");
                              setBundleSubtitle("");
                              setBundleBadge("SUPER PAKET");
                              setBundleDiscount("25");
                            }}
                          >
                            Bekor
                          </button>
                        )}
                      </div>
                    </div>
                  </form>

                  {bundleFeedback && (
                    <div
                      className={`studio-feedback ${
                        bundleFeedback.type === "error" ? "is-error" : "is-success"
                      }`}
                    >
                      {bundleFeedback.text}
                    </div>
                  )}

                  <div className="admin-promo-list">
                    {bundles.map((b) => {
                      const pricing = computeBundlePricing(b, courses);
                      return (
                        <div key={b.id} className="admin-promo-row">
                          <div className="admin-promo-row-main">
                            <span className="checkout-promo-chip">
                              -{b.discountPercent}% · {pricing.finalText}
                            </span>
                            <div>
                              <strong>{b.title}</strong>
                              <small>
                                {pricing.includedCourses.map((c) => c.title).join(" + ")} ·{" "}
                                <del>{pricing.originalText}</del>
                              </small>
                            </div>
                          </div>
                          <div className="admin-toolbar-actions">
                            <button
                              type="button"
                              className={`admin-status-toggle ${b.active ? "is-live" : "is-soon"}`}
                              onClick={() => {
                                const updated: CourseBundleRecord = {
                                  ...b,
                                  active: !b.active,
                                  updatedAt: new Date().toISOString(),
                                };
                                upsertLocalCourseBundle(updated);
                                if (auth.currentUser && isGoogleAdminEmail(auth.currentUser.email)) {
                                  syncCourseBundleToFirestore(updated).catch(() => {});
                                }
                              }}
                            >
                              {b.active ? "FAOL" : "YAŞIRIN"}
                            </button>
                            <button
                              type="button"
                              className="header-login"
                              onClick={() => {
                                setBundleDraftId(b.id);
                                setBundleTitle(b.title);
                                setBundleSubtitle(b.subtitle);
                                setBundleBadge(b.badge);
                                setBundleDiscount(String(b.discountPercent));
                                setBundleCourseIds(b.courseIds);
                                setBundleActive(b.active);
                              }}
                            >
                              <Edit3 size={13} /> Tahrir
                            </button>
                            <button
                              type="button"
                              className="admin-danger-outline-btn"
                              onClick={() => {
                                deleteLocalCourseBundle(b.id);
                                if (auth.currentUser && isGoogleAdminEmail(auth.currentUser.email)) {
                                  deleteCourseBundleFromFirestore(b.id).catch(() => {});
                                }
                              }}
                            >
                              <Trash2 size={14} /> Oçiriş
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: ACCOUNTS & ENROLLMENTS */}
            {activeTab === "accounts" && (
              <div className="admin-section-stack">
                <div className="admin-toolbar-row">
                  <div className="admin-search-box">
                    <Search size={16} />
                    <input
                      type="text"
                      value={accountSearch}
                      onChange={(e) => setAccountSearch(e.target.value)}
                      placeholder="Ism, email yoki telefon böyiça qidiriş..."
                    />
                  </div>
                  <div className="admin-filter-pills">
                    <button
                      type="button"
                      className={accountFilter === "all" ? "is-active" : ""}
                      onClick={() => setAccountFilter("all")}
                    >
                      Barça hisoblar ({mergedAccounts.length})
                    </button>
                    <button
                      type="button"
                      className={accountFilter === "unlocked" ? "is-active" : ""}
                      onClick={() => setAccountFilter("unlocked")}
                    >
                      Kurs oçilganlar
                    </button>
                    <button
                      type="button"
                      className={accountFilter === "locked" ? "is-active" : ""}
                      onClick={() => setAccountFilter("locked")}
                    >
                      Kutilayotganlar
                    </button>
                    <button
                      type="button"
                      className={
                        accountFilter === "enrollments" ? "is-active" : ""
                      }
                      onClick={() => setAccountFilter("enrollments")}
                    >
                      Arizalar ({enrollments.length})
                    </button>
                  </div>
                </div>

                {accountFilter === "enrollments" ? (
                  <div className="admin-card-panel">
                    <div className="admin-panel-head">
                      <div>
                        <span className="section-kicker">ARIZALAR RÖYXATI</span>
                        <h2>Yozilgan foydalanuvçilar</h2>
                      </div>
                    </div>
                    {enrollments.length === 0 ? (
                      <div className="course-no-uploads-note">
                        <Sparkles size={16} />
                        <span>Hozirça yozilgan arizalar yöq.</span>
                      </div>
                    ) : (
                      <div className="admin-students-list">
                        {enrollments.map((enr) => (
                          <div key={enr.id} className="admin-student-row">
                            <div className="admin-student-meta">
                              <strong>{enr.fullName}</strong>
                              <small>
                                {enr.courseTitle} · {enr.contact}
                                {enr.email ? ` · ${enr.email}` : ""} ·{" "}
                                {formatDateShort(enr.createdAt)}
                              </small>
                              {enr.note && (
                                <small className="admin-note-line">
                                  Izoh: {enr.note}
                                </small>
                              )}
                            </div>
                            <button
                              type="button"
                              className="admin-danger-outline-btn"
                              onClick={() => {
                                setEnrollments(deleteEnrollmentRecord(enr.id));
                              }}
                            >
                              <Trash2 size={14} /> Oçiriş
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="admin-card-panel">
                    <div className="admin-panel-head">
                      <div>
                        <span className="section-kicker">
                          RÖYXATDAN ÖTGAN ÖQUVÇILAR
                        </span>
                        <h2>Hisoblar va umrbod ruxsatlar</h2>
                      </div>
                    </div>

                    {filteredAccounts.length === 0 ? (
                      <div className="course-no-uploads-note">
                        <Sparkles size={16} />
                        <span>
                          Mos keluvçi öquvçi hisobi topilmadi. Öquvçilar
                          röyxatdan ötganda şu yerda paydo böladi.
                        </span>
                      </div>
                    ) : (
                      <div className="admin-students-list">
                        {filteredAccounts.map((acc) => {
                          const purchased = expandCourseIdsWithBundles(
                            acc.purchasedCourseIds,
                          );
                          const chosen = courses.find(
                            (c) => c.id === acc.courseId,
                          );
                          const isDeletingAcc =
                            pendingDeleteAccountId === acc.id;

                          return (
                            <div key={acc.id} className="admin-student-row">
                              <div className="admin-account-top-flex">
                                <div className="admin-account-identity">
                                  <div
                                    className="admin-mini-avatar"
                                    style={
                                      acc.avatarUrl
                                        ? undefined
                                        : {
                                            background: getAvatarGradient(
                                              acc.avatarTheme ?? "ocean",
                                            ),
                                          }
                                    }
                                  >
                                    {acc.avatarUrl ? (
                                      <img src={acc.avatarUrl} alt={acc.name} />
                                    ) : (
                                      getUserInitials(acc.name)
                                    )}
                                  </div>
                                  <div className="admin-student-meta">
                                    <strong>{acc.name}</strong>
                                    <small>
                                      {acc.email} · {acc.contact}
                                    </small>
                                    <small>
                                      Tanlangan: {chosen?.title ?? "Belgilanmagan"} ·{" "}
                                      {formatDateShort(acc.createdAt)}
                                    </small>
                                  </div>
                                </div>

                                <div>
                                  {isDeletingAcc ? (
                                    <div className="admin-inline-confirm">
                                      <button
                                        type="button"
                                        className="admin-danger-btn"
                                        onClick={() => {
                                          setAccounts(
                                            deletePortalAccount(acc.id),
                                          );
                                          setPendingDeleteAccountId(null);
                                        }}
                                      >
                                        Tasdiqlaş
                                      </button>
                                      <button
                                        type="button"
                                        className="header-login"
                                        onClick={() =>
                                          setPendingDeleteAccountId(null)
                                        }
                                      >
                                        Bekor
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      className="admin-danger-outline-btn"
                                      onClick={() =>
                                        setPendingDeleteAccountId(acc.id)
                                      }
                                    >
                                      <Trash2 size={14} /> Hisobni oçiriş
                                    </button>
                                  )}
                                </div>
                              </div>

                              <div className="admin-student-courses">
                                {courses.map((course) => {
                                  const unlocked = purchased.includes(
                                    course.id,
                                  );
                                  return (
                                    <button
                                      key={course.id}
                                      type="button"
                                      className={`admin-course-unlock-btn ${
                                        unlocked ? "is-unlocked" : ""
                                      }`}
                                      onClick={() =>
                                        handleToggleStudentAccess(
                                          acc,
                                          course,
                                          unlocked,
                                        )
                                      }
                                    >
                                      {unlocked ? (
                                        <Unlock size={13} />
                                      ) : (
                                        <Lock size={13} />
                                      )}
                                      <span>{course.title}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3B: TEACHER ACCOUNTS */}
            {activeTab === "teachers" && (
              <div className="admin-section-stack">
                {!adminSessionValid && (
                  <div className="studio-feedback is-error">
                    Ustoz hisoblarini boşqariş uçun maxsus Admin login va
                    paroli bilan{" "}
                    <Link href="/login" style={{ textDecoration: "underline" }}>
                      kiriş sahifasidan
                    </Link>{" "}
                    kiring.
                  </div>
                )}
                <div className="admin-card-panel">
                  <div className="admin-panel-head">
                    <div>
                      <span className="section-kicker">JAMOA BOŞQARUVI</span>
                      <h2>Yangi ustoz hisobini yaratiş</h2>
                      <p>
                        Ustoz umumiy kiriş sahifasidan öz login va paroli
                        bilan kiradi.
                      </p>
                    </div>
                    <button
                      type="button"
                      className="admin-compact-save"
                      onClick={loadTeachers}
                      disabled={teachersLoading}
                    >
                      <RefreshCw size={15} /> Yangilaş
                    </button>
                  </div>
                  <form className="admin-form-grid" onSubmit={createTeacher}>
                    <label className="enroll-field">
                      <span>Ustozning ism-familiyasi</span>
                      <input
                        value={teacherName}
                        onChange={(e) => setTeacherName(e.target.value)}
                        placeholder="Masalan: Aziz Karimov"
                        minLength={2}
                        maxLength={80}
                        required
                      />
                    </label>
                    <label className="enroll-field">
                      <span>Login</span>
                      <input
                        value={teacherLogin}
                        onChange={(e) => setTeacherLogin(e.target.value)}
                        placeholder="aziz.karimov"
                        minLength={3}
                        maxLength={32}
                        pattern="[A-Za-z0-9._-]+"
                        required
                      />
                    </label>
                    <label className="enroll-field">
                      <span>Vaqtinçalik parol (kamida 10 belgi)</span>
                      <input
                        type="password"
                        value={teacherPassword}
                        onChange={(e) => setTeacherPassword(e.target.value)}
                        placeholder="Kuçli vaqtinçalik parol"
                        minLength={10}
                        maxLength={128}
                        autoComplete="new-password"
                        required
                      />
                    </label>
                    <button
                      type="submit"
                      className="button-primary admin-compact-save"
                    >
                      <Plus size={16} /> Ustoz hisobini yaratiş
                    </button>
                  </form>
                  {teacherFeedback && (
                    <div
                      className={`studio-feedback ${teacherFeedback.type === "error" ? "is-error" : "is-success"}`}
                    >
                      {teacherFeedback.text}
                    </div>
                  )}
                </div>
                <div className="admin-card-panel">
                  <div className="admin-panel-head">
                    <div>
                      <span className="section-kicker">USTOZLAR RÖYXATI</span>
                      <h2>Faol va vaqtinça öçirilgan hisoblar</h2>
                    </div>
                    <span className="admin-nav-count">{teachers.length} ta</span>
                  </div>
                  {teachersLoading ? (
                    <div className="portal-loading">Ustozlar yuklanmoqda...</div>
                  ) : teachers.length === 0 ? (
                    <div className="course-no-uploads-note">
                      <Users size={17} />
                      <span>
                        Hozirça ustoz hisobi yöq. Birinçi ustoz hisobini
                        yuqoridagi şakl orqali yarating.
                      </span>
                    </div>
                  ) : (
                    <div className="admin-account-list">
                      {teachers.map((teacher) => (
                        <div key={teacher.id} className="admin-account-row">
                          <div className="admin-account-main">
                            <strong>{teacher.displayName}</strong>
                            <span>@{teacher.login}</span>
                            <small>
                              {teacher.active
                                ? "Faol hisob"
                                : "Kiriş vaqtinça bloklangan"}
                            </small>
                          </div>
                          <button
                            type="button"
                            className="admin-compact-save"
                            onClick={() =>
                              toggleTeacher(teacher.login, !teacher.active)
                            }
                          >
                            {teacher.active ? (
                              <Lock size={14} />
                            ) : (
                              <Unlock size={14} />
                            )}
                            {teacher.active ? "Bloklaş" : "Faollaştiriş"}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: PAYMENTS & QUICK PRICING */}
            {activeTab === "payments" && (
              <div className="admin-section-stack">
                {paymentFeedback && (
                  <div
                    className={`studio-feedback ${
                      paymentFeedback.type === "error"
                        ? "is-error"
                        : "is-success"
                    }`}
                  >
                    {paymentFeedback.text}
                  </div>
                )}

                {/* Quick Price Edit Panel */}
                <div className="admin-card-panel">
                  <div className="admin-panel-head">
                    <div>
                      <span className="section-kicker">
                        TEZKOR NARX BOSQARUVI
                      </span>
                      <h2>Kurs narxlarini bir joyda özgartiriş</h2>
                    </div>
                  </div>
                  <div className="admin-price-grid">
                    {courses.map((course) => (
                      <div key={course.id} className="admin-price-row">
                        <div className="admin-price-course-info">
                          <span className="admin-num-badge">
                            {course.number}
                          </span>
                          <strong>{course.title}</strong>
                        </div>
                        <div className="admin-price-edit-controls">
                          <input
                            type="text"
                            value={priceEdits[course.id] ?? course.oneTimePrice}
                            onChange={(e) =>
                              setPriceEdits((prev) => ({
                                ...prev,
                                [course.id]: e.target.value,
                              }))
                            }
                            aria-label={`${course.title} narxi`}
                          />
                          <button
                            type="button"
                            className="button-primary admin-compact-save"
                            onClick={() => handleQuickSavePrice(course)}
                          >
                            <Save size={14} /> Saqlaş
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Promo Codes & Discounts Manager */}
                <div className="admin-card-panel">
                  <div className="admin-panel-head">
                    <div>
                      <span className="section-kicker">
                        <Tag size={13} /> PROMOKODLAR VA ÇEGIRMALAR
                      </span>
                      <h2>Çegirma promokodlarini boşqariş</h2>
                    </div>
                  </div>

                  <form
                    className="admin-promo-form-grid"
                    onSubmit={handleSavePromoCode}
                  >
                    <label className="enroll-field">
                      <span>Promokod</span>
                      <input
                        type="text"
                        value={promoCodeInput}
                        onChange={(e) =>
                          setPromoCodeInput(e.target.value.toUpperCase())
                        }
                        placeholder="Masalan: LEVEL20"
                        maxLength={24}
                        required
                      />
                    </label>

                    <label className="enroll-field">
                      <span>Çegirma (%)</span>
                      <input
                        type="number"
                        min={5}
                        max={95}
                        value={promoDiscountInput}
                        onChange={(e) => setPromoDiscountInput(e.target.value)}
                        required
                      />
                    </label>

                    <label className="enroll-field">
                      <span>Qaysi kursga</span>
                      <select
                        value={promoCourseId}
                        onChange={(e) => setPromoCourseId(e.target.value)}
                      >
                        <option value="all">Barça kurslar uçun</option>
                        {courses.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.number}. {c.title}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="enroll-field">
                      <span>Tugaş sanasi (ixtiyoriy)</span>
                      <input
                        type="date"
                        value={promoExpiresAt}
                        onChange={(e) => setPromoExpiresAt(e.target.value)}
                      />
                    </label>

                    <label className="enroll-field admin-promo-desc-field">
                      <span>Aksiya izohi (ixtiyoriy)</span>
                      <input
                        type="text"
                        value={promoDescription}
                        onChange={(e) => setPromoDescription(e.target.value)}
                        placeholder="Masalan: Bahorgi maxsus çegirma aksiyasi"
                        maxLength={200}
                      />
                    </label>

                    <div className="admin-promo-submit-col">
                      <button
                        type="submit"
                        className="button-primary admin-compact-save"
                      >
                        <Plus size={15} /> Promokod yaratiş
                      </button>
                    </div>
                  </form>

                  {promoFeedback && (
                    <div
                      className={`studio-feedback ${
                        promoFeedback.type === "error"
                          ? "is-error"
                          : "is-success"
                      }`}
                    >
                      {promoFeedback.text}
                    </div>
                  )}

                  {promoCodes.length === 0 ? (
                    <div className="course-no-uploads-note">
                      <Sparkles size={16} />
                      <span>
                        Hozirça faol promokodlar yöq. Yuqoridagi forma orqali
                        birinçi promokodni yarating.
                      </span>
                    </div>
                  ) : (
                    <div className="admin-promo-list">
                      {promoCodes.map((promo) => {
                        const targetCourse =
                          promo.courseId === "all"
                            ? "Barça kurslar"
                            : courses.find((c) => c.id === promo.courseId)
                                ?.title ?? promo.courseId;
                        return (
                          <div key={promo.id} className="admin-promo-row">
                            <div className="admin-promo-row-main">
                              <span className="checkout-promo-chip">
                                {promo.code} (-{promo.discountPercent}%)
                              </span>
                              <div>
                                <strong>{targetCourse}</strong>
                                <small>
                                  {promo.description || "Çegirma aksiyasi"}
                                  {promo.expiresAt
                                    ? ` · Muddat: ${promo.expiresAt}`
                                    : " · Muddatsiz"}
                                </small>
                              </div>
                            </div>
                            <div className="admin-toolbar-actions">
                              <button
                                type="button"
                                className={`admin-status-toggle ${
                                  promo.active ? "is-live" : "is-soon"
                                }`}
                                onClick={() => handleTogglePromoActive(promo)}
                              >
                                {promo.active ? "FAOL" : "TÖXTATILGAN"}
                              </button>
                              <button
                                type="button"
                                className="admin-danger-outline-btn"
                                onClick={() => handleDeletePromo(promo.id)}
                              >
                                <Trash2 size={14} /> Oçiriş
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Manual Payment Logger + Access */}
                <div className="admin-two-col">
                  <form
                    className="admin-card-panel"
                    onSubmit={handleManualPaymentSubmit}
                  >
                    <div className="admin-panel-head">
                      <div>
                        <span className="section-kicker">TÖLOV QAYD ETIŞ</span>
                        <h2>Tölovni tasdiqlaş va kurs oçiş</h2>
                      </div>
                    </div>

                    {mergedAccounts.length === 0 ? (
                      <div className="course-no-uploads-note">
                        <Sparkles size={16} />
                        <span>Avval öquvçilar röyxatdan ötişi kerak.</span>
                      </div>
                    ) : (
                      <div className="admin-form-stack">
                        <label className="enroll-field">
                          <span>Öquvçi</span>
                          <select
                            value={manualStudentId}
                            onChange={(e) => setManualStudentId(e.target.value)}
                          >
                            {mergedAccounts.map((acc) => (
                              <option key={acc.id} value={acc.id}>
                                {acc.name} ({acc.contact || acc.email})
                              </option>
                            ))}
                          </select>
                        </label>

                        <label className="enroll-field">
                          <span>Kurs</span>
                          <select
                            value={manualCourseId}
                            onChange={(e) => {
                              const cid = e.target.value;
                              setManualCourseId(cid);
                              const found = courses.find((c) => c.id === cid);
                              if (found) setManualAmount(found.oneTimePrice);
                            }}
                          >
                            {courses.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.number}. {c.title} — {c.oneTimePrice}
                              </option>
                            ))}
                          </select>
                        </label>

                        <div className="admin-form-grid">
                          <label className="enroll-field">
                            <span>Summa</span>
                            <input
                              type="text"
                              value={manualAmount}
                              onChange={(e) => setManualAmount(e.target.value)}
                              placeholder="249 000 söm"
                            />
                          </label>
                          <label className="enroll-field">
                            <span>Tölov usuli</span>
                            <select
                              value={manualMethod}
                              onChange={(e) =>
                                setManualMethod(
                                  e.target.value as PaymentRecord["method"],
                                )
                              }
                            >
                              <option value="humo">Humo</option>
                              <option value="visa">Visa</option>
                              <option value="karta">Karta ötkazmasi</option>
                              <option value="naqd">Naqd</option>
                              <option value="admin">Admin tasdiqi</option>
                            </select>
                          </label>
                        </div>

                        <label className="enroll-field">
                          <span>Izoh (ixtiyoriy)</span>
                          <input
                            type="text"
                            value={manualNote}
                            onChange={(e) => setManualNote(e.target.value)}
                            placeholder="Masalan: Çek Telegramda tasdiqlandi"
                          />
                        </label>

                        <button type="submit" className="button-primary">
                          <CheckCircle2 size={16} /> Tölovni tasdiqlaş va
                          umrbod oçiş
                        </button>
                      </div>
                    )}
                  </form>

                  {/* Payment Provider Preparation Settings */}
                  <div className="admin-card-panel">
                    <div className="admin-panel-head">
                      <div>
                        <span className="section-kicker">
                          TÖLOV USULLARI SOZLAMASI
                        </span>
                        <h2>Humo va Visa kartalari</h2>
                      </div>
                    </div>

                    <div className="admin-form-stack">
                      <label className="enroll-field">
                        <span>Admin Telegram manzili</span>
                        <input
                          type="text"
                          value={paymentSettings.adminTelegram}
                          onChange={(e) =>
                            setPaymentSettings({
                              ...paymentSettings,
                              adminTelegram: e.target.value,
                            })
                          }
                        />
                      </label>

                      <div className="admin-form-grid">
                        <label className="enroll-field">
                          <span>Humo qabul kartasi (9860)</span>
                          <input
                            type="text"
                            value={paymentSettings.humoCardNumber}
                            onChange={(e) =>
                              setPaymentSettings({
                                ...paymentSettings,
                                humoCardNumber: e.target.value,
                                cardNumber: e.target.value,
                              })
                            }
                          />
                        </label>
                        <label className="enroll-field">
                          <span>Visa qabul kartasi (Uzum / Visa)</span>
                          <input
                            type="text"
                            value={paymentSettings.visaCardNumber}
                            onChange={(e) =>
                              setPaymentSettings({
                                ...paymentSettings,
                                visaCardNumber: e.target.value,
                              })
                            }
                          />
                        </label>
                      </div>

                      <label className="enroll-field">
                        <span>Karta egasi (F.I.O.)</span>
                        <input
                          type="text"
                          value={paymentSettings.cardHolder}
                          onChange={(e) =>
                            setPaymentSettings({
                              ...paymentSettings,
                              cardHolder: e.target.value,
                            })
                          }
                        />
                      </label>

                      <div className="admin-provider-toggles">
                        <label className="admin-checkbox-row">
                          <input
                            type="checkbox"
                            checked={paymentSettings.humoEnabled}
                            onChange={(e) =>
                              setPaymentSettings({
                                ...paymentSettings,
                                humoEnabled: e.target.checked,
                              })
                            }
                          />
                          <span>Humo kartasi faol</span>
                        </label>
                        <label className="admin-checkbox-row">
                          <input
                            type="checkbox"
                            checked={paymentSettings.visaEnabled}
                            onChange={(e) =>
                              setPaymentSettings({
                                ...paymentSettings,
                                visaEnabled: e.target.checked,
                              })
                            }
                          />
                          <span>Visa kartasi faol</span>
                        </label>
                      </div>

                      {settingsFeedback && (
                        <div className="studio-feedback is-success">
                          {settingsFeedback}
                        </div>
                      )}

                      <button
                        type="button"
                        className="button-primary"
                        onClick={() => {
                          const normalizedSettings = {
                            ...paymentSettings,
                            clickEnabled: false,
                            paymeEnabled: false,
                            paynetEnabled: false,
                            uzcardEnabled: false,
                          };
                          setPaymentSettings(normalizedSettings);
                          savePaymentSettings(normalizedSettings);
                          if (auth.currentUser && isGoogleAdminEmail(auth.currentUser.email)) {
                            syncPaymentConfigToFirestore(normalizedSettings).catch(() => {});
                          }
                          setSettingsFeedback(
                            "Humo va Visa tölov sozlamalari saqlandi.",
                          );
                        }}
                      >
                        <Save size={16} /> Sozlamalarni saqlaş
                      </button>
                    </div>
                  </div>
                </div>

                {/* One-click Lifetime Unlocks & Payment History */}
                <div className="admin-card-panel">
                  <div className="admin-panel-head">
                    <div>
                      <span className="section-kicker">
                        TEZKOR RUXSAT BERIŞ
                      </span>
                      <h2>Öquvçilarga 1 martalik umrbod kiriş</h2>
                    </div>
                    <div className="admin-search-box is-compact">
                      <Search size={15} />
                      <input
                        type="text"
                        value={paymentStudentSearch}
                        onChange={(e) =>
                          setPaymentStudentSearch(e.target.value)
                        }
                        placeholder="Öquvçi qidiriş..."
                      />
                    </div>
                  </div>

                  {paymentFilteredAccounts.length === 0 ? (
                    <div className="course-no-uploads-note">
                      <Sparkles size={16} />
                      <span>Öquvçilar topilmadi.</span>
                    </div>
                  ) : (
                    <div className="admin-students-list">
                      {paymentFilteredAccounts.map((acc) => {
                        const purchased = expandCourseIdsWithBundles(
                          acc.purchasedCourseIds,
                        );
                        return (
                          <div key={acc.id} className="admin-student-row">
                            <div className="admin-student-meta">
                              <strong>{acc.name}</strong>
                              <small>
                                {acc.email} · {acc.contact}
                              </small>
                            </div>
                            <div className="admin-student-courses">
                              {courses.map((course) => {
                                const unlocked = purchased.includes(course.id);
                                return (
                                  <button
                                    key={course.id}
                                    type="button"
                                    className={`admin-course-unlock-btn ${
                                      unlocked ? "is-unlocked" : ""
                                    }`}
                                    onClick={() =>
                                      handleToggleStudentAccess(
                                        acc,
                                        course,
                                        unlocked,
                                      )
                                    }
                                  >
                                    {unlocked ? (
                                      <Unlock size={13} />
                                    ) : (
                                      <Lock size={13} />
                                    )}
                                    <span>{course.title}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="admin-card-panel">
                  <div className="admin-panel-head">
                    <div>
                      <span className="section-kicker">TÖLOVLAR TARIXI</span>
                      <h2>Buyurtmalar va tasdiqlangan tölovlar</h2>
                    </div>
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="button-primary"
                        disabled={webhookActivating}
                        onClick={activateTelegramBotWebhook}
                      >
                        <Sparkles size={14} />{" "}
                        {webhookActivating
                          ? "Ulanmoqda..."
                          : "@level_course_bot (/start) ulaş"}
                      </button>
                      <button
                        type="button"
                        className="header-login"
                        disabled={telegramSyncing}
                        onClick={() => syncTelegramDecisions(true)}
                      >
                        <RefreshCw size={14} />{" "}
                        {telegramSyncing
                          ? "Tekşirilmoqda..."
                          : "Telegram bot qarorlarini sinxronlaş"}
                      </button>
                    </div>
                  </div>
                  {payments.length === 0 ? (
                    <div className="course-no-uploads-note">
                      <Sparkles size={16} />
                      <span>Hali qayd etilgan tölovlar yöq.</span>
                    </div>
                  ) : (
                    <div className="admin-students-list">
                      {payments.map((pay) => (
                        <div key={pay.id} className="admin-student-row">
                          <div className="admin-account-top-flex">
                            <div className="admin-student-meta">
                              <div className="admin-course-badges">
                                <strong>
                                  {pay.studentName} — {pay.courseTitle}
                                </strong>
                                <span
                                  className={`admin-status-toggle ${
                                    pay.status === "confirmed"
                                      ? "is-live"
                                      : pay.status === "rejected"
                                        ? "is-rejected"
                                        : "is-soon"
                                  }`}
                                >
                                  {pay.status === "confirmed"
                                    ? "TASDIQLANGAN"
                                    : pay.status === "rejected"
                                      ? "RAD ETILGAN"
                                      : "KUTILMOQDA"}
                                </span>
                                {pay.promoCode && (
                                  <span className="checkout-promo-chip">
                                    {pay.promoCode}
                                    {pay.discountPercent
                                      ? ` (-${pay.discountPercent}%)`
                                      : ""}
                                  </span>
                                )}
                                {pay.isGift && (
                                  <span className="checkout-promo-chip is-gift-chip">
                                    SOVĞA {pay.generatedGiftCode ? `· ${pay.generatedGiftCode}` : ""}
                                  </span>
                                )}
                                {pay.bundleCourseIds && pay.bundleCourseIds.length > 0 && (
                                  <span className="checkout-promo-chip">
                                    PAKET ({pay.bundleCourseIds.length} kurs)
                                  </span>
                                )}
                              </div>
                              <small>
                                {pay.amountText}
                                {pay.originalAmountText
                                  ? ` (asl narx: ${pay.originalAmountText})`
                                  : ""}{" "}
                                · Usul: {pay.method.toUpperCase()} ·{" "}
                                {pay.studentContact} · {formatDateShort(pay.createdAt)}
                              </small>
                              {pay.note && <small>{pay.note}</small>}
                              {pay.receiptDataUrl && (
                                <button
                                  type="button"
                                  className="admin-receipt-thumb-btn"
                                  onClick={() =>
                                    setPreviewReceipt({
                                      url: pay.receiptDataUrl!,
                                      studentName: pay.studentName,
                                      courseTitle: pay.courseTitle,
                                      fileName: pay.receiptFileName,
                                    })
                                  }
                                >
                                  <img
                                    src={pay.receiptDataUrl}
                                    alt={pay.receiptFileName || "Tölov çeki"}
                                    className="admin-receipt-thumb"
                                  />
                                  <span>
                                    <Eye size={13} /> Çekni kattalaştiriş
                                  </span>
                                </button>
                              )}
                            </div>
                            <div className="admin-toolbar-actions">
                              {pay.status === "pending" && (
                                <>
                                  <button
                                    type="button"
                                    className="button-primary admin-compact-save"
                                    onClick={() => {
                                      const res = confirmPaymentRecord(pay.id);
                                      setPayments(res.payments);
                                      setAccounts(res.accounts);
                                      setReferrals(loadLocalReferrals());
                                      if (
                                        auth.currentUser &&
                                        isGoogleAdminEmail(auth.currentUser.email)
                                      ) {
                                        if (res.generatedGiftVoucher) {
                                          syncGiftVoucherCreateToFirestore(
                                            res.generatedGiftVoucher,
                                          ).catch(() => {});
                                        }
                                        confirmPaymentOrderInFirestore({
                                          ...pay,
                                          note: pay.note || "Admin tomonidan tasdiqlandi",
                                        }).catch(() => {});
                                      }
                                      setPaymentFeedback({
                                        type: "success",
                                        text: res.generatedGiftVoucher
                                          ? `${pay.studentName} uçun sovğa vauçeri tasdiqlandi! Kod: ${res.generatedGiftVoucher.code}`
                                          : `${pay.studentName} uçun “${pay.courseTitle}” tölovi tasdiqlandi va umrbod kiriş oçildi.${
                                              pay.courseId === "computer"
                                                ? " (Office dasturlari kursi ham bepul qöşildi)"
                                                : ""
                                            }`,
                                      });
                                    }}
                                  >
                                    <CheckCircle2 size={14} /> Tasdiqlaş va oçiş
                                  </button>
                                  <button
                                    type="button"
                                    className="admin-danger-outline-btn"
                                    onClick={() => {
                                      const res = rejectPaymentRecord(
                                        pay.id,
                                        "Admin panelidan rad etildi",
                                      );
                                      setPayments(res.payments);
                                      setAccounts(res.accounts);
                                      if (
                                        auth.currentUser &&
                                        isGoogleAdminEmail(auth.currentUser.email)
                                      ) {
                                        rejectPaymentOrderInFirestore(
                                          pay,
                                          "Admin panelidan rad etildi",
                                        ).catch(() => {});
                                      }
                                      setPaymentFeedback({
                                        type: "error",
                                        text: `${pay.studentName} buyurtmasi rad etildi.`,
                                      });
                                    }}
                                  >
                                    <X size={14} /> Rad etiş
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                className="admin-danger-outline-btn"
                                onClick={() => {
                                  setPayments(deletePaymentRecord(pay.id));
                                  if (
                                    auth.currentUser &&
                                    isGoogleAdminEmail(auth.currentUser.email)
                                  ) {
                                    deletePaymentOrderInFirestore(pay.id).catch(
                                      () => {},
                                    );
                                  }
                                }}
                              >
                                <Trash2 size={14} /> Oçiriş
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* #9 Gift Vouchers Generator & Management */}
                <div className="admin-card-panel">
                  <div className="admin-panel-head">
                    <div>
                      <span className="section-kicker">
                        <Gift size={13} /> SOVĞA VAUÇERLARI (GIFT CERTIFICATES)
                      </span>
                      <h2>Tezkor sovğa kodi yaratiş va nazorat qiliş</h2>
                    </div>
                  </div>

                  <form
                    className="admin-promo-form-grid"
                    onSubmit={handleCreateAdminGiftVoucher}
                  >
                    <label className="enroll-field">
                      <span>Kurs yoki paket</span>
                      <select
                        value={voucherTargetCourseId}
                        onChange={(e) => setVoucherTargetCourseId(e.target.value)}
                      >
                        {courses.map((c) => (
                          <option key={c.id} value={c.id}>
                            Kurs: {c.title}
                          </option>
                        ))}
                        {bundles.map((b) => (
                          <option key={b.id} value={b.id}>
                            Paket: {b.title}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="enroll-field">
                      <span>Qabul qiluvçi ismi (ixtiyoriy)</span>
                      <input
                        type="text"
                        value={voucherRecipient}
                        onChange={(e) => setVoucherRecipient(e.target.value)}
                        placeholder="Masalan: Malika Karimova"
                        maxLength={100}
                      />
                    </label>

                    <label className="enroll-field admin-promo-desc-field">
                      <span>Tabrik matni (ixtiyoriy)</span>
                      <input
                        type="text"
                        value={voucherMessage}
                        onChange={(e) => setVoucherMessage(e.target.value)}
                        placeholder="Muvaffaqiyatli örganiş tilaymiz!"
                        maxLength={240}
                      />
                    </label>

                    <div className="admin-promo-submit-col">
                      <button type="submit" className="button-primary admin-compact-save">
                        <Gift size={15} /> Kod yaratiş
                      </button>
                    </div>
                  </form>

                  {voucherFeedback && (
                    <div
                      className={`studio-feedback ${
                        voucherFeedback.type === "error" ? "is-error" : "is-success"
                      }`}
                    >
                      {voucherFeedback.text}
                    </div>
                  )}

                  {giftVouchers.length === 0 ? (
                    <div className="course-no-uploads-note">
                      <Gift size={16} />
                      <span>Hozirça sovğa vauçerlari yaratilmagan.</span>
                    </div>
                  ) : (
                    <div className="admin-promo-list">
                      {giftVouchers.slice(0, 40).map((v) => (
                        <div key={v.code} className="admin-promo-row">
                          <div className="admin-promo-row-main">
                            <span className="checkout-promo-chip">{v.code}</span>
                            <div>
                              <strong>{v.courseTitle}</strong>
                              <small>
                                {v.recipientName ? `Kimga: ${v.recipientName} · ` : ""}
                                {v.status === "redeemed"
                                  ? `Faollaştirildi: ${v.redeemedByName || "Öquvçi"}`
                                  : "Faol · Işlatilmagan"}{" "}
                                · {formatDateShort(v.createdAt)}
                              </small>
                            </div>
                          </div>
                          <div className="admin-toolbar-actions">
                            <button
                              type="button"
                              className="header-login"
                              onClick={async () => {
                                try {
                                  await navigator.clipboard.writeText(v.code);
                                  setCopiedVoucherCode(v.code);
                                  setTimeout(() => setCopiedVoucherCode(null), 1800);
                                } catch {
                                  // ignore
                                }
                              }}
                            >
                              {copiedVoucherCode === v.code ? (
                                <>
                                  <Check size={13} /> Nusxalandi
                                </>
                              ) : (
                                <>
                                  <Copy size={13} /> Nusxa
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              className="admin-danger-outline-btn"
                              onClick={() => deleteGiftVoucherFromFirestore(v.code).catch(() => {})}
                            >
                              <Trash2 size={14} /> Oçiriş
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* #17 Corporate Bulk Requests Management */}
                <div className="admin-card-panel">
                  <div className="admin-panel-head">
                    <div>
                      <span className="section-kicker">
                        <Building2 size={13} /> KORPORATIV VA JAMOAVIY SÖROVLAR
                      </span>
                      <h2>Taşkilotlar arizalari ({corporateRequests.length})</h2>
                    </div>
                  </div>

                  {corpAdminFeedback && (
                    <div
                      className={`studio-feedback ${
                        corpAdminFeedback.type === "error" ? "is-error" : "is-success"
                      }`}
                    >
                      {corpAdminFeedback.text}
                    </div>
                  )}

                  {corporateRequests.length === 0 ? (
                    <div className="course-no-uploads-note">
                      <Building2 size={16} />
                      <span>Hozirça korporativ sörovlar kelib tuşmagan.</span>
                    </div>
                  ) : (
                    <div className="admin-students-list">
                      {corporateRequests.map((reqItem) => (
                        <div key={reqItem.id} className="admin-student-row">
                          <div className="admin-account-top-flex">
                            <div className="admin-student-meta">
                              <div className="admin-course-badges">
                                <strong>{reqItem.organizationName}</strong>
                                <span
                                  className={`admin-status-toggle ${
                                    reqItem.status === "approved"
                                      ? "is-live"
                                      : reqItem.status === "contacted"
                                        ? "is-contacted"
                                        : "is-soon"
                                  }`}
                                >
                                  {reqItem.status === "approved"
                                    ? "TASDIQLANGAN"
                                    : reqItem.status === "contacted"
                                      ? "BOĞLANILDI"
                                      : "YANGI ARIZA"}
                                </span>
                              </div>
                              <small>
                                Mas’ul: {reqItem.contactName} · {reqItem.contactPhone} ·{" "}
                                {reqItem.courseTitle} ({reqItem.seatsCount} ta örin · -
                                {reqItem.discountPercent}%) ·{" "}
                                <strong>{formatSom(reqItem.estimatedTotalSom)}</strong>
                              </small>
                              {reqItem.note && <small>Izoh: {reqItem.note}</small>}
                              {reqItem.voucherCodes.length > 0 && (
                                <div className="admin-corp-vouchers-row">
                                  <span>
                                    Yaratilgan vauçerlar ({reqItem.voucherCodes.length} ta):{" "}
                                    <code>{reqItem.voucherCodes.slice(0, 4).join(", ")}{reqItem.voucherCodes.length > 4 ? " ..." : ""}</code>
                                  </span>
                                  <button
                                    type="button"
                                    className="header-login"
                                    onClick={async () => {
                                      try {
                                        await navigator.clipboard.writeText(
                                          reqItem.voucherCodes.join("\n"),
                                        );
                                        setCorpAdminFeedback({
                                          type: "success",
                                          text: `${reqItem.voucherCodes.length} ta vauçer kodi buferga nusxalandi!`,
                                        });
                                      } catch {
                                        // ignore
                                      }
                                    }}
                                  >
                                    <Copy size={13} /> Barçasini nusxalaş
                                  </button>
                                </div>
                              )}
                            </div>

                            <div className="admin-toolbar-actions">
                              {reqItem.status === "new" && (
                                <button
                                  type="button"
                                  className="header-login"
                                  onClick={() => {
                                    updateCorporateRequestInFirestore({
                                      ...reqItem,
                                      status: "contacted",
                                      updatedAt: new Date().toISOString(),
                                    }).catch(() => {});
                                  }}
                                >
                                  Boğlanildi
                                </button>
                              )}
                              {reqItem.status !== "approved" && (
                                <button
                                  type="button"
                                  className="button-primary admin-compact-save"
                                  onClick={() =>
                                    handleApproveCorporateAndGenerateVouchers(reqItem)
                                  }
                                >
                                  <CheckCircle2 size={14} /> Tasdiqlaş va {Math.min(50, reqItem.seatsCount)} vauçer
                                </button>
                              )}
                              <button
                                type="button"
                                className="admin-danger-outline-btn"
                                onClick={() => {
                                  deleteLocalCorporateRequest(reqItem.id);
                                  deleteCorporateRequestFromFirestore(reqItem.id).catch(
                                    () => {},
                                  );
                                }}
                              >
                                <Trash2 size={14} /> Oçiriş
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 5: TEST RESULTS & CONVENIENCE TOOLS */}
            {activeTab === "tools" && (
              <div className="admin-section-stack">
                {/* #6 Excel/CSV Reports Export */}
                <div className="admin-card-panel">
                  <div className="admin-panel-head">
                    <div>
                      <span className="section-kicker">
                        <FileSpreadsheet size={13} /> EXCEL / CSV HISOBOT EKSPORTI
                      </span>
                      <h2>Moliyaviy va öquvçilar hisobotlarini yuklab oliş</h2>
                    </div>
                  </div>
                  <div className="admin-csv-export-grid">
                    <button
                      type="button"
                      className="admin-quick-btn"
                      onClick={handleExportPaymentsCsv}
                    >
                      <FileSpreadsheet size={18} />
                      <div>
                        <strong>Tölovlar hisoboti (.csv)</strong>
                        <small>{payments.length} ta buyurtma va tuşum</small>
                      </div>
                    </button>
                    <button
                      type="button"
                      className="admin-quick-btn"
                      onClick={handleExportStudentsCsv}
                    >
                      <Users size={18} />
                      <div>
                        <strong>Öquvçilar bazasi (.csv)</strong>
                        <small>{mergedAccounts.length} ta hisob va oçiq kurslar</small>
                      </div>
                    </button>
                    <button
                      type="button"
                      className="admin-quick-btn"
                      onClick={handleExportReferralsCsv}
                    >
                      <Gift size={18} />
                      <div>
                        <strong>Referal statistikasi (.csv)</strong>
                        <small>{referrals.length} ta referal hamkor</small>
                      </div>
                    </button>
                    <button
                      type="button"
                      className="admin-quick-btn"
                      onClick={handleExportGiftAndCorporateCsv}
                    >
                      <Building2 size={18} />
                      <div>
                        <strong>Vauçer va Korporativ (.csv)</strong>
                        <small>
                          {giftVouchers.length} vauçer · {corporateRequests.length} sörov
                        </small>
                      </div>
                    </button>
                  </div>
                </div>

                {/* #6 Broadcast Announcements Manager */}
                <div className="admin-card-panel">
                  <div className="admin-panel-head">
                    <div>
                      <span className="section-kicker">
                        <Megaphone size={13} /> OMMAVIY E’LONLAR VA BILDIRIŞNOMALAR
                      </span>
                      <h2>Barça öquvçilarga xabar yuboriş</h2>
                    </div>
                  </div>

                  <form className="admin-form-stack" onSubmit={handleCreateAnnouncement}>
                    <div className="admin-form-grid">
                      <label className="enroll-field">
                        <span>E’lon sarlavhasi</span>
                        <input
                          type="text"
                          value={annTitle}
                          onChange={(e) => setAnnTitle(e.target.value)}
                          placeholder="Masalan: Yangi Python darslari yuklandi!"
                          maxLength={120}
                          required
                        />
                      </label>
                      <label className="enroll-field">
                        <span>Kimlarga körinadi</span>
                        <select
                          value={annAudience}
                          onChange={(e) => setAnnAudience(e.target.value)}
                        >
                          <option value="all">Barça öquvçilarga</option>
                          {courses.map((c) => (
                            <option key={c.id} value={c.id}>
                              Faqat: {c.title}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <div className="admin-form-grid">
                      <label className="enroll-field">
                        <span>Xabar matni</span>
                        <input
                          type="text"
                          value={annMessage}
                          onChange={(e) => setAnnMessage(e.target.value)}
                          placeholder="Qisqa va aniq bildirişnoma matni..."
                          maxLength={400}
                          required
                        />
                      </label>
                      <label className="enroll-field">
                        <span>Ötiş havolasi (ixtiyoriy)</span>
                        <input
                          type="text"
                          value={annHref}
                          onChange={(e) => setAnnHref(e.target.value)}
                          placeholder="Masalan: /courses/ai yoki /#bundles"
                          maxLength={180}
                        />
                      </label>
                    </div>

                    {annFeedback && (
                      <div
                        className={`studio-feedback ${
                          annFeedback.type === "error" ? "is-error" : "is-success"
                        }`}
                      >
                        {annFeedback.text}
                      </div>
                    )}

                    <div>
                      <button type="submit" className="button-primary">
                        <Megaphone size={15} /> E’lonni tarqatiş
                      </button>
                    </div>
                  </form>

                  {announcements.length > 0 && (
                    <div className="admin-promo-list admin-ann-list">
                      {announcements.map((ann) => (
                        <div key={ann.id} className="admin-promo-row">
                          <div className="admin-promo-row-main">
                            <span className="checkout-promo-chip">
                              {ann.audience === "all"
                                ? "BARÇAGA"
                                : courses.find((c) => c.id === ann.audience)?.title ?? ann.audience}
                            </span>
                            <div>
                              <strong>{ann.title}</strong>
                              <small>
                                {ann.message} · {formatDateShort(ann.createdAt)}
                              </small>
                            </div>
                          </div>
                          <div className="admin-toolbar-actions">
                            <button
                              type="button"
                              className={`admin-status-toggle ${ann.active ? "is-live" : "is-soon"}`}
                              onClick={() => {
                                const updated: BroadcastAnnouncement = {
                                  ...ann,
                                  active: !ann.active,
                                  updatedAt: new Date().toISOString(),
                                };
                                upsertLocalAnnouncement(updated);
                                if (auth.currentUser && isGoogleAdminEmail(auth.currentUser.email)) {
                                  syncBroadcastAnnouncementToFirestore(updated).catch(() => {});
                                }
                              }}
                            >
                              {ann.active ? "FAOL" : "ÖÇIRILGAN"}
                            </button>
                            <button
                              type="button"
                              className="admin-danger-outline-btn"
                              onClick={() => {
                                deleteLocalAnnouncement(ann.id);
                                if (auth.currentUser && isGoogleAdminEmail(auth.currentUser.email)) {
                                  deleteBroadcastAnnouncementFromFirestore(ann.id).catch(() => {});
                                }
                              }}
                            >
                              <Trash2 size={14} /> Oçiriş
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="admin-card-panel">
                  <div className="admin-panel-head">
                    <div>
                      <span className="section-kicker">QULAYLIK VOSITALARI</span>
                      <h2>Zaxira nusxa va tizim boşqaruvi</h2>
                    </div>
                  </div>
                  <div className="admin-quick-grid">
                    <button
                      type="button"
                      className="admin-quick-btn"
                      onClick={handleExportBackup}
                    >
                      <Download size={18} />
                      <div>
                        <strong>Zaxira nusxa (JSON) yuklab oliş</strong>
                        <small>Kurslar, hisoblar va tölovlar arxivi</small>
                      </div>
                    </button>
                    <Link href="/portal" className="admin-quick-btn">
                      <GraduationCap size={18} />
                      <div>
                        <strong>Ustoz paneliga ötiş</strong>
                        <small>Videodars va 20 ta testni yuklaş</small>
                      </div>
                    </Link>
                    <button
                      type="button"
                      className="admin-quick-btn"
                      onClick={() => {
                        saveQuizAttempts([]);
                        setAttempts([]);
                      }}
                    >
                      <RotateCcw size={18} />
                      <div>
                        <strong>Test natijalari tarixini tozalaş</strong>
                        <small>Hozirda {attempts.length} ta natija saqlangan</small>
                      </div>
                    </button>
                  </div>
                </div>

                <div className="admin-card-panel">
                  <div className="admin-panel-head">
                    <div>
                      <span className="section-kicker">
                        <ClipboardList size={14} /> TEST NATIJALARI
                      </span>
                      <h2>Öquvçilar topşirgan 20 talik testlar</h2>
                    </div>
                  </div>
                  {attempts.length === 0 ? (
                    <div className="course-no-uploads-note">
                      <Sparkles size={16} />
                      <span>Hali test topşirilmagan.</span>
                    </div>
                  ) : (
                    <div className="admin-students-list">
                      {attempts.slice(0, 30).map((att) => {
                        const course = courses.find(
                          (c) => c.id === att.courseId,
                        );
                        const pct = Math.round((att.score / att.total) * 100);
                        return (
                          <div key={att.id} className="admin-student-row">
                            <div className="admin-account-top-flex">
                              <div className="admin-student-meta">
                                <strong>
                                  {att.studentName} —{" "}
                                  {course?.title ?? att.courseId}
                                </strong>
                                <small>
                                  Natija: {att.score} / {att.total} ({pct}%) ·{" "}
                                  {formatDateShort(att.completedAt)}
                                </small>
                              </div>
                              <span
                                className={`lesson-badge ${
                                  pct >= 70 ? "is-ready" : "is-preparing"
                                }`}
                              >
                                {pct}%
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {previewReceipt && (
        <div
          className="academy-modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewReceipt(null);
          }}
        >
          <div
            className="academy-modal receipt-lightbox-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Tölov çeki"
          >
            <div className="academy-modal-header">
              <div>
                <span className="section-kicker">TÖLOV ÇEKI SKRINŞOTI</span>
                <h2>
                  {previewReceipt.studentName} — {previewReceipt.courseTitle}
                </h2>
              </div>
              <button
                type="button"
                className="academy-modal-close"
                aria-label="Oynani yopiş"
                onClick={() => setPreviewReceipt(null)}
              >
                <X size={20} />
              </button>
            </div>
            <div className="academy-modal-body receipt-lightbox-body">
              <img
                src={previewReceipt.url}
                alt={previewReceipt.fileName || "Tölov çeki"}
                className="receipt-lightbox-img"
              />
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={<div className="portal-loading">Admin paneli yuklanmoqda...</div>}
    >
      <AdminPanelContent />
    </Suspense>
  );
}
