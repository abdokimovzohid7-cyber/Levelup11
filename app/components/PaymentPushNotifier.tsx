"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  Gift,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import { dispatchLevelUpCelebration } from "@/app/components/LevelUpCelebration";
import { loadPortalUser } from "@/lib/academy-data";
import { auth } from "@/lib/firebase-client";

export interface PaymentPushPayload {
  orderId: string;
  status: "confirmed" | "rejected";
  courseId: string;
  courseTitle: string;
  amountText?: string;
  isGift?: boolean;
  generatedGiftCode?: string;
  note?: string;
  ownerUid?: string;
  studentId?: string;
  bundleCourseIds?: string[];
}

const PAYMENT_PUSH_EVENT = "level-academy-payment-push";
const SEEN_PUSH_STORAGE_KEY = "level-academy-seen-payment-pushes-v1";

function loadSeenPushKeys(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(SEEN_PUSH_STORAGE_KEY);
    const arr = raw ? (JSON.parse(raw) as unknown) : [];
    if (Array.isArray(arr)) {
      return new Set(arr.filter((v): v is string => typeof v === "string"));
    }
  } catch {
    // Ignore storage read error
  }
  return new Set();
}

function markPushKeySeen(key: string): void {
  if (typeof window === "undefined") return;
  try {
    const next = Array.from(loadSeenPushKeys());
    if (!next.includes(key)) {
      next.push(key);
    }
    window.localStorage.setItem(
      SEEN_PUSH_STORAGE_KEY,
      JSON.stringify(next.slice(-80)),
    );
  } catch {
    // Ignore storage write error
  }
}

function playPaymentPushChime(isConfirmed: boolean): void {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = isConfirmed
      ? [523.25, 659.25, 783.99, 1046.5]
      : [392.0, 311.13];
    const now = ctx.currentTime + 0.02;
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isConfirmed ? "triangle" : "sine";
      const start = now + idx * (isConfirmed ? 0.085 : 0.14);
      const dur = isConfirmed ? 0.24 : 0.22;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(isConfirmed ? 0.085 : 0.06, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    });
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 900);
  } catch {
    // Ignore audio context autoplay restrictions
  }
}

function triggerBrowserPushNotification(payload: PaymentPushPayload, href: string): void {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (window.Notification.permission !== "granted") return;
  try {
    const title =
      payload.status === "confirmed"
        ? payload.isGift
          ? "Sovğa vauçeri tayyor!"
          : "Tölov tasdiqlandi! Kurs oçildi"
        : "Tölov buyurtmasi rad etildi";
    const body =
      payload.status === "confirmed"
        ? payload.isGift && payload.generatedGiftCode
          ? `“${payload.courseTitle}” sovğa kodingiz: ${payload.generatedGiftCode}`
          : `“${payload.courseTitle}” kursiga umrbod kiriş faollaştirildi.`
        : payload.note || `“${payload.courseTitle}” buyurtmasi tasdiqlanmadi.`;
    const notif = new window.Notification(title, {
      body,
      tag: `level-payment-${payload.orderId}`,
    });
    notif.onclick = () => {
      window.focus();
      if (href) {
        window.location.href = href;
      }
      notif.close();
    };
  } catch {
    // Non-fatal in unsupported browsers/iframes
  }
}

export function requestPaymentPushPermission(): void {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (window.Notification.permission === "default") {
    window.Notification.requestPermission().catch(() => {});
  }
}

export function dispatchPaymentPushNotification(payload: PaymentPushPayload): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<PaymentPushPayload>(PAYMENT_PUSH_EVENT, { detail: payload }),
  );
}

