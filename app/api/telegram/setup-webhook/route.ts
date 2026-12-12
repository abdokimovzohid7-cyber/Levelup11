import { NextRequest, NextResponse } from "next/server";
import { verifyAdminTokenAsync } from "@/lib/admin-auth";
import {
  getPublicAppBaseUrl,
  getTelegramConfig,
  isTelegramBotPollerRunning,
  isValidTelegramRequestOrigin,
  setupTelegramBotWebhook,
} from "@/lib/telegram-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ADMIN_COOKIE = "level_admin_session";

async function requireAdmin(request: NextRequest): Promise<boolean> {
  const authHeader = request.headers.get("authorization") ?? "";
  const bearer = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const token = bearer || (request.cookies.get(ADMIN_COOKIE)?.value ?? "");
  if (!token) return false;
  const session = await verifyAdminTokenAsync(token);
  return Boolean(session.valid && session.role === "admin");
}

export async function GET(request: NextRequest) {
  if (!(await requireAdmin(request))) {
    return NextResponse.json({ error: "Faqat Admin uçun." }, { status: 403 });
  }
  const { botToken, botUsername } = getTelegramConfig();
  const baseUrl = getPublicAppBaseUrl(request);
  if (!botToken) {
    return NextResponse.json({
      ok: true,
      configured: false,
      pollingActive: false,
      botUsername,
      expectedWebhookUrl: `${baseUrl}/api/telegram/webhook`,
    });
  }

  try {
    const res = await fetch(
      `https://api.telegram.org/bot${botToken}/getWebhookInfo`,
      { cache: "no-store" },
    );
    const data = (await res.json()) as {
      ok?: boolean;
      result?: { url?: string; pending_update_count?: number; last_error_message?: string };
    };
    return NextResponse.json({
      ok: Boolean(data.ok),
      configured: true,
      pollingActive: isTelegramBotPollerRunning(),
      botUsername,
      expectedWebhookUrl: `${baseUrl}/api/telegram/webhook`,
      currentWebhookUrl: data.result?.url ?? "",
      pendingUpdates: data.result?.pending_update_count ?? 0,
      lastError: data.result?.last_error_message ?? "",
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Telegram API bilan ulanib bölmadi." },
      { status: 502 },
    );
  }
}

export async function POST(request: NextRequest) {
  if (!isValidTelegramRequestOrigin(request)) {
    return NextResponse.json({ error: "Ruxsat etilmagan manba." }, { status: 403 });
  }
  if (!(await requireAdmin(request))) {
    return NextResponse.json({ error: "Faqat Admin uçun." }, { status: 403 });
  }
  const baseUrl = getPublicAppBaseUrl(request);
  const result = await setupTelegramBotWebhook(baseUrl);
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
