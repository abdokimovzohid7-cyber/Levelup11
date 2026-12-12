import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type { NextRequest } from "next/server";

export interface TelegramOrderDecision {
  orderId: string;
  status: "confirmed" | "rejected";
  decidedAt: string;
  decidedByTelegramId?: string;
  note: string;
}

interface TelegramStateFile {
  lastUpdateId: number;
  paymentLastUpdateId?: number;
  decisions: Record<string, TelegramOrderDecision>;
}

const STATE_FILE_PATH = "/tmp/level-academy-telegram-state.json";
const SAFE_ORDER_ID = /^[a-zA-Z0-9_-]{3,60}$/;
const SAFE_REF_CODE = /^[A-Z0-9_-]{4,24}$/;
const SAFE_DUO_CODE = /^[A-Z0-9_-]{4,28}$/;

let cachedState: TelegramStateFile | null = null;
let lastPollTimestamp = 0;
let activePollPromise: Promise<TelegramStateFile> | null = null;

export function isValidTelegramRequestOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  const expectedHost =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin && expectedHost) {
    try {
      return new URL(origin).host === expectedHost;
    } catch {
      return false;
    }
  }
  return request.headers.get("x-requested-with") === "fetch";
}

export function verifyTelegramWebhookSecret(
  incomingHeader: string,
  expectedSecret: string,
): boolean {
  if (!expectedSecret) return true;
  if (!incomingHeader) return false;
  const a = Buffer.from(incomingHeader, "utf8");
  const b = Buffer.from(expectedSecret, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function getTelegramPaymentConfig(): {
  botToken: string;
  chatId: string;
  webhookSecret: string;
} {
  return {
    botToken:
      process.env.TELEGRAM_PAYMENT_BOT_TOKEN?.trim() ||
      process.env.TELEGRAM_BOT_TOKEN?.trim() ||
      "",
    chatId:
      process.env.TELEGRAM_PAYMENT_ADMIN_CHAT_ID?.trim() ||
      process.env.TELEGRAM_ADMIN_CHAT_ID?.trim() ||
      "",
    webhookSecret: process.env.TELEGRAM_WEBHOOK_SECRET?.trim() ?? "",
  };
}

export function getTelegramConfig(): {
  botToken: string;
  chatId: string;
  webhookSecret: string;
  botUsername: string;
} {
  return {
    botToken:
      process.env.TELEGRAM_WEBAPP_BOT_TOKEN?.trim() ||
      process.env.TELEGRAM_BOT_TOKEN?.trim() ||
      "",
    chatId: process.env.TELEGRAM_ADMIN_CHAT_ID?.trim() ?? "",
    webhookSecret: process.env.TELEGRAM_WEBHOOK_SECRET?.trim() ?? "",
    botUsername: (
      process.env.TELEGRAM_WEBAPP_BOT_USERNAME?.trim() ||
      process.env.TELEGRAM_BOT_USERNAME?.trim() ||
      "level_course_bot"
    ).replace(/^@/, ""),
  };
}

export function getPublicAppBaseUrl(request?: NextRequest): string {
  const envUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.APP_URL?.trim() ||
    "";
  if (envUrl && /^https?:\/\//i.test(envUrl) && !envUrl.includes("MY_APP_URL")) {
    return envUrl.replace(/\/+$/, "");
  }
  if (request) {
    const proto = request.headers.get("x-forwarded-proto") || "https";
    const host =
      request.headers.get("x-forwarded-host") || request.headers.get("host");
    if (host) {
      return `${proto}://${host}`.replace(/\/+$/, "");
    }
  }
  return "https://level-academy.uz";
}

export function isUnreachablePreviewUrl(baseUrl: string): boolean {
  try {
    const parsed = new URL(baseUrl);
    const host = parsed.hostname.toLowerCase();
    return (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host.startsWith("ais-dev-")
    );
  } catch {
    return true;
  }
}

function readState(): TelegramStateFile {
  if (cachedState) return cachedState;
  try {
    if (fs.existsSync(STATE_FILE_PATH)) {
      const raw = fs.readFileSync(STATE_FILE_PATH, "utf8");
      const parsed = JSON.parse(raw) as Partial<TelegramStateFile>;
      if (parsed && typeof parsed === "object") {
        cachedState = {
          lastUpdateId:
            typeof parsed.lastUpdateId === "number" ? parsed.lastUpdateId : 0,
          paymentLastUpdateId:
            typeof parsed.paymentLastUpdateId === "number"
              ? parsed.paymentLastUpdateId
              : 0,
          decisions:
            parsed.decisions && typeof parsed.decisions === "object"
              ? parsed.decisions
              : {},
        };
        return cachedState;
      }
    }
  } catch {
    // Fallback to clean state
  }
  cachedState = { lastUpdateId: 0, paymentLastUpdateId: 0, decisions: {} };
  return cachedState;
}

function writeState(nextState: TelegramStateFile): void {
  cachedState = nextState;
  try {
    fs.writeFileSync(STATE_FILE_PATH, JSON.stringify(nextState), "utf8");
  } catch {
    // Non-fatal in read-only edge envs; memory cache still holds state
  }
}

export interface TelegramCallbackQuery {
  id: string;
  from?: { id?: number | string; username?: string; first_name?: string };
  data?: string;
  message?: {
    message_id?: number;
    chat?: { id?: number | string };
    text?: string;
    caption?: string;
    photo?: unknown[];
  };
}

export interface TelegramMessage {
  message_id?: number;
  from?: { id?: number | string; username?: string; first_name?: string };
  chat?: { id?: number | string; type?: string };
  text?: string;
}

async function answerCallback(
  botToken: string,
  callbackQueryId: string,
  text: string,
): Promise<void> {
  try {
    await fetch(`https://api.telegram.org/bot${botToken}/answerCallbackQuery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        callback_query_id: callbackQueryId,
        text,
        show_alert: false,
      }),
    });
  } catch {
    // Ignore transient Telegram ack error
  }
}

function stripStatusFooter(text: string): string {
  return text.replace(/\n\n(?:✅|❌) HOLAT:[\s\S]*$/u, "").trim();
}

function buildBotWelcomeKeyboard(
  baseUrl: string,
  refCode?: string,
  duoCode?: string,
) {
  const safeBase = baseUrl.replace(/\\/+$/, "");
  const querySuffix = refCode
    ? `?ref=${encodeURIComponent(refCode)}`
    : duoCode
      ? `?duo=${encodeURIComponent(duoCode)}`
      : "";
  const siteUrl = `${safeBase}/${querySuffix}`;
  const shareText = encodeURIComponent(
    "LEVEL Academy — zamonaviy onlayn kurslar. Mening havolam orqali platformaga qo‘shiling!",
  );
  const shareBotUrl = `https://t.me/share/url?url=${encodeURIComponent(
    `https://t.me/${getTelegramConfig().botUsername}`,
  )}&text=${shareText}`;

  return {
    inline_keyboard: [
      [{ text: "🌐 Saytga kirish", url: siteUrl }],
      [
        { text: "👥 Referal", callback_data: "bot_referral" },
        { text: "🎁 Bonuslarim", callback_data: "bot_bonus" },
      ],
      [
        { text: "📚 Kurslar", callback_data: "bot_courses" },
        { text: "🏆 Top 10", url: `${safeBase}/leaderboard` },
      ],
      [
        { text: "📖 Qo‘llanma", callback_data: "bot_guide" },
        { text: "⚙️ Sozlamalar", callback_data: "bot_settings" },
      ],
      [{ text: "🆘 Yordam", callback_data: "bot_help" }],
      [{ text: "📤 Do‘stlarga ulashish", url: shareBotUrl }],
    ],
  };
}

function buildWelcomeCaption(
  firstName: string,
  refCode?: string,
  duoCode?: string,
): string {
  const cleanName = firstName.replace(/[<>&]/g, "").slice(0, 48) || "do‘stimiz";
  const lines = [
    `👋 Salom, ${cleanName}!`,
    "🎓 LEVEL Academy rasmiy botiga xush kelibsiz!",
    "",
    "Bu bot orqali platformamizning asosiy imkoniyatlaridan foydalanishingiz mumkin:",
    "💻 Onlayn kurslar va amaliy darslar",
    "🏅 O‘quv natijalari va sertifikatlar",
    "🎁 Referal dasturi va bonuslar",
    "🏆 Reyting va boshqa imkoniyatlar",
  ];

  if (refCode) {
    lines.push(
      "",
      `🎉 Sizga ${refCode} referal kodi biriktirildi. Saytga kirib taklifdan foydalaning!`,
    );
  } else if (duoCode) {
    lines.push(
      "",
      `👥 Sizga ${duoCode} Duo taklifi yuborildi. Batafsil ma’lumotni saytda ko‘ring.`,
    );
  }

  lines.push("", "👇 Kerakli bo‘limni tanlang:");
  return lines.join("\\n").slice(0, 1000);
}

export async function sendTelegramWelcomePhoto(
  chatId: number | string,
  firstName: string,
  baseUrl: string,
  refCode?: string,
  duoCode?: string,
): Promise<boolean> {
  const { botToken } = getTelegramConfig();
  if (!botToken) return false;

  const caption = buildWelcomeCaption(firstName, refCode, duoCode);
  const replyMarkup = buildBotWelcomeKeyboard(baseUrl, refCode, duoCode);

  const welcomeImgPath = path.resolve(
    process.cwd(),
    "public",
    "images",
    "telegram-bot-welcome.jpg",
  );

  try {
    if (fs.existsSync(welcomeImgPath)) {
      const buffer = fs.readFileSync(welcomeImgPath);
      const formData = new FormData();
      formData.append("chat_id", String(chatId));
      formData.append("caption", caption);
      formData.append("reply_markup", JSON.stringify(replyMarkup));
      formData.append(
        "photo",
        new Blob([buffer], { type: "image/jpeg" }),
        "level-academy-welcome.jpg",
      );

      const res = await fetch(
        `https://api.telegram.org/bot${botToken}/sendPhoto`,
        {
          method: "POST",
          body: formData,
        },
      );
      if (res.ok) return true;
    }
  } catch {
    // Fall back to sendMessage below
  }

  try {
    const res = await fetch(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: caption,
          reply_markup: replyMarkup,
        }),
      },
    );
    return res.ok;
  } catch {
    return false;
  }
}

