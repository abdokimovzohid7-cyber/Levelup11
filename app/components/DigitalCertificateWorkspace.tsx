"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import QRCode from "qrcode";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileDown,
  GraduationCap,
  Layers,
  Lock,
  Menu,
  Moon,
  Printer,
  QrCode,
  RotateCcw,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import {
  GlobalSearchControl,
  HeaderProfileControl,
  NotificationBellControl,
  usePortalAuthState,
  useStickyHeaderScrolled,
} from "@/app/components/HeaderProfileMenu";
import {
  CourseCertificate,
  QuizAttempt,
  computeCourseProgress,
  loadQuizAttempts,
} from "@/lib/academy-data";
import {
  buildCertificateVerifyPath,
  buildCertificateVerifyUrl,
  downloadCertificatePdf,
  downloadCertificatePng,
  formatCertificateDate,
  shareOrCopyCertificateLink,
} from "@/lib/certificate-export";
import { auth } from "@/lib/firebase-client";
import {
  ensureCertificateVerificationSynced,
  issueCertificateWithSync,
  loadUserCertificatesFromFirestore,
  verifyCertificateByCode,
} from "@/lib/firebase-sync";
import {
  useAcademyCourses,
  useCertificates,
  useLessonProgressMap,
  usePortalLessons,
} from "@/lib/use-courses";

export type CertificateWorkspaceTab = "showcase" | "verify";

interface DigitalCertificateWorkspaceProps {
  initialTab?: CertificateWorkspaceTab;
  activeNav?: "certificates" | "verify";
}

function buildShowcaseSamples(
  courses: ReturnType<typeof useAcademyCourses>,
  studentName?: string,
): CourseCertificate[] {
  const displayStudent =
    studentName && studentName.trim().length >= 2
      ? studentName.trim()
      : "Azizbek Karimov";

  const activeCourses = courses.filter((c) => !c.comingSoon).slice(0, 3);
  const pool = activeCourses.length > 0 ? activeCourses : courses.slice(0, 3);

  return pool.map((course, idx) => ({
    id: `sample-${course.id}`,
    ownerUid: "sample-preview",
    studentName: displayStudent,
    courseId: course.id,
    courseTitle: course.title,
    averageScore: idx === 0 ? 96 : idx === 1 ? 92 : 98,
    completedLessons: idx === 0 ? 18 : idx === 1 ? 14 : 16,
    totalLessons: idx === 0 ? 18 : idx === 1 ? 14 : 16,
    certificateCode: `LVL-2026-SMPL0${idx + 1}`,
    issuedAt: "2026-05-15T10:00:00.000Z",
  }));
}

