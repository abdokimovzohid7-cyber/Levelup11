"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    const isChunkError =
      error?.name === "ChunkLoadError" ||
      /ChunkLoadError|Loading chunk .* failed/i.test(error?.message ?? "");
    if (isChunkError && typeof window !== "undefined") {
      try {
        const key = "level-chunk-reload-ts";
        const last = Number(window.sessionStorage.getItem(key) ?? "0");
        if (Date.now() - last > 15000) {
          window.sessionStorage.setItem(key, String(Date.now()));
          window.location.reload();
          return;
        }
      } catch {
        // Ignore storage restrictions
      }
    }
    console.error("Global error:", error);
  }, [error]);

  return (
    <html lang="uz">
      <body>
        <div className="app-error-fallback" role="alert">
          <h2>Sahifada texnik xatolik yuz berdi</h2>
          <p>Ilova keşini yangilaş uçun sahifani qayta yuklang.</p>
          <button
            type="button"
            className="button-primary"
            onClick={() => {
              reset();
              if (typeof window !== "undefined") {
                window.location.reload();
              }
            }}
          >
            Sahifani yangilaş
          </button>
        </div>
      </body>
    </html>
  );
}