async function sendTelegramMenuSection(
  chatId: number | string,
  text: string,
  replyMarkup: { inline_keyboard: Array<Array<Record<string, string>>> },
): Promise<void> {
  const { botToken } = getTelegramConfig();
  if (!botToken) return;
  try {
    await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        reply_markup: replyMarkup,
      }),
    });
  } catch {
    // Ignore transient send error
  }
}

export async function processTelegramBotMessage(
  message: TelegramMessage,
  baseUrl: string,
): Promise<boolean> {
  const chatId = message.chat?.id;
  const rawText = typeof message.text === "string" ? message.text.trim() : "";
  if (!chatId || !rawText) return false;

  const firstName = message.from?.first_name?.trim() || "Döstim";
  const safeBase = baseUrl.replace(/\/+$/, "");

  if (rawText.startsWith("/start")) {
    const payload = rawText.slice("/start".length).trim();
    let refCode: string | undefined;
    let duoCode: string | undefined;

    if (payload.toLowerCase().startsWith("ref_")) {
      const candidate = payload.slice(4).trim().toUpperCase();
      if (SAFE_REF_CODE.test(candidate)) {
        refCode = candidate;
      }
    } else if (payload.toLowerCase().startsWith("duo_")) {
      const candidate = payload.slice(4).trim().toUpperCase();
      if (SAFE_DUO_CODE.test(candidate)) {
        duoCode = candidate;
      }
    }

    return sendTelegramWelcomePhoto(chatId, firstName, safeBase, refCode, duoCode);
  }

  if (rawText.startsWith("/courses")) {
    await sendTelegramMenuSection(
      chatId,
      [
        "📚 LEVEL Academy — Asosiy kurslar:",
        "",
        "1️⃣ Kompyuter savodxonligi (+ Office dasturlari BEPUL)",
        "2️⃣ Sun’iy Intellekt (AI) — Prompt va avtomatlaştiriş",
        "3️⃣ Ingliz tili — Amaliy muloqot va söz boyligi",
        "4️⃣ Office dasturlari — Word, Excel, PowerPoint",
        "",
        "✨ Har bir kursda 30 soniyalik Mini-Trenajyor va rasmiy Sertifikat mavjud!",
      ].join("\n"),
      {
        inline_keyboard: [
          [
            {
              text: "💻 Kompyuter (+Office)",
              url: `${safeBase}/courses/computer`,
            },
            { text: "🤖 Sun’iy Intellekt", url: `${safeBase}/courses/ai` },
          ],
          [
            { text: "🇬🇧 Ingliz tili", url: `${safeBase}/courses/english` },
            { text: "📊 Office dasturlari", url: `${safeBase}/courses/office` },
          ],
          [{ text: "⬅️ Asosiy menyu", callback_data: "bot_menu" }],
        ],
      },
    );
    return true;
  }

  if (rawText.startsWith("/referral")) {
    const { botUsername } = getTelegramConfig();
    await sendTelegramMenuSection(
      chatId,
      [
        "🎁 LEVEL Academy Referal Dasturi:",
        "",
        "1. Saytda şaxsiy profilingizga kiring va öz referal havolangizni oling.",
        "2. Döstingiz havolangiz orqali kurs xarid qilsa, unga darhol 10% çegirma beriladi.",
        "3. Sizning bonus hisobingizga har bir tasdiqlangan xarid uçun +25 000 söm qöşiladi!",
        "4. 3 ta döst taklif qilsangiz, eksklyuziv «LEVEL Elçisi» avatar ramkasi oçiladi.",
        "",
        `🤖 Bot orqali ulaşiş: https://t.me/${botUsername}`,
      ].join("\n"),
      {
        inline_keyboard: [
          [
            {
              text: "🪪 Şaxsiy referal kodimni oliş",
              url: `${safeBase}/profile?tab=passport`,
            },
          ],
          [
            {
              text: "🏆 Eng faol taklifçilar reytingi",
              url: `${safeBase}/leaderboard`,
            },
          ],
          [{ text: "⬅️ Asosiy menyu", callback_data: "bot_menu" }],
        ],
      },
    );
    return true;
  }

  if (
    rawText.startsWith("/help") ||
    rawText.startsWith("/menu") ||
    (message.chat?.type === "private" &&
      /^(start|menyu|menu|salom|assalomu?\s*alaykum|boshlash|boşlaş)$/i.test(
        rawText,
      ))
  ) {
    return sendTelegramWelcomePhoto(chatId, firstName, safeBase);
  }

  return false;
}