export default function PaymentPushNotifier() {
  const [activeToast, setActiveToast] = useState<PaymentPushPayload | null>(null);
  const [isLeaving, setIsLeaving] = useState(false);
  const hideTimerRef = useRef<number | null>(null);

  const dismissToast = () => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    setIsLeaving(true);
    window.setTimeout(() => {
      setActiveToast(null);
      setIsLeaving(false);
    }, 260);
  };

  useEffect(() => {
    const handleEvent = (rawEvent: Event) => {
      const custom = rawEvent as CustomEvent<PaymentPushPayload>;
      const payload = custom.detail;
      if (!payload?.orderId) return;

      // Ensure this push belongs to the active student (skip if admin is approving another student's order)
      const currentUser = loadPortalUser();
      const currentUid = auth.currentUser?.uid || currentUser?.id || "";
      if (
        currentUser?.role === "instructor" &&
        payload.ownerUid &&
        currentUid &&
        payload.ownerUid !== currentUid &&
        payload.studentId !== currentUid
      ) {
        return;
      }

      const dedupeKey = `${payload.orderId}:${payload.status}`;
      if (loadSeenPushKeys().has(dedupeKey)) return;
      markPushKeySeen(dedupeKey);

      const isConfirmed = payload.status === "confirmed";
      const firstCourse =
        payload.bundleCourseIds && payload.bundleCourseIds.length > 0
          ? payload.bundleCourseIds[0]
          : payload.courseId.startsWith("bundle:")
            ? "computer"
            : payload.courseId;
      const targetHref = isConfirmed
        ? payload.isGift
          ? "/profile?tab=courses"
          : `/courses/${firstCourse}`
        : "/profile";

      setIsLeaving(false);
      setActiveToast(payload);
      playPaymentPushChime(isConfirmed);
      triggerBrowserPushNotification(payload, targetHref);
      if (isConfirmed) {
        dispatchLevelUpCelebration({
          kind: "course_unlocked",
          kicker: payload.isGift ? "SOVĞA VAUÇERI TAYYOR" : "KURS UMRBOD OÇILDI",
          title: payload.courseTitle,
          subtitle: payload.isGift && payload.generatedGiftCode
            ? `Sovğa kodingiz tasdiqlandi: ${payload.generatedGiftCode}`
            : "Tölovingiz tasdiqlandi! Barça videodarslar va 20 talik testlar endi faol.",
          badgeText: "FAOL",
        });
      }

      try {
        if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
          navigator.vibrate(isConfirmed ? [24, 36, 48] : [35, 30, 35]);
        }
      } catch {
        // Ignore haptic fallback
      }

      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
      }
      hideTimerRef.current = window.setTimeout(() => {
        setIsLeaving(true);
        window.setTimeout(() => {
          setActiveToast(null);
          setIsLeaving(false);
        }, 260);
      }, 12000);
    };

    window.addEventListener(PAYMENT_PUSH_EVENT, handleEvent);
    return () => {
      window.removeEventListener(PAYMENT_PUSH_EVENT, handleEvent);
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
      }
    };
  }, []);

  if (!activeToast) return null;

  const isConfirmed = activeToast.status === "confirmed";
  const firstCourse =
    activeToast.bundleCourseIds && activeToast.bundleCourseIds.length > 0
      ? activeToast.bundleCourseIds[0]
      : activeToast.courseId.startsWith("bundle:")
        ? "computer"
        : activeToast.courseId;
  const ctaHref = isConfirmed
    ? activeToast.isGift
      ? "/profile?tab=courses"
      : `/courses/${firstCourse}`
    : "/profile";

  return (
    <div
      className={`payment-push-toast-wrap${isLeaving ? " is-leaving" : ""}`}
      role="status"
      aria-live="assertive"
    >
      <div
        className={`payment-push-toast ${
          isConfirmed ? "is-confirmed" : "is-rejected"
        }`}
      >
        {isConfirmed && (
          <div className="payment-push-confetti" aria-hidden="true">
            <span className="ppc-dot is-1" />
            <span className="ppc-dot is-2" />
            <span className="ppc-dot is-3" />
            <span className="ppc-dot is-4" />
            <span className="ppc-dot is-5" />
            <span className="ppc-dot is-6" />
          </div>
        )}

        <div className="payment-push-icon-orb" aria-hidden="true">
          <span className="payment-push-ring" />
          {isConfirmed ? (
            activeToast.isGift ? (
              <Gift size={22} className="payment-push-svg" />
            ) : (
              <CheckCircle2 size={24} className="payment-push-svg" />
            )
          ) : (
            <XCircle size={23} className="payment-push-svg" />
          )}
        </div>

        <div className="payment-push-body">
          <div className="payment-push-kicker">
            <BellRing size={12} className="payment-push-bell" />
            <span>
              {isConfirmed ? "BOT ORQALI TASDIQLANDI" : "TÖLOV HOLATI YANGILANDI"}
            </span>
          </div>

          <strong>
            {isConfirmed
              ? activeToast.isGift
                ? "Sovğa vauçeri tasdiqlandi!"
                : "Tölov tasdiqlandi! Kurs oçildi"
              : "Tölov rad etildi"}
          </strong>

          <p>
            {isConfirmed ? (
              activeToast.isGift && activeToast.generatedGiftCode ? (
                <>
                  “{activeToast.courseTitle}” kodi:{" "}
                  <b>{activeToast.generatedGiftCode}</b>
                </>
              ) : (
                <>
                  “{activeToast.courseTitle}” kursiga umrbod kiriş faol!
                  {activeToast.courseId === "computer" && (
                    <>
                      {" "}
                      <Sparkles size={12} className="payment-push-inline-ico" />{" "}
                      Office dasturlari ham bepul oçildi.
                    </>
                  )}
                </>
              )
            ) : (
              activeToast.note ||
              `“${activeToast.courseTitle}” buyurtmasi tasdiqlanmadi.`
            )}
          </p>

          <div className="payment-push-actions">
            <Link
              href={ctaHref}
              className="payment-push-cta"
              onClick={dismissToast}
            >
              <span>
                {isConfirmed
                  ? activeToast.isGift
                    ? "Vauçerni köriş"
                    : "Kursga ötiş"
                  : "Profilni köriş"}
              </span>
              <ArrowRight size={14} className="payment-push-arrow" />
            </Link>
            <button
              type="button"
              className="payment-push-later"
              onClick={dismissToast}
            >
              Yopiş
            </button>
          </div>
        </div>

        <button
          type="button"
          className="payment-push-close"
          onClick={dismissToast}
          aria-label="Bildirişnomani yopiş"
        >
          <X size={15} />
        </button>

        <div className="payment-push-progress" aria-hidden="true">
          <div className="payment-push-progress-fill" />
        </div>
      </div>
    </div>
  );
}
