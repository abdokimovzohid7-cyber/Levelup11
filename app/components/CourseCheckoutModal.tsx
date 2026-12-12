"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Gift,
  ImagePlus,
  Infinity as InfinityIcon,
  Layers,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  User,
  Users,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import PaymentProviderLogo from "@/app/components/PaymentProviderLogo";
import {
  dispatchPaymentPushNotification,
  requestPaymentPushPermission,
} from "@/app/components/PaymentPushNotifier";
import {
  CourseBundleRecord,
  CourseInfo,
  PaymentRecord,
  PortalUser,
  REFERRAL_BONUS_SOM,
  addPaymentRecord,
  computeBundlePricing,
  confirmPaymentRecord,
  evaluatePromoCode,
  evaluateReferralDiscount,
  findLocalReferralByCode,
  normalizePromoCode,
  normalizeReferralCode,
  parsePriceValue,
  rejectPaymentRecord,
} from "@/lib/academy-data";
import { compressReceiptImageFile } from "@/lib/avatar-utils";
import { auth } from "@/lib/firebase-client";
import {
  lookupPromoCodeInFirestore,
  lookupReferralCodeInFirestore,
  submitPaymentOrderToFirestore,
  syncGiftVoucherCreateToFirestore,
  syncWinterGameWalletToFirestore,
} from "@/lib/firebase-sync";
import {
  useAcademyCourses,
  usePaymentSettings,
  usePromoCodes,
  useWinterGameWallet,
} from "@/lib/use-courses";
import {
  getActiveGameCoupons,
  loadWinterGameWallet,
  markGameCouponUsedInCheckout,
} from "@/lib/winter-game-store";
import {
  DUO_DISCOUNT_PERCENT,
  buildTelegramShareUrl,
  generateDuoCode,
  loadPendingReferralCode,
  saveDuoInviteRecord,
} from "@/lib/viral-sharing";
import { formatSom } from "@/lib/academy-data";

export type CheckoutPaymentMethod = "humo" | "visa";

interface PaymentProviderMeta {
  id: CheckoutPaymentMethod;
  name: string;
  badge: string;
  subtitle: string;
  accentClass: string;
  kind: "card";
}

export const PAYMENT_PROVIDERS: PaymentProviderMeta[] = [
  {
    id: "humo",
    name: "Humo",
    badge: "HUMO",
    subtitle: "9860 ··· Humo bank kartasi",
    accentClass: "is-humo",
    kind: "card",
  },
  {
    id: "visa",
    name: "Visa",
    badge: "VISA",
    subtitle: "Uzum / Visa bank kartasi",
    accentClass: "is-visa",
    kind: "card",
  },
];

interface CourseCheckoutModalProps {
  isOpen: boolean;
  course: CourseInfo | null;
  bundle?: CourseBundleRecord | null;
  user: PortalUser | null;
  initialMethod?: CheckoutPaymentMethod | null;
  initialPurchaseMode?: "self" | "duo" | "gift";
  initialDuoCode?: string | null;
  onClose: () => void;
}