export async function processTelegramBotMenuCallback(
  callbackQuery: TelegramCallbackQuery,
  baseUrl: string,
): Promise<boolean> {
  const data = typeof callbackQuery.data === "string" ? callbackQuery.data : "";
  if (!data.startsWith("bot_")) return false;

  const { botToken, botUsername } = getTelegramConfig();
  if (!botToken || !callbackQuery.id) return false;

  const chatId = callbackQuery.message?.chat?.id ?? callbackQuery.from?.id;
  if (!chatId) return false;

  const safeBase = baseUrl.replace(/\/+$/, "");
  const firstName = callbackQuery.from?.first_name?.trim() || "Döstim";

  if (data === "bot_courses") {
    await answerCallback(botToken, callbackQuery.id, "📚 Kurslar röyxati");
    await sendTelegramMenuSection(
      chatId,
      [
        "📚 LEVEL Academy kurslari (1 martalik tölov · umrbod kiriş):",
        "",
        "💻 Kompyuter savodxonligi — xarid qilsangiz Office kursi BEPUL!",
        "🤖 Sun’iy Intellekt (AI) — zamonaviy AI vositalar va promptlar",
        "🇬🇧 Ingliz tili — tezkor amaliyot va trenajyorlar",
        "",
        "👇 Kursni tanlab bepul sinov darsi va 30s Mini-Trenajyorni sinab köring:",
      ].join("\n"),
      {
        inline_keyboard: [
          [
            { text: "💻 Kompyuter", url: `${safeBase}/courses/computer` },
            { text: "🤖 AI Kursi", url: `${safeBase}/courses/ai` },
          ],
          [
            { text: "🇬🇧 Ingliz tili", url: `${safeBase}/courses/english` },
            { text: "📊 Office", url: `${safeBase}/courses/office` },
          ],
          [{ text: "⬅️ Boş menyu", callback_data: "bot_menu" }],
        ],
      },
    );
    return true;
  }

  if (data === "bot_referral") {
    await answerCallback(
      botToken,
      callbackQuery.id,
      "🎁 10% çegirma + 25 000 söm bonus!",
    );
    await sendTelegramMenuSection(
      chatId,
      [
        "🎁 REFERAL DASTURI · 10% ÇEGIRMA + 25 000 SÖM",
        "",
        "• Döstingizga: birinçi kurs xaridida 10% çegirma",
        "• Sizga: har bir tasdiqlangan döst xaridi uçun +25 000 söm pul bonusi",
        "• 3 nafar döst uçun: maxsus «LEVEL Elçisi» holografik ramkasi!",
        "",
        `Profilingizdan şaxsiy havolangizni oling yoki @${botUsername} botini döstlarga yuboring:`,
      ].join("\n"),
      {
        inline_keyboard: [
          [
            {
              text: "🔗 Referal havolamni oliş",
              url: `${safeBase}/profile?tab=passport`,
            },
          ],
          [
            {
              text: "🏆 Top taklifçilar reytingi",
              url: `${safeBase}/leaderboard`,
            },
          ],
          [{ text: "⬅️ Boş menyu", callback_data: "bot_menu" }],
        ],
      },
    );
    return true;
  }

  if (data === "bot_duo") {
    await answerCallback(botToken, callbackQuery.id, "👥 Duo paket (-20%)");
    await sendTelegramMenuSection(
      chatId,
      [
        "👥 DUO PAKET — DÖSTINGIZ BILAN BIRGA -20% ÇEGIRMA!",
        "",
        "Kurs sotib olayotganda «Duo (-20%)» rejimini tanlang:",
        "• Ikkalangizga ham kurs narxidan 20% çegirma!",
        "• Döstingizga maxsus Duo havolasini Telegram orqali 1 bosişda yuborasiz.",
        "• Har biringizda umrbod kiriş va rasmiy Sertifikat böladi!",
      ].join("\n"),
      {
        inline_keyboard: [
          [
            {
              text: "👥 Duo (-20%) bilan kurs tanlaş",
              url: `${safeBase}/courses/computer?duo=OPEN`,
            },
          ],
          [{ text: "⬅️ Boş menyu", callback_data: "bot_menu" }],
        ],
      },
    );
    return true;
  }

  if (data === "bot_bonus") {
    await answerCallback(botToken, callbackQuery.id, "🎁 Bonuslar bo‘limi");
    await sendTelegramMenuSection(
      chatId,
      [
        "🎁 BONUSLARIM",
        "",
        "Referal havolangiz orqali do‘stlaringizni taklif qiling.",
        "Do‘stingiz kurs xaridini tasdiqlagach, hisobingizga tegishli bonus yoziladi.",
        "",
        "Bonuslaringiz va takliflaringiz holatini shaxsiy profilingizda tekshiring.",
      ].join("\\n"),
      {
        inline_keyboard: [
          [{ text: "👤 Profilimni ochish", url: `${safeBase}/profile` }],
          [{ text: "👥 Referal dasturi", callback_data: "bot_referral" }],
          [{ text: "⬅️ Asosiy menyu", callback_data: "bot_menu" }],
        ],
      },
    );
    return true;
  }

  if (data === "bot_guide") {
    await answerCallback(botToken, callbackQuery.id, "📖 Qo‘llanma");
    await sendTelegramMenuSection(
      chatId,
      [
        "📖 LEVEL Academy — qisqa qo‘llanma",
        "",
        "1. «Saytga kirish» tugmasi orqali platformani oching.",
        "2. Ro‘yxatdan o‘ting yoki hisobingizga kiring.",
        "3. Kerakli kursni tanlab, darslarni boshlang.",
        "4. Referal bo‘limidan do‘stlaringizni taklif qiling.",
        "",
        "Kurslar, natijalar va sertifikatlar shaxsiy kabinetingizda jamlangan.",
      ].join("\\n"),
      {
        inline_keyboard: [
          [{ text: "🌐 Platformani ochish", url: safeBase }],
          [{ text: "⬅️ Asosiy menyu", callback_data: "bot_menu" }],
        ],
      },
    );
    return true;
  }

  if (data === "bot_settings") {
    await answerCallback(botToken, callbackQuery.id, "⚙️ Sozlamalar");
    await sendTelegramMenuSection(
      chatId,
      [
        "⚙️ SOZLAMALAR",
        "",
        "Hisobingiz va shaxsiy ma’lumotlaringizni LEVEL Academy platformasidagi profilingiz orqali boshqarishingiz mumkin.",
      ].join("\\n"),
      {
        inline_keyboard: [
          [{ text: "👤 Profil va sozlamalar", url: `${safeBase}/profile` }],
          [{ text: "⬅️ Asosiy menyu", callback_data: "bot_menu" }],
        ],
      },
    );
    return true;
  }

  if (data === "bot_help") {
    await answerCallback(botToken, callbackQuery.id, "🆘 Yordam");
    await sendTelegramMenuSection(
      chatId,
      [
        "🆘 YORDAM",
        "",
        "Platformadan foydalanish, kurslar yoki to‘lov bo‘yicha savolingiz bo‘lsa, saytga o‘ting va yordam bo‘limidan murojaat qoldiring.",
        "",
        "Xabaringizni aniq yozing — murojaatingizni ko‘rib chiqish osonroq bo‘ladi.",
      ].join("\\n"),
      {
        inline_keyboard: [
          [{ text: "🌐 LEVEL Academy saytiga o‘tish", url: safeBase }],
          [{ text: "⬅️ Asosiy menyu", callback_data: "bot_menu" }],
        ],
      },
    );
    return true;
  }

  if (data === "bot_menu") {
    await answerCallback(botToken, callbackQuery.id, "🏠 Asosiy menyu");
    await sendTelegramWelcomePhoto(chatId, firstName, safeBase);
    return true;
  }

  return false;
}

