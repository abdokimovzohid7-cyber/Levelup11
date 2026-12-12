"use client";

import type { User } from "firebase/auth";
import {
  Timestamp,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import {
  AvatarPresetId,
  BadgeId,
  BroadcastAnnouncement,
  COURSE_BUNDLES,
  CorporateRequestRecord,
  CourseBundleRecord,
  CourseCertificate,
  CourseForumPostRecord,
  CourseForumReplyRecord,
  CourseId,
  CourseInfo,
  CourseReviewRecord,
  CustomQuizQuestionRecord,
  DEFAULT_COURSE_BUNDLES,
  DEFAULT_PAYMENT_SETTINGS,
  ForumTopicTag,
  GiftVoucherRecord,
  LessonBookmarkRecord,
  LessonCommentRecord,
  LessonProgressRecord,
  PORTAL_LESSONS_EVENT,
  PaymentRecord,
  PaymentSettings,
  PortalLesson,
  PortalUser,
  PromoCodeRecord,
  REFERRAL_BONUS_SOM,
  REFERRAL_DISCOUNT_PERCENT,
  ReferralRecord,
  UserGamificationRecord,
  UserNotificationRecord,
  UserNotificationType,
  applyAnnouncementsToLocalNotifications,
  buildPersonalReferralCode,
  computeLevelFromXp,
  createLocalGiftVoucher,
  deleteLocalAnnouncement,
  deleteLocalCourseBundle,
  deleteLocalForumPost,
  deleteLocalForumReply,
  deleteLocalQuizQuestion,
  expandCourseIdsWithBundles,
  generateGiftVoucherCode,
  loadCertificates,
  loadCourseBundles,
  loadCourseReviews,
  loadCourses,
  loadLessonProgressMap,
  loadLocalAnnouncements,
  loadLocalBookmarks,
  loadLocalCorporateRequests,
  loadLocalForumPosts,
  loadLocalForumReplies,
  loadLocalGamification,
  loadLocalGiftVouchers,
  loadLocalNotifications,
  loadLocalQuizQuestions,
  loadPaymentSettings,
  loadPaymentRecords,
  loadPortalLessons,
  loadPortalUser,
  loadPromoCodes,
  mergeBuiltInCourses,
  normalizeGiftVoucherCode,
  normalizePromoCode,
  normalizeReferralCode,
  saveCertificates,
  saveCourseBundles,
  saveCourseReviews,
  saveCourses,
  saveLessonProgressMap,
  saveLocalAnnouncements,
  saveLocalBookmarks,
  saveLocalCorporateRequests,
  saveLocalForumPosts,
  saveLocalForumReplies,
  saveLocalGamification,
  saveLocalGiftVouchers,
  saveLocalLeaderboard,
  saveLocalNotifications,
  saveLocalQuizQuestions,
  savePaymentRecords,
  savePaymentSettings,
  savePortalLessons,
  savePortalUser,
  savePromoCodes,
  upsertLocalAnnouncement,
  upsertLocalCertificate,
  upsertLocalCorporateRequest,
  upsertLocalCourseBundle,
  upsertLocalCourseReview,
  upsertLocalForumPost,
  upsertLocalForumReply,
  upsertLocalGiftVoucher,
  upsertLocalLeaderboardEntry,
  upsertLocalLessonProgress,
  upsertLocalQuizQuestion,
  upsertLocalReferralRecord,
} from "@/lib/academy-data";
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
  isGoogleAdminEmail,
} from "@/lib/firebase-client";
import {
  RedeemedGameCoupon,
  WinterGameLeaderboardEntry,
  WinterGameWallet,
  hydrateWinterGameWalletFromCloud,
  loadLocalWinterLeaderboard,
  loadWinterGameWallet,
  saveLocalWinterLeaderboard,
  upsertLocalWinterLeaderboardEntry,
} from "@/lib/winter-game-store";

export function sanitizeFirestoreId(raw: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_\-]/g, "-");
  return (cleaned || `id-${Date.now()}`).slice(0, 120);
}

function boundStr(value: unknown, maxLen: number, fallback = ""): string {
  const s = typeof value === "string" ? value : fallback;
  return s.slice(0, maxLen);
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === "string") return val;
  if (val && typeof val === "object" && "toDate" in val && typeof (val as { toDate: () => Date }).toDate === "function") {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

function buildCourseDocPayload(course: CourseInfo) {
  const id = sanitizeFirestoreId(course.id);
  const outcomes = (course.outcomes ?? [])
    .filter((o) => typeof o === "string" && o.trim().length > 0)
    .slice(0, 24)
    .map((o) => o.slice(0, 300));
  const modules = (course.modules ?? []).slice(0, 40).map((m, idx) => ({
    id: boundStr(m.id || `${id}-${idx + 1}`, 80),
    title: boundStr(m.title || `${idx + 1}-dars`, 140),
    summary: boundStr(m.summary || "", 400),
    duration: boundStr(m.duration || "40 daqiqa", 60),
  }));

  return {
    id,
    number: boundStr(course.number || "01", 16),
    title: boundStr(course.title || "Kurs", 120),
    tag: boundStr(course.tag || "KURS", 60),
    description: boundStr(course.description || course.title, 400),
    fullDescription: boundStr(course.fullDescription || course.description || course.title, 1600),
    image: boundStr(course.image || "/images/course-computer-akiro.png", 250000),
    iconKey: boundStr(course.iconKey ?? "", 40),
    duration: boundStr(course.duration || "4 hafta", 60),
    level: boundStr(course.level || "0 dan", 60),
    format: boundStr(course.format || "Onlayn", 60),
    oneTimePrice: boundStr(course.oneTimePrice || "249 000 söm", 60),
    comingSoon: Boolean(course.comingSoon),
    trialVideoTitle: boundStr(course.trialVideoTitle ?? "", 140),
    trialVideoDescription: boundStr(course.trialVideoDescription ?? "", 600),
    trialVideoSourceType: boundStr(course.trialVideoSourceType ?? "", 20),
    trialVideoRef: boundStr(course.trialVideoRef ?? "", 1000),
    trialVideoFileName: boundStr(course.trialVideoFileName ?? "", 160),
    outcomes,
    modules,
    updatedAt: serverTimestamp(),
  };
}

function buildLessonDocPayload(lesson: PortalLesson) {
  const id = sanitizeFirestoreId(lesson.id);
  const courseId = sanitizeFirestoreId(lesson.courseId);
  const questions = (lesson.questions ?? []).slice(0, 25).map((q, idx) => ({
    id: typeof q.id === "number" ? q.id : idx + 1,
    prompt: boundStr(q.prompt, 400),
    options: [
      boundStr(q.options?.[0] ?? "A", 200),
      boundStr(q.options?.[1] ?? "B", 200),
      boundStr(q.options?.[2] ?? "C", 200),
      boundStr(q.options?.[3] ?? "D", 200),
    ],
    correctIndex:
      typeof q.correctIndex === "number" && q.correctIndex >= 0 && q.correctIndex <= 3
        ? q.correctIndex
        : 0,
    explanation: boundStr(q.explanation ?? "", 400),
  }));

  return {
    id,
    courseId,
    moduleNumber: Math.max(1, Math.min(100, Math.round(lesson.moduleNumber || 1))),
    title: boundStr(lesson.title || "Dars", 140),
    shortDescription: boundStr(lesson.shortDescription || "Dars tavsifi", 1000),
    status: lesson.status === "ready" ? "ready" : "preparing",
    videoSourceType: boundStr(lesson.videoSourceType ?? "", 20),
    videoRef: boundStr(lesson.videoRef ?? "", 1000),
    videoFileName: boundStr(lesson.videoFileName ?? "", 160),
    questions,
    updatedAt: serverTimestamp(),
  };
}

function buildPaymentConfigPayload(settings: PaymentSettings) {
  return {
    lifetimeNote: boundStr(settings.lifetimeNote, 400),
    adminTelegram: boundStr(settings.adminTelegram, 80),
    cardNumber: boundStr(settings.cardNumber, 60),
    cardHolder: boundStr(settings.cardHolder, 100),
    uzcardCardNumber: boundStr(settings.uzcardCardNumber, 60),
    humoCardNumber: boundStr(settings.humoCardNumber, 60),
    visaCardNumber: boundStr(settings.visaCardNumber, 60),
    paymeEnabled: Boolean(settings.paymeEnabled),
    clickEnabled: Boolean(settings.clickEnabled),
    paynetEnabled: Boolean(settings.paynetEnabled),
    humoEnabled: Boolean(settings.humoEnabled),
    uzcardEnabled: Boolean(settings.uzcardEnabled),
    visaEnabled: Boolean(settings.visaEnabled),
    cardEnabled: Boolean(settings.cardEnabled),
    updatedAt: serverTimestamp(),
  };
}

export async function syncPublicCatalogFromFirestore(): Promise<{
  remoteCoursesCount: number;
}> {
  if (typeof window === "undefined") return { remoteCoursesCount: 0 };
  let remoteCoursesCount = 0;
  try {
    const coursesSnap = await getDocs(
      query(collection(db, "courses"), where("id", ">=", ""), limit(40)),
    );
    remoteCoursesCount = coursesSnap.size;
    if (!coursesSnap.empty) {
      const remoteCourses: CourseInfo[] = coursesSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: String(data.id || d.id),
          number: String(data.number || "01"),
          title: String(data.title || ""),
          tag: String(data.tag || "KURS"),
          description: String(data.description || ""),
          fullDescription: String(data.fullDescription || ""),
          image: String(data.image || "/images/course-computer-akiro.png"),
          iconKey: data.iconKey ? String(data.iconKey) : undefined,
          duration: String(data.duration || ""),
          level: String(data.level || ""),
          format: String(data.format || "Onlayn"),
          oneTimePrice: String(data.oneTimePrice || "249 000 söm"),
          comingSoon: Boolean(data.comingSoon),
          trialVideoTitle: data.trialVideoTitle ? String(data.trialVideoTitle) : undefined,
          trialVideoDescription: data.trialVideoDescription
            ? String(data.trialVideoDescription)
            : undefined,
          trialVideoSourceType:
            data.trialVideoSourceType === "url" || data.trialVideoSourceType === "indexeddb"
              ? data.trialVideoSourceType
              : null,
          trialVideoRef: data.trialVideoRef ? String(data.trialVideoRef) : undefined,
          trialVideoFileName: data.trialVideoFileName
            ? String(data.trialVideoFileName)
            : undefined,
          outcomes: Array.isArray(data.outcomes) ? data.outcomes.map(String) : [],
          modules: Array.isArray(data.modules) ? data.modules : [],
        };
      });
      remoteCourses.sort((a, b) => a.number.localeCompare(b.number));
      saveCourses(mergeBuiltInCourses(remoteCourses));
    }

    const lessonsSnap = await getDocs(
      query(collection(db, "lessons"), where("courseId", ">=", ""), limit(150)),
    );
    if (!lessonsSnap.empty) {
      const localLessons = loadPortalLessons();
      const localById = new Map(localLessons.map((l) => [l.id, l]));
      const remoteLessons: PortalLesson[] = lessonsSnap.docs.map((d) => {
        const data = d.data();
        const id = String(data.id || d.id);
        const existingLocal = localById.get(id);
        const remoteSource =
          data.videoSourceType === "url" || data.videoSourceType === "indexeddb"
            ? data.videoSourceType
            : null;
        return {
          id,
          courseId: String(data.courseId || ""),
          moduleNumber: Number(data.moduleNumber || 1),
          title: String(data.title || ""),
          shortDescription: String(data.shortDescription || ""),
          status: data.status === "ready" ? "ready" : "preparing",
          videoSourceType: remoteSource ?? existingLocal?.videoSourceType ?? null,
          videoRef:
            typeof data.videoRef === "string" && data.videoRef
              ? data.videoRef
              : existingLocal?.videoRef ?? "",
          videoFileName: data.videoFileName
            ? String(data.videoFileName)
            : existingLocal?.videoFileName,
          updatedAt: toIsoString(data.updatedAt),
          questions: Array.isArray(data.questions) ? data.questions : [],
        };
      });
      const remoteIds = new Set(remoteLessons.map((l) => l.id));
      const merged = [
        ...remoteLessons,
        ...localLessons.filter((l) => !remoteIds.has(l.id)),
      ];
      savePortalLessons(merged);
      window.dispatchEvent(new Event(PORTAL_LESSONS_EVENT));
    }

    const paymentCfgSnap = await getDoc(doc(db, "paymentConfig", "public"));
    if (paymentCfgSnap.exists()) {
      const data = paymentCfgSnap.data();
      savePaymentSettings({
        ...DEFAULT_PAYMENT_SETTINGS,
        lifetimeNote: String(data.lifetimeNote ?? DEFAULT_PAYMENT_SETTINGS.lifetimeNote),
        adminTelegram: String(data.adminTelegram ?? DEFAULT_PAYMENT_SETTINGS.adminTelegram),
        cardNumber: String(data.cardNumber ?? DEFAULT_PAYMENT_SETTINGS.cardNumber),
        cardHolder: String(data.cardHolder ?? DEFAULT_PAYMENT_SETTINGS.cardHolder),
        uzcardCardNumber: String(
          data.uzcardCardNumber ?? DEFAULT_PAYMENT_SETTINGS.uzcardCardNumber,
        ),
        humoCardNumber: String(
          data.humoCardNumber ?? DEFAULT_PAYMENT_SETTINGS.humoCardNumber,
        ),
        visaCardNumber: String(
          data.visaCardNumber ?? DEFAULT_PAYMENT_SETTINGS.visaCardNumber,
        ),
        paymeEnabled: Boolean(data.paymeEnabled ?? false),
        clickEnabled: Boolean(data.clickEnabled ?? false),
        paynetEnabled: Boolean(data.paynetEnabled ?? false),
        humoEnabled: Boolean(data.humoEnabled ?? true),
        uzcardEnabled: Boolean(data.uzcardEnabled ?? false),
        visaEnabled: Boolean(data.visaEnabled ?? true),
        cardEnabled: Boolean(data.cardEnabled ?? true),
      });
    }

    await Promise.all([
      syncPromoCodesFromFirestore().catch(() => {}),
      syncCourseReviewsFromFirestore().catch(() => {}),
    ]);
    return { remoteCoursesCount };
  } catch (error) {
    console.warn("Public catalog sync skipped:", error);
    return { remoteCoursesCount };
  }
}

