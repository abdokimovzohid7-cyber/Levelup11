"use client";

import { useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { collection, limit, onSnapshot, query, where } from "firebase/firestore";
import GlobalSearchModal from "@/app/components/GlobalSearchModal";
import LevelUpCelebration from "@/app/components/LevelUpCelebration";
import PaymentPushNotifier, {
  dispatchPaymentPushNotification,
} from "@/app/components/PaymentPushNotifier";
import {
  applyAnnouncementsToLocalNotifications,
  confirmPaymentRecord,
  loadLocalAnnouncements,
  loadPaymentRecords,
  recalculateLocalGamification,
  rejectPaymentRecord,
  savePaymentRecords,
} from "@/lib/academy-data";
import { auth, db, isGoogleAdminEmail, testConnection } from "@/lib/firebase-client";
import {
  confirmPaymentOrderInFirestore,
  ensureFirebaseUserReferral,
  loadBroadcastAnnouncementsFromFirestore,
  loadCourseBundlesFromFirestore,
  loadCustomQuizQuestionsFromFirestore,
  loadGiftVouchersFromFirestore,
  loadLeaderboardFromFirestore,
  loadPaymentOrdersFromFirestore,
  loadUserBookmarksFromFirestore,
  loadUserCertificatesFromFirestore,
  loadUserGamificationFromFirestore,
  loadUserNotificationsFromFirestore,
  loadUserProgressFromFirestore,
  loadWinterGameWalletFromFirestore,
  rejectPaymentOrderInFirestore,
  syncGamificationToFirestore,
  syncPromoCodesFromFirestore,
  syncPublicCatalogFromFirestore,
  upsertFirebaseUserProfile,
} from "@/lib/firebase-sync";

import { savePendingReferralCode } from "@/lib/viral-sharing";

export default function FirebaseBootSync() {
  useEffect(() => {
    let active = true;
    let unsubscribeOrderListener: (() => void) | null = null;

    try {
      const urlParams = new URLSearchParams(window.location.search);
      const refParam = urlParams.get("ref");
      if (refParam) {
        savePendingReferralCode(refParam);
      }
    } catch {
      // Non-fatal
    }

    const bootPublicSync = async () => {
      await testConnection().catch(() => {});
      if (!active) return;
      Promise.allSettled([
        syncPublicCatalogFromFirestore(),
        loadCourseBundlesFromFirestore(false),
        loadBroadcastAnnouncementsFromFirestore(false),
        loadLeaderboardFromFirestore(15),
        loadCustomQuizQuestionsFromFirestore(false),
      ]).catch(() => {});
    };
    bootPublicSync();

    const syncPendingOrdersFromTelegram = async () => {
      const pending = loadPaymentRecords().filter((p) => p.status === "pending");
      if (pending.length === 0) return;

      for (const order of pending.slice(0, 5)) {
        try {
          const res = await fetch(
            `/api/telegram/order-status?orderId=${encodeURIComponent(order.id)}`,
            {
              method: "GET",
              headers: { "X-Requested-With": "fetch" },
              cache: "no-store",
            },
          );
          if (!res.ok) continue;
          const data = (await res.json()) as {
            decision?: { status?: "confirmed" | "rejected"; note?: string } | null;
          };
          const decision = data.decision;
          if (!decision?.status) continue;

          if (decision.status === "confirmed") {
            const confirmRes = confirmPaymentRecord(order.id);
            const resolved = confirmRes.confirmedPayment ?? order;
            dispatchPaymentPushNotification({
              orderId: resolved.id,
              status: "confirmed",
              courseId: resolved.courseId,
              courseTitle: resolved.courseTitle,
              amountText: resolved.amountText,
              isGift: resolved.isGift,
              generatedGiftCode:
                resolved.generatedGiftCode ?? confirmRes.generatedGiftVoucher?.code,
              note: decision.note || resolved.note,
              ownerUid: resolved.ownerUid,
              studentId: resolved.studentId,
              bundleCourseIds: resolved.bundleCourseIds,
            });
            if (auth.currentUser && isGoogleAdminEmail(auth.currentUser.email)) {
              confirmPaymentOrderInFirestore({
                ...order,
                note: decision.note || order.note,
              }).catch(() => {});
            }
          } else if (decision.status === "rejected") {
            const rejectRes = rejectPaymentRecord(order.id, decision.note);
            const resolved = rejectRes.rejectedPayment ?? order;
            dispatchPaymentPushNotification({
              orderId: resolved.id,
              status: "rejected",
              courseId: resolved.courseId,
              courseTitle: resolved.courseTitle,
              amountText: resolved.amountText,
              note: decision.note || resolved.note,
              ownerUid: resolved.ownerUid,
              studentId: resolved.studentId,
              bundleCourseIds: resolved.bundleCourseIds,
            });
            if (auth.currentUser && isGoogleAdminEmail(auth.currentUser.email)) {
              rejectPaymentOrderInFirestore(order, decision.note).catch(() => {});
            }
          }
        } catch {
          // Non-fatal
        }
      }
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        void syncPendingOrdersFromTelegram();
      }
    };

    syncPendingOrdersFromTelegram();
    const timer = window.setInterval(syncPendingOrdersFromTelegram, 4000);
    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (unsubscribeOrderListener) {
        unsubscribeOrderListener();
        unsubscribeOrderListener = null;
      }
      if (!firebaseUser) return;

      // Real-time listener on the user's own paymentOrders for instant animated push alerts
      let initialSnapshotLoaded = false;
      const ordersQuery = query(
        collection(db, "paymentOrders"),
        where("ownerUid", "==", firebaseUser.uid),
        limit(25),
      );
      unsubscribeOrderListener = onSnapshot(
        ordersQuery,
        (snap) => {
          const localList = loadPaymentRecords();
          const localById = new Map(localList.map((o) => [o.id, o]));

          snap.docs.forEach((docSnap) => {
            const data = docSnap.data();
            const orderId = String(data.id || docSnap.id);
            const remoteStatus =
              data.status === "confirmed"
                ? "confirmed"
                : data.status === "rejected"
                  ? "rejected"
                  : "pending";
            const prevLocal = localById.get(orderId);
            const transitionedToConfirmed =
              remoteStatus === "confirmed" &&
              (prevLocal?.status === "pending" ||
                (initialSnapshotLoaded && prevLocal?.status !== "confirmed"));
            const transitionedToRejected =
              remoteStatus === "rejected" &&
              (prevLocal?.status === "pending" ||
                (initialSnapshotLoaded && prevLocal?.status !== "rejected"));

            if (!prevLocal) {
              const incomingOrder = {
                id: orderId,
                ownerUid: data.ownerUid ? String(data.ownerUid) : firebaseUser.uid,
                studentId: String(data.studentId || firebaseUser.uid),
                studentName: String(data.studentName || ""),
                studentContact: String(data.studentContact || ""),
                courseId: String(data.courseId || ""),
                courseTitle: String(data.courseTitle || ""),
                amountText: String(data.amountText || ""),
                amountValue: Number(data.amountValue || 0),
                method: (data.method || "humo") as "humo" | "uzcard" | "payme" | "click",
                status: remoteStatus as "pending" | "confirmed" | "rejected",
                isGift: Boolean(data.isGift),
                generatedGiftCode: data.generatedGiftCode
                  ? String(data.generatedGiftCode)
                  : undefined,
                bundleCourseIds:
                  Array.isArray(data.bundleCourseIds) && data.bundleCourseIds.length > 0
                    ? data.bundleCourseIds.map(String)
                    : undefined,
                note: data.note ? String(data.note) : undefined,
                createdAt: new Date().toISOString(),
              };
              savePaymentRecords([incomingOrder, ...loadPaymentRecords()]);
              localById.set(orderId, incomingOrder);
            }

            if (transitionedToConfirmed) {
              const res = confirmPaymentRecord(orderId);
              const resolved = res.confirmedPayment ?? localById.get(orderId);
              if (resolved) {
                dispatchPaymentPushNotification({
                  orderId: resolved.id,
                  status: "confirmed",
                  courseId: resolved.courseId,
                  courseTitle: resolved.courseTitle,
                  amountText: resolved.amountText,
                  isGift: resolved.isGift,
                  generatedGiftCode:
                    resolved.generatedGiftCode ?? res.generatedGiftVoucher?.code,
                  note: data.note ? String(data.note) : resolved.note,
                  ownerUid: resolved.ownerUid,
                  studentId: resolved.studentId,
                  bundleCourseIds: resolved.bundleCourseIds,
                });
              }
            } else if (transitionedToRejected) {
              const note = data.note ? String(data.note) : undefined;
              const res = rejectPaymentRecord(orderId, note);
              const resolved = res.rejectedPayment ?? localById.get(orderId);
              if (resolved) {
                dispatchPaymentPushNotification({
                  orderId: resolved.id,
                  status: "rejected",
                  courseId: resolved.courseId,
                  courseTitle: resolved.courseTitle,
                  amountText: resolved.amountText,
                  note: note || resolved.note,
                  ownerUid: resolved.ownerUid,
                  studentId: resolved.studentId,
                  bundleCourseIds: resolved.bundleCourseIds,
                });
              }
            }
          });

          initialSnapshotLoaded = true;
        },
        (err) => {
          console.warn("Payment orders live listener warning:", err?.message || err);
        },
      );

      try {
        const isAdmin = isGoogleAdminEmail(firebaseUser.email);
        const portalUser = await upsertFirebaseUserProfile(firebaseUser);
        await Promise.all([
          loadUserProgressFromFirestore(firebaseUser.uid).catch(() => {}),
          loadUserCertificatesFromFirestore(firebaseUser.uid).catch(() => {}),
          loadUserNotificationsFromFirestore(firebaseUser.uid).catch(() => {}),
          loadUserBookmarksFromFirestore(firebaseUser.uid).catch(() => {}),
          loadUserGamificationFromFirestore(firebaseUser.uid).catch(() => {}),
          loadPaymentOrdersFromFirestore(isAdmin).catch(() => {}),
          loadGiftVouchersFromFirestore(isAdmin).catch(() => {}),
          loadWinterGameWalletFromFirestore(firebaseUser.uid).catch(() => {}),
          ensureFirebaseUserReferral(portalUser).catch(() => {}),
          ...(isAdmin
            ? [
                loadCourseBundlesFromFirestore(true).catch(() => {}),
                syncPromoCodesFromFirestore().catch(() => {}),
              ]
            : []),
        ]);
        applyAnnouncementsToLocalNotifications(loadLocalAnnouncements(), portalUser);
        const res = recalculateLocalGamification(portalUser);
        await syncGamificationToFirestore(res.record).catch(() => {});
        await loadLeaderboardFromFirestore(15).catch(() => {});
      } catch (err) {
        console.warn("Firebase user sync warning:", err);
      }
    });

    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      if (unsubscribeOrderListener) unsubscribeOrderListener();
      unsubscribe();
    };
  }, []);

  return (
    <>
      <PaymentPushNotifier />
      <LevelUpCelebration />
      <GlobalSearchModal />
    </>
  );
}
