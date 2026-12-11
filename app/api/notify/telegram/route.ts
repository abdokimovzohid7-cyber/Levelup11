import { NextRequest, NextResponse } from "next/server";
import {
  getTelegramConfig,
  getTelegramPaymentConfig,
  isSafeOrderId,
  isValidTelegramRequestOrigin,
} from "@/lib/telegram-server";

const ALLOWED_IMAGE_DATA_URL =
  /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/;

function cleanText(val: unknown, maxLen: number): string {
  return typeof val === "string" ? val.trim().slice(0, maxLen) : "";
}

export async function POST(request: NextRequest) {
  if (!isValidTelegramRequestOrigin(request)) {
    return NextResponse.json({ error: "Ruxsat etilmagan manba." }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    const raw = await request.json();
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return NextResponse.json({ error: "Notöğri sörav formati." }, { status: 400 });
    }
    body = raw as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Yaroqsiz JSON." }, { status: 400 });
  }

  const notificationType = cleanText(body.notificationType, 24);
  const { botToken, chatId } = getTelegramConfig();

  if (notificationType === "enrollment") {
    const studentName = cleanText(body.studentName, 100);
    const studentContact = cleanText(body.studentContact, 120);
    const courseTitle = cleanText(body.courseTitle, 120);
    const preferredTime = cleanText(body.preferredTime, 80);
    const note = cleanText(body.note, 400);
    if (!studentName || !studentContact || !courseTitle) {
      return NextResponse.json(
        { error: "Kurs arizasi ma’lumotlari töliq emas." },
        { status: 400 },
      );
    }
    if (!botToken || !chatId) {
      return NextResponse.json({
        ok: true,
        delivered: false,
        reason: "not_configured",
      });
    }
    const message = [
      "🎓 YANGI KURS ARIZASI — LEVEL Academy",
      `👤 Öquvçi: ${studentName}`,
      `📱 Aloqa: ${studentContact}`,
      `📚 Kurs: ${courseTitle}`,
      preferredTime ? `🕒 Qulay vaqt: ${preferredTime}` : "",
      note ? `📝 Izoh: ${note}` : "",
    ]
      .filter(Boolean)
      .join("\n");
    try {
      const tgRes = await fetch(
        `https://api.telegram.org/bot${botToken}/sendMessage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chat_id: chatId, text: message }),
        },
      );
      return NextResponse.json({ ok: true, delivered: tgRes.ok });
    } catch {
      return NextResponse.json({
        ok: true,
        delivered: false,
        reason: "network_error",
      });
    }
  }

  if (notificationType === "corporate") {
    const organizationName = cleanText(body.organizationName, 140);
    const contactName = cleanText(body.contactName, 100);
    const contactPhone = cleanText(body.contactPhone, 120);
    const corpCourseTitle = cleanText(body.courseTitle, 120);
    const seatsCount =
      typeof body.seatsCount === "number" ? Math.max(3, Math.min(500, Math.round(body.seatsCount))) : 5;
    const corpDiscount =
      typeof body.discountPercent === "number"
        ? Math.max(0, Math.min(60, Math.round(body.discountPercent)))
        : 0;
    const estimatedTotalText = cleanText(body.estimatedTotalText, 60);
    const corpNote = cleanText(body.note, 400);

    if (!organizationName || !contactName || !contactPhone || !corpCourseTitle) {
      return NextResponse.json(
        { error: "Korporativ sörov ma’lumotlari töliq emas." },
        { status: 400 },
      );
    }
    if (!botToken || !chatId) {
      return NextResponse.json({ ok: true, delivered: false, reason: "not_configured" });
    }
    const text = [
      "🏢 YANGI KORPORATIV SÖROV (LEVEL Academy)",
      `🏛 Taşkilot: ${organizationName}`,
      `👤 Mas’ul: ${contactName}`,
      `📱 Aloqa: ${contactPhone}`,
      `📚 Kurs: ${corpCourseTitle}`,
      `👥 Örinlar soni: ${seatsCount} ta öquvçi${corpDiscount ? ` (-${corpDiscount}% çegirma)` : ""}`,
      estimatedTotalText ? `💰 Taxminiy summa: ${estimatedTotalText}` : "",
      corpNote ? `📝 Izoh: ${corpNote}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    try {
      const tgRes = await fetch(
        `https://api.telegram.org/bot${botToken}/sendMessage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chat_id: chatId, text }),
        },
      );
      return NextResponse.json({ ok: true, delivered: tgRes.ok });
    } catch {
      return NextResponse.json({ ok: true, delivered: false, reason: "network_error" });
    }
  }

  if (notificationType === "waitlist") {
    const courseTitle = cleanText(body.courseTitle, 120);
    const subscriberName = cleanText(body.subscriberName, 100);
    const subscriberContact = cleanText(body.subscriberContact, 120);
    if (!courseTitle || !subscriberContact) {
      return NextResponse.json(
        { error: "Kutiş röyxati ma’lumotlari töliq emas." },
        { status: 400 },
      );
    }
    if (!botToken || !chatId) {
      return NextResponse.json({
        ok: true,
        delivered: false,
        reason: "not_configured",
      });
    }
    const text = [
      "🔔 YANGI KUTIŞ RÖYXATI (TEZ KUNDA) — LEVEL Academy",
      `📚 Kurs: ${courseTitle}`,
      subscriberName ? `👤 Qiziquvçi: ${subscriberName}` : "",
      `📱 Aloqa: ${subscriberContact}`,
    ]
      .filter(Boolean)
      .join("\n");
    try {
      const tgRes = await fetch(
        `https://api.telegram.org/bot${botToken}/sendMessage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chat_id: chatId, text }),
        },
      );
      return NextResponse.json({ ok: true, delivered: tgRes.ok });
    } catch {
      return NextResponse.json({
        ok: true,
        delivered: false,
        reason: "network_error",
      });
    }
  }

  const { botToken: paymentBotToken, chatId: paymentChatId } =
    getTelegramPaymentConfig();
  const orderId = cleanText(body.orderId, 52);
  const studentName = cleanText(body.studentName, 100);
  const studentContact = cleanText(body.studentContact, 120);
  const courseId = cleanText(body.courseId, 64);
  const courseTitle = cleanText(body.courseTitle, 120);
  const amountText = cleanText(body.amountText, 40);
  const originalAmountText = cleanText(body.originalAmountText, 40);
  const promoCode = cleanText(body.promoCode, 32).toUpperCase();
  const referralCode = cleanText(body.referralCode, 32).toUpperCase();
  const referralBonusSom =
    typeof body.referralBonusSom === "number" && body.referralBonusSom > 0
      ? Math.min(500_000, Math.round(body.referralBonusSom))
      : 0;
  const discountPercent =
    typeof body.discountPercent === "number" && body.discountPercent > 0
      ? Math.min(95, Math.round(body.discountPercent))
      : 0;
  const method = cleanText(body.method, 30);
  const note = cleanText(body.note, 300);
  const isGift = Boolean(body.isGift);
  const giftRecipientName = cleanText(body.giftRecipientName, 100);
  const giftMessage = cleanText(body.giftMessage, 240);
  const bundleCourseIds = Array.isArray(body.bundleCourseIds)
    ? body.bundleCourseIds.map((c) => cleanText(c, 40)).filter(Boolean)
    : [];
  const receiptDataUrl =
    typeof body.receiptDataUrl === "string" && body.receiptDataUrl.length <= 420_000
      ? body.receiptDataUrl
      : "";

  if (!orderId || !isSafeOrderId(orderId) || !studentName || !courseTitle) {
    return NextResponse.json(
      { error: "Buyurtma ma’lumotlari töliq emas." },
      { status: 400 },
    );
  }

  if (!paymentBotToken || !paymentChatId) {
    return NextResponse.json({
      ok: true,
      delivered: false,
      reason: "not_configured",
    });
  }

  const captionLines = [
    isGift
      ? "🎁 YANGI SOVĞA BUYURTMASI (LEVEL Academy)"
      : "💳 YANGI KURS XARIDI (LEVEL Academy)",
    `🆔 Buyurtma: ${orderId}`,
    `👤 Xaridor: ${studentName}`,
    `📱 Aloqa: ${studentContact || "Körsatilmagan"}`,
    `📚 Kurs / Paket: ${courseTitle}`,
    bundleCourseIds.length > 1
      ? `📦 Paket tarkibi (${bundleCourseIds.length}): ${bundleCourseIds.join(", ")}`
      : "",
    isGift
      ? `🎀 Qabul qiluvçi: ${giftRecipientName || "Körsatilmagan"}${giftMessage ? ` · Tilak: “${giftMessage}”` : ""}`
      : "",
    courseId === "computer"
      ? "🎁 Bonus: Office dasturlari kursi bepul qöşib beriladi"
      : "",
    promoCode
      ? `🎟 Promokod: ${promoCode}${discountPercent ? ` (-${discountPercent}%)` : ""}${originalAmountText ? ` · Asl narx: ${originalAmountText}` : ""}`
      : "",
    referralCode
      ? `🤝 Referal: ${referralCode}${discountPercent ? ` (-${discountPercent}%)` : ""}${referralBonusSom ? ` · Döstga +${referralBonusSom.toLocaleString("ru-RU")} söm` : ""}`
      : "",
    `💰 Summa: ${amountText}`,
    `🏦 Tölov usuli: ${method.toUpperCase()}`,
    note ? `📝 Izoh: ${note}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const replyMarkup = {
    inline_keyboard: [
      [
        { text: "✅ Tasdiqlaş", callback_data: `approve:${orderId}` },
        { text: "❌ Rad etiş", callback_data: `reject:${orderId}` },
      ],
    ],
  };

  try {
    const match = receiptDataUrl.match(ALLOWED_IMAGE_DATA_URL);
    if (match) {
      const mimeType = `image/${match[1] === "jpg" ? "jpeg" : match[1]}`;
      const buffer = Buffer.from(match[2], "base64");
      const formData = new FormData();
      formData.append("chat_id", paymentChatId);
      formData.append("caption", captionLines.slice(0, 950));
      formData.append("reply_markup", JSON.stringify(replyMarkup));
      formData.append(
        "photo",
        new Blob([buffer], { type: mimeType }),
        `receipt-${orderId}.${match[1] === "jpeg" ? "jpg" : match[1]}`,
      );

      const tgRes = await fetch(
        `https://api.telegram.org/bot${paymentBotToken}/sendPhoto`,
        {
          method: "POST",
          body: formData,
        },
      );
      if (!tgRes.ok) {
        return NextResponse.json({
          ok: true,
          delivered: false,
          reason: "telegram_error",
        });
      }
      return NextResponse.json({ ok: true, delivered: true, withReceipt: true });
    }

    const tgRes = await fetch(
      `https://api.telegram.org/bot${paymentBotToken}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: paymentChatId,
          text: captionLines,
          reply_markup: replyMarkup,
        }),
      },
    );

    if (!tgRes.ok) {
      return NextResponse.json({
        ok: true,
        delivered: false,
        reason: "telegram_error",
      });
    }
    return NextResponse.json({ ok: true, delivered: true, withReceipt: false });
  } catch {
    return NextResponse.json({ ok: true, delivered: false, reason: "network_error" });
  }
}
