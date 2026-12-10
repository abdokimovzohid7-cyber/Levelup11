"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Gamepad2, Layers, User } from "lucide-react";
import { usePortalAuthState } from "@/app/components/HeaderProfileMenu";
import { useWinterGameWallet } from "@/lib/use-courses";

const HIDDEN_PREFIXES = ["/admin", "/portal", "/checkout", "/winter-game"];

export default function MobileBottomNav() {
  const pathname = usePathname() || "/";
  const { user } = usePortalAuthState();
  const wallet = useWinterGameWallet();
  const [activeHomeSection, setActiveHomeSection] = useState<
    "courses" | "bundles"
  >("courses");

  useEffect(() => {
    if (pathname !== "/") return;

    const updateSection = () => {
      const bundlesEl = document.getElementById("bundles");
      if (bundlesEl) {
        const bRect = bundlesEl.getBoundingClientRect();
        if (bRect.top <= 280 && bRect.bottom >= 140) {
          setActiveHomeSection("bundles");
          return;
        }
      }
      setActiveHomeSection("courses");
    };

    updateSection();
    window.addEventListener("scroll", updateSection, { passive: true });
    window.addEventListener("hashchange", updateSection);
    return () => {
      window.removeEventListener("scroll", updateSection);
      window.removeEventListener("hashchange", updateSection);
    };
  }, [pathname]);

  if (HIDDEN_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return null;
  }

  const isCoursesActive =
    pathname.startsWith("/courses") ||
    (pathname === "/" && activeHomeSection === "courses");
  const isBundlesActive = pathname === "/" && activeHomeSection === "bundles";
  const isGameActive = pathname.startsWith("/winter-game");
  const isProfileActive =
    pathname.startsWith("/profile") ||
    pathname === "/login" ||
    pathname === "/register";

  const profileHref = user ? "/profile" : "/login";
  const sweetsCount = wallet?.coins ?? 0;

  return (
    <nav
      className="mobile-bottom-nav"
      aria-label="Mobil pastki tezkor navigatsiya"
    >
      <Link
        href="/#courses"
        className={`mobile-bottom-item${isCoursesActive ? " is-active" : ""}`}
        aria-current={isCoursesActive ? "page" : undefined}
        onClick={(e) => {
          if (pathname === "/") {
            const el = document.getElementById("courses");
            if (el) {
              e.preventDefault();
              setActiveHomeSection("courses");
              el.scrollIntoView({ behavior: "smooth", block: "start" });
            }
          }
        }}
      >
        <BookOpen size={19} className="mobile-bottom-icon" />
        <span>Kurslar</span>
      </Link>

      <Link
        href="/winter-game"
        className={`mobile-bottom-item is-game-tab${isGameActive ? " is-active" : ""}`}
        aria-current={isGameActive ? "page" : undefined}
      >
        <Gamepad2 size={19} className="mobile-bottom-icon" />
        <span>
          {sweetsCount > 0 ? `3D Öyin (${sweetsCount})` : "3D Öyin"}
        </span>
      </Link>

      <Link
        href="/#bundles"
        className={`mobile-bottom-item${isBundlesActive ? " is-active" : ""}`}
        aria-current={isBundlesActive ? "page" : undefined}
        onClick={(e) => {
          if (pathname === "/") {
            const el = document.getElementById("bundles");
            if (el) {
              e.preventDefault();
              setActiveHomeSection("bundles");
              el.scrollIntoView({ behavior: "smooth", block: "start" });
            }
          }
        }}
      >
        <Layers size={19} className="mobile-bottom-icon" />
        <span>Paketlar</span>
      </Link>

      <Link
        href={profileHref}
        className={`mobile-bottom-item${isProfileActive ? " is-active" : ""}`}
        aria-current={isProfileActive ? "page" : undefined}
      >
        <User size={19} className="mobile-bottom-icon" />
        <span>Profil</span>
      </Link>
    </nav>
  );
}