export async function processTelegramCallbackQuery(
  callbackQuery: TelegramCallbackQuery,
): Promise<TelegramOrderDecision | null> {
  const { botToken, chatId } = getTelegramPaymentConfig();
  if (!botToken || !chatId || !callbackQuery?.id) return null;

  const senderId = String(callbackQuery.from?.id ?? "");
  const messageChatId = String(callbackQuery.message?.chat?.id ?? "");
  if (senderId !== chatId && messageChatId !== chatId) {
    await answerCallback(
      botToken,
      callbackQuery.id,
      "⛔ Faqat admin tasdiqlaşi mumkin.",
    );
    return null;
  }

  const rawData = typeof callbackQuery.data === "string" ? callbackQuery.data : "";
  let nextStatus: "confirmed" | "rejected" | null = null;
  let orderId = "";

  if (rawData.startsWith("approve:")) {
    nextStatus = "confirmed";
    orderId = rawData.slice("approve:".length).trim();
  } else if (rawData.startsWith("reject:")) {
    nextStatus = "rejected";
    orderId = rawData.slice("reject:".length).trim();
  }

  if (!nextStatus || !SAFE_ORDER_ID.test(orderId)) {
    await answerCallback(botToken, callbackQuery.id, "Buyurtma topilmadi.");
    return null;
  }

  const state = readState();
  const decision: TelegramOrderDecision = {
    orderId,
    status: nextStatus,
    decidedAt: new Date().toISOString(),
    decidedByTelegramId: senderId || messageChatId,
    note:
      nextStatus === "confirmed"
        ? "Telegram bot orqali tasdiqlandi"
        : "Telegram bot orqali rad etildi",
  };
  state.decisions[orderId] = decision;
  writeState(state);

  await answerCallback(
    botToken,
    callbackQuery.id,
    nextStatus === "confirmed"
      ? "✅ Tölov tasdiqlandi! Öquvçiga kiriş oçildi."
      : "❌ Tölov rad etildi.",
  );

  const targetChatId = callbackQuery.message?.chat?.id ?? chatId;
  const targetMessageId = callbackQuery.message?.message_id;
  if (targetMessageId) {
    const statusFooter =
      nextStatus === "confirmed"
        ? "\n\n✅ HOLAT: ADMIN TOMONIDAN TASDIQLANDI"
        : "\n\n❌ HOLAT: ADMIN TOMONIDAN RAD ETILDI";

    const hasPhoto =
      Array.isArray(callbackQuery.message?.photo) &&
      callbackQuery.message.photo.length > 0;

    try {
      if (hasPhoto || callbackQuery.message?.caption !== undefined) {
        const baseCaption = stripStatusFooter(callbackQuery.message?.caption ?? "");
        await fetch(
          `https://api.telegram.org/bot${botToken}/editMessageCaption`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              chat_id: targetChatId,
              message_id: targetMessageId,
              caption: `${baseCaption}${statusFooter}`.slice(0, 1024),
              reply_markup: { inline_keyboard: [] },
            }),
          },
        );
      } else {
        const baseText = stripStatusFooter(callbackQuery.message?.text ?? "");
        await fetch(`https://api.telegram.org/bot${botToken}/editMessageText`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: targetChatId,
            message_id: targetMessageId,
            text: `${baseText}${statusFooter}`.slice(0, 4096),
            reply_markup: { inline_keyboard: [] },
          }),
        });
      }
    } catch {
      // Non-fatal if message could not be edited
    }
  }

  return decision;
}

