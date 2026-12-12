"use client";

import { useEffect, useState } from "react";
import {
  BroadcastAnnouncement,
  COURSES,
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
  GiftVoucherRecord,
  LessonBookmarkRecord,
  LessonProgressRecord,
  PORTAL_ANNOUNCEMENTS_EVENT,
  PORTAL_BOOKMARKS_EVENT,
  PORTAL_BUNDLES_EVENT,
  PORTAL_CERTIFICATES_EVENT,
  PORTAL_CORPORATE_EVENT,
  PORTAL_COURSES_EVENT,
  PORTAL_FORUM_EVENT,
  PORTAL_GAMIFICATION_EVENT,
  PORTAL_GIFT_VOUCHERS_EVENT,
  PORTAL_LEADERBOARD_EVENT,
  PORTAL_LESSONS_EVENT,
  PORTAL_NOTIFICATIONS_EVENT,
  PORTAL_PAYMENTS_EVENT,
  PORTAL_PROGRESS_EVENT,
  PORTAL_PROMO_CODES_EVENT,
  PORTAL_QUIZ_BANK_EVENT,
  PORTAL_REFERRALS_EVENT,
  PORTAL_REVIEWS_EVENT,
  PORTAL_USER_EVENT,
  PaymentSettings,
  PortalLesson,
  PromoCodeRecord,
  ReferralRecord,
  UserGamificationRecord,
  UserNotificationRecord,
  ensureLocalReferralForUser,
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
  loadLocalLeaderboard,
  loadLocalNotifications,
  loadLocalQuizQuestions,
  loadLocalReferrals,
  loadPaymentSettings,
  loadPortalLessons,
  loadPortalUser,
  loadPromoCodes,
  recalculateLocalGamification,
} from "@/lib/academy-data";
import {
  WINTER_GAME_WALLET_EVENT,
  WinterGameWallet,
  loadWinterGameWallet,
} from "@/lib/winter-game-store";

