"use client";

import React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export default class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  AppErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || "Kutilmagan xatolik yuz berdi.",
    };
  }

  render() {
    if (this.state.hasError) {
      let friendly =
        "Sahifada kutilmagan texnik xatolik yuz berdi. Qayta yuklab köring.";
      if (this.state.errorMessage.includes("Quota exceeded")) {
        friendly =
          "Ma’lumotlar bazasining kunlik limiti töldi. Ertaga avtomatik tiklanadi.";
      } else if (this.state.errorMessage.includes("Missing or insufficient permissions")) {
        friendly =
          "Uşbu amal uçun ruxsat yetarli emas. Hisobingiz bilan qayta kiring.";
      }
      return (
        <div className="app-error-fallback" role="alert">
          <AlertTriangle size={34} />
          <h2>Xatolik yuz berdi</h2>
          <p>{friendly}</p>
          <button
            type="button"
            className="button-primary"
            onClick={() => {
              this.setState({ hasError: false, errorMessage: "" });
              window.location.reload();
            }}
          >
            <RotateCcw size={15} /> Sahifani yangilaş
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