async function registerBotCommands(botToken: string): Promise<void> {
  await fetch(`https://api.telegram.org/bot${botToken}/setMyCommands`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      commands: [
        { command: "start", description: "Asosiy menyu va LEVEL Academy" },
        { command: "courses", description: "Kurslar röyxati va bepul sinov" },
        { command: "referral", description: "Referal dasturi (+25 000 söm)" },
        { command: "help", description: "Yordam va aloqa" },
      ],
    }),
  }).catch(() => {});
}

interface GlobalBotPollerState {
  running: boolean;
  timer: ReturnType<typeof setTimeout> | null;
  baseUrl: string;
}

const GLOBAL_POLLER_KEY = "__levelAcademyTelegramBotPoller";

function getGlobalPoller(): GlobalBotPollerState {
  const g = globalThis as unknown as Record<string, GlobalBotPollerState | undefined>;
  if (!g[GLOBAL_POLLER_KEY]) {
    g[GLOBAL_POLLER_KEY] = {
      running: false,
      timer: null,
      baseUrl: getPublicAppBaseUrl(),
    };
  }
  return g[GLOBAL_POLLER_KEY]!;
}

export function stopTelegramBotPoller(): void {
  const poller = getGlobalPoller();
  poller.running = false;
  if (poller.timer) {
    clearTimeout(poller.timer);
    poller.timer = null;
  }
}

