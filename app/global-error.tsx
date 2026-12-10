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
    console.error("Global error:", error);
  }, [error]);

  return (
    <html lang="uz">
      <body>
        <div className="app-error-fallback" role="alert">
          <h2>Sahifada texnik xatolik yuz berdi</h2>
          <p>Ilova keshini yangilaş uçun sahifani qayta yuklang.</p>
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