export default function CourseCheckoutModal({
  isOpen,
  course,
  bundle = null,
  user,
  initialMethod = null,
  initialPurchaseMode = "self",
  initialDuoCode = null,
  onClose,
}: CourseCheckoutModalProps) {
  const courses = useAcademyCourses();
  const paymentSettings = usePaymentSettings();
  const promoCodes = usePromoCodes();
  const gameWallet = useWinterGameWallet();
  const activeGameCoupons = useMemo(
    () => (gameWallet ? getActiveGameCoupons(gameWallet) : []),
    [gameWallet],
  );

  const bundlePricing = useMemo(
    () => (bundle ? computeBundlePricing(bundle, courses) : null),
    [bundle, courses],
  );

  const effectiveCourseId = bundle ? bundle.id : course?.id ?? "";
  const effectiveTitle = bundle ? bundle.title : course?.title ?? "";
  const effectivePriceText = bundlePricing
    ? bundlePricing.finalText
    : course?.oneTimePrice ?? "";
  const bundleCourseIds = useMemo(
    () => (bundle ? bundle.courseIds : undefined),
    [bundle],
  );

  const availableProviders = useMemo(() => {
    const enabled = PAYMENT_PROVIDERS.filter((provider) => {
      if (provider.id === "humo") return paymentSettings.humoEnabled;
      if (provider.id === "visa") return paymentSettings.visaEnabled;
      return true;
    });
    return enabled.length > 0 ? enabled : PAYMENT_PROVIDERS;
  }, [paymentSettings]);

  const [selectedMethod, setSelectedMethod] =
    useState<CheckoutPaymentMethod | null>(initialMethod);
  const [purchaseMode, setPurchaseMode] = useState<"self" | "duo" | "gift">(
    initialPurchaseMode,
  );
  const [duoCode, setDuoCode] = useState<string>(initialDuoCode ?? "");
  const [duoPartnerName, setDuoPartnerName] = useState("");
  const [copiedDuoLink, setCopiedDuoLink] = useState(false);
  const [giftRecipientName, setGiftRecipientName] = useState("");
  const [giftMessage, setGiftMessage] = useState("");
  const [studentName, setStudentName] = useState("");
  const [studentContact, setStudentContact] = useState("");
  const [cardLastDigits, setCardLastDigits] = useState("");
  const [checkoutNote, setCheckoutNote] = useState("");
  const [receiptDataUrl, setReceiptDataUrl] = useState("");
  const [receiptFileName, setReceiptFileName] = useState("");
  const [promoInput, setPromoInput] = useState("");
  const [discountTab, setDiscountTab] = useState<"promo" | "referral">("promo");
  const [referralInput, setReferralInput] = useState("");
  const [promoChecking, setPromoChecking] = useState(false);
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    discountPercent: number;
    originalPriceText: string;
    finalPriceValue: number;
    finalPriceText: string;
    savingsText: string;
    description: string;
  } | null>(null);
  const [appliedReferral, setAppliedReferral] = useState<{
    code: string;
    ownerUid: string;
    ownerName: string;
    discountPercent: number;
    originalPriceText: string;
    finalPriceValue: number;
    finalPriceText: string;
    savingsText: string;
  } | null>(null);
  const [promoFeedback, setPromoFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [checkoutStep, setCheckoutStep] = useState<1 | 2>(1);
  const [submitting, setSubmitting] = useState(false);
  const [telegramDelivered, setTelegramDelivered] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [copiedCard, setCopiedCard] = useState(false);
  const [copiedAmount, setCopiedAmount] = useState(false);
  const [copiedGiftCode, setCopiedGiftCode] = useState(false);
  const [copyToast, setCopyToast] = useState<{
    id: number;
    label: string;
    value: string;
  } | null>(null);
  const [createdOrder, setCreatedOrder] = useState<PaymentRecord | null>(null);
  const [clientOrigin, setClientOrigin] = useState("https://level-academy.uz");

  useEffect(() => {
    setClientOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedMethod(
      initialMethod && availableProviders.some((p) => p.id === initialMethod)
        ? initialMethod
        : availableProviders[0]?.id ?? null,
    );
    setCheckoutStep(1);
    setPurchaseMode(initialPurchaseMode);
    const resolvedDuo =
      initialDuoCode && initialDuoCode !== "OPEN"
        ? initialDuoCode.toUpperCase().slice(0, 24)
        : generateDuoCode(user?.name || "LEVEL");
    setDuoCode(resolvedDuo);
    setDuoPartnerName("");
    setCopiedDuoLink(false);
    setGiftRecipientName("");
    setGiftMessage("");
    setStudentName(user?.name ?? "");
    setStudentContact(user?.contact || user?.email || "");
    setCardLastDigits("");
    setCheckoutNote("");
    setReceiptDataUrl("");
    setReceiptFileName("");
    setPromoInput("");
    const pendingRef = user?.referredByCode || loadPendingReferralCode();
    setReferralInput(pendingRef);
    setDiscountTab(pendingRef ? "referral" : "promo");
    setPromoChecking(false);
    setAppliedPromo(null);
    setAppliedReferral(null);
    setPromoFeedback(null);
    setSubmitting(false);
    setTelegramDelivered(false);
    setErrorMsg("");
    setCopiedCard(false);
    setCopiedAmount(false);
    setCopiedGiftCode(false);
    setCopyToast(null);
    setCreatedOrder(null);
  }, [
    isOpen,
    effectiveCourseId,
    initialMethod,
    initialPurchaseMode,
    initialDuoCode,
    user,
    availableProviders,
  ]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [isOpen, onClose]);

  // Live poll Telegram bot decision while the student sees the submitted pending order
  useEffect(() => {
    if (!isOpen || !createdOrder || createdOrder.status !== "pending") return;
    let active = true;

    const checkDecision = async () => {
      try {
        const res = await fetch(
          `/api/telegram/order-status?orderId=${encodeURIComponent(createdOrder.id)}`,
          {
            method: "GET",
            headers: { "X-Requested-With": "fetch" },
            cache: "no-store",
          },
        );
        if (!res.ok || !active) return;
        const json = (await res.json()) as {
          decision?: {
            status?: "confirmed" | "rejected";
            note?: string;
          } | null;
        };
        const decision = json.decision;
        if (!decision?.status || !active) return;

        if (decision.status === "confirmed") {
          const confirmRes = confirmPaymentRecord(createdOrder.id);
          if (confirmRes.generatedGiftVoucher && user?.role === "instructor" && auth.currentUser) {
            syncGiftVoucherCreateToFirestore(confirmRes.generatedGiftVoucher).catch(() => {});
          }
          const resolvedGiftCode =
            confirmRes.confirmedPayment?.generatedGiftCode ??
            confirmRes.generatedGiftVoucher?.code;
          dispatchPaymentPushNotification({
            orderId: createdOrder.id,
            status: "confirmed",
            courseId: createdOrder.courseId,
            courseTitle: createdOrder.courseTitle,
            amountText: createdOrder.amountText,
            isGift: createdOrder.isGift,
            generatedGiftCode: resolvedGiftCode,
            note: decision.note || createdOrder.note,
            ownerUid: createdOrder.ownerUid,
            studentId: createdOrder.studentId,
            bundleCourseIds: createdOrder.bundleCourseIds,
          });
          setCreatedOrder((prev) =>
            prev
              ? {
                  ...prev,
                  status: "confirmed",
                  generatedGiftCode: resolvedGiftCode ?? prev.generatedGiftCode,
                  note: decision.note || prev.note,
                }
              : prev,
          );
        } else if (decision.status === "rejected") {
          rejectPaymentRecord(createdOrder.id, decision.note);
          dispatchPaymentPushNotification({
            orderId: createdOrder.id,
            status: "rejected",
            courseId: createdOrder.courseId,
            courseTitle: createdOrder.courseTitle,
            amountText: createdOrder.amountText,
            note: decision.note || createdOrder.note,
            ownerUid: createdOrder.ownerUid,
            studentId: createdOrder.studentId,
            bundleCourseIds: createdOrder.bundleCourseIds,
          });
          setCreatedOrder((prev) =>
            prev
              ? {
                  ...prev,
                  status: "rejected",
                  note: decision.note || prev.note,
                }
              : prev,
          );
        }
      } catch {
        // Silent retry on transient error
      }
    };

    const timer = window.setInterval(checkDecision, 3500);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [isOpen, createdOrder, user?.role]);

  if (!isOpen || (!course && !bundle)) return null;

  const activeProvider = selectedMethod
    ? availableProviders.find((p) => p.id === selectedMethod) ?? null
    : null;

  const displayCardNumber =
    activeProvider?.id === "humo"
      ? paymentSettings.humoCardNumber || paymentSettings.cardNumber
      : activeProvider?.id === "visa"
        ? paymentSettings.visaCardNumber || paymentSettings.cardNumber
        : paymentSettings.cardNumber;

  const telegramUsername = paymentSettings.adminTelegram.replace(/^@/, "");

  const copyToClipboardWithToast = async (
    rawText: string,
    toastLabel: string,
    displayValue: string,
  ): Promise<boolean> => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(rawText);
      } else {
        const el = document.createElement("textarea");
        el.value = rawText;
        el.setAttribute("readonly", "");
        el.style.position = "fixed";
        el.style.opacity = "0";
        document.body.appendChild(el);
        el.select();
        document.execCommand("copy");
        document.body.removeChild(el);
      }
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate?.(16);
      }
      const toastId = Date.now();
      setCopyToast({ id: toastId, label: toastLabel, value: displayValue });
      window.setTimeout(() => {
        setCopyToast((prev) => (prev?.id === toastId ? null : prev));
      }, 2300);
      return true;
    } catch {
      return false;
    }
  };

  const handleCopyCard = async () => {
    const cleanCard = displayCardNumber.replace(/\s+/g, "");
    const ok = await copyToClipboardWithToast(
      cleanCard,
      "Karta raqami nusxalandi",
      displayCardNumber,
    );
    if (ok) {
      setCopiedCard(true);
      setTimeout(() => setCopiedCard(false), 2100);
    }
  };

  const handleCopyAmount = async () => {
    const pureAmount = String(Math.max(0, Math.round(displayAmountValue)));
    const ok = await copyToClipboardWithToast(
      pureAmount,
      "Tölov summasi nusxalandi",
      displayAmountText,
    );
    if (ok) {
      setCopiedAmount(true);
      setTimeout(() => setCopiedAmount(false), 2100);
    }
  };

  const handleCopyGiftCode = async (code: string) => {
    const ok = await copyToClipboardWithToast(
      code,
      "Sovğa kodi nusxalandi",
      code,
    );
    if (ok) {
      setCopiedGiftCode(true);
      setTimeout(() => setCopiedGiftCode(false), 2200);
    }
  };

  const handleGoToStepTwo = () => {
    if (!activeProvider) {
      setErrorMsg("Avval tölov usulini (Humo yoki Visa) tanlang.");
      return;
    }
    if (purchaseMode === "gift" && giftRecipientName.trim().length < 2) {
      setErrorMsg("Sovğa qabul qiluvçi ismini kiriting.");
      return;
    }
    setErrorMsg("");
    setCheckoutStep(2);
  };

  const handleReceiptSelect = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setErrorMsg("");
    try {
      const compressed = await compressReceiptImageFile(file);
      setReceiptDataUrl(compressed);
      setReceiptFileName(file.name);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Çek rasmini yuklaşda xatolik yuz berdi.",
      );
    }
  };

  const duoDiscount = (() => {
    if (purchaseMode !== "duo") return null;
    const baseVal = parsePriceValue(effectivePriceText);
    if (baseVal <= 0) return null;
    const savings = Math.round((baseVal * DUO_DISCOUNT_PERCENT) / 100);
    const finalVal = Math.max(0, baseVal - savings);
    return {
      code: duoCode || "DUO-20",
      discountPercent: DUO_DISCOUNT_PERCENT,
      originalPriceText: effectivePriceText,
      finalPriceValue: finalVal,
      finalPriceText: formatSom(finalVal),
      savingsText: formatSom(savings),
    };
  })();

  const duoShareUrl = `${clientOrigin}/checkout?course=${encodeURIComponent(effectiveCourseId)}&mode=duo&duo=${encodeURIComponent(duoCode || "DUO-20")}`;

  const duoTelegramHref = buildTelegramShareUrl(
    duoShareUrl,
    `👥 Döst, kel «${effectiveTitle}» kursini LEVEL Academy’da birga olaylik — ikkalamizga ham -20% DUO çegirma! Kod: ${duoCode}\n👇 Havolani oçib -20% bilan qöşil:`,
  );

  const handleCopyDuoInvite = async () => {
    saveDuoInviteRecord({
      code: duoCode || "DUO-20",
      courseId: effectiveCourseId,
      hostName: studentName.trim() || user?.name || "LEVEL Öquvçisi",
      partnerName: duoPartnerName.trim() || undefined,
      createdAt: new Date().toISOString(),
    });
    const ok = await copyToClipboardWithToast(
      duoShareUrl,
      "Duo (-20%) taklif havolasi nusxalandi",
      duoCode,
    );
    if (ok) {
      setCopiedDuoLink(true);
      setTimeout(() => setCopiedDuoLink(false), 2200);
    }
  };

  const activeDiscount = duoDiscount ?? appliedPromo ?? appliedReferral;
  const displayAmountText = activeDiscount
    ? activeDiscount.finalPriceText
    : effectivePriceText;
  const displayAmountValue = activeDiscount
    ? activeDiscount.finalPriceValue
    : parsePriceValue(effectivePriceText);

  const handleApplyPromo = async () => {
    const clean = normalizePromoCode(promoInput);
    if (clean.length < 2) {
      setPromoFeedback({
        type: "error",
        text: "Iltimos, promokodni kiriting.",
      });
      return;
    }

    setPromoChecking(true);
    setPromoFeedback(null);

    let evaluation = evaluatePromoCode(
      clean,
      effectiveCourseId,
      effectivePriceText,
      promoCodes,
    );

    if (!evaluation.ok) {
      const remotePromo = await lookupPromoCodeInFirestore(clean);
      if (remotePromo) {
        evaluation = evaluatePromoCode(
          clean,
          effectiveCourseId,
          effectivePriceText,
          [remotePromo],
        );
      }
    }

    setPromoChecking(false);

    if (!evaluation.ok) {
      setAppliedPromo(null);
      setPromoFeedback({ type: "error", text: evaluation.error });
      return;
    }

    setAppliedReferral(null);
    setAppliedPromo({
      code: evaluation.promo.code,
      discountPercent: evaluation.promo.discountPercent,
      originalPriceText: evaluation.originalPriceText,
      finalPriceValue: evaluation.finalPriceValue,
      finalPriceText: evaluation.finalPriceText,
      savingsText: evaluation.savingsText,
      description: evaluation.promo.description,
    });
    setPromoFeedback({
      type: "success",
      text: `${evaluation.promo.code} qöllandi: -${evaluation.promo.discountPercent}% (${evaluation.savingsText} tejab qoldingiz)`,
    });
  };

  const handleApplyReferral = async () => {
    const clean = normalizeReferralCode(referralInput);
    if (clean.length < 4) {
      setPromoFeedback({
        type: "error",
        text: "Referal kodi kamida 4 ta belgidan iborat bölişi kerak.",
      });
      return;
    }

    setPromoChecking(true);
    setPromoFeedback(null);

    let candidate = findLocalReferralByCode(clean);
    if (!candidate) {
      candidate = await lookupReferralCodeInFirestore(clean);
    }

    setPromoChecking(false);

    const evaluation = evaluateReferralDiscount(
      clean,
      effectivePriceText,
      candidate,
      user,
    );

    if (!evaluation.ok) {
      setAppliedReferral(null);
      setPromoFeedback({ type: "error", text: evaluation.error });
      return;
    }

    setAppliedPromo(null);
    setAppliedReferral({
      code: evaluation.referral.code,
      ownerUid: evaluation.referral.ownerUid,
      ownerName: evaluation.referral.ownerName,
      discountPercent: evaluation.referral.discountPercent,
      originalPriceText: evaluation.originalPriceText,
      finalPriceValue: evaluation.finalPriceValue,
      finalPriceText: evaluation.finalPriceText,
      savingsText: evaluation.savingsText,
    });
    setPromoFeedback({
      type: "success",
      text: `${evaluation.referral.code} (${evaluation.referral.ownerName} taklifi) qöllandi: -${evaluation.referral.discountPercent}% (${evaluation.savingsText} tejab qoldingiz)`,
    });
  };

  const handleClearPromo = () => {
    setPromoInput("");
    setAppliedPromo(null);
    setAppliedReferral(null);
    setPromoFeedback(null);
  };

  const handleSubmitCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProvider) {
      setErrorMsg("Iltimos, avval tölov usulini tanlang.");
      return;
    }

    const cleanName = studentName.trim();
    const cleanContact = studentContact.trim();
    const isGift = purchaseMode === "gift";
    const isDuo = purchaseMode === "duo";
    const cleanRecipient = giftRecipientName.trim();
    const cleanDuoPartner = duoPartnerName.trim();

    if (cleanName.length < 2) {
      setErrorMsg("Iltimos, ism va familiyangizni kiriting.");
      return;
    }
    if (cleanContact.length < 4) {
      setErrorMsg(
        "Iltimos, telefon raqamingiz, email yoki Telegram manzilingizni kiriting.",
      );
      return;
    }
    if (isGift && cleanRecipient.length < 2) {
      setErrorMsg("Sovğa qabul qiluvçi ismini kiriting.");
      return;
    }

    const noteParts: string[] = [];
    if (bundle) {
      noteParts.push(`Paket (${bundle.courseIds.length} ta kurs)`);
    }
    if (isDuo) {
      noteParts.push(
        `DUO (-20%): ${duoCode}${cleanDuoPartner ? ` · Döst: ${cleanDuoPartner}` : ""}`,
      );
      saveDuoInviteRecord({
        code: duoCode,
        courseId: effectiveCourseId,
        hostName: cleanName,
        partnerName: cleanDuoPartner || undefined,
        createdAt: new Date().toISOString(),
      });
    }
    if (isGift) {
      noteParts.push(`Sovğa: ${cleanRecipient} uçun`);
    }
    if (!isDuo && appliedPromo) {
      noteParts.push(
        `Promokod: ${appliedPromo.code} (-${appliedPromo.discountPercent}%)`,
      );
    } else if (!isDuo && appliedReferral) {
      noteParts.push(
        `Referal: ${appliedReferral.code} (-${appliedReferral.discountPercent}%)`,
      );
    }
    if (cardLastDigits.trim()) {
      noteParts.push(`Karta oxiri: *${cardLastDigits.trim()}`);
    }
    if (checkoutNote.trim()) {
      noteParts.push(checkoutNote.trim());
    }

    setSubmitting(true);
    setErrorMsg("");

    const orderPayload: Omit<PaymentRecord, "id" | "createdAt"> = {
      ownerUid: auth.currentUser?.uid,
      studentId: auth.currentUser?.uid ?? user?.id ?? `guest-${Date.now()}`,
      studentName: cleanName,
      studentContact: cleanContact,
      courseId: effectiveCourseId,
      courseTitle: effectiveTitle,
      bundleCourseIds,
      isGift,
      giftRecipientName: isGift ? cleanRecipient : undefined,
      giftMessage: isGift && giftMessage.trim() ? giftMessage.trim() : undefined,
      amountText: displayAmountText,
      amountValue: displayAmountValue,
      method: activeProvider.id,
      status: "pending",
      receiptDataUrl: receiptDataUrl || undefined,
      receiptFileName: receiptFileName || undefined,
      promoCode: isDuo ? duoCode : appliedPromo?.code,
      discountPercent: activeDiscount?.discountPercent,
      originalAmountText: activeDiscount?.originalPriceText,
      referralCode: isDuo ? undefined : appliedReferral?.code,
      referrerUid: isDuo ? undefined : appliedReferral?.ownerUid,
      referralBonusSom:
        !isDuo && appliedReferral ? REFERRAL_BONUS_SOM : undefined,
      note:
        noteParts.length > 0
          ? `${activeProvider.name} orqali xarid (${noteParts.join(" · ")})`
          : `${activeProvider.name} orqali 1 martalik xarid sörovi`,
    };

    requestPaymentPushPermission();
    const records = addPaymentRecord(orderPayload);
    const created = records[0];

    if (appliedPromo) {
      markGameCouponUsedInCheckout(appliedPromo.code, created.id);
      if (auth.currentUser) {
        syncWinterGameWalletToFirestore(loadWinterGameWallet()).catch(() => {});
      }
    }

    if (auth.currentUser) {
      try {
        await submitPaymentOrderToFirestore(created);
      } catch (err) {
        console.warn("Firestore payment order sync failed:", err);
      }
    }

    try {
      const notifyRes = await fetch("/api/notify/telegram", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "fetch",
        },
        body: JSON.stringify({
          orderId: created.id,
          studentName: created.studentName,
          studentContact: created.studentContact,
          courseId: created.courseId,
          courseTitle: created.courseTitle,
          bundleCourseIds: created.bundleCourseIds,
          isGift: created.isGift,
          giftRecipientName: created.giftRecipientName,
          giftMessage: created.giftMessage,
          amountText: created.amountText,
          originalAmountText: created.originalAmountText,
          promoCode: created.promoCode,
          referralCode: created.referralCode,
          referralBonusSom: created.referralBonusSom,
          discountPercent: created.discountPercent,
          method: created.method,
          note: created.note,
          receiptDataUrl,
        }),
      });
      if (notifyRes.ok) {
        const notifyJson = (await notifyRes.json()) as { delivered?: boolean };
        setTelegramDelivered(Boolean(notifyJson.delivered));
      }
    } catch {
      // Telegram notification optional
    }

    setSubmitting(false);
    setCreatedOrder(created);
  };

  if (!isOpen || (!course && !bundle)) return null;

  const firstCourseHref = `/courses/${
    bundleCourseIds && bundleCourseIds[0]
      ? bundleCourseIds[0]
      : course?.id || "computer"
  }`;

  return (
    <div
      className="academy-modal-backdrop checkout-route-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {copyToast && (
        <div
          key={copyToast.id}
          className="checkout-copy-toast"
          role="status"
          aria-live="polite"
        >
          <span className="checkout-copy-toast-icon" aria-hidden="true">
            <Check size={14} strokeWidth={2.8} />
          </span>
          <div className="checkout-copy-toast-text">
            <strong>{copyToast.label}</strong>
            <small className="tabular-nums">{copyToast.value}</small>
          </div>
        </div>
      )}

      <div
        className="academy-modal checkout-modal checkout-route-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-modal-title"
      >
        <div className="academy-modal-header checkout-modal-header">
          <div className="checkout-header-title">
            <span className="section-kicker">
              {bundle ? <Layers size={13} /> : <ShoppingBag size={13} />}{" "}
              {bundle ? "KURS PAKETINI HARID QILIŞ" : "KURSNI HARID QILIŞ"}
            </span>
            <h2 id="checkout-modal-title">{effectiveTitle}</h2>
          </div>
          <button
            type="button"
            className="academy-modal-close"
            aria-label="Oynani yopiş"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>

        <div className="academy-modal-body checkout-modal-body">
          {!createdOrder && (
            <div className="checkout-stepper" role="navigation" aria-label="Tölov bosqiçlari">
              <button
                type="button"
                className={`checkout-step-item ${
                  checkoutStep === 1 ? "is-current" : "is-done"
                }`}
                onClick={() => {
                  setErrorMsg("");
                  setCheckoutStep(1);
                }}
              >
                <span className="checkout-step-num">
                  {checkoutStep === 2 ? <Check size={12} strokeWidth={2.8} /> : "1"}
                </span>
                <span className="checkout-step-label">Usul va çegirma</span>
              </button>
              <span
                className={`checkout-step-line ${checkoutStep === 2 ? "is-filled" : ""}`}
                aria-hidden="true"
              />
              <button
                type="button"
                className={`checkout-step-item ${
                  checkoutStep === 2 ? "is-current" : ""
                }`}
                onClick={handleGoToStepTwo}
              >
                <span className="checkout-step-num">2</span>
                <span className="checkout-step-label">Karta va tasdiqlaş</span>
              </button>
            </div>
          )}

          {(createdOrder || checkoutStep === 1) && (
          <div className="checkout-summary-strip">
            <div>
              <span className="lifetime-badge">
                <InfinityIcon size={14} /> Faqat 1 marta tölov · Butun umr bepul
                kiriş
              </span>
              <p>
                {bundle
                  ? "Uşbu paketga kiruvçi barça kurslarning hozirgi va kelajakdagi darslari hamda 20 talik testlari umrbod oçiladi."
                  : "Tölov tasdiqlangaç, hozirgi va kelajakda yuklanadigan barça darslar hamda 20 talik testlar umrbod oçiq böladi."}
              </p>

              {bundlePricing && (
                <div className="checkout-bundle-courses">
                  {bundlePricing.includedCourses.map((c) => (
                    <span key={c.id} className="checkout-bundle-chip">
                      <Check size={12} /> {c.title}
                    </span>
                  ))}
                </div>
              )}

              {!bundle && course?.id === "computer" && (
                <div className="checkout-bonus-banner">
                  <Gift size={16} className="bonus-inline-icon" />
                  <span>
                    Bonus: Uşbu kurs bilan birga{" "}
                    <strong>Office dasturlari</strong> kursi BEPUL qöşib
                    beriladi!
                  </span>
                </div>
              )}
              {!bundle && course?.id === "office" && (
                <div className="checkout-bonus-banner">
                  <Sparkles size={16} className="bonus-inline-icon" />
                  <span>
                    Aksiya: <strong>Kompyuter savodxonligi</strong> kursini
                    harid qilsangiz, uşbu Office kursi BEPUL beriladi!
                  </span>
                </div>
              )}
            </div>
            <div className={`checkout-price-pill${activeDiscount ? " is-discounted" : ""}`}>
              <span>Jami tölov</span>
              {activeDiscount ? (
                <>
                  <del
                    key={`orig-${activeDiscount.code}`}
                    className="checkout-original-price is-animated-strike tabular-nums"
                  >
                    {activeDiscount.originalPriceText}
                  </del>
                  <strong
                    key={`final-${activeDiscount.code}-${activeDiscount.finalPriceText}`}
                    className="checkout-price-pop is-discounted-val tabular-nums"
                  >
                    {activeDiscount.finalPriceText}
                  </strong>
                  <small
                    key={`chip-${activeDiscount.code}`}
                    className="checkout-promo-chip is-pop-in"
                  >
                    {activeDiscount.code} (-{activeDiscount.discountPercent}%)
                  </small>
                </>
              ) : bundlePricing ? (
                <>
                  <del className="checkout-original-price is-animated-strike tabular-nums">
                    {bundlePricing.originalText}
                  </del>
                  <strong
                    key={`bundle-${bundlePricing.finalText}`}
                    className="checkout-price-pop tabular-nums"
                  >
                    {bundlePricing.finalText}
                  </strong>
                  <small className="checkout-promo-chip is-pop-in">
                    Paket -{bundle?.discountPercent}% ({bundlePricing.savingsText} tejov)
                  </small>
                </>
              ) : (
                <strong
                  key={`base-${effectivePriceText}`}
                  className="checkout-price-pop tabular-nums"
                >
                  {effectivePriceText}
                </strong>
              )}
            </div>
          </div>
          )}

          {createdOrder && activeProvider ? (
            <div className="checkout-success-panel">
              {createdOrder.status === "confirmed" ? (
                <CheckCircle2 size={42} className="enroll-success-icon" />
              ) : createdOrder.status === "rejected" ? (
                <XCircle size={42} className="checkout-rejected-icon" />
              ) : (
                <Clock size={40} className="enroll-success-icon" />
              )}

              <h3>
                {createdOrder.status === "confirmed"
                  ? createdOrder.isGift
                    ? "Tölov tasdiqlandi — Sovğa vauçeri tayyor!"
                    : "Tölov tasdiqlandi — darslar oçildi!"
                  : createdOrder.status === "rejected"
                    ? "Tölov sörovi rad etildi"
                    : createdOrder.isGift
                      ? "Sovğa xaridi sörovi qabul qilindi!"
                      : "Harid sörovi qabul qilindi!"}
              </h3>

              <p>
                {createdOrder.status === "confirmed" ? (
                  createdOrder.isGift ? (
                    <>
                      Tabriklaymiz, <strong>{createdOrder.studentName}</strong>!{" "}
                      <strong>{createdOrder.giftRecipientName || "döstingiz"}</strong>{" "}
                      uçun tayyorlangan <strong>{createdOrder.courseTitle}</strong>{" "}
                      sovğa kodi faol. Kodni yuboring — egasi istalgan vaqtda
                      profilidan faollaştirişi mumkin!
                    </>
                  ) : (
                    <>
                      Tabriklaymiz, <strong>{createdOrder.studentName}</strong>!{" "}
                      <strong>{createdOrder.courseTitle}</strong> uçun{" "}
                      <strong>{activeProvider.name}</strong> tölovingiz
                      tasdiqlandi va umrbod kiriş faollaştirildi.
                      {!bundle &&
                        course?.id === "computer" &&
                        " Şuningdek, bonus sifatida Office dasturlari kursi ham bepul oçildi!"}
                    </>
                  )
                ) : createdOrder.status === "rejected" ? (
                  <>
                    Afsuski, <strong>{createdOrder.courseTitle}</strong> uçun
                    yuborilgan tölov sörovi rad etildi (
                    {createdOrder.note || "Çek tekşiruvidan ötmadi"}). Qayta
                    harakat qilişingiz yoki admin bilan boğlanişingiz mumkin.
                  </>
                ) : (
                  <>
                    <strong>{createdOrder.studentName}</strong>, siz{" "}
                    <strong>{createdOrder.courseTitle}</strong>{" "}
                    {createdOrder.isGift
                      ? `(Sovğa: ${createdOrder.giftRecipientName})`
                      : "kursi"}{" "}
                    uçun <strong>{activeProvider.name}</strong> orqali{" "}
                    <strong>{createdOrder.amountText}</strong> tölov sörovini
                    yubordingiz.
                  </>
                )}
              </p>

              {createdOrder.isGift && createdOrder.generatedGiftCode && (
                <div className="checkout-gift-code-card">
                  <div>
                    <span>Sovğa sertifikat kodi</span>
                    <code>{createdOrder.generatedGiftCode}</code>
                    {createdOrder.giftRecipientName && (
                      <small>Qabul qiluvçi: {createdOrder.giftRecipientName}</small>
                    )}
                  </div>
                  <button
                    type="button"
                    className="button-primary"
                    onClick={() =>
                      handleCopyGiftCode(createdOrder.generatedGiftCode!)
                    }
                  >
                    {copiedGiftCode ? (
                      <>
                        <Check size={14} /> Nusxalandi
                      </>
                    ) : (
                      <>
                        <Copy size={14} /> Kodni oliş
                      </>
                    )}
                  </button>
                </div>
              )}

              <div className="checkout-order-card">
                <div>
                  <span>Buyurtma raqami</span>
                  <strong>{createdOrder.id.slice(0, 14).toUpperCase()}</strong>
                </div>
                <div>
                  <span>Tölov usuli</span>
                  <strong>{activeProvider.name}</strong>
                </div>
                <div>
                  <span>Holati</span>
                  <strong
                    className={
                      createdOrder.status === "confirmed"
                        ? "is-confirmed-status"
                        : createdOrder.status === "rejected"
                          ? "is-rejected-status"
                          : "is-pending-status"
                    }
                  >
                    {createdOrder.status === "confirmed"
                      ? createdOrder.isGift
                        ? "Tasdiqlangan · Sovğa tayyor"
                        : "Tasdiqlangan · Oçiq"
                      : createdOrder.status === "rejected"
                        ? "Rad etilgan"
                        : "Tasdiqlaş kutilmoqda"}
                  </strong>
                </div>
              </div>

              <div className="checkout-telegram-box">
                <p>
                  {createdOrder.status === "confirmed"
                    ? createdOrder.isGift
                      ? "Sovğa kodingiz şuningdek şaxsiy profilingizdagi «Kurslar va tölov» bölimida ham saqlandi."
                      : "Endi kursdagi barça videodarslar va 20 talik testlarga bepul kirişingiz mumkin."
                    : createdOrder.status === "rejected"
                      ? `Savollar bölsa Telegram orqali ${paymentSettings.adminTelegram} manziliga murojaat qiling yoki töğri çek bilan qayta yuboring.`
                      : telegramDelivered
                        ? "Buyurtma va yuklangan çek rasmi Admin Telegram botiga Tasdiqlaş / Rad etiş tugmalari bilan yuborildi. Admin botda tasdiqlaşi bilan avtomatik faollaşadi!"
                        : `Tölovni amalga oşirganingizdan söng çekni Telegram orqali ${paymentSettings.adminTelegram} manziliga yuboring — admin 1 daqiqada faollaştiradi.`}
                </p>
                <div className="enroll-success-actions">
                  {createdOrder.status === "confirmed" ? (
                    createdOrder.isGift ? (
                      <Link
                        href="/profile?tab=courses"
                        className="button-primary auth-animated-btn"
                        onClick={onClose}
                      >
                        Sovğalarimni köriş <ArrowRight size={15} />
                      </Link>
                    ) : (
                      <Link
                        href={firstCourseHref}
                        className="button-primary auth-animated-btn"
                        onClick={onClose}
                      >
                        Darslarni boşlaş <ArrowRight size={15} />
                      </Link>
                    )
                  ) : createdOrder.status === "rejected" ? (
                    <button
                      type="button"
                      className="button-primary auth-animated-btn"
                      onClick={() => {
                        setCreatedOrder(null);
                        setErrorMsg("");
                      }}
                    >
                      Qayta tölov qiliş
                    </button>
                  ) : (
                    <a
                      href={`https://t.me/${telegramUsername}`}
                      target="_blank"
                      rel="noreferrer"
                      className="button-primary auth-animated-btn"
                    >
                      Telegramda çek yuboriş <ArrowRight size={15} />
                    </a>
                  )}
                  {!user && createdOrder.status !== "confirmed" && (
                    <Link
                      href={`/register?course=${bundleCourseIds?.[0] ?? course?.id ?? "computer"}`}
                      className="header-login auth-animated-btn"
                      onClick={onClose}
                    >
                      Röyxatdan ötiş
                    </Link>
                  )}
                  <button
                    type="button"
                    className="header-login"
                    onClick={onClose}
                  >
                    Yopiş
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <form
              className="checkout-form"
              onSubmit={handleSubmitCheckout}
              noValidate
            >
              {checkoutStep === 1 ? (
                <div className="checkout-step-pane is-step-1">
              {/* Self vs Duo (-20%) vs Gift Segmented Mode */}
              <div className="checkout-mode-toggle is-triple" role="tablist" aria-label="Xarid turi">
                <button
                  type="button"
                  role="tab"
                  aria-selected={purchaseMode === "self"}
                  className={purchaseMode === "self" ? "is-active" : ""}
                  onClick={() => {
                    setPurchaseMode("self");
                    setErrorMsg("");
                  }}
                >
                  <User size={15} /> Özimga
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={purchaseMode === "duo"}
                  className={`is-duo-tab ${purchaseMode === "duo" ? "is-active" : ""}`}
                  onClick={() => {
                    setPurchaseMode("duo");
                    setErrorMsg("");
                  }}
                >
                  <Users size={15} /> Duo (-20%)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={purchaseMode === "gift"}
                  className={purchaseMode === "gift" ? "is-active" : ""}
                  onClick={() => {
                    setPurchaseMode("gift");
                    setErrorMsg("");
                  }}
                >
                  <Gift size={15} /> Sovğa
                </button>
              </div>

              {purchaseMode === "duo" && (
                <div className="checkout-duo-panel">
                  <div className="checkout-duo-badge-row">
                    <span className="checkout-duo-pill">
                      <Users size={14} /> 2 KIŞILIK DUO · -20% ÇEGIRMA FAOL
                    </span>
                    <code className="checkout-duo-code">{duoCode}</code>
                  </div>
                  <p className="checkout-duo-desc">
                    Döstingiz bilan birga öqing: sizga ham, döstingizga ham kurs
                    narxidan darhol <strong>-20% çegirma</strong> (
                    {duoDiscount
                      ? `${duoDiscount.savingsText} tejab qoldingiz`
                      : "-20%"}
                    ). Quyidagi havolani döstingizga yuboring:
                  </p>
                  <div className="enroll-form-grid">
                    <label className="enroll-field">
                      <span>Döstingiz ismi (ixtiyoriy)</span>
                      <input
                        type="text"
                        value={duoPartnerName}
                        onChange={(e) => setDuoPartnerName(e.target.value)}
                        placeholder="Masalan: Jasur / Madina"
                        maxLength={80}
                      />
                    </label>
                    <div className="checkout-duo-share-actions">
                      <button
                        type="button"
                        className="header-login"
                        onClick={handleCopyDuoInvite}
                      >
                        {copiedDuoLink ? <Check size={14} /> : <Copy size={14} />}
                        {copiedDuoLink ? "Havola nusxalandi" : "Duo havolasini oliş"}
                      </button>
                      <a
                        href={duoTelegramHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="button-primary is-tg-cta"
                      >
                        <Send size={14} /> Telegramda döstga yuboriş
                      </a>
                    </div>
                  </div>
                </div>
              )}

              {purchaseMode === "gift" && (
                <div className="checkout-gift-fields">
                  <div className="checkout-gift-hint">
                    <Gift size={16} />
                    <span>
                      Tölov tasdiqlangaç sizga maxsus <strong>GIFT-XXXX-XXXX</strong>{" "}
                      vauçer kodi beriladi. Uni yaqiningizga yuborsangiz, öz
                      profilida faollaştirib kursni oçadi!
                    </span>
                  </div>
                  <div className="enroll-form-grid">
                    <label className="enroll-field">
                      <span>Sovğa kimga? (Qabul qiluvçi ismi)</span>
                      <input
                        type="text"
                        value={giftRecipientName}
                        onChange={(e) => setGiftRecipientName(e.target.value)}
                        placeholder="Masalan: Dilnoza opa / Döstimga"
                        maxLength={100}
                        required
                      />
                    </label>
                    <label className="enroll-field">
                      <span>Tabrik xati (ixtiyoriy)</span>
                      <input
                        type="text"
                        value={giftMessage}
                        onChange={(e) => setGiftMessage(e.target.value)}
                        placeholder="Yangi bilimlar sari omad tilayman!"
                        maxLength={240}
                      />
                    </label>
                  </div>
                </div>
              )}

              <div className="checkout-methods-block">
                <div className="checkout-block-label">
                  <span>Tölov usulini tanlang</span>
                  <small>Humo · Visa</small>
                </div>

                <div
                  className="payment-methods-grid"
                  role="radiogroup"
                  aria-label="Tölov usullari"
                >
                  {availableProviders.map((provider) => {
                    const isSelected = activeProvider?.id === provider.id;
                    return (
                      <button
                        key={provider.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        className={`payment-method-card ${provider.accentClass} ${
                          isSelected ? "is-selected" : ""
                        }`}
                        onClick={() => {
                          setSelectedMethod(provider.id);
                          setErrorMsg("");
                        }}
                      >
                        <span className="payment-method-top">
                          <PaymentProviderLogo provider={provider.id} size="md" />
                          <span className="payment-radio-dot" aria-hidden="true">
                            {isSelected && <Check size={12} />}
                          </span>
                        </span>
                        <strong>{provider.name}</strong>
                        <small>{provider.subtitle}</small>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="checkout-promo-box">
                <div className="checkout-discount-tabs" role="tablist" aria-label="Çegirma turi">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={discountTab === "promo"}
                    className={discountTab === "promo" ? "is-active" : ""}
                    onClick={() => {
                      setDiscountTab("promo");
                      setPromoFeedback(null);
                    }}
                  >
                    <Tag size={13} /> Promokod
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={discountTab === "referral"}
                    className={discountTab === "referral" ? "is-active" : ""}
                    onClick={() => {
                      setDiscountTab("referral");
                      setPromoFeedback(null);
                    }}
                  >
                    <Gift size={13} /> Referal kodi (-10%)
                  </button>
                </div>

                {discountTab === "promo" ? (
                  <div className="checkout-promo-row">
                    <div className="checkout-promo-input-wrap">
                      <Tag size={15} className="checkout-promo-icon" />
                      <input
                        type="text"
                        value={promoInput}
                        onChange={(e) => {
                          setPromoInput(e.target.value.toUpperCase());
                          if (promoFeedback) setPromoFeedback(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleApplyPromo();
                          }
                        }}
                        placeholder="Promokod (masalan: LEVEL20)"
                        maxLength={24}
                        disabled={Boolean(appliedPromo)}
                      />
                    </div>
                    {appliedPromo ? (
                      <button
                        type="button"
                        className="header-login checkout-promo-btn"
                        onClick={handleClearPromo}
                      >
                        Olib taşlaş
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="header-login checkout-promo-btn"
                        disabled={promoChecking}
                        onClick={handleApplyPromo}
                      >
                        {promoChecking ? "Tekşirilmoqda..." : "Qöllaş"}
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="checkout-promo-row">
                    <div className="checkout-promo-input-wrap">
                      <Gift size={15} className="checkout-promo-icon" />
                      <input
                        type="text"
                        value={referralInput}
                        onChange={(e) => {
                          setReferralInput(e.target.value.toUpperCase());
                          if (promoFeedback) setPromoFeedback(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleApplyReferral();
                          }
                        }}
                        placeholder="Referal kodi: LVL-..."
                        maxLength={24}
                        disabled={Boolean(appliedReferral)}
                      />
                    </div>
                    {appliedReferral ? (
                      <button
                        type="button"
                        className="header-login checkout-promo-btn"
                        onClick={handleClearPromo}
                      >
                        Olib taşlaş
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="header-login checkout-promo-btn"
                        disabled={promoChecking}
                        onClick={handleApplyReferral}
                      >
                        {promoChecking ? "Tekşirilmoqda..." : "10% Qöllaş"}
                      </button>
                    )}
                  </div>
                )}

                {discountTab === "promo" && !appliedPromo && activeGameCoupons.length > 0 && (() => {
                  const sortedCoupons = [...activeGameCoupons].sort(
                    (a, b) => b.discountPercent - a.discountPercent,
                  );
                  const bestCoupon = sortedCoupons[0];
                  const baseVal = parsePriceValue(effectivePriceText);
                  const applyCouponInstant = (code: string) => {
                    setPromoInput(code);
                    const evalRes = evaluatePromoCode(
                      code,
                      effectiveCourseId,
                      effectivePriceText,
                      promoCodes,
                    );
                    if (evalRes.ok) {
                      setAppliedReferral(null);
                      setAppliedPromo({
                        code: evalRes.promo.code,
                        discountPercent: evalRes.promo.discountPercent,
                        originalPriceText: evalRes.originalPriceText,
                        finalPriceValue: evalRes.finalPriceValue,
                        finalPriceText: evalRes.finalPriceText,
                        savingsText: evalRes.savingsText,
                        description: evalRes.promo.description,
                      });
                      setPromoFeedback({
                        type: "success",
                        text: `${evalRes.promo.code} qöllandi: -${evalRes.promo.discountPercent}% (${evalRes.savingsText} tejab qoldingiz)`,
                      });
                    }
                  };
                  const bestSavingsSom = Math.round(
                    (baseVal * bestCoupon.discountPercent) / 100,
                  );
                  return (
                    <div className="checkout-game-coupons-card">
                      <div className="checkout-game-coupons-head">
                        <div>
                          <strong>
                            <Sparkles size={13} /> Öyinda yutgan kuponlaringiz tayyor
                          </strong>
                          <small>
                            Eng katta çegirma: -{bestCoupon.discountPercent}% (
                            {bestSavingsSom.toLocaleString("ru-RU")} söm tejov)
                          </small>
                        </div>
                        <button
                          type="button"
                          className="checkout-best-coupon-btn"
                          onClick={() => applyCouponInstant(bestCoupon.code)}
                        >
                          1 bosişda -{bestCoupon.discountPercent}% qöllaş
                        </button>
                      </div>
                      <div className="checkout-game-coupons-chips">
                        {sortedCoupons.slice(0, 4).map((gc) => {
                          const saveSom = Math.round(
                            (baseVal * gc.discountPercent) / 100,
                          );
                          return (
                            <button
                              key={gc.id}
                              type="button"
                              className="checkout-game-coupon-chip"
                              onClick={() => applyCouponInstant(gc.code)}
                            >
                              <Sparkles size={12} /> {gc.code} (-{gc.discountPercent}% · -
                              {saveSom.toLocaleString("ru-RU")} söm)
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {discountTab === "promo" && !appliedPromo && activeGameCoupons.length === 0 && (
                  <div className="checkout-winter-game-hint">
                    <Sparkles size={13} />
                    <span>
                      1-yanvar pre-order: <Link href="/winter-game" onClick={onClose}>Yangi Yil Kuryeri 3D öyinida -20% gaça promokod yuting →</Link>
                    </span>
                  </div>
                )}

                {activeDiscount && (
                  <div
                    key={`calc-${activeDiscount.code}-${activeDiscount.finalPriceText}`}
                    className="checkout-savings-calculator is-slide-in"
                    aria-label="Çegirma hisob-kitobi"
                  >
                    <div className="checkout-calc-row">
                      <span>Asl narx</span>
                      <span className="checkout-calc-orig tabular-nums">
                        {activeDiscount.originalPriceText}
                      </span>
                    </div>
                    <div className="checkout-calc-row is-discount">
                      <span>
                        Çegirma ({appliedPromo ? appliedPromo.code : appliedReferral?.code} · -
                        {activeDiscount.discountPercent}%)
                      </span>
                      <strong className="tabular-nums">-{activeDiscount.savingsText}</strong>
                    </div>
                    <div className="checkout-calc-row is-total">
                      <span>Yakuniy tölov</span>
                      <strong className="checkout-price-pop tabular-nums">
                        {activeDiscount.finalPriceText}
                      </strong>
                    </div>
                  </div>
                )}

                {promoFeedback && (
                  <p
                    className={`checkout-promo-msg ${
                      promoFeedback.type === "error" ? "is-error" : "is-success"
                    }`}
                  >
                    {promoFeedback.text}
                  </p>
                )}
              </div>

              {errorMsg && <p className="enroll-error">{errorMsg}</p>}

              <div className="checkout-footer-actions">
                <button
                  type="button"
                  className="button-primary auth-animated-btn"
                  onClick={handleGoToStepTwo}
                >
                  Davom etiş · {displayAmountText}{" "}
                  <ArrowRight size={15} className="btn-icon-shift" />
                </button>
                <button
                  type="button"
                  className="header-login"
                  onClick={onClose}
                >
                  Bekor
                </button>
              </div>
                </div>
              ) : !activeProvider ? (
                <div className="checkout-select-prompt">
                  <Wallet size={20} />
                  <div>
                    <strong>Tölov usulini tanlang</strong>
                    <p>
                      Kursni harid qiliş uçun 1-qadamga qaytib <strong>Humo</strong>{" "}
                      yoki <strong>Visa</strong> kartalaridan birini bosing.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="checkout-step-pane is-step-2">
                  <div className="checkout-step2-mini-bar">
                    <div className="checkout-step2-mini-info">
                      <span>{purchaseMode === "gift" ? "Sovğa vauçeri" : activeProvider.name}</span>
                      <strong className="tabular-nums">{displayAmountText}</strong>
                      {activeDiscount && (
                        <small>-{activeDiscount.discountPercent}%</small>
                      )}
                    </div>
                    <button
                      type="button"
                      className="checkout-step2-edit-btn"
                      onClick={() => {
                        setErrorMsg("");
                        setCheckoutStep(1);
                      }}
                    >
                      <ArrowLeft size={13} /> Özgartiriş
                    </button>
                  </div>

                  <div className="checkout-provider-details">
                    <div className="checkout-provider-head">
                      <PaymentProviderLogo provider={activeProvider.id} size="sm" />
                      <div>
                        <strong>{activeProvider.name} orqali tölov tartibi</strong>
                        <small>
                          {activeProvider.name} kartasiga{" "}
                          <strong>{displayAmountText}</strong> ötkazing va
                          quyidagi maydonlar bilan tasdiqlang.
                        </small>
                      </div>
                    </div>

                    <div className="checkout-card-copy-box">
                      <div>
                        <span>{activeProvider.name} qabul kartasi</span>
                        <strong className="tabular-nums">{displayCardNumber}</strong>
                        <small>Egasi: {paymentSettings.cardHolder}</small>
                      </div>
                      <button
                        type="button"
                        className={`header-login checkout-copy-btn${copiedCard ? " is-copied" : ""}`}
                        onClick={handleCopyCard}
                      >
                        {copiedCard ? (
                          <>
                            <Check size={14} /> Nusxalandi
                          </>
                        ) : (
                          <>
                            <Copy size={14} /> Karta
                          </>
                        )}
                      </button>
                    </div>

                    <div className="checkout-amount-copy-row">
                      <div className="checkout-amount-copy-meta">
                        <Banknote size={15} />
                        <div>
                          <span>Aniq tölov summasi</span>
                          <strong className="tabular-nums">{displayAmountText}</strong>
                        </div>
                      </div>
                      <button
                        type="button"
                        className={`header-login checkout-copy-btn checkout-amount-copy-btn${copiedAmount ? " is-copied" : ""}`}
                        onClick={handleCopyAmount}
                      >
                        {copiedAmount ? (
                          <>
                            <Check size={14} /> Nusxalandi
                          </>
                        ) : (
                          <>
                            <Copy size={14} /> Summani oliş
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="enroll-form-grid">
                    <label className="enroll-field">
                      <span>Ism va familiya</span>
                      <input
                        type="text"
                        value={studentName}
                        onChange={(e) => setStudentName(e.target.value)}
                        placeholder="Masalan: Azizbek Karimov"
                        required
                      />
                    </label>

                    <label className="enroll-field">
                      <span>Telefon / Telegram</span>
                      <input
                        type="text"
                        value={studentContact}
                        onChange={(e) => setStudentContact(e.target.value)}
                        placeholder="+998 90 123 45 67"
                        required
                      />
                    </label>
                  </div>

                  <div className="enroll-form-grid">
                    <label className="enroll-field">
                      <span>Karta 4 raqami (ixtiyoriy)</span>
                      <input
                        type="text"
                        maxLength={8}
                        value={cardLastDigits}
                        onChange={(e) => setCardLastDigits(e.target.value)}
                        placeholder="Masalan: 4521"
                      />
                    </label>

                    <label className="enroll-field">
                      <span>Izoh (ixtiyoriy)</span>
                      <input
                        type="text"
                        value={checkoutNote}
                        onChange={(e) => setCheckoutNote(e.target.value)}
                        placeholder={`${activeProvider.name} orqali tölov`}
                      />
                    </label>
                  </div>

                  <div className="checkout-receipt-upload-box">
                    <div className="receipt-upload-head">
                      <div>
                        <strong>Tölov çeki (skrinşot)</strong>
                        <small>
                          Tölov qilgan çek rasmini yuklasangiz, Admin paneli va
                          Telegram botga darhol Tasdiqlaş / Rad etiş tugmalari
                          bilan yuboriladi.
                        </small>
                      </div>
                      {!receiptDataUrl && (
                        <label className="header-login receipt-upload-trigger">
                          <ImagePlus size={15} /> Çek yuklaş
                          <input
                            type="file"
                            accept="image/*"
                            className="sr-only-file-input"
                            onChange={handleReceiptSelect}
                          />
                        </label>
                      )}
                    </div>

                    {receiptDataUrl && (
                      <div className="receipt-preview-row">
                        <img
                          src={receiptDataUrl}
                          alt={receiptFileName || "Tölov çeki"}
                          className="receipt-preview-thumb"
                        />
                        <div className="receipt-preview-meta">
                          <strong>{receiptFileName || "Çek yuklandi"}</strong>
                          <small>Tasdiqlaş uçun tayyor</small>
                        </div>
                        <button
                          type="button"
                          className="qa-mini-btn is-danger"
                          onClick={() => {
                            setReceiptDataUrl("");
                            setReceiptFileName("");
                          }}
                        >
                          <Trash2 size={14} /> Olib taşlaş
                        </button>
                      </div>
                    )}
                  </div>

                  {errorMsg && <p className="enroll-error">{errorMsg}</p>}

                  <div className="checkout-footer-actions">
                    <button
                      type="button"
                      className="header-login checkout-back-step-btn"
                      onClick={() => {
                        setErrorMsg("");
                        setCheckoutStep(1);
                      }}
                    >
                      <ArrowLeft size={14} /> Orqaga
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="button-primary auth-animated-btn"
                    >
                      {purchaseMode === "gift" ? (
                        <Gift size={16} />
                      ) : (
                        <ShoppingBag size={16} />
                      )}{" "}
                      {submitting
                        ? "Yuborilmoqda..."
                        : purchaseMode === "gift"
                          ? `Sovğa qiliş · ${displayAmountText}`
                          : `Harid qiliş · ${displayAmountText}`}
                    </button>
                  </div>

                  <p className="payment-gate-footnote">
                    <ShieldCheck size={14} />
                    <span>
                      {purchaseMode === "gift"
                        ? "Tasdiqlangandan söng sizga bir martalik sovğa kodi taqdim etiladi."
                        : !user
                          ? "Harid sörovi yuborilgaç, darslar kabinetingizda oçilişi uçun hisobingizga kiring yoki röyxatdan öting."
                          : "Tölov sörovingiz Telegram bot va admin paneliga töğridan-töğri tuşadi — tasdiqlangaç darslar umrbod oçiladi."}
                    </span>
                  </p>
                </div>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
