"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Gift,
  GraduationCap,
  PlayCircle,
  Send,
  ShoppingBag,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import { PAYMENT_PROVIDERS } from "@/app/components/CourseCheckoutModal";
import PaymentProviderLogo from "@/app/components/PaymentProviderLogo";
import { usePortalAuthState } from "@/app/components/HeaderProfileMenu";
import {
  CourseId,
  CourseInfo,
  EnrollmentRecord,
  PortalLesson,
  computeCourseRatingStats,
  loadEnrollments,
  saveEnrollments,
} from "@/lib/academy-data";
import { useAcademyCourses, useCourseReviews } from "@/lib/use-courses";
import { loadVideoBlob } from "@/lib/video-storage";

interface CourseModalProps {
  isOpen: boolean;
  initialCourse: CourseInfo;
  initialTab?: "details" | "enroll";
  lessons: PortalLesson[];
  onClose: () => void;
}

export default function CourseModal({
  isOpen,
  initialCourse,
  initialTab = "details",
  lessons,
  onClose,
}: CourseModalProps) {
  const router = useRouter();
  const courses = useAcademyCourses();
  const { user } = usePortalAuthState();
  const [selectedCourseId, setSelectedCourseId] = useState<CourseId>(initialCourse.id);
  const [activeTab, setActiveTab] = useState<"details" | "enroll">(initialTab);
  const [fullName, setFullName] = useState("");
  const [contact, setContact] = useState("");
  const [note, setNote] = useState("");
  const [preferredTime, setPreferredTime] = useState("Keçki");
  const [enrollSubmitting, setEnrollSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [submittedRecord, setSubmittedRecord] = useState<EnrollmentRecord | null>(null);
  const [trialVideoUrl, setTrialVideoUrl] = useState("");

  useEffect(() => {
    if (isOpen) {
      setSelectedCourseId(initialCourse.id);
      setActiveTab(initialTab);
      setErrorMsg("");
      setSubmittedRecord(null);
    }
  }, [isOpen, initialCourse.id, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [isOpen, onClose]);

  const course = courses.find((c) => c.id === selectedCourseId) ?? initialCourse;
  const courseReviews = useCourseReviews(course.id);
  const ratingStats = computeCourseRatingStats(course.id, courseReviews);
  const courseLessons = lessons.filter((l) => l.courseId === course.id);
  const readyCount = courseLessons.filter((l) => l.status === "ready").length;

  useEffect(() => {
    let revokedUrl = "";
    let cancelled = false;

    async function loadTrial() {
      setTrialVideoUrl("");
      if (!isOpen || !course.trialVideoSourceType || !course.trialVideoRef) {
        return;
      }
      if (course.trialVideoSourceType === "url") {
        setTrialVideoUrl(course.trialVideoRef);
        return;
      }
      const blob = await loadVideoBlob(course.trialVideoRef);
      if (!cancelled && blob) {
        const objUrl = URL.createObjectURL(blob);
        revokedUrl = objUrl;
        setTrialVideoUrl(objUrl);
      }
    }

    loadTrial();

    return () => {
      cancelled = true;
      if (revokedUrl) URL.revokeObjectURL(revokedUrl);
    };
  }, [isOpen, course]);

  const handleEnrollSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = fullName.trim();
    const cleanContact = contact.trim();

    if (cleanName.length < 2) {
      setErrorMsg("Iltimos, ism va familiyangizni töliq kiriting.");
      return;
    }
    if (cleanContact.length < 4) {
      setErrorMsg("Iltimos, telefon raqamingiz yoki Telegram username kiriting.");
      return;
    }

    setEnrollSubmitting(true);
    setErrorMsg("");
    const record: EnrollmentRecord = {
      id: `enr-${Date.now()}`,
      courseId: course.id,
      courseTitle: course.title,
      fullName: cleanName,
      contact: cleanContact,
      format: "Onlayn",
      note: note.trim(),
      createdAt: new Date().toISOString(),
    };

    try {
      const response = await fetch("/api/notify/telegram", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "fetch",
        },
        body: JSON.stringify({
          notificationType: "enrollment",
          studentName: cleanName,
          studentContact: cleanContact,
          courseTitle: course.title,
          preferredTime,
          note: note.trim(),
        }),
      });
      if (!response.ok) throw new Error("Arizani yuborib bölmadi.");
      const existing = loadEnrollments();
      saveEnrollments([record, ...existing]);
      setSubmittedRecord(record);
      setFullName("");
      setContact("");
      setNote("");
      setPreferredTime("Keçki");
    } catch {
      setErrorMsg(
        "Ariza yuborilmadi. Internetni tekşirib, qayta urinib köring.",
      );
    } finally {
      setEnrollSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="academy-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="academy-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="course-modal-title"
      >
        <div className="academy-modal-header">
          <div className="academy-modal-course-switcher" role="tablist" aria-label="Kursni tanlaş">
            {courses.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={item.id === course.id}
                className={`modal-course-pill ${item.id === course.id ? "is-active" : ""}`}
                onClick={() => {
                  setSelectedCourseId(item.id);
                  setSubmittedRecord(null);
                  setErrorMsg("");
                }}
              >
                <span>{item.number}</span>
                <span>{item.title}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            className="academy-modal-close"
            aria-label="Oynani yopiş"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>

        <div className="academy-modal-body">
          <div className="modal-hero-strip">
            <div className="modal-art-box">
              <img src={course.image} alt={course.title} className="modal-course-image" />
            </div>
            <div className="modal-course-intro">
              <div className="modal-kicker-line">
                <span>{course.number} / YÖNALIŞ</span>
                <span aria-hidden="true">·</span>
                <span>{course.level}</span>
                <span aria-hidden="true">·</span>
                <span>{course.duration}</span>
                {ratingStats.count > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="course-rating-pill is-inline">
                      <Star size={12} /> {ratingStats.average.toFixed(1)} ({ratingStats.count})
                    </span>
                  </>
                )}
              </div>
              <h2 id="course-modal-title">{course.title}</h2>
              <p className="modal-lead">{course.fullDescription}</p>
              <div className="modal-tabs" role="tablist" aria-label="Bölimlar">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "details"}
                  className={`modal-tab-btn ${activeTab === "details" ? "is-active" : ""}`}
                  onClick={() => setActiveTab("details")}
                >
                  <BookOpen size={15} /> Dars dasturi va tarkib
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "enroll"}
                  className={`modal-tab-btn ${activeTab === "enroll" ? "is-active" : ""}`}
                  onClick={() => setActiveTab("enroll")}
                >
                  <GraduationCap size={15} /> Röyxatdan ötiş
                </button>
              </div>
            </div>
          </div>

          {activeTab === "details" ? (
            <div className="modal-details-grid">
              <div className="modal-section-card">
                <h3>Nimalarni örganasiz?</h3>
                <ul className="modal-outcomes-list">
                  {course.outcomes.map((outcome) => (
                    <li key={outcome}>
                      <CheckCircle2 size={16} />
                      <span>{outcome}</span>
                    </li>
                  ))}
                </ul>

                {course.id === "computer" && (
                  <div className="checkout-bonus-banner modal-bonus-banner">
                    <Gift size={16} className="bonus-inline-icon" />
                    <span>
                      Bonus: Kompyuter savodxonligini harid qilsangiz,{" "}
                      <strong>Office dasturlari</strong> kursi BEPUL qöşib
                      beriladi!
                    </span>
                  </div>
                )}
                {course.id === "office" && (
                  <div className="checkout-bonus-banner modal-bonus-banner">
                    <Sparkles size={16} className="bonus-inline-icon" />
                    <span>
                      Maslahat: <strong>Kompyuter savodxonligi</strong> kursini
                      harid qiluvçilarga uşbu kurs BEPUL beriladi!
                    </span>
                  </div>
                )}

                <div className="modal-readiness-box">
                  <div>
                    <strong>Videodarslar va 20 talik testlar holati</strong>
                    <p>
                      {readyCount > 0
                        ? `Hozirça ${readyCount} ta yuklangan videodars va 20 talik test mavjud.`
                        : "Videodarslar tayyorlanmoqda. Yuklanişi bilan qisqa izoh va 20 ta test qöşiladi."}
                    </p>
                  </div>
                  <Link href={`/courses/${course.id}`} className="modal-portal-link" onClick={onClose}>
                    <PlayCircle size={16} /> Yuklangan darslarni köriş
                  </Link>
                </div>
              </div>

              <div className="modal-section-card">
                <div className="modal-section-head">
                  <h3>Öquv modullari</h3>
                  <span>{course.format}</span>
                </div>
                <div className="modal-syllabus-list">
                  {course.modules.map((mod, idx) => {
                    const matched = courseLessons.find((l) => l.moduleNumber === idx + 1);
                    const isReady = matched?.status === "ready";
                    return (
                      <div key={mod.id} className="modal-syllabus-item">
                        <div className="syllabus-top">
                          <strong>{mod.title}</strong>
                          <span className="syllabus-duration">
                            <Clock size={12} /> {mod.duration}
                          </span>
                        </div>
                        <p>{mod.summary}</p>
                        <div className="syllabus-status-line">
                          <span className={isReady ? "status-ready" : "status-pending"}>
                            {isReady
                              ? "Videodars tayyor · 20 ta test mavjud"
                              : "Videodars tayyorlanmoqda · Qisqa izoh + 20 ta test rejalangan"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="modal-section-card modal-trial-card">
                <div className="modal-section-head">
                  <h3>Sinov video roligi</h3>
                  <span className="trial-free-badge">Bepul tanişuv</span>
                </div>

                {trialVideoUrl ? (
                  <div className="lesson-video-frame modal-trial-frame">
                    <video
                      key={trialVideoUrl}
                      src={trialVideoUrl}
                      controls
                      playsInline
                      className="lesson-video-element"
                    />
                  </div>
                ) : (
                  <p className="modal-trial-note">
                    {course.trialVideoDescription ||
                      "Uşbu kursning sinov video roligi tayyorlanmoqda. Harid qiliş tugmasi orqali töliq kursga 1 martalik umrbod kiriş oçişingiz mumkin."}
                  </p>
                )}

                <div className="modal-pay-methods-row">
                  <span>Tölov usullari:</span>
                  <div className="trial-pay-chips">
                    {PAYMENT_PROVIDERS.map((provider) => (
                      <button
                        key={provider.id}
                        type="button"
                        className="pay-chip-logo-btn"
                        title={`${provider.name} bilan tölov qiliş`}
                        aria-label={`${provider.name} bilan tölov qiliş`}
                        onClick={() => {
                          router.push(
                            `/checkout?course=${course.id}&method=${provider.id}`,
                          );
                        }}
                      >
                        <PaymentProviderLogo provider={provider.id} size="sm" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="modal-footer-cta">
                <button
                  type="button"
                  className="button-primary"
                  onClick={() => {
                    router.push(`/checkout?course=${course.id}`);
                  }}
                >
                  <ShoppingBag size={16} /> Harid qiliş · {course.oneTimePrice}
                </button>
                <button
                  type="button"
                  className="header-login"
                  onClick={() => setActiveTab("enroll")}
                >
                  Röyxatdan ötiş <ArrowRight size={15} />
                </button>
                <Link href={`/courses/${course.id}`} className="header-login" onClick={onClose}>
                  Darslarni köriş
                </Link>
              </div>
            </div>
          ) : (
            <div className="modal-enroll-wrap">
              <div className="enroll-flow-intro">
                <span className="section-kicker">LEVEL ACADEMY / KURS ARIZASI</span>
                <h3>Bilim sari birinçi qadam</h3>
                <p>
                  Ma’lumotlaringizni qoldiring. Akademiya vakili siz bilan boğlanib,
                  guruh va dars vaqtini kelişadi.
                </p>
                <div className="enroll-selected-course">
                  <span>Tanlangan yönaliş</span>
                  <strong>{course.title}</strong>
                  <small>
                    {course.duration} · {course.format}
                  </small>
                </div>
              </div>
              {submittedRecord ? (
                <div className="enroll-success-card">
                  <CheckCircle2 size={36} className="enroll-success-icon" />
                  <h3>Arizangiz muvaffaqiyatli saqlandi!</h3>
                  <p>
                    <strong>{submittedRecord.fullName}</strong>, siz{" "}
                    <strong>{submittedRecord.courseTitle}</strong> kursiga ({submittedRecord.format})
                    röyxatdan ötdingiz. Aloqa ma’lumotingiz: <strong>{submittedRecord.contact}</strong>.
                  </p>
                  <div className="enroll-success-actions">
                    <Link
                      href={`/courses/${submittedRecord.courseId}`}
                      className="button-primary"
                      onClick={onClose}
                    >
                      Kurs darslariga ötiş <ArrowRight size={16} />
                    </Link>
                    <a
                      href="https://t.me/zoxidbe"
                      target="_blank"
                      rel="noreferrer"
                      className="header-login"
                    >
                      Telegram orqali boğlaniş
                    </a>
                  </div>
                </div>
              ) : (
                <form
                  className="enroll-form enroll-form-premium"
                  onSubmit={handleEnrollSubmit}
                  noValidate
                >
                  <div className="enroll-progress-label">
                    <span>ARIZA MA’LUMOTLARI</span>
                    <span>01 / 01</span>
                  </div>
                  <div className="enroll-form-grid">
                    <label className="enroll-field">
                      <span>Ism va familiyangiz</span>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Masalan: Azizbek Karimov"
                        required
                      />
                    </label>
                    <label className="enroll-field">
                      <span>Telefon raqam yoki Telegram</span>
                      <input
                        type="text"
                        value={contact}
                        onChange={(e) => setContact(e.target.value)}
                        placeholder="+998 90 123 45 67 yoki @username"
                        required
                      />
                    </label>
                  </div>

                  <label className="enroll-field">
                    <span>Tanlangan kurs</span>
                    <select
                      value={selectedCourseId}
                      onChange={(e) => setSelectedCourseId(e.target.value as CourseId)}
                    >
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.number}. {c.title}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="enroll-field">
                    <span>Qaysi vaqtda darsga qatnaşiş qulay?</span>
                    <select
                      value={preferredTime}
                      onChange={(e) => setPreferredTime(e.target.value)}
                    >
                      <option value="Ertalab">Ertalab</option>
                      <option value="Kunduzgi">Kunduzgi</option>
                      <option value="Keçki">Keçki</option>
                      <option value="Farqi yöq">Farqi yöq</option>
                    </select>
                  </label>

                  <label className="enroll-field">
                    <span>Qöşimça izoh (ixtiyoriy)</span>
                    <textarea
                      rows={3}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Qulay vaqtingiz yoki savollaringizni yozib qoldiring..."
                    />
                  </label>

                  {errorMsg && <p className="enroll-error">{errorMsg}</p>}

                  <div className="enroll-actions-row">
                    <button
                      type="submit"
                      className="button-primary"
                      disabled={enrollSubmitting}
                    >
                      {enrollSubmitting ? "Ariza yuborilmoqda..." : "Arizani yuboriş"}{" "}
                      <Send size={15} />
                    </button>
                    <button
                      type="button"
                      className="header-login"
                      onClick={() => setActiveTab("details")}
                    >
                      Dasturga qaytiş
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
