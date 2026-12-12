import { NextRequest, NextResponse } from "next/server";
import {
  TelegramCallbackQuery,
  TelegramMessage,
  getPublicAppBaseUrl,
  getTelegramConfig,
  processTelegramBotMenuCallback,
  processTelegramBotMessage,
  processTelegramCallbackQuery,
  verifyTelegramWebhookSecret,
} from "@/lib/telegram-server";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const { webhookSecret } = getTelegramConfig();
  if (webhookSecret) {
    const incomingSecret =
      request.headers.get("x-telegram-bot-api-secret-token") ?? "";
    if (!verifyTelegramWebhookSecret(incomingSecret, webhookSecret)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const body = (await request.json()) as {
      message?: TelegramMessage;
      callback_query?: TelegramCallbackQuery;
    };
    const baseUrl = getPublicAppBaseUrl(request);

    if (body?.message) {
      await processTelegramBotMessage(body.message, baseUrl);
    }

    if (body?.callback_query) {
      const handledMenu = await processTelegramBotMenuCallback(
        body.callback_query,
        baseUrl,
      );
      if (!handledMenu) {
        await processTelegramCallbackQuery(body.callback_query);
      }
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}