export function isTelegramBotPollerRunning(): boolean {
  return getGlobalPoller().running;
}

export async function ensureTelegramBotPollerStarted(
  baseUrl?: string,
): Promise<boolean> {
  const { botToken } = getTelegramConfig();
  if (!botToken) return false;

  const resolvedBase = (baseUrl || getPublicAppBaseUrl()).replace(/\/+$/, "");
  const poller = getGlobalPoller();
  poller.baseUrl = resolvedBase;
  if (poller.running) return true;

  // Check if a reachable public webhook is already set — if so, let webhook handle updates
  try {
    const infoRes = await fetch(
      `https://api.telegram.org/bot${botToken}/getWebhookInfo`,
      { cache: "no-store" },
    );
    const info = (await infoRes.json()) as {
      ok?: boolean;
      result?: { url?: string };
    };
    const activeUrl = info.result?.url?.trim() ?? "";
    if (activeUrl && !isUnreachablePreviewUrl(activeUrl)) {
      await registerBotCommands(botToken);
      return false;
    }
    if (activeUrl && isUnreachablePreviewUrl(activeUrl)) {
      await fetch(`https://api.telegram.org/bot${botToken}/deleteWebhook`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ drop_pending_updates: false }),
      }).catch(() => {});
    }
  } catch {
    // Continue and attempt polling
  }

  await registerBotCommands(botToken);
  poller.running = true;

  const tick = async () => {
    const current = getGlobalPoller();
    if (!current.running) return;
    try {
      await pollTelegramBotUpdates(current.baseUrl);
    } catch {
      // Transient network hiccup; retry on next tick
    }
    if (current.running) {
      current.timer = setTimeout(tick, 2200);
    }
  };

  poller.timer = setTimeout(tick, 400);
  return true;
}

