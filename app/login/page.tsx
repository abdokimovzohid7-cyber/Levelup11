"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  Mail,
  Moon,
  Sun,
} from "lucide-react";
import AuthPromoShowcase from "@/app/components/AuthPromoShowcase";
import { useStickyHeaderScrolled } from "@/app/components/HeaderProfileMenu";
import { savePortalUser } from "@/lib/academy-data";
import { setMemoryAdminToken } from "@/lib/admin-session-memory";
import {
  isGoogleAdminEmail,
  signInPortalEmail,
  signInWithGooglePopup,
} from "@/lib/firebase-client";
import {
  syncAllCatalogToFirestore,
  syncPublicCatalogFromFirestore,
  upsertFirebaseUserProfile,
} from "@/lib/firebase-sync";

function googleAuthMessage(error: unknown): string {
  const code =
    error && typeof error === "object" && "code" in error
      ? String((error as { code?: string }).code ?? "")
      : "";
  if (code.includes("unauthorized-domain")) {
    return "Bu sayt domeni Firebase’da ruxsat etilmagan. Firebase Console → Authentication → Settings → Authorized domains bölimiga sayt domenini qöşing.";
  }
  if (code.includes("operation-not-allowed")) {
    return "Firebase’da Google orqali kiriş yoqilmagan. Authentication → Sign-in method bölimida Google provayderini yoqing.";
  }
  if (code.includes("popup-blocked") || code.includes("web-storage-unsupported")) {
    return "Google oynasi brauzer tomonidan bloklandi. Saytni Chrome’da oçib, popup oynalariga ruxsat bering.";
  }
  if (
    code.includes("popup-closed-by-user") ||
    code.includes("cancelled-popup-request")
  ) {
    return "Google kiriş oynasi yopildi. Qaytadan urinib köring.";
  }
  if (code.includes("network-request-failed")) {
    return "Internet aloqasi uzildi. Ulanişni tekşirib, qayta urinib köring.";
  }
  if (code.includes("account-exists-with-different-credential")) {
    return "Bu email boşqa kiriş usuli bilan röyxatdan ötgan. Avval öşa usul orqali kiring.";
  }
  return "Google orqali kiriş amalga oşmadi. Firebase sozlamalari va internet aloqasini tekşiring.";
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefillContact = searchParams.get("contact") ?? "";

  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [identifier, setIdentifier] = useState(prefillContact);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isNotFound, setIsNotFound] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isScrolled = useStickyHeaderScrolled();

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("level-academy-theme");
    if (savedTheme === "dark" || savedTheme === "light") {
      setTheme(savedTheme);
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    window.localStorage.setItem("level-academy-theme", theme);
  }, [theme]);

  const toggleTheme = () =>
    setTheme((current) => (current === "light" ? "dark" : "light"));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsNotFound(false);
    setErrorMsg("");

    if (identifier.trim().length < 3) {
      setErrorMsg("Login yoki email manzilingizni kiriting.");
      return;
    }
    if (!password) {
      setErrorMsg("Parolni kiriting.");
      return;
    }

    setIsSubmitting(true);
    try {
      const staffResponse = await fetch("/api/auth/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          action: "verify",
          login: identifier.trim(),
          password,
        }),
      });
      const staffData = (await staffResponse.json().catch(() => ({}))) as {
        ok?: boolean;
        role?: "admin" | "instructor";
        displayLogin?: string;
        token?: string;
        error?: string;
        notConfigured?: boolean;
      };

      if (staffResponse.status === 503) {
        setErrorMsg(
          "Ustozlar tizimi hali serverda sozlanmagan. Admin Firebase server kalitini sozlaşi kerak.",
        );
        setIsSubmitting(false);
        return;
      }

      if (staffResponse.ok && staffData.ok) {
        setMemoryAdminToken(staffData.token ?? null);
        savePortalUser({
          name: staffData.displayLogin ?? identifier.trim(),
          contact: staffData.displayLogin ?? identifier.trim(),
          role: "instructor",
          avatarTheme: "cobalt",
        });
        router.push(staffData.role === "instructor" ? "/portal" : "/admin");
        return;
      }

      if (staffData.notConfigured && !identifier.trim().includes("@")) {
        setErrorMsg(
          staffData.error ||
            "Admin login va paroli hali serverda sozlanmagan. Vercel Environment Variables bölimiga ADMIN_LOGIN va ADMIN_PASSWORD qöşing yoki pastdagi Google tugmasi orqali kiring.",
        );
        setIsSubmitting(false);
        return;
      }

      const firebaseUser = await signInPortalEmail(identifier.trim(), password);
      if (!firebaseUser.emailVerified) {
        setErrorMsg(
          "Emailingiz hali tasdiqlanmagan. Poçtangizdagi LEVEL Academy havolasini oçib, keyin qayta kiring.",
        );
        setIsSubmitting(false);
        return;
      }

      let pendingProfile: {
        email?: string;
        name?: string;
        contact?: string;
        courseId?: string;
        referredByCode?: string;
      } | null = null;
      try {
        const raw = window.localStorage.getItem("level-academy-pending-profile");
        if (raw) {
          const parsed = JSON.parse(raw) as {
            email?: string;
            name?: string;
            contact?: string;
            courseId?: string;
            referredByCode?: string;
          };
          if (
            parsed?.email?.toLowerCase() ===
            (firebaseUser.email ?? "").toLowerCase()
          ) {
            pendingProfile = parsed;
          }
        }
      } catch {
        pendingProfile = null;
      }

      const portalUser = await upsertFirebaseUserProfile(
        firebaseUser,
        pendingProfile
          ? {
              name: pendingProfile.name,
              contact: pendingProfile.contact,
              courseId: pendingProfile.courseId,
              referredByCode: pendingProfile.referredByCode,
            }
          : undefined,
      );
      if (pendingProfile) {
        window.localStorage.removeItem("level-academy-pending-profile");
      }
      savePortalUser(portalUser);
      await syncPublicCatalogFromFirestore();
      router.push("/profile");
    } catch (err) {
      const code =
        err && typeof err === "object" && "code" in err
          ? String((err as { code?: string }).code)
          : "";
      if (code.includes("user-not-found")) {
        setIsNotFound(true);
      }
      setErrorMsg(
        code.includes("too-many-requests")
          ? "Urinişlar köpayib ketdi. Birozdan keyin qayta urinib köring."
          : "Login yoki parol notöğri. Ma’lumotlarni tekşirib qayta urinib köring.",
      );
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg("");
    setIsNotFound(false);
    setIsSubmitting(true);
    let stage = "Google akkauntiga ulanish";
    try {
      const fbUser = await signInWithGooglePopup();
      stage = "Foydalanuvchi profilini Firestore bazasiga yozish";
      await upsertFirebaseUserProfile(fbUser);
      stage = "Kurs ma'lumotlarini yuklash";
      await syncPublicCatalogFromFirestore();
      if (isGoogleAdminEmail(fbUser.email)) {
        stage = "Admin ma'lumotlarini sinxronlash";
        try {
          await syncAllCatalogToFirestore();
        } catch (syncError) {
          console.error("Admin catalog sync failed:", syncError);
        }
        router.push("/admin");
      } else {
        router.push("/profile");
      }
    } catch (err) {
      console.error("Google sign-in failed at stage:", stage, err);
      const code =
        err && typeof err === "object" && "code" in err
          ? String((err as { code?: string }).code ?? "")
          : "";
      const detail =
        err instanceof Error ? err.message : String(err);
      setErrorMsg(
        code
          ? `${stage} bosqichida xato (${code}). ${detail}`
          : `${stage} bosqichida xato. ${detail}`,
      );
      setIsSubmitting(false);
    }
  };

  return (
    <main className="auth-shell">
      <div className="site-background" aria-hidden="true" />

      <header
        className={`site-header auth-header ${isScrolled ? "is-scrolled" : ""}`}
      >
        <div className="auth-header-left">
          <Link
            className="brand level-brand"
            href="/"
            aria-label="LEVEL Academy boş sahifasi"
          >
            <img
              className="level-logo-image"
              src="/images/level-academy-logo.png"
              alt="LEVEL Academy"
            />
          </Link>
          <Link href="/" className="portal-back-link auth-animated-btn">
            <ArrowLeft size={16} className="btn-icon-back" /> Boş sahifaga qaytiş
          </Link>
        </div>

        <div className="auth-header-right">
          <button
            className="theme-toggle auth-animated-icon-btn"
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "light" ? "Tungi rejimga ötiş" : "Kunduzgi rejimga ötiş"
            }
          >
            {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
          </button>
          <Link href="/register" className="header-login auth-animated-btn">
            Röyxatdan ötiş <ArrowRight size={15} className="btn-icon-shift" />
          </Link>
        </div>
      </header>

      <div className="auth-stage">
        <div className="auth-grid">
          <AuthPromoShowcase mode="login" />

          <form className="auth-form-card" onSubmit={handleSubmit} noValidate>
            <div className="auth-form-head">
              <span className="section-kicker">01 / HISOBGA KIRIŞ</span>
              <h1>Xuş kelibsiz</h1>
              <p>
                Login va parolingiz bilan şaxsiy kabinetingizga kiring.
              </p>
            </div>

            <label className="enroll-field">
              <span>Login yoki email</span>
              <div className="auth-input-icon-wrap">
                <Mail size={16} className="auth-field-icon" aria-hidden="true" />
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    setErrorMsg("");
                    setIsNotFound(false);
                  }}
                  placeholder="Login yoki email@gmail.com"
                  autoComplete="username"
                  required
                />
              </div>
            </label>

            <label className="enroll-field">
              <span>Parol</span>
              <div className="auth-password-wrap auth-input-icon-wrap">
                <Lock size={16} className="auth-field-icon" aria-hidden="true" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrorMsg("");
                  }}
                  placeholder="Parolingizni kiriting"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="auth-eye-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Parolni yaşiriş" : "Parolni körsatiş"}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </label>

            {errorMsg && (
              <div className="auth-error-box" role="alert">
                <p>{errorMsg}</p>
                {isNotFound && (
                  <Link
                    href={
                      identifier.trim()
                        ? identifier.includes("@")
                          ? `/register?email=${encodeURIComponent(identifier.trim())}`
                          : `/register?contact=${encodeURIComponent(identifier.trim())}`
                        : "/register"
                    }
                    className="auth-error-link"
                  >
                    Röyxatdan ötiş sahifasiga ötiş <ArrowRight size={14} />
                  </Link>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="button-primary auth-submit-btn auth-animated-btn"
            >
              <LogIn size={17} className="btn-icon-pop" />
              Hisobga kirish
              <ArrowRight size={17} className="btn-icon-shift" />
            </button>

            <div className="auth-divider-or">
              <span>yoki</span>
            </div>

            <button
              type="button"
              disabled={isSubmitting}
              className="google-auth-btn auth-animated-btn"
              onClick={handleGoogleSignIn}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              Google bilan davom etiş
            </button>

            <div className="auth-switch-foot">
              <span>Hali hisobingiz yöqmi?</span>
              <Link
                href={
                  identifier.trim()
                    ? identifier.includes("@")
                      ? `/register?email=${encodeURIComponent(identifier.trim())}`
                      : `/register?contact=${encodeURIComponent(identifier.trim())}`
                    : "/register"
                }
                className="auth-inline-arrow-link"
              >
                Röyxatdan ötiş <ArrowRight size={14} />
              </Link>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginContent />
    </Suspense>
  );
}
