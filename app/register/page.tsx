"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Gift,
  Lock,
  Mail,
  Moon,
  Phone,
  ShieldCheck,
  Sun,
  User,
} from "lucide-react";
import AuthPromoShowcase from "@/app/components/AuthPromoShowcase";
import {
  HeaderProfileControl,
  useStickyHeaderScrolled,
} from "@/app/components/HeaderProfileMenu";
import {
  CourseId,
  isValidEmail,
  normalizeReferralCode,
  savePortalUser,
} from "@/lib/academy-data";
import {
  createPortalEmailAccount,
  sendPortalEmailVerification,
  signInWithGooglePopup,
  signOutFirebase,
} from "@/lib/firebase-client";
import {
  syncPublicCatalogFromFirestore,
  upsertFirebaseUserProfile,
} from "@/lib/firebase-sync";
import { useAcademyCourses } from "@/lib/use-courses";
import { loadPendingReferralCode } from "@/lib/viral-sharing";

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

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCourseParam = searchParams.get("course") as CourseId | null;
  const prefillContact = searchParams.get("contact") ?? "";
  const prefillEmail = searchParams.get("email") ?? "";
  const prefillRef = normalizeReferralCode(searchParams.get("ref") ?? "");

  const courses = useAcademyCourses();
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState(prefillEmail);
  const [contact, setContact] = useState(prefillContact);
  const [courseId, setCourseId] = useState<CourseId>(
    initialCourseParam || "computer",
  );
  const [password, setPassword] = useState("");
  const [referralCode, setReferralCode] = useState(prefillRef);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isDuplicate, setIsDuplicate] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [success, setSuccess] = useState(false);
  const isScrolled = useStickyHeaderScrolled();

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("level-academy-theme");
    if (savedTheme === "dark" || savedTheme === "light") {
      setTheme(savedTheme);
    }
    if (!prefillRef) {
      const pending = loadPendingReferralCode();
      if (pending) setReferralCode(pending);
    }
  }, [prefillRef]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    window.localStorage.setItem("level-academy-theme", theme);
  }, [theme]);

  const toggleTheme = () =>
    setTheme((current) => (current === "light" ? "dark" : "light"));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsDuplicate(false);
    setErrorMsg("");

    if (step === 1) {
      if (fullName.trim().length < 2) {
        setErrorMsg("Iltimos, ism va familiyangizni töliq kiriting.");
        return;
      }
      if (!isValidEmail(email)) {
        setErrorMsg("Iltimos, töğri email manzilini kiriting.");
        return;
      }
      if (contact.trim().length < 4) {
        setErrorMsg("Iltimos, telefon raqamingiz yoki Telegram username kiriting.");
        return;
      }
      setStep(2);
      return;
    }

    if (password.length < 8) {
      setErrorMsg("Parol kamida 8 ta belgidan iborat bölişi kerak.");
      return;
    }

    setIsSubmitting(true);
    try {
      const firebaseUser = await createPortalEmailAccount(email, password);
      await sendPortalEmailVerification(firebaseUser);
      window.localStorage.setItem(
        "level-academy-pending-profile",
        JSON.stringify({
          email: email.trim().toLowerCase(),
          name: fullName.trim(),
          contact: contact.trim(),
          courseId,
          referredByCode: referralCode.trim() || "",
        }),
      );
      await signOutFirebase();
      setSuccess(true);
    } catch (err) {
      const code =
        err && typeof err === "object" && "code" in err
          ? String((err as { code?: string }).code)
          : "";
      if (code.includes("email-already-in-use")) {
        setIsDuplicate(true);
        setErrorMsg("Bu email allaqaçon röyxatdan ötgan. Hisobga kiring.");
      } else if (code.includes("weak-password")) {
        setErrorMsg("Parol kuçsiz. Kamida 8 ta belgidan foydalaning.");
      } else if (code.includes("operation-not-allowed")) {
        setErrorMsg("Email orqali röyxatdan ötiş Firebase sozlamalarida yoqilmagan.");
      } else {
        setErrorMsg(
          "Röyxatdan ötişda xatolik yuz berdi. Ma’lumotlarni tekşirib qayta urinib köring.",
        );
      }
      setIsSubmitting(false);
    }
  };

  const handleGoogleRegister = async () => {
    setErrorMsg("");
    setIsDuplicate(false);
    setIsGoogleLoading(true);
    try {
      const fbUser = await signInWithGooglePopup();
      const profile = await upsertFirebaseUserProfile(fbUser, {
        name: fullName.trim() || undefined,
        contact: contact.trim() || undefined,
        courseId,
        referredByCode: referralCode.trim() || undefined,
      });
      savePortalUser(profile);
      await syncPublicCatalogFromFirestore();
      setSuccess(true);
      window.setTimeout(() => router.push("/profile"), 1200);
    } catch (err) {
      console.error("Google registration failed:", err);
      setErrorMsg(googleAuthMessage(err));
      setIsGoogleLoading(false);
    }
  };

  return (
    <main className="auth-shell">
      <div className="site-background" aria-hidden="true" />

      <header className={`site-header auth-header ${isScrolled ? "is-scrolled" : ""}`}>
        <div className="auth-header-left">
          <Link className="brand level-brand" href="/" aria-label="LEVEL Academy boş sahifasi">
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
          <HeaderProfileControl theme={theme} onToggleTheme={toggleTheme} />
        </div>
      </header>

      <div className="auth-stage">
        <div className="auth-grid">
          <AuthPromoShowcase mode="register" />

          <form
            className="auth-form-card auth-register-card"
            onSubmit={handleSubmit}
            noValidate
          >
            <div className="auth-stepper" aria-label="Röyxatdan ötiş bosqiçlari">
              <div
                className={
                  step === 1 ? "auth-step is-active" : "auth-step is-complete"
                }
              >
                <span>{step === 1 ? "01" : "✓"}</span>
                <div>
                  <strong>Ma’lumotlar</strong>
                  <small>Şaxsiy ma’lumotlar</small>
                </div>
              </div>
              <div className="auth-step-line">
                <i style={{ width: step === 2 ? "100%" : "0%" }} />
              </div>
              <div className={step === 2 ? "auth-step is-active" : "auth-step"}>
                <span>02</span>
                <div>
                  <strong>Hisob xavfsizligi</strong>
                  <small>Parol va yakunlaş</small>
                </div>
              </div>
            </div>

            {success ? (
              <div className="auth-success-panel">
                <span className="auth-success-mark">
                  <ShieldCheck size={30} />
                </span>
                <span className="section-kicker">ACCOUNT CREATED</span>
                <h1>Emailingizni tasdiqlang</h1>
                <p>
                  <strong>{email}</strong> manziliga tasdiqlaş havolasi yuborildi.
                  Emailni tasdiqlaganingizdan söng hisobingizga kiring.
                </p>
                <Link
                  href={`/login?contact=${encodeURIComponent(email)}`}
                  className="button-primary auth-submit-btn"
                >
                  Kiriş sahifasiga ötiş <ArrowRight size={16} />
                </Link>
              </div>
            ) : (
              <>
                <div className="auth-form-head">
                  <span className="section-kicker">
                    {step === 1 ? "01 / SIZ HAQINGIZDA" : "02 / HISOBNI HIMOYALAŞ"}
                  </span>
                  <h1>
                    {step === 1 ? "Özingiz haqingizda" : "Hisobingizni yarating"}
                  </h1>
                  <p>
                    {step === 1
                      ? "Kelajakdagi bilim yölingizni boşlaş uçun asosiy ma’lumotlarni kiriting."
                      : "Hisobingizni himoyalaş uçun kuçli parol tanlang va röyxatdan ötişni yakunlang."}
                  </p>
                </div>

                {step === 1 && (
                  <>
                    <label className="enroll-field">
              <span>Ism va familiyangiz</span>
              <div className="auth-input-icon-wrap">
                <User size={16} className="auth-field-icon" aria-hidden="true" />
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    setErrorMsg("");
                  }}
                  placeholder="Masalan: Azizbek Karimov"
                  autoComplete="name"
                  required
                />
              </div>
            </label>

            <div className="auth-fields-two">
              <label className="enroll-field">
                <span>Email manzilingiz</span>
                <div className="auth-input-icon-wrap">
                  <Mail size={16} className="auth-field-icon" aria-hidden="true" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setErrorMsg("");
                      setIsDuplicate(false);
                    }}
                    placeholder="ism@gmail.com"
                    autoComplete="email"
                    required
                  />
                </div>
              </label>

              <label className="enroll-field">
                <span>Telefon raqam yoki Telegram</span>
                <div className="auth-input-icon-wrap">
                  <Phone size={16} className="auth-field-icon" aria-hidden="true" />
                  <input
                    type="text"
                    value={contact}
                    onChange={(e) => {
                      setContact(e.target.value);
                      setErrorMsg("");
                      setIsDuplicate(false);
                    }}
                    placeholder="+998 90 123 45 67"
                    autoComplete="tel"
                    required
                  />
                </div>
              </label>
            </div>

            <label className="enroll-field">
              <span>Yönalişni tanlang</span>
              <select
                value={courseId}
                onChange={(e) => setCourseId(e.target.value as CourseId)}
              >
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.number}. {course.title}
                    {course.comingSoon ? " (Tez kunda)" : ""}
                  </option>
                ))}
              </select>
            </label>

              <label className="enroll-field">
                <span>Referal kodi (ixtiyoriy — 10% çegirma)</span>
                <div className="auth-input-icon-wrap">
                  <Gift size={16} className="auth-field-icon" aria-hidden="true" />
                  <input
                    type="text"
                    value={referralCode}
                    onChange={(e) => {
                      setReferralCode(e.target.value.toUpperCase());
                    }}
                    placeholder="Masalan: LVL-AZIZ-1024"
                    maxLength={24}
                  />
                </div>
              </label>
            </>
            )}

            {step === 2 && (
              <>
                <div className="auth-review-card">
                  <span>RÖYXATDAN ÖTIŞ MA’LUMOTLARI</span>
                  <strong>{fullName}</strong>
                  <small>
                    {email} · {contact}
                  </small>
                  <small>
                    Kurs: {courses.find((item) => item.id === courseId)?.title ?? courseId}
                  </small>
                  <button type="button" onClick={() => setStep(1)}>
                    Ma’lumotlarni tahrirlaş
                  </button>
                </div>
                <label className="enroll-field">
                  <span>Parol yarating</span>
                  <div className="auth-password-wrap auth-input-icon-wrap">
                    <Lock size={16} className="auth-field-icon" aria-hidden="true" />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setErrorMsg("");
                      }}
                      placeholder="Kamida 8 ta belgi"
                      autoComplete="new-password"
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
              </>
            )}

            {errorMsg && (
              <div className="auth-error-box" role="alert">
                <p>{errorMsg}</p>
                {isDuplicate && (
                  <Link
                    href={
                      email.trim() || contact.trim()
                        ? `/login?contact=${encodeURIComponent(
                            email.trim() || contact.trim(),
                          )}`
                        : "/login"
                    }
                    className="auth-error-link"
                  >
                    Kiriş sahifasiga ötiş <ArrowRight size={14} />
                  </Link>
                )}
              </div>
            )}

            <div className="auth-register-actions">
              {step === 2 && (
                <button
                  type="button"
                  className="auth-back-step"
                  onClick={() => {
                    setStep(1);
                    setErrorMsg("");
                  }}
                >
                  <ArrowLeft size={16} /> Ortga
                </button>
              )}
              <button
                type="submit"
                disabled={isSubmitting}
                className="button-primary auth-submit-btn auth-animated-btn"
              >
                {isSubmitting
                  ? "Hisob yaratilmoqda..."
                  : step === 1
                    ? "Davom etiş"
                    : "Hisobni yaratiş"}
                <ArrowRight size={17} className="btn-icon-shift" />
              </button>
            </div>

            {step === 1 && (
              <>
                <div className="auth-divider-or">
                  <span>yoki</span>
                </div>

                <button
                  type="button"
                  disabled={isGoogleLoading}
                  className="google-auth-btn auth-animated-btn"
                  onClick={handleGoogleRegister}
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
                  {isGoogleLoading ? "Ulanmoqda..." : "Google bilan davom etiş"}
                </button>
              </>
            )}

            <div className="auth-switch-foot">
              <span>Allaqaçon hisobingiz bormi?</span>
              <Link
                href={
                  email.trim() || contact.trim()
                    ? `/login?contact=${encodeURIComponent(
                        email.trim() || contact.trim(),
                      )}`
                    : "/login"
                }
                className="auth-inline-arrow-link"
              >
                Hisobga kiriş <ArrowRight size={14} />
              </Link>
            </div>

            <div className="auth-admin-notice">
              <ShieldCheck size={15} />
              <span>
                Ustoz / Admin paneliga faqat login va parol bilan{" "}
                <Link href="/login?role=instructor">Kiriş sahifasidan</Link> kiriladi.
              </span>
            </div>
              </>
            )}
          </form>
        </div>
      </div>
    </main>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={null}>
      <RegisterContent />
    </Suspense>
  );
}