export function useAcademyCourses(): CourseInfo[] {
  const [courses, setCourses] = useState<CourseInfo[]>(COURSES);

  useEffect(() => {
    const sync = () => {
      setCourses(loadCourses());
    };
    sync();
    window.addEventListener(PORTAL_COURSES_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PORTAL_COURSES_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return courses;
}

export function usePaymentSettings(): PaymentSettings {
  const [settings, setSettings] = useState<PaymentSettings>(
    DEFAULT_PAYMENT_SETTINGS,
  );

  useEffect(() => {
    const sync = () => {
      setSettings(loadPaymentSettings());
    };
    sync();
    window.addEventListener(PORTAL_PAYMENTS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PORTAL_PAYMENTS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return settings;
}

export function usePortalLessons(): PortalLesson[] {
  const [lessons, setLessons] = useState<PortalLesson[]>([]);

  useEffect(() => {
    const sync = () => {
      setLessons(loadPortalLessons());
    };
    sync();
    window.addEventListener(PORTAL_LESSONS_EVENT, sync);
    window.addEventListener(PORTAL_COURSES_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PORTAL_LESSONS_EVENT, sync);
      window.removeEventListener(PORTAL_COURSES_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return lessons;
}

export function useLessonProgressMap(): Record<string, LessonProgressRecord> {
  const [map, setMap] = useState<Record<string, LessonProgressRecord>>({});

  useEffect(() => {
    const sync = () => {
      setMap(loadLessonProgressMap());
    };
    sync();
    window.addEventListener(PORTAL_PROGRESS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PORTAL_PROGRESS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return map;
}

export function useCertificates(): CourseCertificate[] {
  const [certs, setCerts] = useState<CourseCertificate[]>([]);

  useEffect(() => {
    const sync = () => {
      setCerts(loadCertificates());
    };
    sync();
    window.addEventListener(PORTAL_CERTIFICATES_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PORTAL_CERTIFICATES_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return certs;
}

export function usePromoCodes(): PromoCodeRecord[] {
  const [promos, setPromos] = useState<PromoCodeRecord[]>([]);

  useEffect(() => {
    const sync = () => {
      setPromos(loadPromoCodes());
    };
    sync();
    window.addEventListener(PORTAL_PROMO_CODES_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PORTAL_PROMO_CODES_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return promos;
}

export function useCourseReviews(courseId?: CourseId): CourseReviewRecord[] {
  const [reviews, setReviews] = useState<CourseReviewRecord[]>([]);

  useEffect(() => {
    const sync = () => {
      setReviews(loadCourseReviews(courseId));
    };
    sync();
    window.addEventListener(PORTAL_REVIEWS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PORTAL_REVIEWS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [courseId]);

  return reviews;
}

export function useUserNotifications(): UserNotificationRecord[] {
  const [items, setItems] = useState<UserNotificationRecord[]>([]);

  useEffect(() => {
    const sync = () => {
      const user = loadPortalUser();
      setItems(loadLocalNotifications(user?.id));
    };
    sync();
    window.addEventListener(PORTAL_NOTIFICATIONS_EVENT, sync);
    window.addEventListener(PORTAL_USER_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PORTAL_NOTIFICATIONS_EVENT, sync);
      window.removeEventListener(PORTAL_USER_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return items;
}

export function useLessonBookmarks(): LessonBookmarkRecord[] {
  const [bookmarks, setBookmarks] = useState<LessonBookmarkRecord[]>([]);

  useEffect(() => {
    const sync = () => {
      const user = loadPortalUser();
      setBookmarks(loadLocalBookmarks(user?.id));
    };
    sync();
    window.addEventListener(PORTAL_BOOKMARKS_EVENT, sync);
    window.addEventListener(PORTAL_USER_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PORTAL_BOOKMARKS_EVENT, sync);
      window.removeEventListener(PORTAL_USER_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return bookmarks;
}

export function useReferralRecord(): ReferralRecord | null {
  const [record, setRecord] = useState<ReferralRecord | null>(null);

  useEffect(() => {
    const sync = () => {
      const user = loadPortalUser();
      if (!user) {
        setRecord(null);
        return;
      }
      const list = loadLocalReferrals();
      const found =
        list.find((r) => r.ownerUid === user.id || r.code === user.referralCode) ??
        ensureLocalReferralForUser(user);
      setRecord(found);
    };
    sync();
    window.addEventListener(PORTAL_REFERRALS_EVENT, sync);
    window.addEventListener(PORTAL_USER_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PORTAL_REFERRALS_EVENT, sync);
      window.removeEventListener(PORTAL_USER_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return record;
}

export function useReferrals(): ReferralRecord[] {
  const [referrals, setReferrals] = useState<ReferralRecord[]>([]);

  useEffect(() => {
    const sync = () => {
      setReferrals(loadLocalReferrals());
    };
    sync();
    window.addEventListener(PORTAL_REFERRALS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PORTAL_REFERRALS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return referrals;
}

export function useUserGamification(): UserGamificationRecord | null {
  const [record, setRecord] = useState<UserGamificationRecord | null>(null);

  useEffect(() => {
    const sync = () => {
      const user = loadPortalUser();
      if (!user) {
        setRecord(null);
        return;
      }
      const uid =
        (user.id || user.email || user.contact || "local-student")
          .trim()
          .replace(/[^a-zA-Z0-9_\-]/g, "-")
          .slice(0, 120) || "local-student";
      const existing = loadLocalGamification(uid);
      if (existing) {
        setRecord(existing);
      } else {
        const res = recalculateLocalGamification(user);
        setRecord(res.record);
      }
    };
    sync();
    window.addEventListener(PORTAL_GAMIFICATION_EVENT, sync);
    window.addEventListener(PORTAL_USER_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PORTAL_GAMIFICATION_EVENT, sync);
      window.removeEventListener(PORTAL_USER_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return record;
}

export function useLeaderboard(): UserGamificationRecord[] {
  const [rows, setRows] = useState<UserGamificationRecord[]>([]);

  useEffect(() => {
    const sync = () => {
      setRows(loadLocalLeaderboard());
    };
    sync();
    window.addEventListener(PORTAL_LEADERBOARD_EVENT, sync);
    window.addEventListener(PORTAL_GAMIFICATION_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PORTAL_LEADERBOARD_EVENT, sync);
      window.removeEventListener(PORTAL_GAMIFICATION_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return rows;
}

export function useAnnouncements(): BroadcastAnnouncement[] {
  const [items, setItems] = useState<BroadcastAnnouncement[]>([]);

  useEffect(() => {
    const sync = () => setItems(loadLocalAnnouncements());
    sync();
    window.addEventListener(PORTAL_ANNOUNCEMENTS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PORTAL_ANNOUNCEMENTS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return items;
}

export function useGiftVouchers(): GiftVoucherRecord[] {
  const [vouchers, setVouchers] = useState<GiftVoucherRecord[]>([]);

  useEffect(() => {
    const sync = () => setVouchers(loadLocalGiftVouchers());
    sync();
    window.addEventListener(PORTAL_GIFT_VOUCHERS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PORTAL_GIFT_VOUCHERS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return vouchers;
}

export function useCourseBundles(): CourseBundleRecord[] {
  const [bundles, setBundles] = useState<CourseBundleRecord[]>(DEFAULT_COURSE_BUNDLES);

  useEffect(() => {
    const sync = () => setBundles(loadCourseBundles());
    sync();
    window.addEventListener(PORTAL_BUNDLES_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PORTAL_BUNDLES_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return bundles;
}

export function useCourseForumPosts(courseId?: CourseId): CourseForumPostRecord[] {
  const [posts, setPosts] = useState<CourseForumPostRecord[]>([]);

  useEffect(() => {
    const sync = () => setPosts(loadLocalForumPosts(courseId));
    sync();
    window.addEventListener(PORTAL_FORUM_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PORTAL_FORUM_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [courseId]);

  return posts;
}

export function useCourseForumReplies(postId?: string): CourseForumReplyRecord[] {
  const [replies, setReplies] = useState<CourseForumReplyRecord[]>([]);

  useEffect(() => {
    const sync = () => setReplies(loadLocalForumReplies(postId));
    sync();
    window.addEventListener(PORTAL_FORUM_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PORTAL_FORUM_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [postId]);

  return replies;
}

export function useCorporateRequests(): CorporateRequestRecord[] {
  const [requests, setRequests] = useState<CorporateRequestRecord[]>([]);

  useEffect(() => {
    const sync = () => setRequests(loadLocalCorporateRequests());
    sync();
    window.addEventListener(PORTAL_CORPORATE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PORTAL_CORPORATE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return requests;
}

export function useCustomQuizQuestions(): CustomQuizQuestionRecord[] {
  const [questions, setQuestions] = useState<CustomQuizQuestionRecord[]>([]);

  useEffect(() => {
    const sync = () => setQuestions(loadLocalQuizQuestions());
    sync();
    window.addEventListener(PORTAL_QUIZ_BANK_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PORTAL_QUIZ_BANK_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return questions;
}

export function useWinterGameWallet(): WinterGameWallet | null {
  const [wallet, setWallet] = useState<WinterGameWallet | null>(null);

  useEffect(() => {
    const sync = () => setWallet(loadWinterGameWallet());
    sync();
    window.addEventListener(WINTER_GAME_WALLET_EVENT, sync);
    window.addEventListener(PORTAL_USER_EVENT, sync);
    window.addEventListener(PORTAL_PROMO_CODES_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(WINTER_GAME_WALLET_EVENT, sync);
      window.removeEventListener(PORTAL_USER_EVENT, sync);
      window.removeEventListener(PORTAL_PROMO_CODES_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return wallet;
}



