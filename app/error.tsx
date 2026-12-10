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
          onClick={() => reset()}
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
