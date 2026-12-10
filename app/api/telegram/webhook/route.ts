import { NextRequest, NextResponse } from "next/server";
import {
  TelegramCallbackQuery,
  getTelegramConfig,
  processTelegramCallbackQuery,
} from "@/lib/telegram-server";

export async function POST(request: NextRequest) {
  const { webhookSecret } = getTelegramConfig();
  if (webhookSecret) {
    const incomingSecret =
      request.headers.get("x-telegram-bot-api-secret-token") ?? "";
    if (incomingSecret !== webhookSecret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const body = (await request.json()) as {
      callback_query?: TelegramCallbackQuery;
    };
    if (body?.callback_query) {
      await processTelegramCallbackQuery(body.callback_query);
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}