export async function syncCourseToFirestore(course: CourseInfo): Promise<void> {
  if (!auth.currentUser) return;
  const id = sanitizeFirestoreId(course.id);
  const path = `courses/${id}`;
  try {
    await setDoc(doc(db, "courses", id), buildCourseDocPayload(course), {
      merge: false,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCourseFromFirestore(courseId: string): Promise<void> {
  if (!auth.currentUser) return;
  const id = sanitizeFirestoreId(courseId);
  const path = `courses/${id}`;
  try {
    await deleteDoc(doc(db, "courses", id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncLessonToFirestore(lesson: PortalLesson): Promise<void> {
  if (!auth.currentUser) return;
  const id = sanitizeFirestoreId(lesson.id);
  const path = `lessons/${id}`;
  try {
    await setDoc(doc(db, "lessons", id), buildLessonDocPayload(lesson), {
      merge: false,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteLessonFromFirestore(lessonId: string): Promise<void> {
  if (!auth.currentUser) return;
  const id = sanitizeFirestoreId(lessonId);
  const path = `lessons/${id}`;
  try {
    await deleteDoc(doc(db, "lessons", id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncPaymentConfigToFirestore(
  settings: PaymentSettings,
): Promise<void> {
  if (!auth.currentUser) return;
  const path = "paymentConfig/public";
  try {
    await setDoc(doc(db, "paymentConfig", "public"), buildPaymentConfigPayload(settings), {
      merge: false,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function buildCourseBundleDocPayload(bundle: CourseBundleRecord) {
  const id = sanitizeFirestoreId(bundle.id);
  const safeCourses = Array.from(new Set(bundle.courseIds))
    .map((cid) => sanitizeFirestoreId(cid))
    .slice(0, 12);
  return {
    id,
    title: boundStr(bundle.title, 120, "Kurs paketi"),
    subtitle: boundStr(bundle.subtitle ?? "", 240),
    badge: boundStr(bundle.badge ?? "", 40),
    courseIds: safeCourses.length >= 2 ? safeCourses : ["computer", "office"],
    discountPercent: Math.max(5, Math.min(80, Math.round(bundle.discountPercent || 15))),
    active: Boolean(bundle.active),
    createdAt: boundStr(bundle.createdAt || new Date().toISOString(), 60),
    updatedAt: serverTimestamp(),
  };
}

export async function syncAllCatalogToFirestore(): Promise<{
  coursesCount: number;
  lessonsCount: number;
}> {
  if (!auth.currentUser) {
    throw new Error("Avval Admin Google hisobi bilan ulaning.");
  }
  const courses = loadCourses();
  const lessons = loadPortalLessons();
  const paymentSettings = loadPaymentSettings();
  const bundles = loadCourseBundles();
  const adminPromos = loadPromoCodes().filter((p) => p.source !== "winter_game");

  const batch = writeBatch(db);
  courses.forEach((course) => {
    const id = sanitizeFirestoreId(course.id);
    batch.set(doc(db, "courses", id), buildCourseDocPayload(course));
  });
  lessons.forEach((lesson) => {
    const id = sanitizeFirestoreId(lesson.id);
    batch.set(doc(db, "lessons", id), buildLessonDocPayload(lesson));
  });
  batch.set(
    doc(db, "paymentConfig", "public"),
    buildPaymentConfigPayload(paymentSettings),
  );

  try {
    await batch.commit();
    // Sync bundles & promo codes individually so existing docs preserve immutable createdAt
    await Promise.allSettled([
      ...bundles.map((bundle) => syncCourseBundleToFirestore(bundle)),
      ...adminPromos.map((promo) => savePromoCodeToFirestore(promo)),
    ]);
    return { coursesCount: courses.length, lessonsCount: lessons.length };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, "courses/lessons/paymentConfig");
  }
}

export async function upsertFirebaseUserProfile(
  firebaseUser: User,
  overrides?: {
    name?: string;
    contact?: string;
    courseId?: CourseId;
    goal?: string;
    referredByCode?: string;
  },
): Promise<PortalUser> {
  const uid = sanitizeFirestoreId(firebaseUser.uid);
  const publicPath = `users/${uid}`;
  const privatePath = `users/${uid}/private/info`;
  const adminRole = isGoogleAdminEmail(firebaseUser.email);

  const localUser = loadPortalUser();
  let isDbAdmin = adminRole;
  if (!isDbAdmin) {
    try {
      const adminDoc = await getDoc(doc(db, "admins", uid));
      isDbAdmin = adminDoc.exists();
    } catch {
      isDbAdmin = false;
    }
  }

  let publicSnap;
  let privateSnap;
  try {
    [publicSnap, privateSnap] = await Promise.all([
      getDoc(doc(db, "users", uid)),
      getDoc(doc(db, "users", uid, "private", "info")),
    ]);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, publicPath);
  }

  const fallbackName = boundStr(
    overrides?.name?.trim() ||
      firebaseUser.displayName?.trim() ||
      localUser?.name ||
      firebaseUser.email?.split("@")[0] ||
      "Öquvçi",
    100,
    "Öquvçi",
  );
  const fallbackEmail = boundStr(firebaseUser.email ?? localUser?.email ?? "", 160);
  const fallbackContact = boundStr(
    overrides?.contact?.trim() || localUser?.contact || fallbackEmail || "Google hisob",
    120,
  );
  const fallbackCourseId = boundStr(
    overrides?.courseId || localUser?.courseId || "computer",
    64,
  );
  const generatedRefCode = buildPersonalReferralCode(fallbackName, uid);
  const cleanReferredBy = normalizeReferralCode(
    overrides?.referredByCode || localUser?.referredByCode || "",
  );
  const safeReferredBy =
    cleanReferredBy.length >= 4 && cleanReferredBy !== generatedRefCode
      ? cleanReferredBy
      : "";

  if (!publicSnap.exists()) {
    const publicPayload = {
      uid,
      name: fallbackName.length >= 2 ? fallbackName : "Öquvçi",
      role: isDbAdmin ? "instructor" : "student",
      courseId: fallbackCourseId,
      purchasedCourseIds: [] as string[],
      avatarTheme: isDbAdmin ? "cobalt" : localUser?.avatarTheme ?? "ocean",
      avatarUrl: boundStr(localUser?.avatarUrl ?? firebaseUser.photoURL ?? "", 250000),
      referralCode: generatedRefCode,
      referredByCode: safeReferredBy,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, "users", uid), publicPayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, publicPath);
    }
  } else if (!publicSnap.data()?.referralCode || (safeReferredBy && !publicSnap.data()?.referredByCode)) {
    const patchData: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (!publicSnap.data()?.referralCode) {
      patchData.referralCode = generatedRefCode;
    }
    if (safeReferredBy && !publicSnap.data()?.referredByCode) {
      patchData.referredByCode = safeReferredBy;
    }
    try {
      await updateDoc(doc(db, "users", uid), patchData);
    } catch {
      // Non-fatal
    }
  }

  if (!privateSnap.exists()) {
    const privatePayload = {
      uid,
      email: fallbackEmail,
      contact: fallbackContact,
      goal: boundStr(overrides?.goal ?? localUser?.goal ?? "", 240),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, "users", uid, "private", "info"), privatePayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, privatePath);
    }
  }

  const pubData = publicSnap.exists() ? publicSnap.data() : null;
  const privData = privateSnap.exists() ? privateSnap.data() : null;

  const portalUser: PortalUser = {
    id: uid,
    name: String(pubData?.name || fallbackName),
    email: String(privData?.email || fallbackEmail),
    contact: String(privData?.contact || fallbackContact),
    role:
      isDbAdmin || pubData?.role === "instructor" ? "instructor" : "student",
    courseId: String(pubData?.courseId || fallbackCourseId),
    purchasedCourseIds: expandCourseIdsWithBundles(
      Array.isArray(pubData?.purchasedCourseIds)
        ? pubData.purchasedCourseIds.map(String)
        : [],
    ),
    avatarTheme: (pubData?.avatarTheme as AvatarPresetId) || (isDbAdmin ? "cobalt" : "ocean"),
    avatarUrl:
      typeof pubData?.avatarUrl === "string" && pubData.avatarUrl
        ? pubData.avatarUrl
        : firebaseUser.photoURL || undefined,
    goal: typeof privData?.goal === "string" ? privData.goal : undefined,
    referralCode: pubData?.referralCode
      ? normalizeReferralCode(String(pubData.referralCode))
      : generatedRefCode,
    referredByCode: pubData?.referredByCode
      ? normalizeReferralCode(String(pubData.referredByCode))
      : safeReferredBy || undefined,
    createdAt: pubData?.createdAt ? toIsoString(pubData.createdAt) : new Date().toISOString(),
  };

  savePortalUser(portalUser);
  return portalUser;
}

export async function updateFirebaseUserProfile(
  uid: string,
  fields: {
    name: string;
    email: string;
    contact: string;
    courseId?: CourseId;
    avatarTheme?: AvatarPresetId;
    avatarUrl?: string;
    goal?: string;
  },
): Promise<void> {
  const safeUid = sanitizeFirestoreId(uid);
  if (!auth.currentUser || auth.currentUser.uid !== safeUid) return;

  try {
    await updateDoc(doc(db, "users", safeUid), {
      name: boundStr(fields.name.trim(), 100, "Öquvçi"),
      courseId: boundStr(fields.courseId ?? "computer", 64),
      avatarTheme: boundStr(fields.avatarTheme ?? "ocean", 32),
      avatarUrl: boundStr(fields.avatarUrl ?? "", 250000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${safeUid}`);
  }

  try {
    await updateDoc(doc(db, "users", safeUid, "private", "info"), {
      email: boundStr(fields.email.trim().toLowerCase(), 160),
      contact: boundStr(fields.contact.trim(), 120),
      goal: boundStr(fields.goal?.trim() ?? "", 240),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${safeUid}/private/info`);
  }
}

export async function loadAllFirestoreUsersForAdmin(): Promise<
  Array<{
    uid: string;
    name: string;
    email: string;
    contact: string;
    role: "student" | "instructor";
    courseId?: string;
    purchasedCourseIds: string[];
    avatarTheme?: AvatarPresetId;
    avatarUrl?: string;
    createdAt: string;
  }>
> {
  if (!auth.currentUser) return [];
  try {
    const snap = await getDocs(query(collection(db, "users"), limit(100)));
    const rows = await Promise.all(
      snap.docs.map(async (d) => {
        const pub = d.data();
        let email = "";
        let contact = "";
        try {
          const privSnap = await getDoc(doc(db, "users", d.id, "private", "info"));
          if (privSnap.exists()) {
            email = String(privSnap.data().email ?? "");
            contact = String(privSnap.data().contact ?? "");
          }
        } catch {
          // Ignore if private subdoc missing
        }
        return {
          uid: String(pub.uid || d.id),
          name: String(pub.name || "Öquvçi"),
          email,
          contact,
          role: (pub.role === "instructor" ? "instructor" : "student") as
            | "student"
            | "instructor",
          courseId: pub.courseId ? String(pub.courseId) : undefined,
          purchasedCourseIds: Array.isArray(pub.purchasedCourseIds)
            ? pub.purchasedCourseIds.map(String)
            : [],
          avatarTheme: pub.avatarTheme as AvatarPresetId | undefined,
          avatarUrl: pub.avatarUrl ? String(pub.avatarUrl) : undefined,
          createdAt: toIsoString(pub.createdAt),
        };
      }),
    );
    return rows;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "users");
  }
}

export async function grantMultipleCoursesInFirestore(
  targetUid: string,
  courseIds: CourseId[],
  enabled = true,
): Promise<void> {
  if (!auth.currentUser || courseIds.length === 0) return;
  const safeUid = sanitizeFirestoreId(targetUid);
  const expandedIds = expandCourseIdsWithBundles(
    courseIds.map((c) => sanitizeFirestoreId(c)).filter(Boolean),
  );
  if (expandedIds.length === 0) return;
  try {
    await updateDoc(doc(db, "users", safeUid), {
      purchasedCourseIds: enabled
        ? arrayUnion(...expandedIds)
        : arrayRemove(...expandedIds),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${safeUid}`);
  }
}

export async function grantCourseAccessInFirestore(
  targetUid: string,
  courseId: CourseId,
  enabled: boolean,
): Promise<void> {
  if (!auth.currentUser) return;
  const safeUid = sanitizeFirestoreId(targetUid);
  const safeCourseId = sanitizeFirestoreId(courseId);
  const bundledIds = [safeCourseId, ...(COURSE_BUNDLES[safeCourseId] ?? [])];
  try {
    await updateDoc(doc(db, "users", safeUid), {
      purchasedCourseIds: enabled
        ? arrayUnion(...bundledIds)
        : arrayRemove(safeCourseId),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${safeUid}`);
  }
}

export async function submitPaymentOrderToFirestore(
  order: PaymentRecord,
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const id = sanitizeFirestoreId(order.id);
  const path = `paymentOrders/${id}`;
  const payload = {
    id,
    ownerUid: uid,
    studentId: boundStr(order.studentId || uid, 128),
    studentName: boundStr(order.studentName, 100, "Öquvçi"),
    studentContact: boundStr(order.studentContact, 120, "Aloqa"),
    courseId: boundStr(order.courseId, 64),
    courseTitle: boundStr(order.courseTitle, 120),
    amountText: boundStr(order.amountText, 40),
    amountValue: Math.max(0, Math.min(100000000, Number(order.amountValue || 0))),
    method: order.method,
    status: "pending",
    receiptDataUrl: boundStr(order.receiptDataUrl ?? "", 380000),
    receiptFileName: boundStr(order.receiptFileName ?? "", 140),
    promoCode: boundStr(order.promoCode ?? "", 32),
    discountPercent: Math.max(0, Math.min(95, Math.round(order.discountPercent ?? 0))),
    originalAmountText: boundStr(order.originalAmountText ?? "", 40),
    referralCode: boundStr(order.referralCode ?? "", 32),
    referrerUid: boundStr(order.referrerUid ?? "", 128),
    referralBonusSom: Math.max(
      0,
      Math.min(500000, Math.round(order.referralBonusSom ?? 0)),
    ),
    bundleCourseIds: Array.isArray(order.bundleCourseIds)
      ? order.bundleCourseIds.map((c) => sanitizeFirestoreId(c)).slice(0, 15)
      : [],
    isGift: Boolean(order.isGift),
    giftRecipientName: boundStr(order.giftRecipientName ?? "", 100),
    giftMessage: boundStr(order.giftMessage ?? "", 240),
    generatedGiftCode: boundStr(order.generatedGiftCode ?? "", 32),
    note: boundStr(order.note ?? "", 300),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, "paymentOrders", id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createAdminConfirmedPaymentOrderInFirestore(
  order: PaymentRecord,
): Promise<void> {
  if (!auth.currentUser || !isGoogleAdminEmail(auth.currentUser.email)) return;
  const id = sanitizeFirestoreId(order.id);
  const path = `paymentOrders/${id}`;
  const ownerUid = boundStr(
    order.ownerUid || order.studentId || auth.currentUser.uid,
    128,
  );
  const payload = {
    id,
    ownerUid,
    studentId: boundStr(order.studentId || ownerUid, 128),
    studentName: boundStr(order.studentName, 100, "Öquvçi"),
    studentContact: boundStr(order.studentContact, 120, "Aloqa"),
    courseId: boundStr(order.courseId, 64),
    courseTitle: boundStr(order.courseTitle, 120),
    amountText: boundStr(order.amountText, 40),
    amountValue: Math.max(0, Math.min(100000000, Number(order.amountValue || 0))),
    method: order.method,
    status: order.status === "rejected" ? "rejected" : "confirmed",
    receiptDataUrl: boundStr(order.receiptDataUrl ?? "", 380000),
    receiptFileName: boundStr(order.receiptFileName ?? "", 140),
    promoCode: boundStr(order.promoCode ?? "", 32),
    discountPercent: Math.max(0, Math.min(95, Math.round(order.discountPercent ?? 0))),
    originalAmountText: boundStr(order.originalAmountText ?? "", 40),
    referralCode: boundStr(order.referralCode ?? "", 32),
    referrerUid: boundStr(order.referrerUid ?? "", 128),
    referralBonusSom: Math.max(
      0,
      Math.min(500000, Math.round(order.referralBonusSom ?? 0)),
    ),
    bundleCourseIds: Array.isArray(order.bundleCourseIds)
      ? order.bundleCourseIds.map((c) => sanitizeFirestoreId(c)).slice(0, 15)
      : [],
    isGift: Boolean(order.isGift),
    giftRecipientName: boundStr(order.giftRecipientName ?? "", 100),
    giftMessage: boundStr(order.giftMessage ?? "", 240),
    generatedGiftCode: boundStr(order.generatedGiftCode ?? "", 32),
    note: boundStr(order.note ?? "", 300),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, "paymentOrders", id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadPaymentOrdersFromFirestore(
  isAdminUser: boolean,
): Promise<PaymentRecord[]> {
  const uid = auth.currentUser?.uid;
  if (!uid) return loadPaymentRecords();
  const path = "paymentOrders";
  try {
    const q = isAdminUser
      ? query(collection(db, path), orderBy("createdAt", "desc"), limit(100))
      : query(
          collection(db, path),
          where("ownerUid", "==", uid),
          limit(50),
        );
    const snap = await getDocs(q);
    const remoteOrders: PaymentRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        ownerUid: data.ownerUid ? String(data.ownerUid) : undefined,
        studentId: String(data.studentId || ""),
        studentName: String(data.studentName || ""),
        studentContact: String(data.studentContact || ""),
        courseId: String(data.courseId || ""),
        courseTitle: String(data.courseTitle || ""),
        amountText: String(data.amountText || ""),
        amountValue: Number(data.amountValue || 0),
        method: (data.method || "humo") as PaymentRecord["method"],
        status:
          data.status === "confirmed"
            ? "confirmed"
            : data.status === "rejected"
              ? "rejected"
              : "pending",
        receiptDataUrl: data.receiptDataUrl ? String(data.receiptDataUrl) : undefined,
        receiptFileName: data.receiptFileName ? String(data.receiptFileName) : undefined,
        promoCode: data.promoCode ? String(data.promoCode) : undefined,
        discountPercent:
          typeof data.discountPercent === "number" && data.discountPercent > 0
            ? Number(data.discountPercent)
            : undefined,
        originalAmountText: data.originalAmountText
          ? String(data.originalAmountText)
          : undefined,
        referralCode: data.referralCode ? String(data.referralCode) : undefined,
        referrerUid: data.referrerUid ? String(data.referrerUid) : undefined,
        referralBonusSom:
          typeof data.referralBonusSom === "number" && data.referralBonusSom > 0
            ? Number(data.referralBonusSom)
            : undefined,
        bundleCourseIds: Array.isArray(data.bundleCourseIds) && data.bundleCourseIds.length > 0
          ? data.bundleCourseIds.map(String)
          : undefined,
        isGift: Boolean(data.isGift),
        giftRecipientName: data.giftRecipientName ? String(data.giftRecipientName) : undefined,
        giftMessage: data.giftMessage ? String(data.giftMessage) : undefined,
        generatedGiftCode: data.generatedGiftCode ? String(data.generatedGiftCode) : undefined,
        note: data.note ? String(data.note) : undefined,
        createdAt: toIsoString(data.createdAt),
      };
    });
    if (isAdminUser && remoteOrders.length > 0) {
      savePaymentRecords(remoteOrders);
    } else if (!isAdminUser && remoteOrders.length > 0) {
      const localOrders = loadPaymentRecords();
      const byId = new Map<string, PaymentRecord>();
      localOrders.forEach((o) => byId.set(o.id, o));
      remoteOrders.forEach((o) => byId.set(o.id, o));
      const merged = Array.from(byId.values()).sort((a, b) =>
        (b.createdAt || "").localeCompare(a.createdAt || ""),
      );
      savePaymentRecords(merged);
    }
    return remoteOrders;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function confirmPaymentOrderInFirestore(
  order: PaymentRecord,
): Promise<GiftVoucherRecord | null> {
  if (!auth.currentUser) return null;
  const orderId = sanitizeFirestoreId(order.id);
  const targetUid = order.ownerUid || order.studentId;
  const coursesToGrant =
    order.bundleCourseIds && order.bundleCourseIds.length > 0
      ? order.bundleCourseIds
      : [order.courseId];

  let createdVoucher: GiftVoucherRecord | null = null;
  let giftCodeToSave = order.generatedGiftCode
    ? normalizeGiftVoucherCode(order.generatedGiftCode)
    : "";

  if (order.isGift && !giftCodeToSave) {
    giftCodeToSave = generateGiftVoucherCode();
    createdVoucher = createLocalGiftVoucher({
      code: giftCodeToSave,
      courseId: coursesToGrant[0] || order.courseId,
      courseIds: coursesToGrant,
      courseTitle: order.courseTitle,
      recipientName: order.giftRecipientName,
      message: order.giftMessage,
      buyerUid: targetUid,
      buyerName: order.studentName,
      orderId: order.id,
    });
    await syncGiftVoucherCreateToFirestore(createdVoucher).catch(() => {});
  }

  try {
    await updateDoc(doc(db, "paymentOrders", orderId), {
      status: "confirmed",
      note: boundStr(order.note ?? "Tasdiqlandi", 300),
      generatedGiftCode: boundStr(giftCodeToSave, 32),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `paymentOrders/${orderId}`);
  }

  if (targetUid && !targetUid.startsWith("guest-")) {
    if (!order.isGift) {
      try {
        await grantMultipleCoursesInFirestore(targetUid, coursesToGrant, true);
      } catch {
        // User doc may not exist if legacy local student
      }

      pushNotificationToFirestore({
        ownerUid: targetUid,
        id: `notif-pay-ok-${orderId}`,
        type: "payment",
        title: "Tölovingiz tasdiqlandi!",
        message: `“${order.courseTitle}” kursi töliq oçildi. Endi barça video darslar va testlarni boșlaşingiz mumkin.`,
        href: `/courses/${coursesToGrant[0] || order.courseId}`,
      }).catch(() => {});
    } else if (giftCodeToSave) {
      pushNotificationToFirestore({
        ownerUid: targetUid,
        id: `notif-gift-ok-${orderId}`,
        type: "payment",
        title: "Sovğa vauçeri tayyor!",
        message: `“${order.courseTitle}” uçun sovğa kodingiz: ${giftCodeToSave}. Uni qabul qiluvçiga yuborişingiz mumkin.`,
        href: "/profile?tab=courses",
      }).catch(() => {});
    }
  }

  if (order.referralCode && order.status !== "confirmed") {
    const bonusSom = order.referralBonusSom ?? REFERRAL_BONUS_SOM;
    creditReferralInFirestore(order.referralCode, bonusSom).catch(() => {});
    if (
      order.referrerUid &&
      !order.referrerUid.startsWith("guest-") &&
      order.referrerUid !== targetUid
    ) {
      pushNotificationToFirestore({
        ownerUid: order.referrerUid,
        id: `notif-ref-ok-${orderId}`,
        type: "referral",
        title: "Referal bonusi yöllandi!",
        message: `Taklif qilgan döstingiz (${order.studentName}) xaridini yakunladi — balansingizga +${bonusSom.toLocaleString("ru-RU")} söm qöşildi.`,
        href: "/profile",
      }).catch(() => {});
    }
  }

  return createdVoucher;
}

export async function rejectPaymentOrderInFirestore(
  order: PaymentRecord,
  reason = "Admin tomonidan rad etildi",
): Promise<void> {
  if (!auth.currentUser) return;
  const orderId = sanitizeFirestoreId(order.id);
  try {
    await updateDoc(doc(db, "paymentOrders", orderId), {
      status: "rejected",
      note: boundStr(reason, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `paymentOrders/${orderId}`);
  }

  const targetUid = order.ownerUid || order.studentId;
  const coursesToRevoke =
    order.bundleCourseIds && order.bundleCourseIds.length > 0
      ? order.bundleCourseIds
      : [order.courseId];
  if (
    !order.isGift &&
    targetUid &&
    !targetUid.startsWith("guest-") &&
    order.status === "confirmed"
  ) {
    try {
      await grantMultipleCoursesInFirestore(targetUid, coursesToRevoke, false);
    } catch {
      // Non-fatal
    }
  }

  if (targetUid && !targetUid.startsWith("guest-")) {
    pushNotificationToFirestore({
      ownerUid: targetUid,
      id: `notif-pay-rej-${orderId}`,
      type: "payment",
      title: "Tölov buyurtmasi rad etildi",
      message: `“${order.courseTitle}” buyurtmasi tasdiqlanmadi. Izoh: ${reason}`,
      href: "/profile?tab=courses",
    }).catch(() => {});
  }
}

export async function deletePaymentOrderInFirestore(orderId: string): Promise<void> {
  if (!auth.currentUser) return;
  const id = sanitizeFirestoreId(orderId);
  try {
    await deleteDoc(doc(db, "paymentOrders", id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `paymentOrders/${id}`);
  }
}

export async function saveLessonProgressWithSync(
  patch: Partial<LessonProgressRecord> & {
    lessonId: string;
    courseId: CourseId;
  },
): Promise<LessonProgressRecord> {
  const uid = auth.currentUser?.uid;
  const localRecord = upsertLocalLessonProgress({
    ...patch,
    ownerUid: uid ?? patch.ownerUid,
  });

  if (!uid) return localRecord;
  const safeUid = sanitizeFirestoreId(uid);
  const safeLessonId = sanitizeFirestoreId(patch.lessonId);
  const path = `users/${safeUid}/progress/${safeLessonId}`;

  try {
    await setDoc(
      doc(db, "users", safeUid, "progress", safeLessonId),
      {
        lessonId: safeLessonId,
        courseId: boundStr(localRecord.courseId, 64),
        ownerUid: safeUid,
        watchedSeconds: Math.max(0, Math.min(86400, Math.round(localRecord.watchedSeconds))),
        durationSeconds: Math.max(0, Math.min(86400, Math.round(localRecord.durationSeconds))),
        completedVideo: Boolean(localRecord.completedVideo),
        bestQuizScore: Math.max(0, Math.min(20, Math.round(localRecord.bestQuizScore))),
        quizCompleted: Boolean(localRecord.quizCompleted),
        completedAt: boundStr(localRecord.completedAt ?? "", 60),
        updatedAt: serverTimestamp(),
      },
      { merge: false },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
  return localRecord;
}

export async function loadUserProgressFromFirestore(
  uid: string,
): Promise<Record<string, LessonProgressRecord>> {
  const safeUid = sanitizeFirestoreId(uid);
  const currentUser = auth.currentUser;
  if (
    !currentUser ||
    (currentUser.uid !== safeUid && !isGoogleAdminEmail(currentUser.email))
  ) {
    return loadLessonProgressMap();
  }
  const path = `users/${safeUid}/progress`;
  try {
    const snap = await getDocs(
      query(
        collection(db, "users", safeUid, "progress"),
        where("ownerUid", "==", safeUid),
        limit(150),
      ),
    );
    const local = loadLessonProgressMap();
    const nextMap: Record<string, LessonProgressRecord> = { ...local };
    snap.docs.forEach((d) => {
      const data = d.data();
      const lessonId = String(data.lessonId || d.id);
      const prev = nextMap[lessonId];
      nextMap[lessonId] = {
        lessonId,
        courseId: String(data.courseId || prev?.courseId || ""),
        ownerUid: safeUid,
        watchedSeconds: Math.max(
          Number(data.watchedSeconds || 0),
          prev?.watchedSeconds ?? 0,
        ),
        durationSeconds: Math.max(
          Number(data.durationSeconds || 0),
          prev?.durationSeconds ?? 0,
        ),
        completedVideo: Boolean(data.completedVideo || prev?.completedVideo),
        bestQuizScore: Math.max(
          Number(data.bestQuizScore || 0),
          prev?.bestQuizScore ?? 0,
        ),
        quizCompleted: Boolean(data.quizCompleted || prev?.quizCompleted),
        completedAt: data.completedAt ? String(data.completedAt) : prev?.completedAt,
        updatedAt: toIsoString(data.updatedAt),
      };
    });
    saveLessonProgressMap(nextMap);
    return nextMap;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function ensureCertificateVerificationSynced(
  cert: CourseCertificate,
): Promise<void> {
  if (!auth.currentUser) return;
  const certCode = sanitizeFirestoreId(cert.certificateCode.toUpperCase());
  if (certCode.length < 4) return;
  const ownerUid = auth.currentUser.uid;
  if (
    cert.ownerUid &&
    cert.ownerUid !== ownerUid &&
    !isGoogleAdminEmail(auth.currentUser.email)
  ) {
    return;
  }
  const verifyRef = doc(db, "certificateVerifications", certCode);
  try {
    const existingSnap = await getDoc(verifyRef);
    if (existingSnap.exists()) return;
    await setDoc(verifyRef, {
      id: sanitizeFirestoreId(cert.id),
      ownerUid: cert.ownerUid || ownerUid,
      studentName: boundStr(cert.studentName, 100, "Öquvçi"),
      courseId: boundStr(cert.courseId, 64),
      courseTitle: boundStr(cert.courseTitle, 120),
      averageScore: Math.max(0, Math.min(100, Math.round(cert.averageScore))),
      completedLessons: Math.max(1, Math.round(cert.completedLessons)),
      totalLessons: Math.max(1, Math.round(cert.totalLessons)),
      certificateCode: certCode,
      issuedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal background verification mirror sync
  }
}

export async function verifyCertificateByCode(rawCode: string): Promise<{
  status: "verified" | "not_found";
  source: "cloud" | "local" | null;
  certificate: CourseCertificate | null;
}> {
  const cleanCode = rawCode
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "")
    .slice(0, 40);
  if (cleanCode.length < 4) {
    return { status: "not_found", source: null, certificate: null };
  }

  try {
    const snap = await getDoc(doc(db, "certificateVerifications", cleanCode));
    if (snap.exists()) {
      const data = snap.data();
      return {
        status: "verified",
        source: "cloud",
        certificate: {
          id: String(data.id || cleanCode),
          ownerUid: String(data.ownerUid || ""),
          studentName: String(data.studentName || ""),
          courseId: String(data.courseId || ""),
          courseTitle: String(data.courseTitle || ""),
          averageScore: Number(data.averageScore || 100),
          completedLessons: Number(data.completedLessons || 1),
          totalLessons: Number(data.totalLessons || 1),
          certificateCode: String(data.certificateCode || cleanCode),
          issuedAt: toIsoString(data.issuedAt),
        },
      };
    }
  } catch {
    // Fall back to local cache if offline
  }

  const localMatch = loadCertificates().find(
    (c) => c.certificateCode.trim().toUpperCase() === cleanCode,
  );
  if (localMatch) {
    return { status: "verified", source: "local", certificate: localMatch };
  }

  return { status: "not_found", source: null, certificate: null };
}

export async function issueCertificateWithSync(input: {
  studentName: string;
  courseId: CourseId;
  courseTitle: string;
  averageScore: number;
  completedLessons: number;
  totalLessons: number;
}): Promise<CourseCertificate> {
  const uid = auth.currentUser?.uid ?? loadPortalUser()?.id ?? `local-${Date.now()}`;
  const safeUid = sanitizeFirestoreId(uid);
  const safeCourseId = sanitizeFirestoreId(input.courseId);
  const certId = sanitizeFirestoreId(`cert-${safeUid}-${safeCourseId}`);
  const certificateCode = `LVL-${new Date().getFullYear()}-${certId
    .slice(-6)
    .toUpperCase()}`;

  const cert: CourseCertificate = {
    id: certId,
    ownerUid: safeUid,
    studentName: boundStr(input.studentName, 100, "Öquvçi"),
    courseId: safeCourseId,
    courseTitle: boundStr(input.courseTitle, 120),
    averageScore: Math.max(0, Math.min(100, Math.round(input.averageScore))),
    completedLessons: Math.max(1, Math.round(input.completedLessons)),
    totalLessons: Math.max(1, Math.round(input.totalLessons)),
    certificateCode,
    issuedAt: new Date().toISOString(),
  };

  upsertLocalCertificate(cert);

  if (auth.currentUser) {
    const path = `certificates/${certId}`;
    const payload = {
      id: cert.id,
      ownerUid: auth.currentUser.uid,
      studentName: cert.studentName,
      courseId: cert.courseId,
      courseTitle: cert.courseTitle,
      averageScore: cert.averageScore,
      completedLessons: cert.completedLessons,
      totalLessons: cert.totalLessons,
      certificateCode: cert.certificateCode,
      issuedAt: serverTimestamp(),
    };
    try {
      await Promise.all([
        setDoc(doc(db, "certificates", certId), payload),
        setDoc(doc(db, "certificateVerifications", certificateCode), payload),
      ]);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  return cert;
}

export async function loadUserCertificatesFromFirestore(
  uid: string,
): Promise<CourseCertificate[]> {
  const safeUid = sanitizeFirestoreId(uid);
  const currentUser = auth.currentUser;
  if (
    !currentUser ||
    (currentUser.uid !== safeUid && !isGoogleAdminEmail(currentUser.email))
  ) {
    return loadCertificates();
  }
  const path = "certificates";
  try {
    const snap = await getDocs(
      query(
        collection(db, path),
        where("ownerUid", "==", safeUid),
        limit(50),
      ),
    );
    const certs: CourseCertificate[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        ownerUid: String(data.ownerUid || safeUid),
        studentName: String(data.studentName || ""),
        courseId: String(data.courseId || ""),
        courseTitle: String(data.courseTitle || ""),
        averageScore: Number(data.averageScore || 100),
        completedLessons: Number(data.completedLessons || 1),
        totalLessons: Number(data.totalLessons || 1),
        certificateCode: String(data.certificateCode || ""),
        issuedAt: toIsoString(data.issuedAt),
      };
    });
    if (certs.length > 0) {
      saveCertificates(certs);
      Promise.all(
        certs.map((c) => ensureCertificateVerificationSynced(c).catch(() => {})),
      ).catch(() => {});
    }
    return certs;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadLessonCommentsFromFirestore(
  lessonId: string,
): Promise<LessonCommentRecord[]> {
  const safeLessonId = sanitizeFirestoreId(lessonId);
  const path = `lessons/${safeLessonId}/comments`;
  try {
    const snap = await getDocs(
      query(
        collection(db, "lessons", safeLessonId, "comments"),
        where("lessonId", "==", safeLessonId),
        limit(80),
      ),
    );
    const list: LessonCommentRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        lessonId: String(data.lessonId || safeLessonId),
        courseId: String(data.courseId || ""),
        authorUid: String(data.authorUid || ""),
        authorName: String(data.authorName || "Öquvçi"),
        authorRole: data.authorRole === "instructor" ? "instructor" : "student",
        authorAvatarTheme: data.authorAvatarTheme as AvatarPresetId | undefined,
        message: String(data.message || ""),
        replyText: String(data.replyText || ""),
        repliedByName: data.repliedByName ? String(data.repliedByName) : undefined,
        repliedAt: data.repliedAt ? String(data.repliedAt) : undefined,
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });
    list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createLessonCommentInFirestore(input: {
  lesson: PortalLesson;
  message: string;
  user: PortalUser;
}): Promise<LessonCommentRecord> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error("Savol qoldiriş uçun Google hisobingiz bilan kiring.");
  }
  const safeLessonId = sanitizeFirestoreId(input.lesson.id);
  const commentId = sanitizeFirestoreId(`cmt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  const isAdminUser =
    isGoogleAdminEmail(auth.currentUser?.email) || input.user.role === "instructor";

  const path = `lessons/${safeLessonId}/comments/${commentId}`;
  try {
    await setDoc(doc(db, "lessons", safeLessonId, "comments", commentId), {
      id: commentId,
      lessonId: safeLessonId,
      courseId: sanitizeFirestoreId(input.lesson.courseId),
      authorUid: uid,
      authorName: boundStr(input.user.name.trim(), 80, "Öquvçi"),
      authorRole: isAdminUser ? "instructor" : "student",
      authorAvatarTheme: boundStr(input.user.avatarTheme ?? "ocean", 32),
      message: boundStr(input.message.trim(), 1000),
      replyText: "",
      repliedByName: "",
      repliedAt: "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    id: commentId,
    lessonId: safeLessonId,
    courseId: input.lesson.courseId,
    authorUid: uid,
    authorName: input.user.name,
    authorRole: isAdminUser ? "instructor" : "student",
    authorAvatarTheme: input.user.avatarTheme,
    message: input.message.trim(),
    replyText: "",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export async function replyToLessonCommentInFirestore(input: {
  lessonId: string;
  commentId: string;
  replyText: string;
  adminName: string;
}): Promise<void> {
  if (!auth.currentUser) {
    throw new Error("Javob yoziş uçun Admin Google hisobi bilan ulaning.");
  }
  const safeLessonId = sanitizeFirestoreId(input.lessonId);
  const safeCommentId = sanitizeFirestoreId(input.commentId);
  const path = `lessons/${safeLessonId}/comments/${safeCommentId}`;

  try {
    await updateDoc(doc(db, "lessons", safeLessonId, "comments", safeCommentId), {
      replyText: boundStr(input.replyText.trim(), 1000),
      repliedByName: boundStr(input.adminName.trim() || "Ustoz", 80),
      repliedAt: new Date().toISOString(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteLessonCommentInFirestore(
  lessonId: string,
  commentId: string,
): Promise<void> {
  if (!auth.currentUser) return;
  const safeLessonId = sanitizeFirestoreId(lessonId);
  const safeCommentId = sanitizeFirestoreId(commentId);
  const path = `lessons/${safeLessonId}/comments/${safeCommentId}`;
  try {
    await deleteDoc(doc(db, "lessons", safeLessonId, "comments", safeCommentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncPromoCodesFromFirestore(): Promise<PromoCodeRecord[]> {
  const isAdmin = Boolean(
    auth.currentUser && isGoogleAdminEmail(auth.currentUser.email),
  );
  try {
    const q = isAdmin
      ? query(collection(db, "promoCodes"), limit(60))
      : query(
          collection(db, "promoCodes"),
          where("active", "==", true),
          limit(60),
        );
    const snap = await getDocs(q);
    const remotePromos: PromoCodeRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        code: normalizePromoCode(String(data.code || d.id)),
        discountPercent: Math.max(
          3,
          Math.min(95, Math.round(Number(data.discountPercent || 10))),
        ),
        courseId: String(data.courseId || "all"),
        description: String(data.description || ""),
        active: Boolean(data.active),
        expiresAt: data.expiresAt ? String(data.expiresAt) : undefined,
        singleUse: typeof data.singleUse === "boolean" ? data.singleUse : undefined,
        usedAt: data.usedAt ? String(data.usedAt) : undefined,
        usedOrderId: data.usedOrderId ? String(data.usedOrderId) : undefined,
        source:
          data.source === "winter_game"
            ? "winter_game"
            : data.source === "admin"
              ? "admin"
              : undefined,
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });
    if (isAdmin || remotePromos.length > 0) {
      const localGamePromos = loadPromoCodes().filter(
        (p) => p.source === "winter_game",
      );
      const remoteCodes = new Set(remotePromos.map((p) => normalizePromoCode(p.code)));
      const merged = [
        ...remotePromos,
        ...localGamePromos.filter((p) => !remoteCodes.has(normalizePromoCode(p.code))),
      ];
      savePromoCodes(merged);
      return merged;
    }
    return loadPromoCodes();
  } catch (error) {
    console.warn("Promo codes sync skipped:", error);
    return loadPromoCodes();
  }
}

export async function savePromoCodeToFirestore(
  promo: PromoCodeRecord,
): Promise<void> {
  if (!auth.currentUser) return;
  const safeId = sanitizeFirestoreId(promo.id);
  const ref = doc(db, "promoCodes", safeId);
  const path = `promoCodes/${safeId}`;
  const commonFields = {
    code: normalizePromoCode(promo.code),
    discountPercent: Math.max(
      3,
      Math.min(95, Math.round(promo.discountPercent)),
    ),
    courseId: boundStr(promo.courseId || "all", 64),
    description: boundStr(promo.description, 200),
    active: Boolean(promo.active),
    expiresAt: boundStr(promo.expiresAt ?? "", 20),
    singleUse: Boolean(promo.singleUse),
    usedAt: boundStr(promo.usedAt ?? "", 40),
    usedOrderId: boundStr(promo.usedOrderId ?? "", 128),
    source: promo.source === "winter_game" ? "winter_game" : "admin",
    updatedAt: serverTimestamp(),
  };
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, commonFields);
    } else {
      await setDoc(ref, {
        id: safeId,
        ...commonFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePromoCodeFromFirestore(
  promoId: string,
): Promise<void> {
  if (!auth.currentUser) return;
  const safeId = sanitizeFirestoreId(promoId);
  const path = `promoCodes/${safeId}`;
  try {
    await deleteDoc(doc(db, "promoCodes", safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function lookupPromoCodeInFirestore(
  rawCode: string,
): Promise<PromoCodeRecord | null> {
  const cleanCode = normalizePromoCode(rawCode);
  if (cleanCode.length < 2) return null;
  try {
    const snap = await getDoc(doc(db, "promoCodes", sanitizeFirestoreId(cleanCode)));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      id: String(data.id || snap.id),
      code: normalizePromoCode(String(data.code || snap.id)),
      discountPercent: Math.max(
        3,
        Math.min(95, Math.round(Number(data.discountPercent || 10))),
      ),
      courseId: String(data.courseId || "all"),
      description: String(data.description || ""),
      active: Boolean(data.active),
      expiresAt: data.expiresAt ? String(data.expiresAt) : undefined,
      singleUse: typeof data.singleUse === "boolean" ? data.singleUse : undefined,
      usedAt: data.usedAt ? String(data.usedAt) : undefined,
      usedOrderId: data.usedOrderId ? String(data.usedOrderId) : undefined,
      source:
        data.source === "winter_game"
          ? "winter_game"
          : data.source === "admin"
            ? "admin"
            : undefined,
      createdAt: toIsoString(data.createdAt),
      updatedAt: toIsoString(data.updatedAt),
    };
  } catch {
    return null;
  }
}

// ==========================================
// #2 COURSE REVIEWS (FIRESTORE)
// ==========================================

export async function syncCourseReviewsFromFirestore(
  courseId?: CourseId,
): Promise<CourseReviewRecord[]> {
  try {
    const q = courseId
      ? query(
          collection(db, "courseReviews"),
          where("courseId", "==", sanitizeFirestoreId(courseId)),
          limit(100),
        )
      : query(
          collection(db, "courseReviews"),
          where("courseId", ">=", ""),
          limit(150),
        );
    const snap = await getDocs(q);
    const remoteReviews: CourseReviewRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        courseId: String(data.courseId || ""),
        authorUid: String(data.authorUid || ""),
        authorName: String(data.authorName || "Öquvçi"),
        authorAvatarTheme: data.authorAvatarTheme as AvatarPresetId | undefined,
        rating: Math.max(1, Math.min(5, Math.round(Number(data.rating || 5)))),
        comment: String(data.comment || ""),
        verifiedPurchase: Boolean(data.verifiedPurchase),
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });
    if (courseId) {
      const others = loadCourseReviews().filter((r) => r.courseId !== courseId);
      saveCourseReviews([...remoteReviews, ...others]);
      return remoteReviews;
    }
    if (remoteReviews.length > 0) {
      saveCourseReviews(remoteReviews);
    }
    return remoteReviews.length > 0 ? remoteReviews : loadCourseReviews();
  } catch (error) {
    console.warn("Course reviews sync skipped:", error);
    return loadCourseReviews(courseId);
  }
}

export async function submitCourseReviewInFirestore(input: {
  courseId: CourseId;
  rating: number;
  comment: string;
  user: PortalUser;
  verifiedPurchase: boolean;
}): Promise<CourseReviewRecord> {
  const uid = auth.currentUser?.uid;
  const safeCourseId = sanitizeFirestoreId(input.courseId);
  const safeUid = sanitizeFirestoreId(uid || input.user.id || "local");
  const reviewId = sanitizeFirestoreId(`${safeCourseId}__${safeUid}`);
  const rating = Math.max(1, Math.min(5, Math.round(input.rating)));
  const cleanComment = boundStr(input.comment.trim(), 800);
  const now = new Date().toISOString();

  const existingLocal = loadCourseReviews().find((r) => r.id === reviewId);
  const localRecord: CourseReviewRecord = {
    id: reviewId,
    courseId: safeCourseId,
    authorUid: uid || safeUid,
    authorName: boundStr(input.user.name.trim(), 80, "Öquvçi"),
    authorAvatarTheme: input.user.avatarTheme,
    rating,
    comment: cleanComment,
    verifiedPurchase: Boolean(input.verifiedPurchase),
    createdAt: existingLocal?.createdAt ?? now,
    updatedAt: now,
  };

  upsertLocalCourseReview(localRecord);

  if (uid) {
    const ref = doc(db, "courseReviews", reviewId);
    const path = `courseReviews/${reviewId}`;
    try {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, {
          rating,
          comment: cleanComment,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          id: reviewId,
          courseId: safeCourseId,
          authorUid: uid,
          authorName: localRecord.authorName,
          authorAvatarTheme: boundStr(input.user.avatarTheme ?? "ocean", 32),
          rating,
          comment: cleanComment,
          verifiedPurchase: Boolean(input.verifiedPurchase),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  return localRecord;
}

export async function deleteCourseReviewInFirestore(
  reviewId: string,
): Promise<void> {
  if (!auth.currentUser) return;
  const safeId = sanitizeFirestoreId(reviewId);
  const path = `courseReviews/${safeId}`;
  try {
    await deleteDoc(doc(db, "courseReviews", safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ==========================================
// #3 USER NOTIFICATIONS (FIRESTORE)
// ==========================================

export async function loadUserNotificationsFromFirestore(
  uid: string,
): Promise<UserNotificationRecord[]> {
  const safeUid = sanitizeFirestoreId(uid);
  const currentUser = auth.currentUser;
  if (
    !currentUser ||
    (currentUser.uid !== safeUid && !isGoogleAdminEmail(currentUser.email))
  ) {
    return loadLocalNotifications(safeUid);
  }
  const path = `users/${safeUid}/notifications`;
  try {
    const snap = await getDocs(
      query(
        collection(db, "users", safeUid, "notifications"),
        where("ownerUid", "==", safeUid),
        limit(60),
      ),
    );
    const remote: UserNotificationRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        ownerUid: String(data.ownerUid || safeUid),
        type: (data.type || "system") as UserNotificationType,
        title: String(data.title || ""),
        message: String(data.message || ""),
        href: String(data.href || "/"),
        read: Boolean(data.read),
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });
    const local = loadLocalNotifications(safeUid);
    const remoteIds = new Set(remote.map((n) => n.id));
    const merged = [
      ...remote,
      ...local.filter((n) => !remoteIds.has(n.id)),
    ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    saveLocalNotifications(merged);
    return merged;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function pushNotificationToFirestore(input: {
  ownerUid: string;
  id?: string;
  type: UserNotificationType;
  title: string;
  message: string;
  href?: string;
}): Promise<void> {
  if (!auth.currentUser) return;
  const safeOwnerUid = sanitizeFirestoreId(input.ownerUid);
  if (!safeOwnerUid || safeOwnerUid.startsWith("guest-") || safeOwnerUid === "all") {
    return;
  }
  const notifId = sanitizeFirestoreId(
    input.id || `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  );
  const path = `users/${safeOwnerUid}/notifications/${notifId}`;
  try {
    await setDoc(doc(db, "users", safeOwnerUid, "notifications", notifId), {
      id: notifId,
      ownerUid: safeOwnerUid,
      type: input.type,
      title: boundStr(input.title.trim(), 120, "Bildirişnoma"),
      message: boundStr(input.message.trim(), 400, "Yangilaniş"),
      href: boundStr(input.href ?? "/", 180),
      read: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal if user doc/permissions restrict cross-user write when non-admin
    console.warn("Notification push skipped:", path);
  }
}

export async function markNotificationReadInFirestore(
  uid: string,
  notifId: string,
  read = true,
): Promise<void> {
  if (!auth.currentUser) return;
  const safeUid = sanitizeFirestoreId(uid);
  const safeId = sanitizeFirestoreId(notifId);
  try {
    await updateDoc(doc(db, "users", safeUid, "notifications", safeId), {
      read,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal if notification was only local
  }
}

export async function clearUserNotificationsInFirestore(
  uid: string,
  notifIds: string[],
): Promise<void> {
  if (!auth.currentUser || notifIds.length === 0) return;
  const safeUid = sanitizeFirestoreId(uid);
  const batch = writeBatch(db);
  notifIds.slice(0, 60).forEach((id) => {
    batch.delete(doc(db, "users", safeUid, "notifications", sanitizeFirestoreId(id)));
  });
  try {
    await batch.commit();
  } catch {
    // Non-fatal
  }
}

// ==========================================
// #6 LESSON BOOKMARKS (FIRESTORE)
// ==========================================

export async function loadUserBookmarksFromFirestore(
  uid: string,
): Promise<LessonBookmarkRecord[]> {
  const safeUid = sanitizeFirestoreId(uid);
  const currentUser = auth.currentUser;
  if (
    !currentUser ||
    (currentUser.uid !== safeUid && !isGoogleAdminEmail(currentUser.email))
  ) {
    return loadLocalBookmarks(safeUid);
  }
  const path = `users/${safeUid}/bookmarks`;
  try {
    const snap = await getDocs(
      query(
        collection(db, "users", safeUid, "bookmarks"),
        where("ownerUid", "==", safeUid),
        limit(120),
      ),
    );
    const remote: LessonBookmarkRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        lessonId: String(data.lessonId || d.id),
        courseId: String(data.courseId || ""),
        ownerUid: String(data.ownerUid || safeUid),
        lessonTitle: String(data.lessonTitle || "Saqlangan dars"),
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });
    const local = loadLocalBookmarks(safeUid);
    const remoteIds = new Set(remote.map((b) => b.lessonId));
    const merged = [
      ...remote,
      ...local.filter((b) => !remoteIds.has(b.lessonId)),
    ].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    saveLocalBookmarks(merged);
    return merged;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function toggleLessonBookmarkInFirestore(input: {
  lessonId: string;
  courseId: CourseId;
  lessonTitle: string;
  bookmarked: boolean;
}): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const safeUid = sanitizeFirestoreId(uid);
  const safeLessonId = sanitizeFirestoreId(input.lessonId);
  const ref = doc(db, "users", safeUid, "bookmarks", safeLessonId);
  const path = `users/${safeUid}/bookmarks/${safeLessonId}`;

  try {
    if (!input.bookmarked) {
      await deleteDoc(ref);
      return;
    }
    await setDoc(ref, {
      lessonId: safeLessonId,
      courseId: boundStr(input.courseId, 64),
      ownerUid: safeUid,
      lessonTitle: boundStr(input.lessonTitle.trim(), 140, "Dars"),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ==========================================
// #5 REFERRALS & BONUSES (FIRESTORE)
// ==========================================

export async function ensureFirebaseUserReferral(
  user: PortalUser,
): Promise<ReferralRecord | null> {
  const uid = auth.currentUser?.uid;
  if (!uid) return null;
  const safeUid = sanitizeFirestoreId(uid);
  const code = normalizeReferralCode(
    user.referralCode || buildPersonalReferralCode(user.name, safeUid),
  );
  if (code.length < 4) return null;
  const ref = doc(db, "referrals", code);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      const record: ReferralRecord = {
        code: String(data.code || code),
        ownerUid: String(data.ownerUid || safeUid),
        ownerName: String(data.ownerName || user.name || "Öquvçi"),
        discountPercent: Number(data.discountPercent || REFERRAL_DISCOUNT_PERCENT),
        usageCount: Number(data.usageCount || 0),
        bonusBalanceSom: Number(data.bonusBalanceSom || 0),
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
      upsertLocalReferralRecord(record);
      return record;
    }
    const now = new Date().toISOString();
    await setDoc(ref, {
      code,
      ownerUid: safeUid,
      ownerName: boundStr(user.name.trim(), 100, "Öquvçi"),
      discountPercent: REFERRAL_DISCOUNT_PERCENT,
      usageCount: 0,
      bonusBalanceSom: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const created: ReferralRecord = {
      code,
      ownerUid: safeUid,
      ownerName: user.name.trim() || "Öquvçi",
      discountPercent: REFERRAL_DISCOUNT_PERCENT,
      usageCount: 0,
      bonusBalanceSom: 0,
      createdAt: now,
      updatedAt: now,
    };
    upsertLocalReferralRecord(created);
    return created;
  } catch (error) {
    console.warn("Referral ensure skipped:", error);
    return null;
  }
}

export async function lookupReferralCodeInFirestore(
  rawCode: string,
): Promise<ReferralRecord | null> {
  const cleanCode = normalizeReferralCode(rawCode);
  if (cleanCode.length < 4) return null;
  try {
    const snap = await getDoc(doc(db, "referrals", cleanCode));
    if (!snap.exists()) return null;
    const data = snap.data();
    const record: ReferralRecord = {
      code: String(data.code || cleanCode),
      ownerUid: String(data.ownerUid || ""),
      ownerName: String(data.ownerName || "LEVEL Öquvçisi"),
      discountPercent: Number(data.discountPercent || REFERRAL_DISCOUNT_PERCENT),
      usageCount: Number(data.usageCount || 0),
      bonusBalanceSom: Number(data.bonusBalanceSom || 0),
      createdAt: toIsoString(data.createdAt),
      updatedAt: toIsoString(data.updatedAt),
    };
    upsertLocalReferralRecord(record);
    return record;
  } catch {
    return null;
  }
}

export async function loadAllReferralsForAdmin(): Promise<ReferralRecord[]> {
  if (!auth.currentUser) return [];
  try {
    const snap = await getDocs(query(collection(db, "referrals"), limit(150)));
    const rows: ReferralRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        code: String(data.code || d.id),
        ownerUid: String(data.ownerUid || ""),
        ownerName: String(data.ownerName || "Öquvçi"),
        discountPercent: Number(data.discountPercent || REFERRAL_DISCOUNT_PERCENT),
        usageCount: Number(data.usageCount || 0),
        bonusBalanceSom: Number(data.bonusBalanceSom || 0),
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });
    rows.forEach((r) => upsertLocalReferralRecord(r));
    return rows;
  } catch (error) {
    console.warn("Referrals admin load skipped:", error);
    return [];
  }
}

export async function creditReferralInFirestore(
  rawCode: string,
  bonusSom = REFERRAL_BONUS_SOM,
): Promise<void> {
  if (!auth.currentUser) return;
  const cleanCode = normalizeReferralCode(rawCode);
  if (cleanCode.length < 4) return;
  const ref = doc(db, "referrals", cleanCode);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const data = snap.data();
    const nextUsage = Math.min(10000, Number(data.usageCount || 0) + 1);
    const nextBonus = Math.min(100000000, Number(data.bonusBalanceSom || 0) + bonusSom);
    await updateDoc(ref, {
      usageCount: nextUsage,
      bonusBalanceSom: nextBonus,
      updatedAt: serverTimestamp(),
    });
    upsertLocalReferralRecord({
      code: String(data.code || cleanCode),
      ownerUid: String(data.ownerUid || ""),
      ownerName: String(data.ownerName || "Öquvçi"),
      discountPercent: Number(data.discountPercent || REFERRAL_DISCOUNT_PERCENT),
      usageCount: nextUsage,
      bonusBalanceSom: nextBonus,
      createdAt: toIsoString(data.createdAt),
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.warn("Credit referral skipped:", error);
  }
}

// ==========================================
// #3 GAMIFICATION & LEADERBOARD (FIRESTORE)
// ==========================================

function mapFirestoreGamificationDoc(
  docId: string,
  data: Record<string, unknown>,
): UserGamificationRecord {
  const xp = Math.max(0, Math.min(1000000, Number(data.xp || 0)));
  const rawBadges = Array.isArray(data.badges)
    ? data.badges.filter((b): b is BadgeId => typeof b === "string").slice(0, 20)
    : [];
  return {
    uid: String(data.uid || docId),
    displayName: String(data.displayName || "Öquvçi"),
    avatarTheme: data.avatarTheme
      ? (String(data.avatarTheme) as AvatarPresetId)
      : "ocean",
    xp,
    level: Math.max(1, Math.min(200, Number(data.level || computeLevelFromXp(xp).level))),
    streakDays: Math.max(0, Math.min(3650, Number(data.streakDays || 0))),
    longestStreak: Math.max(0, Math.min(3650, Number(data.longestStreak || 0))),
    lastActiveDate: String(data.lastActiveDate || ""),
    lessonsCompleted: Math.max(0, Math.min(500, Number(data.lessonsCompleted || 0))),
    quizzesPassed: Math.max(0, Math.min(500, Number(data.quizzesPassed || 0))),
    perfectQuizzes: Math.max(0, Math.min(500, Number(data.perfectQuizzes || 0))),
    certificatesCount: Math.max(0, Math.min(100, Number(data.certificatesCount || 0))),
    streakBonusXp: Math.max(0, Math.min(500000, Number(data.streakBonusXp || 0))),
    badges: rawBadges,
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

export async function syncGamificationToFirestore(
  record: UserGamificationRecord,
): Promise<UserGamificationRecord | null> {
  const uid = auth.currentUser?.uid;
  if (!uid) return null;
  const safeUid = sanitizeFirestoreId(uid);
  const ref = doc(db, "gamification", safeUid);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const existing = mapFirestoreGamificationDoc(
        snap.id,
        snap.data() as Record<string, unknown>,
      );
      const mergedBadges = Array.from(
        new Set<BadgeId>([...existing.badges, ...record.badges]),
      ).slice(0, 20);
      const mergedXp = Math.max(existing.xp, record.xp);
      const mergedLastDate =
        record.lastActiveDate >= existing.lastActiveDate
          ? record.lastActiveDate
          : existing.lastActiveDate;
      const mergedStreak =
        mergedLastDate === record.lastActiveDate
          ? Math.max(record.streakDays, existing.streakDays)
          : existing.streakDays;
      const mergedLongest = Math.max(
        existing.longestStreak,
        record.longestStreak,
        mergedStreak,
      );
      const mergedLevel = computeLevelFromXp(mergedXp).level;
      const payload = {
        displayName: boundStr(record.displayName.trim(), 100, existing.displayName || "Öquvçi"),
        avatarTheme: boundStr(record.avatarTheme ?? existing.avatarTheme ?? "ocean", 32),
        xp: Math.min(1000000, mergedXp),
        level: Math.max(1, Math.min(200, mergedLevel)),
        streakDays: Math.min(3650, mergedStreak),
        longestStreak: Math.min(3650, mergedLongest),
        lastActiveDate: boundStr(mergedLastDate, 20),
        lessonsCompleted: Math.max(existing.lessonsCompleted, record.lessonsCompleted),
        quizzesPassed: Math.max(existing.quizzesPassed, record.quizzesPassed),
        perfectQuizzes: Math.max(existing.perfectQuizzes, record.perfectQuizzes),
        certificatesCount: Math.max(existing.certificatesCount, record.certificatesCount),
        streakBonusXp: Math.max(existing.streakBonusXp, record.streakBonusXp),
        badges: mergedBadges,
        updatedAt: serverTimestamp(),
      };
      await updateDoc(ref, payload);
      const saved: UserGamificationRecord = {
        ...existing,
        ...payload,
        avatarTheme: payload.avatarTheme as AvatarPresetId,
        badges: mergedBadges,
        updatedAt: new Date().toISOString(),
      };
      saveLocalGamification(saved);
      if (saved.xp > 0) upsertLocalLeaderboardEntry(saved);
      return saved;
    }

    const createPayload = {
      uid: safeUid,
      displayName: boundStr(record.displayName.trim(), 100, "Öquvçi"),
      avatarTheme: boundStr(record.avatarTheme ?? "ocean", 32),
      xp: Math.max(0, Math.min(1000000, record.xp)),
      level: Math.max(1, Math.min(200, record.level)),
      streakDays: Math.max(0, Math.min(3650, record.streakDays)),
      longestStreak: Math.max(0, Math.min(3650, record.longestStreak)),
      lastActiveDate: boundStr(record.lastActiveDate, 20),
      lessonsCompleted: Math.max(0, Math.min(500, record.lessonsCompleted)),
      quizzesPassed: Math.max(0, Math.min(500, record.quizzesPassed)),
      perfectQuizzes: Math.max(0, Math.min(500, record.perfectQuizzes)),
      certificatesCount: Math.max(0, Math.min(100, record.certificatesCount)),
      streakBonusXp: Math.max(0, Math.min(500000, record.streakBonusXp)),
      badges: record.badges.slice(0, 20),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, createPayload);
    const created: UserGamificationRecord = {
      ...record,
      uid: safeUid,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    saveLocalGamification(created);
    if (created.xp > 0) upsertLocalLeaderboardEntry(created);
    return created;
  } catch (error) {
    console.warn("Gamification sync skipped:", error);
    return null;
  }
}

export async function loadUserGamificationFromFirestore(
  uid: string,
): Promise<UserGamificationRecord | null> {
  const safeUid = sanitizeFirestoreId(uid);
  try {
    const snap = await getDoc(doc(db, "gamification", safeUid));
    if (!snap.exists()) return loadLocalGamification(safeUid);
    const remote = mapFirestoreGamificationDoc(
      snap.id,
      snap.data() as Record<string, unknown>,
    );
    const local = loadLocalGamification(safeUid);
    if (!local) {
      saveLocalGamification(remote);
      return remote;
    }
    const mergedXp = Math.max(local.xp, remote.xp);
    const merged: UserGamificationRecord = {
      ...remote,
      displayName: local.displayName || remote.displayName,
      avatarTheme: local.avatarTheme || remote.avatarTheme,
      xp: mergedXp,
      level: computeLevelFromXp(mergedXp).level,
      streakDays: Math.max(local.streakDays, remote.streakDays),
      longestStreak: Math.max(local.longestStreak, remote.longestStreak),
      lastActiveDate:
        local.lastActiveDate >= remote.lastActiveDate
          ? local.lastActiveDate
          : remote.lastActiveDate,
      lessonsCompleted: Math.max(local.lessonsCompleted, remote.lessonsCompleted),
      quizzesPassed: Math.max(local.quizzesPassed, remote.quizzesPassed),
      perfectQuizzes: Math.max(local.perfectQuizzes, remote.perfectQuizzes),
      certificatesCount: Math.max(local.certificatesCount, remote.certificatesCount),
      streakBonusXp: Math.max(local.streakBonusXp, remote.streakBonusXp),
      badges: Array.from(new Set<BadgeId>([...remote.badges, ...local.badges])).slice(0, 20),
    };
    saveLocalGamification(merged);
    if (merged.xp > 0) upsertLocalLeaderboardEntry(merged);
    return merged;
  } catch (error) {
    console.warn("Gamification load skipped:", error);
    return loadLocalGamification(safeUid);
  }
}

export async function loadLeaderboardFromFirestore(
  maxLimit = 15,
): Promise<UserGamificationRecord[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, "gamification"),
        where("xp", ">=", 0),
        orderBy("xp", "desc"),
        limit(maxLimit),
      ),
    );
    const rows = snap.docs
      .map((d) => mapFirestoreGamificationDoc(d.id, d.data() as Record<string, unknown>))
      .filter((row) => row.xp > 0 || row.lessonsCompleted > 0 || row.quizzesPassed > 0);
    if (rows.length > 0) {
      saveLocalLeaderboard(rows);
    }
    return rows;
  } catch (error) {
    console.warn("Leaderboard load skipped:", error);
    return [];
  }
}

// ==========================================
// #6 BROADCAST ANNOUNCEMENTS (FIRESTORE)
// ==========================================

export async function loadBroadcastAnnouncementsFromFirestore(
  isAdminUser = false,
): Promise<BroadcastAnnouncement[]> {
  try {
    const q = isAdminUser
      ? query(collection(db, "announcements"), limit(60))
      : query(collection(db, "announcements"), where("active", "==", true), limit(40));
    const snap = await getDocs(q);
    const items: BroadcastAnnouncement[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        title: String(data.title || ""),
        message: String(data.message || ""),
        href: String(data.href || "/"),
        audience: String(data.audience || "all"),
        active: Boolean(data.active),
        createdByName: String(data.createdByName || "Admin"),
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });
    items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (isAdminUser || items.length > 0) {
      saveLocalAnnouncements(items);
    }
    applyAnnouncementsToLocalNotifications(items, loadPortalUser());
    return items;
  } catch (error) {
    console.warn("Announcements load skipped:", error);
    return loadLocalAnnouncements();
  }
}

export async function syncBroadcastAnnouncementToFirestore(
  announcement: BroadcastAnnouncement,
): Promise<void> {
  if (!auth.currentUser) return;
  const safeId = sanitizeFirestoreId(announcement.id);
  const ref = doc(db, "announcements", safeId);
  const path = `announcements/${safeId}`;
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        title: boundStr(announcement.title, 120, "E’lon"),
        message: boundStr(announcement.message, 400, "Bildirişnoma"),
        href: boundStr(announcement.href || "/", 180),
        audience: boundStr(announcement.audience || "all", 64),
        active: Boolean(announcement.active),
        createdByName: boundStr(announcement.createdByName || "Admin", 80),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: safeId,
        title: boundStr(announcement.title, 120, "E’lon"),
        message: boundStr(announcement.message, 400, "Bildirişnoma"),
        href: boundStr(announcement.href || "/", 180),
        audience: boundStr(announcement.audience || "all", 64),
        active: Boolean(announcement.active),
        createdByName: boundStr(announcement.createdByName || "Admin", 80),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    upsertLocalAnnouncement(announcement);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteBroadcastAnnouncementFromFirestore(
  annId: string,
): Promise<void> {
  deleteLocalAnnouncement(annId);
  if (!auth.currentUser) return;
  const safeId = sanitizeFirestoreId(annId);
  try {
    await deleteDoc(doc(db, "announcements", safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `announcements/${safeId}`);
  }
}

// ==========================================
// #10 COURSE BUNDLES (FIRESTORE)
// ==========================================

export async function loadCourseBundlesFromFirestore(
  isAdminUser = false,
): Promise<CourseBundleRecord[]> {
  try {
    const q = isAdminUser
      ? query(collection(db, "courseBundles"), limit(40))
      : query(collection(db, "courseBundles"), where("active", "==", true), limit(40));
    const snap = await getDocs(q);
    if (snap.empty) return loadCourseBundles();
    const items: CourseBundleRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        title: String(data.title || "Kurs paketi"),
        subtitle: String(data.subtitle || ""),
        badge: String(data.badge || "-20%"),
        courseIds: Array.isArray(data.courseIds) ? data.courseIds.map(String) : [],
        discountPercent: Number(data.discountPercent || 20),
        active: Boolean(data.active),
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });
    if (items.length > 0) {
      saveCourseBundles(items);
    }
    return items.length > 0 ? items : DEFAULT_COURSE_BUNDLES;
  } catch (error) {
    console.warn("Course bundles load skipped:", error);
    return loadCourseBundles();
  }
}

export async function syncCourseBundleToFirestore(
  bundle: CourseBundleRecord,
): Promise<void> {
  upsertLocalCourseBundle(bundle);
  if (!auth.currentUser) return;
  const safeId = sanitizeFirestoreId(bundle.id);
  const ref = doc(db, "courseBundles", safeId);
  const path = `courseBundles/${safeId}`;
  try {
    const snap = await getDoc(ref);
    const payload = buildCourseBundleDocPayload(bundle);
    if (snap.exists()) {
      await updateDoc(ref, {
        title: payload.title,
        subtitle: payload.subtitle,
        badge: payload.badge,
        courseIds: payload.courseIds,
        discountPercent: payload.discountPercent,
        active: payload.active,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCourseBundleFromFirestore(
  bundleId: string,
): Promise<void> {
  deleteLocalCourseBundle(bundleId);
  if (!auth.currentUser) return;
  const safeId = sanitizeFirestoreId(bundleId);
  try {
    await deleteDoc(doc(db, "courseBundles", safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `courseBundles/${safeId}`);
  }
}

// ==========================================
// #9 GIFT VOUCHERS (FIRESTORE)
// ==========================================

function mapGiftVoucherDoc(docId: string, data: Record<string, unknown>): GiftVoucherRecord {
  return {
    code: normalizeGiftVoucherCode(String(data.code || docId)),
    courseId: String(data.courseId || ""),
    courseIds: Array.isArray(data.courseIds) ? data.courseIds.map(String) : [],
    courseTitle: String(data.courseTitle || "Sovğa kursi"),
    recipientName: data.recipientName ? String(data.recipientName) : undefined,
    message: data.message ? String(data.message) : undefined,
    buyerUid: data.buyerUid ? String(data.buyerUid) : undefined,
    buyerName: data.buyerName ? String(data.buyerName) : undefined,
    orderId: data.orderId ? String(data.orderId) : undefined,
    status: data.status === "redeemed" ? "redeemed" : "active",
    redeemedByUid: data.redeemedByUid ? String(data.redeemedByUid) : undefined,
    redeemedByName: data.redeemedByName ? String(data.redeemedByName) : undefined,
    redeemedAt: data.redeemedAt ? String(data.redeemedAt) : undefined,
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

export async function syncGiftVoucherCreateToFirestore(
  voucher: GiftVoucherRecord,
): Promise<void> {
  if (!auth.currentUser) return;
  const safeCode = normalizeGiftVoucherCode(voucher.code);
  const path = `giftVouchers/${safeCode}`;
  const courseIds = expandCourseIdsWithBundles(
    voucher.courseIds.length > 0 ? voucher.courseIds : [voucher.courseId],
  )
    .map((c) => sanitizeFirestoreId(c))
    .slice(0, 15);
  try {
    await setDoc(doc(db, "giftVouchers", safeCode), {
      code: safeCode,
      courseId: sanitizeFirestoreId(voucher.courseId),
      courseIds: courseIds.length > 0 ? courseIds : [sanitizeFirestoreId(voucher.courseId)],
      courseTitle: boundStr(voucher.courseTitle, 120, "Sovğa kursi"),
      recipientName: boundStr(voucher.recipientName ?? "", 100),
      message: boundStr(voucher.message ?? "", 240),
      buyerUid: boundStr(voucher.buyerUid ?? "", 128),
      buyerName: boundStr(voucher.buyerName ?? "", 100),
      orderId: boundStr(voucher.orderId ?? "", 100),
      status: "active",
      redeemedByUid: "",
      redeemedByName: "",
      redeemedAt: "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    upsertLocalGiftVoucher(voucher);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadGiftVouchersFromFirestore(
  isAdminUser: boolean,
): Promise<GiftVoucherRecord[]> {
  const uid = auth.currentUser?.uid;
  if (!uid) return loadLocalGiftVouchers();
  try {
    if (isAdminUser) {
      const snap = await getDocs(query(collection(db, "giftVouchers"), limit(120)));
      const rows = snap.docs
        .map((d) => mapGiftVoucherDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      if (rows.length > 0) saveLocalGiftVouchers(rows);
      return rows;
    }
    const [boughtSnap, redeemedSnap] = await Promise.all([
      getDocs(query(collection(db, "giftVouchers"), where("buyerUid", "==", uid), limit(50))),
      getDocs(query(collection(db, "giftVouchers"), where("redeemedByUid", "==", uid), limit(50))),
    ]);
    const byCode = new Map<string, GiftVoucherRecord>();
    boughtSnap.docs.forEach((d) => {
      const mapped = mapGiftVoucherDoc(d.id, d.data() as Record<string, unknown>);
      byCode.set(mapped.code, mapped);
    });
    redeemedSnap.docs.forEach((d) => {
      const mapped = mapGiftVoucherDoc(d.id, d.data() as Record<string, unknown>);
      byCode.set(mapped.code, mapped);
    });
    const merged = Array.from(byCode.values());
    merged.forEach((v) => upsertLocalGiftVoucher(v));
    return merged;
  } catch (error) {
    console.warn("Gift vouchers load skipped:", error);
    return loadLocalGiftVouchers();
  }
}

export async function redeemGiftVoucherInFirestore(
  rawCode: string,
  user: PortalUser,
): Promise<
  | { ok: true; voucher: GiftVoucherRecord; unlockedCourseIds: CourseId[] }
  | { ok: false; error: string }
> {
  const cleanCode = normalizeGiftVoucherCode(rawCode);
  if (cleanCode.length < 6) {
    return {
      ok: false,
      error: "Sovğa kodi kamida 6 ta belgidan iborat bölişi kerak (masalan: GIFT-XXXX-XXXX).",
    };
  }
  const uid = auth.currentUser?.uid;
  if (!uid) {
    return { ok: false, error: "Sovğa kodini faollaştiriş uçun hisobingizga kiring." };
  }

  const safeUid = sanitizeFirestoreId(uid);
  const voucherRef = doc(db, "giftVouchers", cleanCode);
  const userRef = doc(db, "users", safeUid);

  try {
    const [voucherSnap, userSnap] = await Promise.all([
      getDoc(voucherRef),
      getDoc(userRef),
    ]);
    if (!voucherSnap.exists()) {
      return {
        ok: false,
        error: `“${cleanCode}” sovğa kodi topilmadi. Kodni tekşirib qayta kiriting.`,
      };
    }
    const voucher = mapGiftVoucherDoc(
      voucherSnap.id,
      voucherSnap.data() as Record<string, unknown>,
    );
    if (voucher.status === "redeemed") {
      return {
        ok: false,
        error: `“${cleanCode}” kodi allaqaçon ${voucher.redeemedByName || "boşqa foydalanuvçi"} tomonidan faollaştirilgan.`,
      };
    }
    if (!userSnap.exists()) {
      return { ok: false, error: "Öquvçi profili topilmadi. Sahifani yangilab qayta urining." };
    }

    const existingPurchased = Array.isArray(userSnap.data()?.purchasedCourseIds)
      ? (userSnap.data()?.purchasedCourseIds as string[]).map(String)
      : [];
    const unlocked = expandCourseIdsWithBundles(voucher.courseIds);
    const mergedCourses = Array.from(
      new Set<string>([...existingPurchased, ...unlocked]),
    );
    const nowIso = new Date().toISOString();

    const batch = writeBatch(db);
    batch.update(voucherRef, {
      status: "redeemed",
      redeemedByUid: safeUid,
      redeemedByName: boundStr(user.name, 100, "Öquvçi"),
      redeemedAt: nowIso,
      updatedAt: serverTimestamp(),
    });
    batch.update(userRef, {
      purchasedCourseIds: mergedCourses,
      redeemedGiftCode: cleanCode,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    const updatedVoucher: GiftVoucherRecord = {
      ...voucher,
      status: "redeemed",
      redeemedByUid: safeUid,
      redeemedByName: user.name,
      redeemedAt: nowIso,
      updatedAt: nowIso,
    };
    upsertLocalGiftVoucher(updatedVoucher);
    savePortalUser({
      ...user,
      purchasedCourseIds: mergedCourses,
    });

    pushNotificationToFirestore({
      ownerUid: safeUid,
      id: `notif-gift-redeem-${cleanCode}`,
      type: "payment",
      title: "Sovğa kursi oçildi!",
      message: `“${voucher.courseTitle}” sovğa kodi (${cleanCode}) muvaffaqiyatli faollaştirildi.`,
      href: unlocked[0] ? `/courses/${unlocked[0]}` : "/profile?tab=courses",
    }).catch(() => {});

    return { ok: true, voucher: updatedVoucher, unlockedCourseIds: unlocked };
  } catch (error) {
    console.warn("Firestore gift redeem failed:", error);
    return {
      ok: false,
      error: "Kodni faollaştirişda xatolik yuz berdi. Birozdan söng qayta urining.",
    };
  }
}

export async function deleteGiftVoucherFromFirestore(code: string): Promise<void> {
  const cleanCode = normalizeGiftVoucherCode(code);
  saveLocalGiftVouchers(loadLocalGiftVouchers().filter((v) => v.code !== cleanCode));
  if (!auth.currentUser) return;
  try {
    await deleteDoc(doc(db, "giftVouchers", cleanCode));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `giftVouchers/${cleanCode}`);
  }
}

// ==========================================
// #12 COURSE FORUM POSTS & REPLIES (FIRESTORE)
// ==========================================

export async function loadCourseForumPostsFromFirestore(
  courseId: CourseId,
): Promise<CourseForumPostRecord[]> {
  const safeCourseId = sanitizeFirestoreId(courseId);
  try {
    const snap = await getDocs(
      query(
        collection(db, "courses", safeCourseId, "forumPosts"),
        where("courseId", "==", safeCourseId),
        limit(80),
      ),
    );
    const items: CourseForumPostRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        courseId: String(data.courseId || safeCourseId),
        authorUid: String(data.authorUid || ""),
        authorName: String(data.authorName || "Öquvçi"),
        authorRole: data.authorRole === "instructor" ? "instructor" : "student",
        authorAvatarTheme: data.authorAvatarTheme as AvatarPresetId | undefined,
        topicTag: (data.topicTag || "Savol") as ForumTopicTag,
        title: String(data.title || ""),
        body: String(data.body || ""),
        likesCount: Math.max(0, Number(data.likesCount || 0)),
        repliesCount: Math.max(0, Number(data.repliesCount || 0)),
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });
    const otherCourses = loadLocalForumPosts().filter((p) => p.courseId !== safeCourseId);
    const sorted = items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    saveLocalForumPosts([...sorted, ...otherCourses]);
    return sorted;
  } catch (error) {
    console.warn("Forum posts load skipped:", error);
    return loadLocalForumPosts(safeCourseId);
  }
}

export async function createForumPostInFirestore(input: {
  courseId: CourseId;
  topicTag: ForumTopicTag;
  title: string;
  body: string;
  user: PortalUser;
}): Promise<CourseForumPostRecord> {
  const safeCourseId = sanitizeFirestoreId(input.courseId);
  const postId = sanitizeFirestoreId(
    `post-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  );
  const uid = auth.currentUser?.uid || input.user.id || `local-${Date.now()}`;
  const isAdmin = Boolean(
    auth.currentUser && isGoogleAdminEmail(auth.currentUser.email),
  );
  const nowIso = new Date().toISOString();
  const post: CourseForumPostRecord = {
    id: postId,
    courseId: safeCourseId,
    authorUid: uid,
    authorName: input.user.name.trim().slice(0, 80) || "Öquvçi",
    authorRole: isAdmin || input.user.role === "instructor" ? "instructor" : "student",
    authorAvatarTheme: input.user.avatarTheme ?? "ocean",
    topicTag: input.topicTag,
    title: input.title.trim().slice(0, 140),
    body: input.body.trim().slice(0, 2000),
    likesCount: 0,
    repliesCount: 0,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  upsertLocalForumPost(post);

  if (auth.currentUser) {
    const path = `courses/${safeCourseId}/forumPosts/${postId}`;
    try {
      await setDoc(doc(db, "courses", safeCourseId, "forumPosts", postId), {
        id: postId,
        courseId: safeCourseId,
        authorUid: auth.currentUser.uid,
        authorName: boundStr(post.authorName, 80, "Öquvçi"),
        authorRole: isAdmin ? "instructor" : "student",
        authorAvatarTheme: boundStr(post.authorAvatarTheme ?? "ocean", 32),
        topicTag: post.topicTag,
        title: boundStr(post.title, 140),
        body: boundStr(post.body, 2000),
        likesCount: 0,
        repliesCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
  return post;
}

export async function deleteForumPostInFirestore(
  courseId: CourseId,
  postId: string,
): Promise<void> {
  deleteLocalForumPost(postId);
  if (!auth.currentUser) return;
  const safeCourseId = sanitizeFirestoreId(courseId);
  const safePostId = sanitizeFirestoreId(postId);
  try {
    await deleteDoc(doc(db, "courses", safeCourseId, "forumPosts", safePostId));
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `courses/${safeCourseId}/forumPosts/${safePostId}`,
    );
  }
}

export async function toggleForumPostLikeInFirestore(
  courseId: CourseId,
  postId: string,
  delta: 1 | -1,
): Promise<void> {
  if (!auth.currentUser) return;
  const safeCourseId = sanitizeFirestoreId(courseId);
  const safePostId = sanitizeFirestoreId(postId);
  const ref = doc(db, "courses", safeCourseId, "forumPosts", safePostId);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const currentLikes = Math.max(0, Number(snap.data()?.likesCount || 0));
    const nextLikes = Math.max(0, currentLikes + delta);
    if (nextLikes === currentLikes) return;
    await updateDoc(ref, {
      likesCount: nextLikes,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal
  }
}

export async function loadForumRepliesFromFirestore(
  courseId: CourseId,
  postId: string,
): Promise<CourseForumReplyRecord[]> {
  const safeCourseId = sanitizeFirestoreId(courseId);
  const safePostId = sanitizeFirestoreId(postId);
  try {
    const snap = await getDocs(
      query(
        collection(db, "courses", safeCourseId, "forumPosts", safePostId, "replies"),
        where("postId", "==", safePostId),
        limit(80),
      ),
    );
    const items: CourseForumReplyRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        postId: String(data.postId || safePostId),
        courseId: String(data.courseId || safeCourseId),
        authorUid: String(data.authorUid || ""),
        authorName: String(data.authorName || "Öquvçi"),
        authorRole: data.authorRole === "instructor" ? "instructor" : "student",
        authorAvatarTheme: data.authorAvatarTheme as AvatarPresetId | undefined,
        body: String(data.body || ""),
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });
    const otherReplies = loadLocalForumReplies().filter((r) => r.postId !== safePostId);
    const sorted = items.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    saveLocalForumReplies([...otherReplies, ...sorted]);
    return sorted;
  } catch {
    return loadLocalForumReplies(safePostId);
  }
}

export async function createForumReplyInFirestore(input: {
  courseId: CourseId;
  postId: string;
  body: string;
  user: PortalUser;
}): Promise<CourseForumReplyRecord> {
  const safeCourseId = sanitizeFirestoreId(input.courseId);
  const safePostId = sanitizeFirestoreId(input.postId);
  const replyId = sanitizeFirestoreId(
    `rep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  );
  const uid = auth.currentUser?.uid || input.user.id || `local-${Date.now()}`;
  const isAdmin = Boolean(
    auth.currentUser && isGoogleAdminEmail(auth.currentUser.email),
  );
  const nowIso = new Date().toISOString();
  const reply: CourseForumReplyRecord = {
    id: replyId,
    postId: safePostId,
    courseId: safeCourseId,
    authorUid: uid,
    authorName: input.user.name.trim().slice(0, 80) || "Öquvçi",
    authorRole: isAdmin || input.user.role === "instructor" ? "instructor" : "student",
    authorAvatarTheme: input.user.avatarTheme ?? "ocean",
    body: input.body.trim().slice(0, 1200),
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  upsertLocalForumReply(reply);

  const posts = loadLocalForumPosts().map((p) =>
    p.id === safePostId ? { ...p, repliesCount: p.repliesCount + 1 } : p,
  );
  saveLocalForumPosts(posts);

  if (auth.currentUser) {
    const replyRef = doc(
      db,
      "courses",
      safeCourseId,
      "forumPosts",
      safePostId,
      "replies",
      replyId,
    );
    const postRef = doc(db, "courses", safeCourseId, "forumPosts", safePostId);
    try {
      await setDoc(replyRef, {
        id: replyId,
        postId: safePostId,
        courseId: safeCourseId,
        authorUid: auth.currentUser.uid,
        authorName: boundStr(reply.authorName, 80, "Öquvçi"),
        authorRole: isAdmin ? "instructor" : "student",
        authorAvatarTheme: boundStr(reply.authorAvatarTheme ?? "ocean", 32),
        body: boundStr(reply.body, 1200),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const postSnap = await getDoc(postRef);
      if (postSnap.exists()) {
        const currentCount = Math.max(0, Number(postSnap.data()?.repliesCount || 0));
        await updateDoc(postRef, {
          repliesCount: currentCount + 1,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.CREATE,
        `courses/${safeCourseId}/forumPosts/${safePostId}/replies/${replyId}`,
      );
    }
  }
  return reply;
}

export async function deleteForumReplyInFirestore(
  courseId: CourseId,
  postId: string,
  replyId: string,
): Promise<void> {
  deleteLocalForumReply(replyId);
  if (!auth.currentUser) return;
  const safeCourseId = sanitizeFirestoreId(courseId);
  const safePostId = sanitizeFirestoreId(postId);
  const safeReplyId = sanitizeFirestoreId(replyId);
  try {
    await deleteDoc(
      doc(db, "courses", safeCourseId, "forumPosts", safePostId, "replies", safeReplyId),
    );
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `courses/${safeCourseId}/forumPosts/${safePostId}/replies/${safeReplyId}`,
    );
  }
}

// ==========================================
// #17 CORPORATE / TEAM REQUESTS (FIRESTORE)
// ==========================================

export async function submitCorporateRequestToFirestore(
  request: CorporateRequestRecord,
): Promise<void> {
  upsertLocalCorporateRequest(request);
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const safeId = sanitizeFirestoreId(request.id);
  const path = `corporateRequests/${safeId}`;
  try {
    await setDoc(doc(db, "corporateRequests", safeId), {
      id: safeId,
      ownerUid: uid,
      organizationName: boundStr(request.organizationName, 140),
      contactName: boundStr(request.contactName, 100),
      contactPhone: boundStr(request.contactPhone, 120),
      courseId: sanitizeFirestoreId(request.courseId),
      courseTitle: boundStr(request.courseTitle, 120),
      seatsCount: Math.max(3, Math.min(500, Math.round(request.seatsCount))),
      discountPercent: Math.max(0, Math.min(60, Math.round(request.discountPercent))),
      estimatedTotalSom: Math.max(
        0,
        Math.min(500000000, Math.round(request.estimatedTotalSom)),
      ),
      note: boundStr(request.note ?? "", 400),
      status: "new",
      voucherCodes: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadCorporateRequestsFromFirestore(
  isAdminUser: boolean,
): Promise<CorporateRequestRecord[]> {
  const uid = auth.currentUser?.uid;
  if (!uid) return loadLocalCorporateRequests();
  try {
    const q = isAdminUser
      ? query(collection(db, "corporateRequests"), limit(100))
      : query(collection(db, "corporateRequests"), where("ownerUid", "==", uid), limit(30));
    const snap = await getDocs(q);
    const rows: CorporateRequestRecord[] = snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: String(data.id || d.id),
          ownerUid: String(data.ownerUid || ""),
          organizationName: String(data.organizationName || ""),
          contactName: String(data.contactName || ""),
          contactPhone: String(data.contactPhone || ""),
          courseId: String(data.courseId || ""),
          courseTitle: String(data.courseTitle || ""),
          seatsCount: Number(data.seatsCount || 5),
          discountPercent: Number(data.discountPercent || 0),
          estimatedTotalSom: Number(data.estimatedTotalSom || 0),
          note: data.note ? String(data.note) : undefined,
          status:
            data.status === "approved"
              ? "approved"
              : data.status === "contacted"
                ? "contacted"
                : "new",
          voucherCodes: Array.isArray(data.voucherCodes) ? data.voucherCodes.map(String) : [],
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
        } satisfies CorporateRequestRecord;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (isAdminUser && rows.length > 0) {
      saveLocalCorporateRequests(rows);
    }
    return rows;
  } catch (error) {
    console.warn("Corporate requests load skipped:", error);
    return loadLocalCorporateRequests();
  }
}

export async function updateCorporateRequestInFirestore(
  reqRecord: CorporateRequestRecord,
): Promise<void> {
  upsertLocalCorporateRequest(reqRecord);
  if (!auth.currentUser) return;
  const safeId = sanitizeFirestoreId(reqRecord.id);
  const path = `corporateRequests/${safeId}`;
  try {
    await updateDoc(doc(db, "corporateRequests", safeId), {
      status: reqRecord.status,
      voucherCodes: reqRecord.voucherCodes.slice(0, 50),
      note: boundStr(reqRecord.note ?? "", 400),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCorporateRequestFromFirestore(
  reqId: string,
): Promise<void> {
  saveLocalCorporateRequests(
    loadLocalCorporateRequests().filter((r) => r.id !== reqId),
  );
  if (!auth.currentUser) return;
  const safeId = sanitizeFirestoreId(reqId);
  try {
    await deleteDoc(doc(db, "corporateRequests", safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `corporateRequests/${safeId}`);
  }
}

// ==========================================
// #18 CUSTOM INTERACTIVE QUIZ BANK (FIRESTORE)
// ==========================================

function mapQuizQuestionDoc(
  docId: string,
  data: Record<string, unknown>,
): CustomQuizQuestionRecord {
  const rawOptions = Array.isArray(data.options)
    ? data.options.map((o) => String(o ?? "")).slice(0, 4)
    : [];
  while (rawOptions.length < 4) {
    rawOptions.push("");
  }
  const difficulty =
    data.difficulty === "easy" || data.difficulty === "hard"
      ? data.difficulty
      : "medium";
  const rawCorrect = Number(data.correctIndex ?? 0);
  const correctIndex =
    Number.isFinite(rawCorrect) && rawCorrect >= 0 && rawCorrect <= 3
      ? Math.round(rawCorrect)
      : 0;

  return {
    id: String(data.id || docId),
    courseId: String(data.courseId || "general"),
    prompt: String(data.prompt || ""),
    options: [rawOptions[0], rawOptions[1], rawOptions[2], rawOptions[3]],
    correctIndex,
    explanation: String(data.explanation || ""),
    difficulty,
    active: data.active !== false,
    authorUid: String(data.authorUid || ""),
    authorName: String(data.authorName || "Ustoz"),
    authorRole: data.authorRole === "admin" ? "admin" : "instructor",
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

export async function loadCustomQuizQuestionsFromFirestore(
  includeAll = false,
): Promise<CustomQuizQuestionRecord[]> {
  try {
    const isAdminUser = Boolean(
      includeAll && auth.currentUser && isGoogleAdminEmail(auth.currentUser.email),
    );
    const q = isAdminUser
      ? query(collection(db, "quizQuestions"), limit(200))
      : query(
          collection(db, "quizQuestions"),
          where("active", "==", true),
          limit(200),
        );
    const snap = await getDocs(q);
    const mergedMap = new Map<string, CustomQuizQuestionRecord>();

    snap.docs.forEach((d) => {
      const item = mapQuizQuestionDoc(d.id, d.data());
      if (item.prompt && item.options.every((o) => o.trim().length > 0)) {
        mergedMap.set(item.id, item);
      }
    });

    if (!isAdminUser && auth.currentUser) {
      try {
        const ownSnap = await getDocs(
          query(
            collection(db, "quizQuestions"),
            where("authorUid", "==", auth.currentUser.uid),
            limit(100),
          ),
        );
        ownSnap.docs.forEach((d) => {
          const item = mapQuizQuestionDoc(d.id, d.data());
          if (item.prompt && item.options.every((o) => o.trim().length > 0)) {
            mergedMap.set(item.id, item);
          }
        });
      } catch {
        // Non-fatal: student or no custom drafts yet
      }
    }

    // Keep offline/local-credential drafts authored without Firebase Auth
    loadLocalQuizQuestions().forEach((localItem) => {
      if (localItem.id.startsWith("local-quiz-") && !mergedMap.has(localItem.id)) {
        mergedMap.set(localItem.id, localItem);
      }
    });

    const result = Array.from(mergedMap.values()).sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt),
    );
    saveLocalQuizQuestions(result);
    return result;
  } catch (error) {
    console.warn("Quiz questions load skipped:", error);
    return loadLocalQuizQuestions();
  }
}

export async function saveCustomQuizQuestionToFirestore(
  question: CustomQuizQuestionRecord,
): Promise<{ record: CustomQuizQuestionRecord; syncedToCloud: boolean }> {
  const safeId = sanitizeFirestoreId(
    question.id || `quiz-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  );
  const currentUid = auth.currentUser?.uid;
  const isAdminUser = Boolean(
    auth.currentUser && isGoogleAdminEmail(auth.currentUser.email),
  );

  const normalizedOptions: [string, string, string, string] = [
    boundStr(question.options[0], 240, "Variant A"),
    boundStr(question.options[1], 240, "Variant B"),
    boundStr(question.options[2], 240, "Variant C"),
    boundStr(question.options[3], 240, "Variant D"),
  ];
  const nowIso = new Date().toISOString();

  const localRecord: CustomQuizQuestionRecord = {
    ...question,
    id: currentUid ? safeId : question.id || `local-quiz-${Date.now()}`,
    courseId: boundStr(question.courseId, 64, "general"),
    prompt: boundStr(question.prompt, 500),
    options: normalizedOptions,
    correctIndex: Math.max(0, Math.min(3, Math.round(question.correctIndex))),
    explanation: boundStr(question.explanation ?? "", 500),
    difficulty:
      question.difficulty === "easy" || question.difficulty === "hard"
        ? question.difficulty
        : "medium",
    active: Boolean(question.active),
    authorUid: currentUid || question.authorUid || "local-staff",
    authorName: boundStr(question.authorName, 100, "Ustoz"),
    authorRole: isAdminUser ? "admin" : question.authorRole || "instructor",
    createdAt: question.createdAt || nowIso,
    updatedAt: nowIso,
  };

  upsertLocalQuizQuestion(localRecord);

  if (!currentUid) {
    return { record: localRecord, syncedToCloud: false };
  }

  const ref = doc(db, "quizQuestions", safeId);
  const path = `quizQuestions/${safeId}`;
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        courseId: localRecord.courseId,
        prompt: localRecord.prompt,
        options: localRecord.options,
        correctIndex: localRecord.correctIndex,
        explanation: localRecord.explanation,
        difficulty: localRecord.difficulty,
        active: localRecord.active,
        authorName: localRecord.authorName,
        authorRole: isAdminUser ? "admin" : "instructor",
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: safeId,
        courseId: localRecord.courseId,
        prompt: localRecord.prompt,
        options: localRecord.options,
        correctIndex: localRecord.correctIndex,
        explanation: localRecord.explanation,
        difficulty: localRecord.difficulty,
        active: localRecord.active,
        authorUid: currentUid,
        authorName: localRecord.authorName,
        authorRole: isAdminUser ? "admin" : "instructor",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return { record: localRecord, syncedToCloud: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCustomQuizQuestionFromFirestore(
  questionId: string,
): Promise<{ syncedToCloud: boolean }> {
  deleteLocalQuizQuestion(questionId);
  if (!auth.currentUser || questionId.startsWith("local-quiz-")) {
    return { syncedToCloud: false };
  }
  const safeId = sanitizeFirestoreId(questionId);
  try {
    await deleteDoc(doc(db, "quizQuestions", safeId));
    return { syncedToCloud: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `quizQuestions/${safeId}`);
  }
}

// ==========================================
// #14 WINTER 3D GAME WALLET & COUPONS (FIRESTORE)
// ==========================================

function sanitizeRedeemedCoupons(
  coupons: RedeemedGameCoupon[],
): RedeemedGameCoupon[] {
  return (Array.isArray(coupons) ? coupons : [])
    .slice(0, 40)
    .map((c) => ({
      id: boundStr(c.id || `wg-${c.code}`, 80, "wg"),
      code: normalizePromoCode(c.code || ""),
      discountPercent: Math.max(3, Math.min(95, Math.round(Number(c.discountPercent || 3)))),
      costCoins: Math.max(0, Math.min(100000, Math.round(Number(c.costCoins || 0)))),
      createdAt: boundStr(c.createdAt || new Date().toISOString(), 40),
      expiresAt: boundStr(c.expiresAt || "", 20),
      ...(c.usedAt ? { usedAt: boundStr(c.usedAt, 40) } : {}),
      ...(c.usedOrderId ? { usedOrderId: boundStr(c.usedOrderId, 128) } : {}),
    }))
    .filter((c) => c.code.length >= 2);
}

export async function syncWinterGameWalletToFirestore(
  wallet: WinterGameWallet,
): Promise<boolean> {
  const uid = auth.currentUser?.uid;
  if (!uid) return false;
  const safeUid = sanitizeFirestoreId(uid);
  const path = `users/${safeUid}/game/winter`;
  const ref = doc(db, "users", safeUid, "game", "winter");

  const mutableFields = {
    coins: Math.max(0, Math.min(500000, Math.round(wallet.coins || 0))),
    totalCoinsEarned: Math.max(
      0,
      Math.min(5000000, Math.round(wallet.totalCoinsEarned || 0)),
    ),
    bestScore: Math.max(0, Math.min(10000000, Math.round(wallet.bestScore || 0))),
    bestRunCoins: Math.max(0, Math.min(50000, Math.round(wallet.bestRunCoins || 0))),
    totalRuns: Math.max(0, Math.min(100000, Math.round(wallet.totalRuns || 0))),
    totalDeliveries: Math.max(
      0,
      Math.min(1000000, Math.round(wallet.totalDeliveries || 0)),
    ),
    dailyRunsDate: boundStr(wallet.dailyRunsDate || "", 20),
    dailyRunsUsed: Math.max(0, Math.min(100, Math.round(wallet.dailyRunsUsed || 0))),
    dailyBonusRunsEarned: Math.max(
      0,
      Math.min(50, Math.round(wallet.dailyBonusRunsEarned || 0)),
    ),
    snowmanBonusDate: boundStr(wallet.snowmanBonusDate || "", 20),
    shareBonusDate: boundStr(wallet.shareBonusDate || "", 20),
    firstRunBonusClaimed: Boolean(wallet.firstRunBonusClaimed),
    soundEnabled: Boolean(wallet.soundEnabled),
    redeemedCoupons: sanitizeRedeemedCoupons(wallet.redeemedCoupons),
    updatedAt: serverTimestamp(),
  };

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, mutableFields);
    } else {
      await setDoc(ref, {
        ownerUid: safeUid,
        ...mutableFields,
        createdAt: serverTimestamp(),
      });
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadWinterGameWalletFromFirestore(
  uid: string,
): Promise<WinterGameWallet> {
  const safeUid = sanitizeFirestoreId(uid);
  const currentUser = auth.currentUser;
  if (
    !currentUser ||
    (currentUser.uid !== safeUid && !isGoogleAdminEmail(currentUser.email))
  ) {
    return loadWinterGameWallet();
  }
  try {
    const snap = await getDoc(doc(db, "users", safeUid, "game", "winter"));
    let remote: WinterGameWallet | null = null;
    if (snap.exists()) {
      const data = snap.data();
      remote = {
        ownerKey: safeUid,
        coins: Number(data.coins || 0),
        totalCoinsEarned: Number(data.totalCoinsEarned || 0),
        bestScore: Number(data.bestScore || 0),
        bestRunCoins: Number(data.bestRunCoins || 0),
        totalRuns: Number(data.totalRuns || 0),
        totalDeliveries: Number(data.totalDeliveries || 0),
        dailyRunsDate: String(data.dailyRunsDate || ""),
        dailyRunsUsed: Number(data.dailyRunsUsed || 0),
        dailyBonusRunsEarned: Number(data.dailyBonusRunsEarned || 0),
        snowmanBonusDate: String(data.snowmanBonusDate || ""),
        shareBonusDate: String(data.shareBonusDate || ""),
        firstRunBonusClaimed: Boolean(data.firstRunBonusClaimed),
        soundEnabled: data.soundEnabled !== false,
        redeemedCoupons: Array.isArray(data.redeemedCoupons)
          ? (data.redeemedCoupons as RedeemedGameCoupon[])
          : [],
        updatedAt: toIsoString(data.updatedAt),
      };
    }

    const { wallet, needsCloudPush } = hydrateWinterGameWalletFromCloud(
      safeUid,
      remote,
    );
    if (needsCloudPush && auth.currentUser?.uid === uid) {
      await syncWinterGameWalletToFirestore(wallet).catch(() => {});
    }
    return wallet;
  } catch (error) {
    console.warn("Winter game wallet sync skipped:", error);
    return loadWinterGameWallet();
  }
}

export async function syncWinterGameLeaderboardToFirestore(
  wallet: WinterGameWallet,
): Promise<WinterGameLeaderboardEntry | null> {
  const fbUser = auth.currentUser;
  if (!fbUser || wallet.bestScore <= 0) return null;
  const safeUid = sanitizeFirestoreId(fbUser.uid);
  const localUser = loadPortalUser();
  const displayName = boundStr(
    localUser?.name ||
      fbUser.displayName ||
      fbUser.email?.split("@")[0] ||
      "Öquvçi",
    80,
    "Öquvçi",
  );
  const safeName = displayName.length >= 2 ? displayName : "Öquvçi";
  const avatarTheme = boundStr(localUser?.avatarTheme || "ocean", 32, "ocean");
  const bestScore = Math.max(0, Math.min(10000000, Math.round(wallet.bestScore)));
  const totalDeliveries = Math.max(
    0,
    Math.min(1000000, Math.round(wallet.totalDeliveries)),
  );
  const totalRuns = Math.max(0, Math.min(100000, Math.round(wallet.totalRuns)));

  const localEntry: WinterGameLeaderboardEntry = {
    uid: safeUid,
    displayName: safeName,
    avatarTheme,
    bestScore,
    totalDeliveries,
    totalRuns,
    updatedAt: new Date().toISOString(),
  };
  upsertLocalWinterLeaderboardEntry(localEntry);

  const ref = doc(db, "winterGameLeaderboard", safeUid);
  const path = `winterGameLeaderboard/${safeUid}`;
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      const prevScore = Number(existing.data()?.bestScore || 0);
      await updateDoc(ref, {
        displayName: safeName,
        avatarTheme,
        bestScore: Math.max(prevScore, bestScore),
        totalDeliveries: Math.max(
          Number(existing.data()?.totalDeliveries || 0),
          totalDeliveries,
        ),
        totalRuns: Math.max(Number(existing.data()?.totalRuns || 0), totalRuns),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid: safeUid,
        displayName: safeName,
        avatarTheme,
        bestScore,
        totalDeliveries,
        totalRuns,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return localEntry;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadWinterGameLeaderboardFromFirestore(
  maxRows = 10,
): Promise<WinterGameLeaderboardEntry[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, "winterGameLeaderboard"),
        where("bestScore", ">=", 0),
        orderBy("bestScore", "desc"),
        limit(Math.max(1, Math.min(20, maxRows))),
      ),
    );
    const remote: WinterGameLeaderboardEntry[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: String(data.uid || d.id),
        displayName: String(data.displayName || "Öquvçi"),
        avatarTheme: String(data.avatarTheme || "ocean"),
        bestScore: Number(data.bestScore || 0),
        totalDeliveries: Number(data.totalDeliveries || 0),
        totalRuns: Number(data.totalRuns || 0),
        updatedAt: toIsoString(data.updatedAt),
      };
    });
    if (remote.length > 0) {
      return saveLocalWinterLeaderboard(remote);
    }
    return loadLocalWinterLeaderboard();
  } catch (error) {
    console.warn("Winter game leaderboard load skipped:", error);
    return loadLocalWinterLeaderboard();
  }
}



