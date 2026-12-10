import { NextRequest, NextResponse } from "next/server";
import {
  getTelegramConfig,
  isValidTelegramRequestOrigin,
  pollTelegramDecisions,
} from "@/lib/telegram-server";

export async function GET(request: NextRequest) {
  if (!isValidTelegramRequestOrigin(request)) {
    return NextResponse.json({ error: "Ruxsat etilmagan manba." }, { status: 403 });
  }

  const { botToken, chatId } = getTelegramConfig();
  if (!botToken || !chatId) {
    return NextResponse.json({
      ok: true,
      configured: false,
      decisions: {},
    });
  }

  const decisions = await pollTelegramDecisions();
  return NextResponse.json({
    ok: true,
    configured: true,
    decisions,
  });
}
