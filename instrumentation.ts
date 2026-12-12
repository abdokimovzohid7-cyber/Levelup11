export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    try {
      const { ensureTelegramBotPollerStarted } = await import(
        "@/lib/telegram-server"
      );
      await ensureTelegramBotPollerStarted();
    } catch {
      // Non-fatal if Telegram bot token is not configured yet
    }
  }
}