export async function setupTelegramBotWebhook(baseUrl: string): Promise<{
  ok: boolean;
  mode?: "webhook" | "polling";
  webhookUrl: string;
  actualBotUsername?: string;
  expectedBotUsername?: string;
  description?: string;
}> {
  const { botToken, webhookSecret, botUsername } = getTelegramConfig();
  const safeBase = baseUrl.replace(/\/+$/, "");
  const webhookUrl = `${safeBase}/api/telegram/webhook`;

  if (!botToken) {
    return {
      ok: false,
      webhookUrl,
      expectedBotUsername: botUsername,
      description:
        "Serverda TELEGRAM_BOT_TOKEN sozlanmagan. AI Studio Secrets / Environment Variables bölimiga @BotFather tokenini qöşing.",
    };
  }

  let actualBotUsername = "";
  try {
    const meRes = await fetch(`https://api.telegram.org/bot${botToken}/getMe`, {
      cache: "no-store",
    });
    const meData = (await meRes.json()) as {
      ok?: boolean;
      result?: { username?: string };
    };
    if (meData.ok && meData.result?.username) {
      actualBotUsername = meData.result.username.replace(/^@/, "");
    }
  } catch {
    // Ignore getMe transient network error
  }

  const mismatchWarning =
    actualBotUsername &&
    actualBotUsername.toLowerCase() !== botUsername.toLowerCase()
      ? ` Diqqat: hozirgi TELEGRAM_BOT_TOKEN @${actualBotUsername} botiga tegişli! @${botUsername} işlaşi uçun AI Studio Secrets’dagi TELEGRAM_BOT_TOKEN ni @${botUsername} tokeniga almaştiring.`
      : "";

  // Preview/dev URLs (localhost or ais-dev-*) are behind auth proxy and unreachable by Telegram servers.
  // Automatically switch to live polling mode so /start works immediately!
  if (isUnreachablePreviewUrl(safeBase)) {
    await fetch(`https://api.telegram.org/bot${botToken}/deleteWebhook`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ drop_pending_updates: false }),
    }).catch(() => {});
    await registerBotCommands(botToken);
    await ensureTelegramBotPollerStarted(safeBase);
    return {
      ok: true,
      mode: "polling",
      webhookUrl,
      actualBotUsername: actualBotUsername || undefined,
      expectedBotUsername: botUsername,
      description: `Preview muhitida jonli polling rejimi yoqildi (@${actualBotUsername || botUsername}).${mismatchWarning}`,
    };
  }

  stopTelegramBotPoller();

  const body: Record<string, unknown> = {
    url: webhookUrl,
    allowed_updates: ["message", "callback_query"],
  };
  if (webhookSecret) {
    body.secret_token = webhookSecret;
  }

  const res = await fetch(
    `https://api.telegram.org/bot${botToken}/setWebhook`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
  );
  const data = (await res.json()) as { ok?: boolean; description?: string };

  if (data.ok) {
    await registerBotCommands(botToken);
  }

  return {
    ok: Boolean(data.ok),
    mode: "webhook",
    webhookUrl,
    actualBotUsername: actualBotUsername || undefined,
    expectedBotUsername: botUsername,
    description: `${data.description || ""}${mismatchWarning}`.trim(),
  };
}