export default function DigitalCertificateWorkspace({
  initialTab = "showcase",
  activeNav = "certificates",
}: DigitalCertificateWorkspaceProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCode = searchParams.get("code") ?? "";

  const { user } = usePortalAuthState();
  const isScrolled = useStickyHeaderScrolled();
  const courses = useAcademyCourses();
  const lessons = usePortalLessons();
  const progressMap = useLessonProgressMap();
  const allCertificates = useCertificates();

  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<CertificateWorkspaceTab>(
    initialCode.trim().length >= 4 ? "verify" : initialTab,
  );

  // Sync theme from storage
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

  // Sync user certificates from Firestore only when Firebase Auth is signed in
  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    auth
      .authStateReady()
      .then(() => {
        if (!active || !auth.currentUser) return;
        if (auth.currentUser.uid !== user.id) return;
        return loadUserCertificatesFromFirestore(auth.currentUser.uid);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user?.id]);

  // Quiz attempts snapshot for eligibility tracker (loaded after mount for hydration safety)
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  useEffect(() => {
    setAttempts(loadQuizAttempts());
  }, []);

  const myCertificates = useMemo(() => {
    if (!user) return [];
    return allCertificates.filter(
      (cert) => !cert.ownerUid || cert.ownerUid === user.id,
    );
  }, [allCertificates, user]);

  const showcaseSamples = useMemo(
    () => buildShowcaseSamples(courses, user?.name),
    [courses, user?.name],
  );

  // Selected certificate in the 3D Hero Stage
  const [selectedCertId, setSelectedCertId] = useState<string>("");

  const stageCertificate = useMemo(() => {
    if (myCertificates.length > 0) {
      return (
        myCertificates.find((c) => c.id === selectedCertId) ?? myCertificates[0]
      );
    }
    return (
      showcaseSamples.find((c) => c.id === selectedCertId) ??
      showcaseSamples[0] ??
      null
    );
  }, [myCertificates, selectedCertId, showcaseSamples]);

  const isStageSample =
    !stageCertificate || stageCertificate.ownerUid === "sample-preview";

  // Interactive 3D mouse-tilt state on the Certificate Stage
  const stageCardRef = useRef<HTMLDivElement | null>(null);
  const [stageTilt, setStageTilt] = useState({
    rx: 0,
    ry: 0,
    gx: 50,
    gy: 35,
    hovering: false,
  });

  const handleStageMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = stageCardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const ry = (px - 0.5) * 11;
    const rx = (0.5 - py) * 9;
    setStageTilt({
      rx,
      ry,
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
      hovering: true,
    });
  };

  const resetStageTilt = () => {
    setStageTilt({ rx: 0, ry: 0, gx: 50, gy: 35, hovering: false });
  };

  // QR code preview for the Hero Stage certificate
  const [stageQrUrl, setStageQrUrl] = useState("");
  useEffect(() => {
    if (!stageCertificate) {
      setStageQrUrl("");
      return;
    }
    let active = true;
    const url = buildCertificateVerifyUrl(stageCertificate.certificateCode);
    QRCode.toDataURL(url, {
      width: 240,
      margin: 1,
      color: { dark: "#0A192F", light: "#FFFFFF" },
    })
      .then((res) => {
        if (active) setStageQrUrl(res);
      })
      .catch(() => {
        if (active) setStageQrUrl("");
      });
    return () => {
      active = false;
    };
  }, [stageCertificate]);

  // Verification registry lookup state
  const [codeInput, setCodeInput] = useState(initialCode);
  const [checking, setChecking] = useState(false);
  const [checkedCode, setCheckedCode] = useState("");
  const [verifyResult, setVerifyResult] = useState<{
    status: "idle" | "verified" | "not_found";
    source: "cloud" | "local" | null;
    certificate: CourseCertificate | null;
  }>({
    status: "idle",
    source: null,
    certificate: null,
  });
  const [verifyQrUrl, setVerifyQrUrl] = useState("");

  const [exportState, setExportState] = useState<"idle" | "png" | "pdf">("idle");
  const [copyFeedback, setCopyFeedback] = useState<string>("");
  const [issuingCourseId, setIssuingCourseId] = useState<string>("");
  const [issueFeedback, setIssueFeedback] = useState<string>("");

  const runVerification = useCallback(async (rawCode: string) => {
    const clean = rawCode
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, "")
      .slice(0, 40);
    setCheckedCode(clean);
    if (clean.length < 4) {
      setVerifyResult({
        status: "not_found",
        source: null,
        certificate: null,
      });
      setVerifyQrUrl("");
      return;
    }
    setChecking(true);
    try {
      const [res] = await Promise.all([
        verifyCertificateByCode(clean),
        new Promise((resolve) => setTimeout(resolve, 420)),
      ]);
      setVerifyResult({
        status: res.status,
        source: res.source,
        certificate: res.certificate,
      });
      if (res.status === "verified" && res.certificate) {
        const url = buildCertificateVerifyUrl(res.certificate.certificateCode);
        const qr = await QRCode.toDataURL(url, {
          width: 240,
          margin: 1,
          color: { dark: "#0A192F", light: "#FFFFFF" },
        }).catch(() => "");
        setVerifyQrUrl(qr);
        setSelectedCertId(res.certificate.id);
      } else {
        setVerifyQrUrl("");
      }
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    if (initialCode.trim().length >= 4) {
      const normalized = initialCode.trim().toUpperCase();
      setActiveTab("verify");
      setCodeInput(normalized);
      runVerification(normalized);
    }
  }, [initialCode, runVerification]);

  const handleVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = codeInput
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, "");
    if (!clean) return;
    setActiveTab("verify");
    if (activeNav === "verify") {
      router.replace(`/verify?code=${encodeURIComponent(clean)}`);
    } else {
      router.replace(`/certificates?code=${encodeURIComponent(clean)}`, {
        scroll: false,
      });
    }
    runVerification(clean);
  };

  const handleDownloadPdf = async (cert: CourseCertificate, qr?: string) => {
    setExportState("pdf");
    try {
      await ensureCertificateVerificationSynced(cert).catch(() => {});
      await downloadCertificatePdf(cert, qr);
    } finally {
      setExportState("idle");
    }
  };

  const handleDownloadPng = async (cert: CourseCertificate, qr?: string) => {
    setExportState("png");
    try {
      await ensureCertificateVerificationSynced(cert).catch(() => {});
      await downloadCertificatePng(cert, qr);
    } finally {
      setExportState("idle");
    }
  };

  const handleShare = async (cert: CourseCertificate) => {
    const outcome = await shareOrCopyCertificateLink(cert);
    if (outcome !== "failed") {
      setCopyFeedback(
        outcome === "shared" ? "Ulaşildi!" : "Tekşiruv havolasi nusxalandi!",
      );
      window.setTimeout(() => setCopyFeedback(""), 2400);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopyFeedback(`${code} nusxalandi`);
      window.setTimeout(() => setCopyFeedback(""), 2200);
    } catch {
      // Ignore clipboard permission failure
    }
  };

  const handleIssueCourseCert = async (
    courseId: string,
    courseTitle: string,
    completedLessons: number,
    totalLessons: number,
    averageScore: number,
  ) => {
    if (!user) return;
    setIssuingCourseId(courseId);
    try {
      const issued = await issueCertificateWithSync({
        studentName: user.name,
        courseId,
        courseTitle,
        averageScore: Math.max(70, averageScore),
        completedLessons,
        totalLessons,
      });
      setSelectedCertId(issued.id);
      setIssueFeedback(
        `“${courseTitle}” kursi uçun sertifikat muvaffaqiyatli rasmiylaştirildi!`,
      );
      window.setTimeout(() => setIssueFeedback(""), 4500);
    } finally {
      setIssuingCourseId("");
    }
  };

  // Readiness progress across courses
  const readinessRows = useMemo(() => {
    const active = courses.filter((c) => !c.comingSoon);
    return active.map((course) => {
      const summary = computeCourseProgress(
        course.id,
        lessons,
        progressMap,
        attempts,
      );
      const earned = myCertificates.find((c) => c.courseId === course.id) ?? null;
      return { course, summary, earned };
    });
  }, [courses, lessons, progressMap, attempts, myCertificates]);

  const isStaff = user?.role === "instructor";

  return (
    <main className="cert-page-shell">
      <div className="site-background" aria-hidden="true" />

      <div className="announcement">
        <Sparkles size={14} /> Rasmiy QR-kodli raqamli sertifikatlar va onlayn haqiqiylik reestri{" "}
        <ArrowRight size={14} />
      </div>

      <header className={`site-header ${isScrolled ? "is-scrolled" : ""}`}>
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

        <nav className="desktop-nav" aria-label="Asosiy navigatsiya">
          <Link href="/">Boş sahifa</Link>
          <Link href="/#courses">Kurslar</Link>
          <Link href="/teachers">Ustozlar</Link>
          <Link href="/leaderboard">Reyting</Link>
          <Link href="/xp">XP va Level</Link>
          <Link href="/quiz">Interactive Quiz</Link>
          <Link
            href="/certificates"
            className={activeNav === "certificates" ? "is-active-nav" : ""}
          >
            Sertifikatlar
          </Link>
        </nav>

        <div className="header-actions">
          <GlobalSearchControl />

          <button
            className="theme-toggle auth-animated-icon-btn"
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "light" ? "Tungi rejimga ötiş" : "Kunduzgi rejimga ötiş"
            }
            title={theme === "light" ? "Tungi rejim" : "Kunduzgi rejim"}
          >
            {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
          </button>

          <NotificationBellControl />
          <HeaderProfileControl theme={theme} onToggleTheme={toggleTheme} />

          <button
            className="mobile-menu"
            type="button"
            aria-label={mobileOpen ? "Menyuni yopiş" : "Menyuni oçiş"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((open) => !open)}
          >
            {mobileOpen ? <X /> : <Menu />}
          </button>
        </div>

        <nav
          className={`mobile-nav ${mobileOpen ? "is-open" : ""}`}
          aria-hidden={!mobileOpen}
          aria-label="Mobil navigatsiya"
        >
          <Link href="/" onClick={() => setMobileOpen(false)}>
            Boş sahifa
          </Link>
          <Link href="/#courses" onClick={() => setMobileOpen(false)}>
            Kurslar
          </Link>
          <Link href="/teachers" onClick={() => setMobileOpen(false)}>
            Ustozlar
          </Link>
          <Link href="/leaderboard" onClick={() => setMobileOpen(false)}>
            Reyting
          </Link>
          <Link href="/xp" onClick={() => setMobileOpen(false)}>
            XP va Level
          </Link>
          <Link href="/quiz" onClick={() => setMobileOpen(false)}>
            Interactive Quiz
          </Link>
          <Link
            href="/certificates"
            className={activeNav === "certificates" ? "is-active-nav" : ""}
            onClick={() => setMobileOpen(false)}
          >
            Sertifikatlar
          </Link>
          <Link
            href="/verify"
            className={activeNav === "verify" ? "is-active-nav" : ""}
            onClick={() => setMobileOpen(false)}
          >
            Sertifikat tekşiriş
          </Link>
          <button
            className="mobile-theme-toggle"
            type="button"
            onClick={toggleTheme}
          >
            {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
            {theme === "light" ? "Tungi rejim" : "Kunduzgi rejim"}
          </button>
          {user ? (
            <>
              <Link
                className="mobile-nav-login"
                href="/profile"
                onClick={() => setMobileOpen(false)}
              >
                Mening kabinetim
              </Link>
              {isStaff && (
                <Link
                  className="mobile-nav-cta"
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                >
                  Admin paneli <ArrowRight size={15} />
                </Link>
              )}
            </>
          ) : (
            <>
              <Link
                className="mobile-nav-login"
                href="/login"
                onClick={() => setMobileOpen(false)}
              >
                Kiriş
              </Link>
              <Link
                className="mobile-nav-cta"
                href="/register"
                onClick={() => setMobileOpen(false)}
              >
                Röyxatdan ötiş <ArrowRight size={15} />
              </Link>
            </>
          )}
        </nav>
      </header>

      <div className="section-wrap cert-workspace">
        {/* HERO SECTION + INTERACTIVE 3D FOIL STAGE */}
        <section className="cert-hero-head">
          <div className="cert-hero-copy">
            <div className="cert-breadcrumb-row">
              <Link href="/" className="xp-back-link">
                <ArrowLeft size={14} /> Boş sahifaga qaytiş
              </Link>
            </div>

            <div className="section-kicker">
              <Award size={14} /> DIGITAL CERTIFICATE · RASMIY HUJJAT
            </div>

            <h1>
              QR-kodli rasmiy <span>raqamli sertifikat</span> tizimi
            </h1>

            <p>
              Kurs barça videodarslari va 20 talik testlarni yakunlagan har bir
              öquvçi uçun noyob kodli, PDF/PNG formatda yuklab olinadigan va
              istalgan vaqtda tekşiriladigan sertifikat taqdim etiladi.
            </p>

            <div className="cert-hero-controls">
              <div className="cert-mode-switch" role="tablist" aria-label="Sertifikat bölimlari">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "showcase"}
                  className={activeTab === "showcase" ? "is-active" : ""}
                  onClick={() => setActiveTab("showcase")}
                >
                  <GraduationCap size={15} /> Sertifikatlar va Imkoniyatlar
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "verify"}
                  className={activeTab === "verify" ? "is-active" : ""}
                  onClick={() => setActiveTab("verify")}
                >
                  <QrCode size={15} /> Haqiqiylikni tekşiriş
                </button>
              </div>

              <div className="cert-hero-meta">
                <span>
                  Olingan sertifikatlar:{" "}
                  <strong className="tabular-nums">{myCertificates.length} ta</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>Format: PDF va HD PNG</span>
                <span aria-hidden="true">·</span>
                <span>QR elektron reestr</span>
              </div>
            </div>

            {copyFeedback && (
              <div className="cert-toast-inline" role="status">
                <CheckCircle2 size={15} /> {copyFeedback}
              </div>
            )}

            {issueFeedback && (
              <div className="cert-toast-inline" role="status">
                <Award size={15} /> {issueFeedback}
              </div>
            )}
          </div>

          {/* 3D INTERACTIVE FOIL CERTIFICATE STAGE */}
          {stageCertificate && (
            <div className="cert-stage-wrap">
              <div
                ref={stageCardRef}
                className={`cert-stage-card ${stageTilt.hovering ? "is-tilting" : ""}`}
                onPointerMove={handleStageMove}
                onPointerLeave={resetStageTilt}
                style={
                  {
                    "--tilt-x": `${stageTilt.rx}deg`,
                    "--tilt-y": `${stageTilt.ry}deg`,
                    "--glare-x": `${stageTilt.gx}%`,
                    "--glare-y": `${stageTilt.gy}%`,
                  } as React.CSSProperties
                }
              >
                <div className="cert-stage-glare" aria-hidden="true" />
                <div className="cert-stage-foil-sweep" aria-hidden="true" />

                <div className="cert-stage-frame">
                  <div className="cert-stage-top">
                    <span className="cert-stage-issuer">LEVEL ACADEMY</span>
                    <span className="cert-stage-kind">
                      {isStageSample ? "Namuna körinişi" : "Tasdiqlangan hujjat"}
                    </span>
                  </div>

                  <div className="cert-stage-title-block">
                    <small>RASMIY TA’LIM SERTIFIKATI</small>
                    <h2>SERTIFIKAT</h2>
                    <div className="cert-stage-divider" aria-hidden="true" />
                  </div>

                  <p className="cert-stage-recipient-label">
                    Uşbu sertifikat muvaffaqiyatli bitiruvçi öquvçiga berildi:
                  </p>

                  <div className="cert-stage-student">
                    {stageCertificate.studentName}
                  </div>

                  <p className="cert-stage-course">
                    <strong>“{stageCertificate.courseTitle}”</strong> kursi dasturini
                    töliq özlaştirdi
                  </p>

                  <div className="cert-stage-metrics tabular-nums">
                    <span>
                      Darslar: {stageCertificate.completedLessons}/
                      {stageCertificate.totalLessons}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Örtaça natija: {stageCertificate.averageScore}%</span>
                  </div>

                  <div className="cert-stage-bottom">
                    <div className="cert-stage-code-block">
                      <small>Kod va sana</small>
                      <strong className="tabular-nums">
                        {stageCertificate.certificateCode}
                      </strong>
                      <span>{formatCertificateDate(stageCertificate.issuedAt)}</span>
                    </div>

                    <div className="cert-stage-seal" aria-hidden="true">
                      <div className="cert-seal-ring" />
                      <div className="cert-seal-core">
                        <strong>LEVEL</strong>
                        <span>VERIFIED</span>
                      </div>
                    </div>

                    {stageQrUrl ? (
                      <div className="cert-stage-qr">
                        <img
                          src={stageQrUrl}
                          alt={`QR kod ${stageCertificate.certificateCode}`}
                        />
                      </div>
                    ) : (
                      <div className="cert-stage-qr cert-stage-qr-placeholder">
                        <QrCode size={36} />
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Preset switcher when viewing sample preview, OR real switcher if user owns multiple */}
              <div className="cert-stage-toolbar">
                <div className="cert-stage-presets">
                  {(myCertificates.length > 0 ? myCertificates : showcaseSamples).map(
                    (item) => {
                      const active = stageCertificate.id === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          className={`cert-preset-btn ${active ? "is-active" : ""}`}
                          onClick={() => setSelectedCertId(item.id)}
                        >
                          {item.courseTitle}
                        </button>
                      );
                    },
                  )}
                </div>

                {!isStageSample && (
                  <div className="cert-stage-quick-actions">
                    <button
                      type="button"
                      className="button-primary auth-animated-btn"
                      disabled={exportState !== "idle"}
                      onClick={() => handleDownloadPdf(stageCertificate, stageQrUrl)}
                    >
                      <FileDown size={15} />{" "}
                      {exportState === "pdf" ? "Tayyorlanmoqda..." : "PDF yuklaş"}
                    </button>
                    <button
                      type="button"
                      className="xp-secondary-cta"
                      disabled={exportState !== "idle"}
                      onClick={() => handleDownloadPng(stageCertificate, stageQrUrl)}
                    >
                      <Download size={15} />{" "}
                      {exportState === "png" ? "Tayyorlanmoqda..." : "PNG yuklaş"}
                    </button>
                    <button
                      type="button"
                      className="xp-secondary-cta"
                      onClick={() => handleShare(stageCertificate)}
                    >
                      <Share2 size={15} /> Ulaşiş
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>

        {/* MODE 1: VERIFICATION REGISTRY */}
        {activeTab === "verify" && (
          <section className="cert-verify-section" aria-label="Sertifikat haqiqiyligini tekşiriş">
            <div className="cert-verify-panel">
              <div className="cert-panel-head">
                <div>
                  <span className="xp-card-kicker">ELEKTRON REESTR TEKŞIRUVI</span>
                  <h2>Sertifikat kodini tekşiring</h2>
                  <p>
                    Sertifikatdagi noyob kodni (masalan: <code>LVL-2026-XXXXXX</code>)
                    kiriting yoki QR kod orqali sahifani oçing — tizim rasmiy bazadan
                    haqiqiylikni tasdiqlaydi.
                  </p>
                </div>
              </div>

              <form className="verify-search-form" onSubmit={handleVerifySubmit}>
                <div className="verify-input-wrap">
                  <Search size={18} className="verify-input-icon" />
                  <input
                    type="text"
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                    placeholder="Sertifikat kodini kiriting (masalan: LVL-2026-...)"
                    maxLength={40}
                    aria-label="Sertifikat kodi"
                  />
                </div>
                <button
                  type="submit"
                  disabled={checking}
                  className="button-primary auth-animated-btn"
                >
                  {checking ? "Tekşirilmoqda..." : "Tekşiriş"}
                  <ArrowRight size={15} />
                </button>
              </form>

              {myCertificates.length > 0 && (
                <div className="cert-quick-codes">
                  <span>Mening sertifikat kodlarim:</span>
                  {myCertificates.map((cert) => (
                    <button
                      key={cert.id}
                      type="button"
                      className="cert-quick-code-btn"
                      onClick={() => {
                        setCodeInput(cert.certificateCode);
                        runVerification(cert.certificateCode);
                      }}
                    >
                      {cert.certificateCode}
                    </button>
                  ))}
                </div>
              )}

              {checking && (
                <div className="cert-scan-loader" role="status" aria-live="polite">
                  <div className="cert-scan-beam" aria-hidden="true" />
                  <QrCode size={28} />
                  <div>
                    <strong>Markaziy reestr tekşirilmoqda...</strong>
                    <span>Sertifikat raqami va imzo tasdiqlanmoqda</span>
                  </div>
                </div>
              )}

              {!checking && verifyResult.status === "verified" && verifyResult.certificate && (
                <article className="verify-result-card is-verified cert-animate-in">
                  <div className="verify-status-banner is-valid">
                    <ShieldCheck size={22} />
                    <div>
                      <strong>Tasdiqlangan · Sertifikat rasman haqiqiy</strong>
                      <small>
                        LEVEL Academy elektron reestridan tasdiqlandi
                        {verifyResult.source === "cloud" ? " (Markaziy bulut bazasi)" : ""}
                      </small>
                    </div>
                  </div>

                  <div className="verify-cert-details-grid">
                    <div className="verify-cert-info">
                      <div className="verify-cert-meta-line tabular-nums">
                        <Award size={15} />
                        <strong>{verifyResult.certificate.certificateCode}</strong>
                        <span aria-hidden="true">·</span>
                        <span>
                          Berilgan sana: {formatCertificateDate(verifyResult.certificate.issuedAt)}
                        </span>
                      </div>

                      <h2>{verifyResult.certificate.studentName}</h2>
                      <p className="verify-course-line">
                        <strong>“{verifyResult.certificate.courseTitle}”</strong> kursi
                        barça darslari va yakuniy testlarini muvaffaqiyatli tamomladi.
                      </p>

                      <div className="verify-metrics-row tabular-nums">
                        <div className="verify-metric-item">
                          <small>Tugallangan darslar</small>
                          <strong>
                            <CheckCircle2 size={15} />{" "}
                            {verifyResult.certificate.completedLessons}/
                            {verifyResult.certificate.totalLessons}
                          </strong>
                        </div>
                        <div className="verify-metric-item">
                          <small>Örtaça test natijasi</small>
                          <strong>{verifyResult.certificate.averageScore}%</strong>
                        </div>
                        <div className="verify-metric-item">
                          <small>Holati</small>
                          <strong>Haqiqiy hujjat</strong>
                        </div>
                      </div>

                      <div className="verify-actions-row">
                        <button
                          type="button"
                          disabled={exportState !== "idle"}
                          className="button-primary auth-animated-btn"
                          onClick={() =>
                            verifyResult.certificate &&
                            handleDownloadPdf(verifyResult.certificate, verifyQrUrl)
                          }
                        >
                          <FileDown size={15} />{" "}
                          {exportState === "pdf" ? "Tayyorlanmoqda..." : "PDF yuklab oliş"}
                        </button>
                        <button
                          type="button"
                          disabled={exportState !== "idle"}
                          className="xp-secondary-cta"
                          onClick={() =>
                            verifyResult.certificate &&
                            handleDownloadPng(verifyResult.certificate, verifyQrUrl)
                          }
                        >
                          <Download size={15} />{" "}
                          {exportState === "png" ? "Tayyorlanmoqda..." : "PNG yuklab oliş"}
                        </button>
                        <button
                          type="button"
                          className="xp-secondary-cta"
                          onClick={() =>
                            verifyResult.certificate && handleShare(verifyResult.certificate)
                          }
                        >
                          <Share2 size={15} /> Ulaşiş
                        </button>
                        <button
                          type="button"
                          className="xp-secondary-cta"
                          onClick={() =>
                            verifyResult.certificate &&
                            handleCopyCode(verifyResult.certificate.certificateCode)
                          }
                        >
                          <Copy size={15} /> Kodni nusxalaş
                        </button>
                        <Link
                          href={`/courses/${verifyResult.certificate.courseId}`}
                          className="xp-secondary-cta"
                        >
                          Kurs dasturini köriş <ArrowRight size={15} />
                        </Link>
                      </div>
                    </div>

                    {verifyQrUrl && (
                      <div className="verify-qr-aside">
                        <img
                          src={verifyQrUrl}
                          alt={`QR kod ${verifyResult.certificate.certificateCode}`}
                        />
                        <span>Elektron tasdiq QR</span>
                      </div>
                    )}
                  </div>
                </article>
              )}

              {!checking && verifyResult.status === "not_found" && (
                <article className="verify-result-card is-invalid cert-animate-in">
                  <div className="verify-status-banner is-invalid">
                    <AlertTriangle size={22} />
                    <div>
                      <strong>Topilmadi · Sertifikat reestrda mavjud emas</strong>
                      <small>
                        “{checkedCode || codeInput}” kodi böyiça rasmiy reestrda
                        ma’lumot topilmadi. Kodni töğri kiritganingizni tekşiring.
                      </small>
                    </div>
                  </div>
                </article>
              )}
            </div>
          </section>
        )}

        {/* MODE 2: MY CERTIFICATES + ELIGIBILITY TRACKER */}
        {activeTab === "showcase" && (
          <>
            <section className="cert-vault-section">
              <div className="cert-section-header">
                <div>
                  <span className="xp-card-kicker">SERTIFIKATLAR XAZINASI</span>
                  <h2>Mening raqamli sertifikatlarim</h2>
                </div>
                <button
                  type="button"
                  className="xp-secondary-cta"
                  onClick={() => setActiveTab("verify")}
                >
                  <QrCode size={15} /> Kod orqali tekşiriş
                </button>
              </div>

              {!user ? (
                <div className="cert-empty-banner">
                  <div className="cert-empty-copy">
                    <Lock size={20} />
                    <div>
                      <strong>Şaxsiy sertifikatlaringizni köriş uçun kiring</strong>
                      <p>
                        Tizimga kirsangiz, siz yakunlagan kurslar böyiça rasmiy PDF va
                        PNG sertifikatlar bu yerda avtomatik paydo böladi.
                      </p>
                    </div>
                  </div>
                  <div className="cert-empty-actions">
                    <Link href="/login" className="button-primary auth-animated-btn">
                      Akkauntga kiriş <ArrowRight size={15} />
                    </Link>
                    <Link href="/register" className="xp-secondary-cta">
                      Röyxatdan ötiş
                    </Link>
                  </div>
                </div>
              ) : myCertificates.length === 0 ? (
                <div className="cert-empty-banner">
                  <div className="cert-empty-copy">
                    <Award size={22} />
                    <div>
                      <strong>Hozirça sertifikat rasmiylaştirilmagan</strong>
                      <p>
                        Quyidagi kurslar jadvalidan biror kursni 100% yakunlang va
                        20 talik yakuniy testlarni topşiring — sertifikatingiz şu
                        zahoti yaratiladi.
                      </p>
                    </div>
                  </div>
                  <div className="cert-empty-actions">
                    <Link href="/#courses" className="button-primary auth-animated-btn">
                      Kurslarni boşlaş <ArrowRight size={15} />
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="cert-owned-grid">
                  {myCertificates.map((cert, index) => (
                    <article
                      key={cert.id}
                      className="cert-owned-card"
                      style={{ "--stagger-index": index } as React.CSSProperties}
                    >
                      <div className="cert-owned-top">
                        <span className="cert-owned-meta tabular-nums">
                          {cert.certificateCode} · {formatCertificateDate(cert.issuedAt)}
                        </span>
                        <span className="cert-owned-verified">
                          <ShieldCheck size={14} /> Tasdiqlangan
                        </span>
                      </div>

                      <h3>{cert.courseTitle}</h3>
                      <p className="cert-owned-student">
                        Öquvçi: <strong>{cert.studentName}</strong>
                      </p>

                      <div className="cert-owned-stats tabular-nums">
                        <span>
                          Darslar:{" "}
                          <strong>
                            {cert.completedLessons}/{cert.totalLessons}
                          </strong>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          Örtaça test: <strong>{cert.averageScore}%</strong>
                        </span>
                      </div>

                      <div className="cert-owned-actions">
                        <button
                          type="button"
                          className="button-primary auth-animated-btn"
                          onClick={() => {
                            setSelectedCertId(cert.id);
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                        >
                          <Sparkles size={14} /> Sahnada köriş
                        </button>
                        <button
                          type="button"
                          className="xp-secondary-cta"
                          disabled={exportState !== "idle"}
                          onClick={() => handleDownloadPdf(cert)}
                        >
                          <FileDown size={14} /> PDF
                        </button>
                        <button
                          type="button"
                          className="xp-secondary-cta"
                          disabled={exportState !== "idle"}
                          onClick={() => handleDownloadPng(cert)}
                        >
                          <Download size={14} /> PNG
                        </button>
                        <button
                          type="button"
                          className="xp-secondary-cta"
                          onClick={() => handleShare(cert)}
                        >
                          <Share2 size={14} /> Ulaşiş
                        </button>
                        <button
                          type="button"
                          className="xp-secondary-cta"
                          onClick={() => window.print()}
                        >
                          <Printer size={14} /> Çop
                        </button>
                        <Link
                          href={buildCertificateVerifyPath(cert.certificateCode)}
                          className="xp-secondary-cta"
                        >
                          <ExternalLink size={14} /> Tekşiriş
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* COURSE ELIGIBILITY & ANIMATED READINESS RINGS */}
            <section className="cert-readiness-section">
              <div className="cert-section-header">
                <div>
                  <span className="xp-card-kicker">KURSLAR BÖYIÇA TAYYORGARLIK</span>
                  <h2>Sertifikat oliş bosqiçlaringiz</h2>
                </div>
                <span className="cert-readiness-note">
                  Barça tayyor videodarslar va testlar yakunlanişi talab etiladi
                </span>
              </div>

              <div className="cert-readiness-grid">
                {readinessRows.map(({ course, summary, earned }, idx) => {
                  const pct = Math.max(0, Math.min(100, summary.percent));
                  const circumference = 2 * Math.PI * 24;
                  const offset = circumference - (pct / 100) * circumference;

                  return (
                    <article
                      key={course.id}
                      className={`cert-readiness-card ${earned ? "is-earned" : summary.eligibleForCertificate ? "is-ready" : ""}`}
                      style={{ "--stagger-index": idx } as React.CSSProperties}
                    >
                      <div className="cert-readiness-ring-wrap">
                        <svg viewBox="0 0 60 60" className="cert-ring-svg" aria-hidden="true">
                          <circle
                            cx="30"
                            cy="30"
                            r="24"
                            className="cert-ring-track"
                          />
                          <circle
                            cx="30"
                            cy="30"
                            r="24"
                            className="cert-ring-fill"
                            strokeDasharray={circumference}
                            strokeDashoffset={offset}
                          />
                        </svg>
                        <span className="cert-ring-label tabular-nums">{pct}%</span>
                      </div>

                      <div className="cert-readiness-body">
                        <span className="cert-readiness-meta tabular-nums">
                          {course.number} · {summary.completedLessons}/
                          {summary.totalReadyLessons} dars · Örtaça:{" "}
                          {summary.averageQuizPercent}%
                        </span>
                        <h3>{course.title}</h3>
                        <p>
                          {earned
                            ? `Rasmiy sertifikat berilgan (${earned.certificateCode})`
                            : summary.eligibleForCertificate
                              ? "Kurs töliq yakunlandi — sertifikatingizni hozir yaratişingiz mumkin."
                              : summary.totalReadyLessons === 0
                                ? "Uşbu kurs darslari tez orada platformaga qöşiladi."
                                : `Sertifikatga yana ${Math.max(
                                    0,
                                    summary.totalReadyLessons - summary.completedLessons,
                                  )} ta dars qoldi.`}
                        </p>
                      </div>

                      <div className="cert-readiness-cta">
                        {earned ? (
                          <button
                            type="button"
                            className="xp-secondary-cta"
                            onClick={() => {
                              setSelectedCertId(earned.id);
                              window.scrollTo({ top: 0, behavior: "smooth" });
                            }}
                          >
                            <Award size={15} /> Sahnada oçiş
                          </button>
                        ) : summary.eligibleForCertificate && user ? (
                          <button
                            type="button"
                            className="button-primary auth-animated-btn"
                            disabled={issuingCourseId === course.id}
                            onClick={() =>
                              handleIssueCourseCert(
                                course.id,
                                course.title,
                                summary.completedLessons,
                                summary.totalReadyLessons,
                                summary.averageQuizPercent,
                              )
                            }
                          >
                            <Sparkles size={15} />{" "}
                            {issuingCourseId === course.id
                              ? "Yaratilmoqda..."
                              : "Sertifikatni oliş"}
                          </button>
                        ) : (
                          <Link
                            href={`/courses/${course.id}`}
                            className="xp-secondary-cta"
                          >
                            Kursga ötiş <ArrowRight size={15} />
                          </Link>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {/* 3-STEP JOURNEY & STANDARDS */}
        <section className="cert-steps-section">
          <div className="cert-section-header">
            <div>
              <span className="xp-card-kicker">QANDAY IŞLAYDI</span>
              <h2>Raqamli sertifikat olişning 3 bosqiçi</h2>
            </div>
            <button
              type="button"
              className="xp-secondary-cta"
              onClick={() => {
                setCodeInput(showcaseSamples[0]?.certificateCode ?? "LVL-2026-SMPL01");
                setActiveTab("verify");
                resetStageTilt();
                window.scrollTo({ top: 240, behavior: "smooth" });
              }}
            >
              <RotateCcw size={14} /> Tekşirişni sinab köriş
            </button>
          </div>

          <div className="cert-steps-grid">
            <article className="cert-step-card">
              <span className="cert-step-num">01. Darslar va amaliyot</span>
              <h3>Videodarslarni töliq körib çiqing</h3>
              <p>
                Har bir modul böyiça tayyorlangan video darslarni yakunlab,
                amaliy vazifalarni bajarib boring.
              </p>
            </article>

            <article className="cert-step-card">
              <span className="cert-step-num">02. Yakuniy test sinovi</span>
              <h3>20 talik testlardan muvaffaqiyatli öting</h3>
              <p>
                Har bir mavzu yakunida interaktiv test topşiriqlarini işlang va
                örtaça bilim darajangizni qayd eting.
              </p>
            </article>

            <article className="cert-step-card">
              <span className="cert-step-num">03. QR sertifikat va reestr</span>
              <h3>PDF/PNG yuklab oling va ulaşing</h3>
              <p>
                Sertifikatingizga berilgan noyob kod va QR orqali iş beruvçilar
                istalgan vaqtda haqiqiylikni tekşira oladi.
              </p>
            </article>
          </div>
        </section>

        {/* QUIET CONCLUDING NAVIGATION BAR */}
        <section className="cert-footer-banner">
          <div>
            <span className="xp-card-kicker">KEYINGI QADAM</span>
            <h3>Bilimingizni testda sinab, darajangizni oşiring</h3>
            <p>
              Interactive Quiz orqali XP yiğing yoki öz kurslaringizda sertifikat
              bosqiçiga yetib boring.
            </p>
          </div>
          <div className="cert-footer-actions">
            <Link href="/quiz" className="button-primary auth-animated-btn">
              <Layers size={15} /> Interactive Quiz
            </Link>
            <Link href="/xp" className="xp-secondary-cta">
              XP va Level tizimi
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
