import { NextRequest, NextResponse } from "next/server";
import {
  getTelegramPaymentConfig,
  isSafeOrderId,
  isValidTelegramRequestOrigin,
  pollTelegramDecisions,
} from "@/lib/telegram-server";

export async function GET(request: NextRequest) {
  if (!isValidTelegramRequestOrigin(request)) {
    return NextResponse.json({ error: "Ruxsat etilmagan manba." }, { status: 403 });
  }

  const orderId = request.nextUrl.searchParams.get("orderId")?.trim() ?? "";
  if (!isSafeOrderId(orderId)) {
    return NextResponse.json({ error: "Yaroqsiz buyurtma ID." }, { status: 400 });
  }

  const { botToken, chatId } = getTelegramPaymentConfig();
  if (!botToken || !chatId) {
    return NextResponse.json({
      ok: true,
      orderId,
      decision: null,
    });
  }

  const decisions = await pollTelegramDecisions();
  return NextResponse.json({
    ok: true,
    orderId,
    decision: decisions[orderId] ?? null,
  });
}