export async function pollTelegramBotUpdates(
  baseUrl?: string,
): Promise<Record<string, TelegramOrderDecision>> {
  const { botToken } = getTelegramConfig();
  const paymentCfg = getTelegramPaymentConfig();
  const hasSeparatePaymentBot = Boolean(
    paymentCfg.botToken && paymentCfg.botToken !== botToken,
  );
  const activeToken = botToken || paymentCfg.botToken;
  const currentState = readState();
  if (!activeToken) {
    return currentState.decisions;
  }

  const now = Date.now();
  if (now - lastPollTimestamp < 1200 && !activePollPromise) {
    return currentState.decisions;
  }

  if (activePollPromise) {
    const awaited = await activePollPromise;
    return awaited.decisions;
  }

  const resolvedBase = (baseUrl || getPublicAppBaseUrl()).replace(/\/+$/, "");

  activePollPromise = (async () => {
    const state = readState();
    lastPollTimestamp = Date.now();
    try {
      const url = new URL(
        `https://api.telegram.org/bot${activeToken}/getUpdates`,
      );
      if (state.lastUpdateId > 0) {
        url.searchParams.set("offset", String(state.lastUpdateId + 1));
      }
      url.searchParams.set("timeout", "0");
      url.searchParams.set(
        "allowed_updates",
        JSON.stringify(["message", "callback_query"]),
      );

      const res = await fetch(url.toString(), { cache: "no-store" });
      if (res.ok) {
        const payload = (await res.json()) as {
          ok?: boolean;
          result?: Array<{
            update_id?: number;
            message?: TelegramMessage;
            callback_query?: TelegramCallbackQuery;
          }>;
        };

        if (payload.ok && Array.isArray(payload.result)) {
          let maxUpdateId = state.lastUpdateId;
          for (const item of payload.result) {
            if (typeof item.update_id === "number" && item.update_id > maxUpdateId) {
              maxUpdateId = item.update_id;
            }
            if (item.message) {
              await processTelegramBotMessage(item.message, resolvedBase);
            }
            if (item.callback_query) {
              const handledMenu = await processTelegramBotMenuCallback(
                item.callback_query,
                resolvedBase,
              );
              if (!handledMenu) {
                await processTelegramCallbackQuery(item.callback_query);
              }
            }
          }
          const refreshed = readState();
          if (maxUpdateId > refreshed.lastUpdateId) {
            refreshed.lastUpdateId = maxUpdateId;
            writeState(refreshed);
          }
        }
      }

      if (hasSeparatePaymentBot && paymentCfg.chatId) {
        const payState = readState();
        const payUrl = new URL(
          `https://api.telegram.org/bot${paymentCfg.botToken}/getUpdates`,
        );
        const lastPayId = payState.paymentLastUpdateId ?? 0;
        if (lastPayId > 0) {
          payUrl.searchParams.set("offset", String(lastPayId + 1));
        }
        payUrl.searchParams.set("timeout", "0");
        payUrl.searchParams.set(
          "allowed_updates",
          JSON.stringify(["callback_query"]),
        );
        const payRes = await fetch(payUrl.toString(), { cache: "no-store" });
        if (payRes.ok) {
          const payPayload = (await payRes.json()) as {
            ok?: boolean;
            result?: Array<{
              update_id?: number;
              callback_query?: TelegramCallbackQuery;
            }>;
          };
          if (payPayload.ok && Array.isArray(payPayload.result)) {
            let maxPayId = lastPayId;
            for (const item of payPayload.result) {
              if (typeof item.update_id === "number" && item.update_id > maxPayId) {
                maxPayId = item.update_id;
              }
              if (item.callback_query) {
                await processTelegramCallbackQuery(item.callback_query);
              }
            }
            const refreshedPay = readState();
            if (maxPayId > (refreshedPay.paymentLastUpdateId ?? 0)) {
              refreshedPay.paymentLastUpdateId = maxPayId;
              writeState(refreshedPay);
            }
          }
        }
      }
    } catch {
      // Keep existing cached state on network hiccup
    }
    return readState();
  })();

  try {
    const result = await activePollPromise;
    return result.decisions;
  } finally {
    activePollPromise = null;
  }
}

export async function pollTelegramDecisions(): Promise<
  Record<string, TelegramOrderDecision>
> {
  return pollTelegramBotUpdates();
}

export function isSafeOrderId(orderId: string): boolean {
  return SAFE_ORDER_ID.test(orderId);
}
