"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";

export default function AppRouteError({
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
    console.error("App route error:", error);
  }, [error]);

  return (
    <div className="app-error-fallback" role="alert">
      <AlertTriangle size={34} />
      <h2>Sahifada texnik xatolik yuz berdi</h2>
      <p>
        Qisqa uziliş yuz berdi. Sahifani qayta yuklang yoki boş sahifaga qayting.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          className="button-primary"
          onClick={() => {
            const isChunkError =
              error?.name === "ChunkLoadError" ||
              /ChunkLoadError|Loading chunk .* failed/i.test(error?.message ?? "");
            if (isChunkError && typeof window !== "undefined") {
              window.location.reload();
              return;
            }
            reset();
          }}
        >
          <RotateCcw size={15} /> Qayta uriniş
        </button>
        <Link href="/" className="button-secondary">
          <Home size={15} /> Boş sahifa
        </Link>
      </div>
    </div>
  );
}
