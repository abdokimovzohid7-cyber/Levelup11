import fs from "node:fs";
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
  decisions: Record<string, TelegramOrderDecision>;
}

const STATE_FILE_PATH = "/tmp/level-academy-telegram-state.json";
const SAFE_ORDER_ID = /^[a-zA-Z0-9_-]{3,60}$/;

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

export function getTelegramPaymentConfig(): {
  botToken: string;
  chatId: string;
  webhookSecret: string;
} {
  return {
    botToken: process.env.TELEGRAM_PAYMENT_BOT_TOKEN?.trim() ?? "",
    chatId: process.env.TELEGRAM_PAYMENT_ADMIN_CHAT_ID?.trim() ?? "",
    webhookSecret: process.env.TELEGRAM_WEBHOOK_SECRET?.trim() ?? "",
  };
}

export function getTelegramConfig(): {
  botToken: string;
  chatId: string;
  webhookSecret: string;
} {
  return {
    botToken: process.env.TELEGRAM_BOT_TOKEN?.trim() ?? "",
    chatId: process.env.TELEGRAM_ADMIN_CHAT_ID?.trim() ?? "",
    webhookSecret: process.env.TELEGRAM_WEBHOOK_SECRET?.trim() ?? "",
  };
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
  cachedState = { lastUpdateId: 0, decisions: {} };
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

export async function pollTelegramDecisions(): Promise<
  Record<string, TelegramOrderDecision>
> {
  const { botToken, chatId } = getTelegramPaymentConfig();
  const currentState = readState();
  if (!botToken || !chatId) {
    return currentState.decisions;
  }

  const now = Date.now();
  if (now - lastPollTimestamp < 1500 && !activePollPromise) {
    return currentState.decisions;
  }

  if (activePollPromise) {
    const awaited = await activePollPromise;
    return awaited.decisions;
  }

  activePollPromise = (async () => {
    const state = readState();
    lastPollTimestamp = Date.now();
    try {
      const url = new URL(
        `https://api.telegram.org/bot${botToken}/getUpdates`,
      );
      if (state.lastUpdateId > 0) {
        url.searchParams.set("offset", String(state.lastUpdateId + 1));
      }
      url.searchParams.set("timeout", "0");
      url.searchParams.set("allowed_updates", JSON.stringify(["callback_query"]));

      const res = await fetch(url.toString(), { cache: "no-store" });
      if (!res.ok) {
        // 409 happens when a webhook is active — gracefully return current decisions
        return state;
      }

      const payload = (await res.json()) as {
        ok?: boolean;
        result?: Array<{
          update_id?: number;
          callback_query?: TelegramCallbackQuery;
        }>;
      };

      if (payload.ok && Array.isArray(payload.result)) {
        let maxUpdateId = state.lastUpdateId;
        for (const item of payload.result) {
          if (typeof item.update_id === "number" && item.update_id > maxUpdateId) {
            maxUpdateId = item.update_id;
          }
          if (item.callback_query) {
            await processTelegramCallbackQuery(item.callback_query);
          }
        }
        const refreshed = readState();
        if (maxUpdateId > refreshed.lastUpdateId) {
          refreshed.lastUpdateId = maxUpdateId;
          writeState(refreshed);
        }
        return refreshed;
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

export function isSafeOrderId(orderId: string): boolean {
  return SAFE_ORDER_ID.test(orderId);
}
