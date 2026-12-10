"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Cloud,
  FileVideo,
  GraduationCap,
  Moon,
  PlayCircle,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  UserCheck,
  Users,
  VideoOff,
  XCircle,
} from "lucide-react";
import {
  GlobalSearchControl,
  HeaderProfileControl,
  NotificationBellControl,
  usePortalAuthState,
  useStickyHeaderScrolled,
} from "@/app/components/HeaderProfileMenu";
import LessonCommentsSection from "@/app/components/LessonCommentsSection";
import {
  CourseId,
  EnrollmentRecord,
  PortalLesson,
  PortalUser,
  QUIZ_LENGTH,
  QuizAttempt,
  QuizQuestion,
  addLocalNotification,
  generateStarterQuestions,
  loadCourses,
  loadEnrollments,
  loadPortalLessons,
  loadQuizAttempts,
  savePortalLessons,
  saveQuizAttempts,
  updateCourseTrialVideo,
} from "@/lib/academy-data";
import {
  auth,
  isGoogleAdminEmail,
  signInWithGooglePopup,
} from "@/lib/firebase-client";
import {
  syncAllCatalogToFirestore,
  syncCourseToFirestore,
  syncLessonToFirestore,
  upsertFirebaseUserProfile,
} from "@/lib/firebase-sync";
import { useAcademyCourses } from "@/lib/use-courses";
import { deleteVideoBlob, loadVideoBlob, saveVideoBlob } from "@/lib/video-storage";

function PortalContent() {
  const searchParams = useSearchParams();
  const initialCourseParam = searchParams.get("course") as CourseId | null;

  const [theme, setTheme] = useState<"light" | "dark">("light");
  const { user: authUser, hydrated } = usePortalAuthState();
  const isScrolled = useStickyHeaderScrolled();
  const [user, setUser] = useState<PortalUser | null>(null);

  const courses = useAcademyCourses();
  const [lessons, setLessons] = useState<PortalLesson[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([]);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);

  const [selectedCourseId, setSelectedCourseId] = useState<CourseId>(
    initialCourseParam || "computer",
  );
  const [selectedLessonId, setSelectedLessonId] = useState<string>("");
  const [workspaceMode, setWorkspaceMode] = useState<"student" | "instructor">("student");

  // Student video playback & 20-question quiz state
  const [videoPlaybackUrl, setVideoPlaybackUrl] = useState<string>("");
  const [quizAnswers, setQuizAnswers] = useState<number[]>(Array(QUIZ_LENGTH).fill(-1));
  const [activeQuestionIdx, setActiveQuestionIdx] = useState(0);
  const [submittedAttempt, setSubmittedAttempt] = useState<QuizAttempt | null>(null);

  // Instructor editor state
  const [editTitle, setEditTitle] = useState("");
  const [editShortDesc, setEditShortDesc] = useState("");
  const [editVideoMode, setEditVideoMode] = useState<"file" | "url">("file");
  const [editVideoUrl, setEditVideoUrl] = useState("");
  const [editVideoFile, setEditVideoFile] = useState<File | null>(null);
  const [editVideoFileName, setEditVideoFileName] = useState("");
  const [editQuestions, setEditQuestions] = useState<QuizQuestion[]>([]);
  const [editQuestionIdx, setEditQuestionIdx] = useState(0);
  const [editorMessage, setEditorMessage] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);
  const [isSavingLesson, setIsSavingLesson] = useState(false);

  // Course trial video studio state
  const [trialTitle, setTrialTitle] = useState("");
  const [trialDesc, setTrialDesc] = useState("");
  const [trialMode, setTrialMode] = useState<"file" | "url">("file");
  const [trialUrl, setTrialUrl] = useState("");
  const [trialFile, setTrialFile] = useState<File | null>(null);
  const [trialFileName, setTrialFileName] = useState("");
  const [trialMessage, setTrialMessage] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);
  const [isSavingTrial, setIsSavingTrial] = useState(false);
  const [cloudEmail, setCloudEmail] = useState("");
  const [cloudSyncing, setCloudSyncing] = useState(false);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("level-academy-theme");
    if (savedTheme === "dark" || savedTheme === "light") {
      setTheme(savedTheme);
    }
    setLessons(loadPortalLessons());
    setEnrollments(loadEnrollments());
    setAttempts(loadQuizAttempts());
    auth
      .authStateReady()
      .then(() => {
        if (auth.currentUser && isGoogleAdminEmail(auth.currentUser.email)) {
          setCloudEmail(auth.currentUser.email ?? "");
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    setUser(authUser);
    setWorkspaceMode(authUser?.role === "instructor" ? "instructor" : "student");
  }, [authUser, hydrated]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    window.localStorage.setItem("level-academy-theme", theme);
  }, [theme]);

  useEffect(() => {
    if (courses.length === 0) return;
    if (!courses.some((c) => c.id === selectedCourseId)) {
      setSelectedCourseId(courses[0].id);
    }
  }, [courses, selectedCourseId]);

  const courseLessons = useMemo(
    () => lessons.filter((l) => l.courseId === selectedCourseId),
    [lessons, selectedCourseId],
  );

  useEffect(() => {
    if (courseLessons.length === 0) return;
    if (!courseLessons.some((l) => l.id === selectedLessonId)) {
      const readyFirst = courseLessons.find((l) => l.status === "ready");
      setSelectedLessonId((readyFirst ?? courseLessons[0]).id);
    }
  }, [courseLessons, selectedLessonId]);

  const activeLesson = useMemo(
    () => courseLessons.find((l) => l.id === selectedLessonId) ?? courseLessons[0] ?? null,
    [courseLessons, selectedLessonId],
  );

  // Resolve video playback URL (IndexedDB Blob or external URL)
  useEffect(() => {
    let revokedUrl = "";
    let cancelled = false;

    async function resolveVideo() {
      setVideoPlaybackUrl("");
      if (!activeLesson || activeLesson.status !== "ready") return;

      if (activeLesson.videoSourceType === "url") {
        setVideoPlaybackUrl(activeLesson.videoRef);
        return;
      }

      if (activeLesson.videoSourceType === "indexeddb" && activeLesson.videoRef) {
        const blob = await loadVideoBlob(activeLesson.videoRef);
        if (!cancelled && blob) {
          const objectUrl = URL.createObjectURL(blob);
          revokedUrl = objectUrl;
          setVideoPlaybackUrl(objectUrl);
        }
      }
    }

    resolveVideo();

    return () => {
      cancelled = true;
      if (revokedUrl) URL.revokeObjectURL(revokedUrl);
    };
  }, [activeLesson]);

  // Reset student quiz when switching lesson
  useEffect(() => {
    setQuizAnswers(Array(QUIZ_LENGTH).fill(-1));
    setActiveQuestionIdx(0);
    setSubmittedAttempt(null);
  }, [selectedLessonId]);

  // Populate instructor editor when active lesson changes
  useEffect(() => {
    if (!activeLesson) return;
    setEditTitle(activeLesson.title);
    setEditShortDesc(activeLesson.shortDescription);
    setEditVideoMode(activeLesson.videoSourceType === "url" ? "url" : "file");
    setEditVideoUrl(activeLesson.videoSourceType === "url" ? activeLesson.videoRef : "");
    setEditVideoFile(null);
    setEditVideoFileName(activeLesson.videoFileName ?? "");
    setEditQuestions(
      activeLesson.questions.length === QUIZ_LENGTH
        ? activeLesson.questions
        : generateStarterQuestions(activeLesson.courseId, activeLesson.title),
    );
    setEditQuestionIdx(0);
    setEditorMessage(null);
  }, [activeLesson]);

  const toggleTheme = () =>
    setTheme((current) => (current === "light" ? "dark" : "light"));

  const handleAddNewLesson = () => {
    const nextNum = courseLessons.length + 1;
    const newLesson: PortalLesson = {
      id: `${selectedCourseId}-lesson-${Date.now()}`,
      courseId: selectedCourseId,
      moduleNumber: nextNum,
      title: `${String(nextNum).padStart(2, "0")}. Yangi videodars`,
      shortDescription: "Uşbu darsda ötilgan asosiy tuşunçalar va amaliy maşqlar.",
      status: "preparing",
      videoSourceType: null,
      videoRef: "",
      updatedAt: "",
      questions: [],
    };
    const updated = [...lessons, newLesson];
    setLessons(updated);
    savePortalLessons(updated);
    if (auth.currentUser && isGoogleAdminEmail(auth.currentUser.email)) {
      syncLessonToFirestore(newLesson).catch(() => {});
    }
    setSelectedLessonId(newLesson.id);
    setWorkspaceMode("instructor");
  };

  const handleSaveInstructorLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLesson) return;

    const cleanTitle = editTitle.trim();
    const cleanDesc = editShortDesc.trim();

    if (cleanTitle.length < 3) {
      setEditorMessage({ type: "error", text: "Dars mavzusini töliq kiriting." });
      return;
    }
    if (cleanDesc.length < 10) {
      setEditorMessage({
        type: "error",
        text: "Qisqa izoh kamida 10 ta belgidan iborat bölişi kerak.",
      });
      return;
    }
    if (editQuestions.length !== QUIZ_LENGTH) {
      setEditorMessage({
        type: "error",
        text: `Har bir dars uçun aniq ${QUIZ_LENGTH} ta test savoli bölişi şart.`,
      });
      return;
    }

    const incompleteIdx = editQuestions.findIndex(
      (q) => !q.prompt.trim() || q.options.some((opt) => !opt.trim()),
    );
    if (incompleteIdx !== -1) {
      setEditQuestionIdx(incompleteIdx);
      setEditorMessage({
        type: "error",
        text: `${incompleteIdx + 1}-savol yoki uning javob variantlari töliq töldirilmagan.`,
      });
      return;
    }

    let videoSourceType: "indexeddb" | "url" | null = activeLesson.videoSourceType;
    let videoRef = activeLesson.videoRef;
    let videoFileName = activeLesson.videoFileName;

    setIsSavingLesson(true);
    try {
      if (editVideoMode === "file") {
        if (editVideoFile) {
          const storageKey = `video-${activeLesson.id}`;
          await saveVideoBlob(storageKey, editVideoFile);
          videoSourceType = "indexeddb";
          videoRef = storageKey;
          videoFileName = editVideoFile.name;
        } else if (activeLesson.videoSourceType !== "indexeddb" || !activeLesson.videoRef) {
          setEditorMessage({
            type: "error",
            text: "Iltimos, kompyuteringizdan videodars faylini tanlang yoki URL rejimiga öting.",
          });
          setIsSavingLesson(false);
          return;
        }
      } else {
        const cleanUrl = editVideoUrl.trim();
        if (!cleanUrl.startsWith("http://") && !cleanUrl.startsWith("https://")) {
          setEditorMessage({
            type: "error",
            text: "Videodars uçun töğri https:// havola kiriting.",
          });
          setIsSavingLesson(false);
          return;
        }
        videoSourceType = "url";
        videoRef = cleanUrl;
        videoFileName = undefined;
      }

      const updatedLesson: PortalLesson = {
        ...activeLesson,
        title: cleanTitle,
        shortDescription: cleanDesc,
        status: "ready",
        videoSourceType,
        videoRef,
        videoFileName,
        updatedAt: new Date().toISOString(),
        questions: editQuestions,
      };

      const nextLessons = lessons.map((l) =>
        l.id === activeLesson.id ? updatedLesson : l,
      );
      setLessons(nextLessons);
      savePortalLessons(nextLessons);
      if (activeLesson.status !== "ready") {
        addLocalNotification({
          ownerUid: "all",
          id: `notif-lesson-${updatedLesson.id}`,
          type: "lesson",
          title: "Yangi dars tayyor böldi!",
          message: `${currentCourse?.title ?? "Kurs"}: “${cleanTitle}” video darsi va 20 ta testi oçildi.`,
          href: `/courses/${updatedLesson.courseId}?lesson=${updatedLesson.id}`,
        });
      }
      if (auth.currentUser && isGoogleAdminEmail(auth.currentUser.email)) {
        syncLessonToFirestore(updatedLesson).catch(() => {});
      }
      setEditVideoFile(null);
      setEditorMessage({
        type: "success",
        text: "Videodars, qisqa izoh va 20 ta test muvaffaqiyatli saqlandi hamda öquvçilar uçun oçildi!",
      });
    } catch {
      setEditorMessage({
        type: "error",
        text: "Videodarsni saqlaşda xatolik yuz berdi. Kattaroq fayllar uçun URL havolasidan foydalanişingiz mumkin.",
      });
    } finally {
      setIsSavingLesson(false);
    }
  };

  const handleResetLessonToPreparing = async () => {
    if (!activeLesson) return;
    if (activeLesson.videoSourceType === "indexeddb" && activeLesson.videoRef) {
      await deleteVideoBlob(activeLesson.videoRef);
    }
    const resetLesson: PortalLesson = {
      ...activeLesson,
      status: "preparing",
      videoSourceType: null,
      videoRef: "",
      videoFileName: undefined,
      questions: [],
    };
    const nextLessons = lessons.map((l) =>
      l.id === activeLesson.id ? resetLesson : l,
    );
    setLessons(nextLessons);
    savePortalLessons(nextLessons);
    if (auth.currentUser && isGoogleAdminEmail(auth.currentUser.email)) {
      syncLessonToFirestore(resetLesson).catch(() => {});
    }
    setEditorMessage({
      type: "success",
      text: "Dars yana 'Tayyorlanmoqda' holatiga qaytarildi.",
    });
  };

  const handleSubmitQuiz = () => {
    if (!activeLesson || activeLesson.questions.length !== QUIZ_LENGTH) return;
    const score = activeLesson.questions.reduce((acc, q, idx) => {
      return acc + (quizAnswers[idx] === q.correctIndex ? 1 : 0);
    }, 0);

    const attempt: QuizAttempt = {
      id: `att-${Date.now()}`,
      lessonId: activeLesson.id,
      courseId: activeLesson.courseId,
      studentName: user?.name ?? "Mehmon öquvçi",
      score,
      total: QUIZ_LENGTH,
      answers: [...quizAnswers],
      completedAt: new Date().toISOString(),
    };

    const nextAttempts = [attempt, ...attempts];
    setAttempts(nextAttempts);
    saveQuizAttempts(nextAttempts);
    setSubmittedAttempt(attempt);
  };

  const currentCourse = courses.find((c) => c.id === selectedCourseId) ?? courses[0];
  const answeredCount = quizAnswers.filter((a) => a !== -1).length;
  const currentEditorQuestion = editQuestions[editQuestionIdx];

  useEffect(() => {
    if (!currentCourse) return;
    setTrialTitle(
      currentCourse.trialVideoTitle ?? `${currentCourse.title} — sinov video roligi`,
    );
    setTrialDesc(
      currentCourse.trialVideoDescription ??
        "Uşbu bepul sinov video roligida kurs tarkibi va darslar uslubi bilan tanişasiz.",
    );
    setTrialMode(currentCourse.trialVideoSourceType === "url" ? "url" : "file");
    setTrialUrl(
      currentCourse.trialVideoSourceType === "url"
        ? currentCourse.trialVideoRef ?? ""
        : "",
    );
    setTrialFile(null);
    setTrialFileName(currentCourse.trialVideoFileName ?? "");
    setTrialMessage(null);
  }, [currentCourse]);

  const handleSaveTrialVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCourse) return;

    let sourceType: "indexeddb" | "url" | null =
      currentCourse.trialVideoSourceType ?? null;
    let videoRef = currentCourse.trialVideoRef ?? "";
    let fileName = currentCourse.trialVideoFileName;

    setIsSavingTrial(true);
    try {
      if (trialMode === "file") {
        if (trialFile) {
          const storageKey = `trial-${currentCourse.id}`;
          await saveVideoBlob(storageKey, trialFile);
          sourceType = "indexeddb";
          videoRef = storageKey;
          fileName = trialFile.name;
        } else if (
          currentCourse.trialVideoSourceType !== "indexeddb" ||
          !currentCourse.trialVideoRef
        ) {
          setTrialMessage({
            type: "error",
            text: "Sinov video roligi faylini tanlang yoki URL havolasini kiriting.",
          });
          setIsSavingTrial(false);
          return;
        }
      } else {
        const cleanUrl = trialUrl.trim();
        if (!cleanUrl.startsWith("http://") && !cleanUrl.startsWith("https://")) {
          setTrialMessage({
            type: "error",
            text: "Sinov video roligi uçun töğri https:// havola kiriting.",
          });
          setIsSavingTrial(false);
          return;
        }
        sourceType = "url";
        videoRef = cleanUrl;
        fileName = undefined;
      }

      updateCourseTrialVideo(currentCourse.id, {
        trialVideoTitle: trialTitle,
        trialVideoDescription: trialDesc,
        trialVideoSourceType: sourceType,
        trialVideoRef: videoRef,
        trialVideoFileName: fileName,
      });
      if (auth.currentUser && isGoogleAdminEmail(auth.currentUser.email)) {
        const updatedCourse = loadCourses().find((c) => c.id === currentCourse.id);
        if (updatedCourse) {
          syncCourseToFirestore(updatedCourse).catch(() => {});
        }
      }
      setTrialFile(null);
      setTrialMessage({
        type: "success",
        text: `“${currentCourse.title}” kursi uçun sinov video roligi saqlandi va kurs sahifasida oçildi!`,
      });
    } catch {
      setTrialMessage({
        type: "error",
        text: "Sinov video roligini saqlaşda xatolik yuz berdi.",
      });
    } finally {
      setIsSavingTrial(false);
    }
  };

  const handleDeleteTrialVideo = async () => {
    if (!currentCourse) return;
    if (
      currentCourse.trialVideoSourceType === "indexeddb" &&
      currentCourse.trialVideoRef
    ) {
      await deleteVideoBlob(currentCourse.trialVideoRef);
    }
    updateCourseTrialVideo(currentCourse.id, {
      trialVideoTitle: "",
      trialVideoDescription: "",
      trialVideoSourceType: null,
      trialVideoRef: "",
      trialVideoFileName: undefined,
    });
    if (auth.currentUser && isGoogleAdminEmail(auth.currentUser.email)) {
      const updatedCourse = loadCourses().find((c) => c.id === currentCourse.id);
      if (updatedCourse) {
        syncCourseToFirestore(updatedCourse).catch(() => {});
      }
    }
    setTrialFile(null);
    setTrialFileName("");
    setTrialUrl("");
    setTrialMessage({
      type: "success",
      text: "Sinov video roligi olib taşlandi.",
    });
  };

  const handlePortalCloudSync = async () => {
    setCloudSyncing(true);
    try {
      if (!auth.currentUser || !isGoogleAdminEmail(auth.currentUser.email)) {
        const fbUser = await signInWithGooglePopup();
        if (!isGoogleAdminEmail(fbUser.email)) {
          setCloudSyncing(false);
          return;
        }
        await upsertFirebaseUserProfile(fbUser);
        setCloudEmail(fbUser.email ?? "");
      }
      await syncAllCatalogToFirestore();
      setEditorMessage({
        type: "success",
        text: "Barça darslar va kurslar markaziy bazaga sinxronlaşdi!",
      });
    } catch {
      setEditorMessage({
        type: "error",
        text: "Markaziy bazaga sinxronlaşda xatolik yuz berdi.",
      });
    } finally {
      setCloudSyncing(false);
    }
  };

  return (
    <main className="portal-shell">
      <div className="site-background" aria-hidden="true" />
      <header className={`site-header portal-header ${isScrolled ? "is-scrolled" : ""}`}>
        <div className="portal-header-left">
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

        <div className="portal-header-right">
          {user && user.role === "instructor" && (
            <Link href="/admin" className="admin-switch-panel-btn">
              <ShieldCheck size={16} />
              <span>Admin paneli</span>
              <ArrowRight size={14} />
            </Link>
          )}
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

          {user && user.role === "instructor" && (
            <div className="portal-role-switch" role="tablist" aria-label="Iş rejimi">
              <button
                type="button"
                role="tab"
                aria-selected={workspaceMode === "student"}
                className={workspaceMode === "student" ? "is-active" : ""}
                onClick={() => setWorkspaceMode("student")}
              >
                Öquvçi xonasi
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={workspaceMode === "instructor"}
                className={workspaceMode === "instructor" ? "is-active" : ""}
                onClick={() => setWorkspaceMode("instructor")}
              >
                Ustoz paneli
              </button>
            </div>
          )}

          <GlobalSearchControl />

          <NotificationBellControl />

          <HeaderProfileControl theme={theme} onToggleTheme={toggleTheme} />
        </div>
      </header>

      <div className="portal-container section-wrap">
        {!user ? (
          <section className="portal-auth-layout" aria-label="Ustoz paneliga kiriş">
            <div className="portal-auth-intro">
              <div className="section-kicker">LEVEL ACADEMY / USTOZ PANELI</div>
              <h1>
                Videodars va 20 ta test
                <br />
                <span>yuklaş studiyasi.</span>
              </h1>
              <p>
                Bu bölim faqat Ustoz uçun möljallangan: kurs modullariga
                videodarslar, qisqa izohlar va <strong>20 talik testlar</strong>ni
                yuklaş hamda tahrirlaş. Kurs narxlari, hisoblar va tölovlar
                uçun alohida <strong>Admin paneli</strong> mavjud.
              </p>
              <div className="portal-auth-highlights">
                <div>
                  <PlayCircle size={18} />
                  <span>Videodars + Qisqa izoh yuklaş</span>
                </div>
                <div>
                  <ClipboardCheck size={18} />
                  <span>Har bir dars uçun 20 ta test tuziş</span>
                </div>
                <div>
                  <ShieldCheck size={18} />
                  <span>Admin paneli alohida bölimda boşqariladi</span>
                </div>
              </div>
            </div>

            <div className="portal-auth-card">
              <h2>Ustoz paneliga kiriş</h2>
              <p className="portal-auth-note">
                Videodarslarni köriş uçun öquvçilar asosiy sahifadan kerakli
                kursni tanlaşlari kifoya. Ustoz paneliga kiriş uçun login va
                parolingiz bilan kiring.
              </p>

              <div className="portal-gate-actions">
                <Link
                  href="/login?role=instructor&next=/portal"
                  className="button-primary auth-animated-btn"
                >
                  <UserCheck size={16} className="btn-icon-pop" />
                  Ustoz paneliga kiriş
                  <ArrowRight size={16} className="btn-icon-shift" />
                </Link>
                <Link href="/admin" className="header-login auth-animated-btn">
                  <ShieldCheck size={15} />
                  Admin paneli
                </Link>
              </div>
            </div>
          </section>
        ) : user.role !== "instructor" ? (
          <section className="profile-empty-gate" aria-label="Kurs darslari">
            <span className="section-kicker">LEVEL ACADEMY / KURSLAR</span>
            <h1>Darslar endi bevosita kurs sahifasida</h1>
            <p>
              Tanlagan kursingizdagi yuklangan videodarslar va 20 talik
              testlarni köriş uçun kurs sahifasiga öting. Har bir kursga faqat
              1 marta tölov qilinadi va butun umr qayta tölov qilmaydi.
            </p>
            <div className="profile-empty-actions">
              <Link
                href={`/courses/${user.courseId ?? "computer"}`}
                className="button-primary auth-animated-btn"
              >
                <GraduationCap size={17} className="btn-icon-pop" />
                Kurs darslariga ötiş{" "}
                <ArrowRight size={15} className="btn-icon-shift" />
              </Link>
              <Link href="/profile" className="header-login auth-animated-btn">
                Şaxsiy profilim
              </Link>
            </div>
          </section>
        ) : (
          <div className="portal-workspace">
            <div className="portal-welcome-bar">
              <div>
                <div className="section-kicker">
                  USTOZ PANELI · {user.name}
                </div>
                <h1>
                  {workspaceMode === "student"
                    ? "Öquvçi körinişi — Videodarslar va 20 talik testlar"
                    : "Ustoz paneli — Videodars va 20 ta test yuklaş"}
                </h1>
              </div>

              {user.role === "instructor" && (
                <div className="portal-mobile-role-switch">
                  <button
                    type="button"
                    className={workspaceMode === "student" ? "is-active" : ""}
                    onClick={() => setWorkspaceMode("student")}
                  >
                    Öquvçi xonasi
                  </button>
                  <button
                    type="button"
                    className={workspaceMode === "instructor" ? "is-active" : ""}
                    onClick={() => setWorkspaceMode("instructor")}
                  >
                    Ustoz paneli
                  </button>
                </div>
              )}
            </div>

            {workspaceMode === "instructor" && (
              <section
                className="teacher-dashboard-overview"
                aria-label="Ustoz boşqaruv paneli"
              >
                <div className="teacher-dashboard-intro">
                  <div>
                    <span className="teacher-dashboard-eyebrow">
                      <Sparkles size={14} /> TEACHER WORKSPACE
                    </span>
                    <h2>Bugun nimadan boşlaymiz?</h2>
                    <p>
                      Kurslaringiz, videodarslar va öquv jarayonini bitta joydan
                      boşqaring.
                    </p>
                  </div>
                  <div className="teacher-dashboard-date">
                    <span>LEVEL ACADEMY</span>
                    <strong>USTOZ STUDIYASI</strong>
                  </div>
                </div>
                <div className="teacher-dashboard-stats">
                  <article className="teacher-stat-card stat-blue">
                    <span className="teacher-stat-icon">
                      <BookOpenCheck size={19} />
                    </span>
                    <div>
                      <small>Jami darslar</small>
                      <strong>{lessons.length}</strong>
                      <span>
                        {lessons.filter((lesson) => lesson.status === "ready").length}{" "}
                        ta dars tayyor
                      </span>
                    </div>
                  </article>
                  <article className="teacher-stat-card stat-violet">
                    <span className="teacher-stat-icon">
                      <Users size={19} />
                    </span>
                    <div>
                      <small>Röyxatdan ötganlar</small>
                      <strong>{enrollments.length}</strong>
                      <span>kurs yozuvlari</span>
                    </div>
                  </article>
                  <article className="teacher-stat-card stat-mint">
                    <span className="teacher-stat-icon">
                      <ClipboardCheck size={19} />
                    </span>
                    <div>
                      <small>Test urinişlari</small>
                      <strong>{attempts.length}</strong>
                      <span>öquvçi natijalari</span>
                    </div>
                  </article>
                  <article className="teacher-stat-card stat-amber">
                    <span className="teacher-stat-icon">
                      <Clock3 size={19} />
                    </span>
                    <div>
                      <small>Tayyorlanayotgan</small>
                      <strong>
                        {lessons.filter((lesson) => lesson.status !== "ready").length}
                      </strong>
                      <span>hali yuklanmagan dars</span>
                    </div>
                  </article>
                </div>
                <div className="teacher-dashboard-actions">
                  <a href="#trial-video">
                    <span className="teacher-action-icon">
                      <Upload size={17} />
                    </span>
                    <span>
                      <strong>Sinov videosi</strong>
                      <small>Bepul tanişuv roligini yangilaş</small>
                    </span>
                    <ArrowRight size={16} />
                  </a>
                  <a href="#lesson-studio">
                    <span className="teacher-action-icon">
                      <PlusCircle size={17} />
                    </span>
                    <span>
                      <strong>Dars yaratiş</strong>
                      <small>Yangi modul va videodars qöşiş</small>
                    </span>
                    <ArrowRight size={16} />
                  </a>
                  <Link href="/admin">
                    <span className="teacher-action-icon">
                      <BarChart3 size={17} />
                    </span>
                    <span>
                      <strong>Akademiya boşqaruvi</strong>
                      <small>Tölovlar va umumiy sozlamalar</small>
                    </span>
                    <ArrowRight size={16} />
                  </Link>
                </div>
              </section>
            )}

            <div className="admin-cloud-sync-bar">
              <div className="cloud-sync-info">
                <Cloud size={18} />
                <div>
                  <strong>
                    {cloudEmail
                      ? `Markaziy baza ulandi (${cloudEmail})`
                      : "Ustoz paneli — Markaziy baza sinxroni"}
                  </strong>
                  <small>
                    {cloudEmail
                      ? "Yuklangan darslar, testlar va savol-javoblar server bazasida saqlanadi."
                      : "Darslar va Q&A muhokamalari barça qurilmalarda körinişi uçun Google bilan ulaning."}
                  </small>
                </div>
              </div>
              <button
                type="button"
                className="button-primary admin-compact-save"
                disabled={cloudSyncing}
                onClick={handlePortalCloudSync}
              >
                {cloudEmail ? <RefreshCw size={14} /> : <Cloud size={14} />}{" "}
                {cloudSyncing
                  ? "Sinxronlanmoqda..."
                  : cloudEmail
                    ? "Bazaga sinxronlaş"
                    : "Google bilan ulaniş"}
              </button>
            </div>

            {enrollments.length > 0 && (
              <div className="portal-enrollment-banner">
                <Sparkles size={15} />
                <span>
                  Siz röyxatdan ötgan yönalişlar:{" "}
                  {Array.from(new Set(enrollments.map((e) => e.courseTitle))).join(", ")}
                </span>
              </div>
            )}

            {/* Course Selector Strip */}
            <div className="portal-course-strip" role="tablist" aria-label="Kurslar">
              {courses.map((course) => {
                const countReady = lessons.filter(
                  (l) => l.courseId === course.id && l.status === "ready",
                ).length;
                const totalCount = lessons.filter((l) => l.courseId === course.id).length;
                return (
                  <button
                    key={course.id}
                    type="button"
                    role="tab"
                    aria-selected={selectedCourseId === course.id}
                    className={`portal-course-tab ${selectedCourseId === course.id ? "is-active" : ""}`}
                    onClick={() => setSelectedCourseId(course.id)}
                  >
                    <img src={course.image} alt="" aria-hidden="true" />
                    <div>
                      <strong>{course.title}</strong>
                      <span>
                        {countReady > 0
                          ? `${countReady} / ${totalCount} dars tayyor`
                          : "Videodarslar tayyorlanmoqda"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {workspaceMode === "instructor" && currentCourse && (
              <form
                id="trial-video"
                className="portal-trial-studio-card"
                onSubmit={handleSaveTrialVideo}
                noValidate
              >
                <div className="trial-studio-head">
                  <div>
                    <span className="section-kicker">
                      BEPUL TANIŞUV · {currentCourse.title}
                    </span>
                    <h2>Kurs sinov video roligini yuklaş</h2>
                    <p>
                      Kurs bosilganda barça öquvçilar bepul köra oladigan sinov
                      video roligi va harid qiliş taklifi şu yerdan boşqariladi.
                    </p>
                  </div>
                  {currentCourse.trialVideoRef && (
                    <button
                      type="button"
                      className="admin-danger-outline-btn"
                      onClick={handleDeleteTrialVideo}
                    >
                      <Trash2 size={14} /> Sinov videosini oçiriş
                    </button>
                  )}
                </div>

                <div className="admin-form-grid">
                  <label className="enroll-field">
                    <span>Sinov roligi sarlavhasi</span>
                    <input
                      type="text"
                      value={trialTitle}
                      onChange={(e) => setTrialTitle(e.target.value)}
                      placeholder="Masalan: Kurs bilan tanişuv"
                    />
                  </label>
                  <label className="enroll-field">
                    <span>Sinov roligi haqida qisqa izoh</span>
                    <input
                      type="text"
                      value={trialDesc}
                      onChange={(e) => setTrialDesc(e.target.value)}
                      placeholder="Öquvçilar nimani körişini yozing..."
                    />
                  </label>
                </div>

                <div className="studio-section-head">
                  <h3>Sinov video manbasi</h3>
                  <div className="format-toggle-group">
                    <button
                      type="button"
                      className={trialMode === "file" ? "is-active" : ""}
                      onClick={() => setTrialMode("file")}
                    >
                      Video fayl yuklaş
                    </button>
                    <button
                      type="button"
                      className={trialMode === "url" ? "is-active" : ""}
                      onClick={() => setTrialMode("url")}
                    >
                      Video havola (URL)
                    </button>
                  </div>
                </div>

                {trialMode === "file" ? (
                  <label className="video-dropzone">
                    <input
                      type="file"
                      accept="video/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null;
                        setTrialFile(file);
                        if (file) setTrialFileName(file.name);
                      }}
                    />
                    <Upload size={22} />
                    <div>
                      <strong>
                        {trialFile
                          ? `Tanlandi: ${trialFile.name}`
                          : trialFileName
                            ? `Yuklangan sinov video: ${trialFileName}`
                            : "Sinov video faylini tanlang (.mp4, .webm)"}
                      </strong>
                      <small>
                        Kurs sahifasida harid qiliş tugmasi yonida bepul
                        ijro etiladi.
                      </small>
                    </div>
                  </label>
                ) : (
                  <label className="enroll-field">
                    <span>Sinov video havolasi (.mp4 / .webm URL)</span>
                    <input
                      type="url"
                      value={trialUrl}
                      onChange={(e) => setTrialUrl(e.target.value)}
                      placeholder="https://example.com/sinov-rolik.mp4"
                    />
                  </label>
                )}

                {trialMessage && (
                  <div
                    className={`studio-feedback ${
                      trialMessage.type === "error" ? "is-error" : "is-success"
                    }`}
                  >
                    {trialMessage.text}
                  </div>
                )}

                <div className="studio-actions-row">
                  <button
                    type="submit"
                    className="button-primary"
                    disabled={isSavingTrial}
                  >
                    <Save size={15} />{" "}
                    {isSavingTrial
                      ? "Saqlanmoqda..."
                      : "Sinov video roligini saqlaş"}
                  </button>
                  <Link
                    href={`/courses/${currentCourse.id}`}
                    className="header-login"
                  >
                    Kurs sahifasida tekşiriş
                  </Link>
                </div>
              </form>
            )}

            <div className="portal-main-grid">
              {/* Left Sidebar: Lessons of selected course */}
              <aside className="portal-lesson-sidebar">
                <div className="sidebar-head">
                  <h2>{currentCourse.title}</h2>
                  {workspaceMode === "instructor" && (
                    <button
                      type="button"
                      className="sidebar-add-btn"
                      onClick={handleAddNewLesson}
                    >
                      <PlusCircle size={15} /> Yangi dars
                    </button>
                  )}
                </div>

                <div className="portal-lesson-list">
                  {courseLessons.map((lesson) => {
                    const isSelected = lesson.id === activeLesson?.id;
                    const bestAttempt = attempts.find((a) => a.lessonId === lesson.id);
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        className={`portal-lesson-item ${isSelected ? "is-active" : ""}`}
                        onClick={() => setSelectedLessonId(lesson.id)}
                      >
                        <div className="lesson-item-top">
                          <span className="lesson-item-num">
                            {String(lesson.moduleNumber).padStart(2, "0")}-DARS
                          </span>
                          <span
                            className={`lesson-badge ${
                              lesson.status === "ready" ? "is-ready" : "is-preparing"
                            }`}
                          >
                            {lesson.status === "ready"
                              ? "Tayyor · 20 test"
                              : "Tayyorlanmoqda"}
                          </span>
                        </div>
                        <strong>{lesson.title}</strong>
                        {bestAttempt && (
                          <small className="lesson-attempt-score">
                            Oxirgi natija: {bestAttempt.score} / {bestAttempt.total}
                          </small>
                        )}
                      </button>
                    );
                  })}
                </div>
              </aside>

              {/* Right Content: Student Player + 20Q Quiz OR Instructor Upload Studio */}
              <section className="portal-stage-card" id="lesson-studio">
                {!activeLesson ? (
                  <div className="portal-empty-box">
                    <BookOpen size={30} />
                    <p>Iltimos, çap tarafdan darsni tanlang.</p>
                  </div>
                ) : workspaceMode === "student" ? (
                  activeLesson.status !== "ready" ? (
                    <div className="portal-preparing-state">
                      <div className="preparing-icon-wrap">
                        <VideoOff size={32} />
                      </div>
                      <span className="preparing-kicker">
                        {currentCourse.title} · {activeLesson.title}
                      </span>
                      <h2>Videodars hali tayyor emas</h2>
                      <p>
                        Uşbu dars böyiça videodars hozirda tayyorlanmoqda. Videodars
                        tayyor bölib yuklangandan söng şu sahifada videoni tomoşa
                        qilişingiz, darsning <strong>qisqa izohi</strong> bilan tanişişingiz
                        va ötilgan mavzulardan tuzilgan <strong>20 ta test</strong>ni
                        yeçişingiz mumkin böladi.
                      </p>
                      <div className="preparing-preview-summary">
                        <strong>Rejalangan mavzu haqida qisqa ma’lumot:</strong>
                        <p>{activeLesson.shortDescription}</p>
                      </div>
                      <button
                        type="button"
                        className="button-primary"
                        onClick={() => setWorkspaceMode("instructor")}
                      >
                        <Upload size={16} /> Ustoz panelidan videodars va 20 test yuklaş
                      </button>
                    </div>
                  ) : (
                    <div className="student-lesson-view">
                      <div className="lesson-player-header">
                        <div>
                          <span className="section-kicker">
                            {currentCourse.title} · {String(activeLesson.moduleNumber).padStart(2, "0")}-DARS
                          </span>
                          <h2>{activeLesson.title}</h2>
                        </div>
                        <button
                          type="button"
                          className="header-login"
                          onClick={() => setWorkspaceMode("instructor")}
                        >
                          Darsni tahrirlaş
                        </button>
                      </div>

                      <div className="lesson-video-frame">
                        {videoPlaybackUrl ? (
                          <video
                            key={videoPlaybackUrl}
                            src={videoPlaybackUrl}
                            controls
                            playsInline
                            className="lesson-video-element"
                          />
                        ) : (
                          <div className="lesson-video-fallback">
                            <FileVideo size={28} />
                            <p>Video yuklanmoqda yoki brauzer xotirasidan topilmadi.</p>
                          </div>
                        )}
                      </div>

                      <div className="lesson-summary-box">
                        <h3>Qisqa izoh</h3>
                        <p>{activeLesson.shortDescription}</p>
                      </div>

                      {/* 20-Question Interactive Test */}
                      <div className="lesson-quiz-section">
                        <div className="quiz-header-bar">
                          <div>
                            <span className="section-kicker">BILIMNI MUSTAHKAMLAŞ</span>
                            <h3>Dars böyiça 20 ta test</h3>
                          </div>
                          <div className="quiz-counter-pill">
                            Javob berildi: {answeredCount} / {QUIZ_LENGTH}
                          </div>
                        </div>

                        {submittedAttempt ? (
                          <div className="quiz-result-panel">
                            <div className="quiz-score-banner">
                              <div>
                                <span className="section-kicker">TEST YAKUNLANDI</span>
                                <h4>
                                  Natijangiz: {submittedAttempt.score} /{" "}
                                  {submittedAttempt.total} (
                                  {Math.round(
                                    (submittedAttempt.score / submittedAttempt.total) * 100,
                                  )}
                                  %)
                                </h4>
                                <p>
                                  {submittedAttempt.score >= 16
                                    ? "A’lo natija! Dars mavzularini juda yaxşi özlaştirdingiz."
                                    : submittedAttempt.score >= 12
                                      ? "Yaxşi natija! Xatolarni közdan keçirib bilimingizni yanada mustahkamlang."
                                      : "Videodars va qisqa izohni qayta körib, testni yana bir bor topşirib köring."}
                                </p>
                              </div>
                              <button
                                type="button"
                                className="button-primary"
                                onClick={() => {
                                  setQuizAnswers(Array(QUIZ_LENGTH).fill(-1));
                                  setActiveQuestionIdx(0);
                                  setSubmittedAttempt(null);
                                }}
                              >
                                <RotateCcw size={16} /> Qayta topşiriş
                              </button>
                            </div>

                            <div className="quiz-review-list">
                              {activeLesson.questions.map((q, idx) => {
                                const userChoice = submittedAttempt.answers[idx];
                                const isCorrect = userChoice === q.correctIndex;
                                return (
                                  <div
                                    key={q.id}
                                    className={`quiz-review-item ${
                                      isCorrect ? "is-correct" : "is-wrong"
                                    }`}
                                  >
                                    <div className="review-item-head">
                                      <strong>
                                        {String(idx + 1).padStart(2, "0")}. {q.prompt}
                                      </strong>
                                      <span className="review-status-label">
                                        {isCorrect ? (
                                          <>
                                            <CheckCircle2 size={15} /> Töğri
                                          </>
                                        ) : (
                                          <>
                                            <XCircle size={15} /> Xato
                                          </>
                                        )}
                                      </span>
                                    </div>
                                    <p className="review-answer-line">
                                      Sizning javobingiz:{" "}
                                      <strong>
                                        {userChoice >= 0
                                          ? q.options[userChoice]
                                          : "Belgilanmagan"}
                                      </strong>{" "}
                                      · Töğri javob:{" "}
                                      <strong>{q.options[q.correctIndex]}</strong>
                                    </p>
                                    {q.explanation && (
                                      <p className="review-explanation">{q.explanation}</p>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ) : (
                          <div className="quiz-runner">
                            <div
                              className="quiz-number-grid"
                              role="navigation"
                              aria-label="20 ta savol navigatsiyasi"
                            >
                              {activeLesson.questions.map((q, idx) => (
                                <button
                                  key={q.id}
                                  type="button"
                                  className={`quiz-num-btn ${
                                    idx === activeQuestionIdx ? "is-current" : ""
                                  } ${quizAnswers[idx] !== -1 ? "is-answered" : ""}`}
                                  onClick={() => setActiveQuestionIdx(idx)}
                                >
                                  {String(idx + 1).padStart(2, "0")}
                                </button>
                              ))}
                            </div>

                            {activeLesson.questions[activeQuestionIdx] && (
                              <div className="quiz-question-box">
                                <div className="quiz-q-meta">
                                  Savol {String(activeQuestionIdx + 1).padStart(2, "0")} /{" "}
                                  {QUIZ_LENGTH}
                                </div>
                                <h4>
                                  {activeLesson.questions[activeQuestionIdx].prompt}
                                </h4>
                                <div className="quiz-options-list">
                                  {activeLesson.questions[activeQuestionIdx].options.map(
                                    (opt, optIdx) => {
                                      const selected =
                                        quizAnswers[activeQuestionIdx] === optIdx;
                                      const letter = ["A", "B", "C", "D"][optIdx];
                                      return (
                                        <button
                                          key={optIdx}
                                          type="button"
                                          className={`quiz-option-btn ${
                                            selected ? "is-selected" : ""
                                          }`}
                                          onClick={() => {
                                            setQuizAnswers((prev) => {
                                              const next = [...prev];
                                              next[activeQuestionIdx] = optIdx;
                                              return next;
                                            });
                                          }}
                                        >
                                          <span className="quiz-opt-letter">{letter}</span>
                                          <span>{opt}</span>
                                        </button>
                                      );
                                    },
                                  )}
                                </div>

                                <div className="quiz-nav-actions">
                                  <button
                                    type="button"
                                    className="header-login"
                                    disabled={activeQuestionIdx === 0}
                                    onClick={() =>
                                      setActiveQuestionIdx((i) => Math.max(0, i - 1))
                                    }
                                  >
                                    Oldingi savol
                                  </button>

                                  {activeQuestionIdx < QUIZ_LENGTH - 1 ? (
                                    <button
                                      type="button"
                                      className="button-primary"
                                      onClick={() =>
                                        setActiveQuestionIdx((i) =>
                                          Math.min(QUIZ_LENGTH - 1, i + 1),
                                        )
                                      }
                                    >
                                      Keyingi savol <ArrowRight size={15} />
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      className="button-primary"
                                      onClick={handleSubmitQuiz}
                                    >
                                      Testni yakunlaş ({answeredCount}/20)
                                    </button>
                                  )}
                                </div>
                              </div>
                            )}

                            {answeredCount === QUIZ_LENGTH &&
                              activeQuestionIdx < QUIZ_LENGTH - 1 && (
                                <div className="quiz-finish-bar">
                                  <span>Barça 20 ta savolga javob berdingiz!</span>
                                  <button
                                    type="button"
                                    className="button-primary"
                                    onClick={handleSubmitQuiz}
                                  >
                                    Testni yakunlaş va natijani köriş
                                  </button>
                                </div>
                              )}
                          </div>
                        )}
                      </div>

                      <LessonCommentsSection lesson={activeLesson} user={user} />
                    </div>
                  )
                ) : (
                  /* Instructor Studio */
                  <form
                    className="instructor-studio"
                    onSubmit={handleSaveInstructorLesson}
                    noValidate
                  >
                    <div className="lesson-player-header">
                      <div>
                        <span className="section-kicker">
                          USTOZ PANELI · {currentCourse.title}
                        </span>
                        <h2>Videodars, qisqa izoh va 20 ta test yuklaş</h2>
                      </div>
                      <div className="admin-toolbar-actions">
                        <Link href="/quiz?mode=manage" className="header-login">
                          Interactive Quizga savol qöşiş <ArrowRight size={14} />
                        </Link>
                        {activeLesson.status === "ready" && (
                          <button
                            type="button"
                            className="header-login"
                            onClick={handleResetLessonToPreparing}
                          >
                            Tayyorlanmoqda holatiga qaytariş
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="studio-section">
                      <label className="enroll-field">
                        <span>Dars mavzusi</span>
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          placeholder="Masalan: 01. Excel formulalari bilan işlaş"
                          required
                        />
                      </label>

                      <label className="enroll-field">
                        <span>Qisqa izoh (Darsda ötilgan asosiy mavzular)</span>
                        <textarea
                          rows={3}
                          value={editShortDesc}
                          onChange={(e) => setEditShortDesc(e.target.value)}
                          placeholder="Videodarsda ötilgan asosiy qoidalar va amaliy tavsiyalarni qisqaça yozing..."
                          required
                        />
                      </label>
                    </div>

                    <div className="studio-section">
                      <div className="studio-section-head">
                        <h3>1. Videodars manbasi</h3>
                        <div className="format-toggle-group">
                          <button
                            type="button"
                            className={editVideoMode === "file" ? "is-active" : ""}
                            onClick={() => setEditVideoMode("file")}
                          >
                            Video fayl yuklaş
                          </button>
                          <button
                            type="button"
                            className={editVideoMode === "url" ? "is-active" : ""}
                            onClick={() => setEditVideoMode("url")}
                          >
                            Video havola (URL)
                          </button>
                        </div>
                      </div>

                      {editVideoMode === "file" ? (
                        <label className="video-dropzone">
                          <input
                            type="file"
                            accept="video/*"
                            onChange={(e) => {
                              const file = e.target.files?.[0] ?? null;
                              setEditVideoFile(file);
                              if (file) setEditVideoFileName(file.name);
                            }}
                          />
                          <Upload size={22} />
                          <div>
                            <strong>
                              {editVideoFile
                                ? `Tanlandi: ${editVideoFile.name}`
                                : editVideoFileName
                                  ? `Yuklangan video: ${editVideoFileName}`
                                  : "Videodars faylini tanlang (.mp4, .webm)"}
                            </strong>
                            <small>
                              Video brauzer xotirasida saqlanadi va öquvçi xonasida
                              darhol ijro etiladi.
                            </small>
                          </div>
                        </label>
                      ) : (
                        <label className="enroll-field">
                          <span>Töğridan-töğri video havolasi (.mp4 / .webm URL)</span>
                          <input
                            type="url"
                            value={editVideoUrl}
                            onChange={(e) => setEditVideoUrl(e.target.value)}
                            placeholder="https://example.com/dars-videosi.mp4"
                          />
                        </label>
                      )}
                    </div>

                    <div className="studio-section">
                      <div className="studio-section-head">
                        <div>
                          <h3>2. Darsda ötilgan mavzular böyiça 20 ta test</h3>
                          <p className="studio-subnote">
                            1 dan 20 gaça barça savollarni köring, tahrirlang yoki
                            şablonni moslaştiring.
                          </p>
                        </div>
                        <button
                          type="button"
                          className="header-login"
                          onClick={() => {
                            setEditQuestions(
                              generateStarterQuestions(selectedCourseId, editTitle),
                            );
                            setEditorMessage({
                              type: "success",
                              text: "Dars mavzusiga mos 20 ta savol şabloni töldirildi.",
                            });
                          }}
                        >
                          20 ta şablonni qayta yaratiş
                        </button>
                      </div>

                      <div className="quiz-number-grid">
                        {editQuestions.map((q, idx) => {
                          const isFilled =
                            q.prompt.trim().length > 0 &&
                            q.options.every((o) => o.trim().length > 0);
                          return (
                            <button
                              key={q.id}
                              type="button"
                              className={`quiz-num-btn ${
                                idx === editQuestionIdx ? "is-current" : ""
                              } ${isFilled ? "is-answered" : ""}`}
                              onClick={() => setEditQuestionIdx(idx)}
                            >
                              {String(idx + 1).padStart(2, "0")}
                            </button>
                          );
                        })}
                      </div>

                      {currentEditorQuestion && (
                        <div className="question-editor-card">
                          <div className="quiz-q-meta">
                            {String(editQuestionIdx + 1).padStart(2, "0")} / {QUIZ_LENGTH}
                            -savolni tahrirlaş
                          </div>

                          <label className="enroll-field">
                            <span>Savol matni</span>
                            <input
                              type="text"
                              value={currentEditorQuestion.prompt}
                              onChange={(e) => {
                                const value = e.target.value;
                                setEditQuestions((prev) =>
                                  prev.map((item, idx) =>
                                    idx === editQuestionIdx
                                      ? { ...item, prompt: value }
                                      : item,
                                  ),
                                );
                              }}
                            />
                          </label>

                          <div className="editor-options-grid">
                            {currentEditorQuestion.options.map((opt, optIdx) => {
                              const letter = ["A", "B", "C", "D"][optIdx];
                              const isCorrect =
                                currentEditorQuestion.correctIndex === optIdx;
                              return (
                                <div
                                  key={optIdx}
                                  className={`editor-option-row ${
                                    isCorrect ? "is-correct" : ""
                                  }`}
                                >
                                  <button
                                    type="button"
                                    className="correct-radio-btn"
                                    onClick={() =>
                                      setEditQuestions((prev) =>
                                        prev.map((item, idx) =>
                                          idx === editQuestionIdx
                                            ? { ...item, correctIndex: optIdx }
                                            : item,
                                        ),
                                      )
                                    }
                                    title="Töğri javob sifatida belgilaş"
                                  >
                                    {letter} {isCorrect ? "✓" : ""}
                                  </button>
                                  <input
                                    type="text"
                                    value={opt}
                                    onChange={(e) => {
                                      const value = e.target.value;
                                      setEditQuestions((prev) =>
                                        prev.map((item, idx) => {
                                          if (idx !== editQuestionIdx) return item;
                                          const nextOpts = [...item.options] as [
                                            string,
                                            string,
                                            string,
                                            string,
                                          ];
                                          nextOpts[optIdx] = value;
                                          return { ...item, options: nextOpts };
                                        }),
                                      );
                                    }}
                                    placeholder={`${letter} varianti`}
                                  />
                                </div>
                              );
                            })}
                          </div>

                          <label className="enroll-field">
                            <span>Töğri javob izohi (test yakunida körinadi)</span>
                            <input
                              type="text"
                              value={currentEditorQuestion.explanation}
                              onChange={(e) => {
                                const value = e.target.value;
                                setEditQuestions((prev) =>
                                  prev.map((item, idx) =>
                                    idx === editQuestionIdx
                                      ? { ...item, explanation: value }
                                      : item,
                                  ),
                                );
                              }}
                            />
                          </label>
                        </div>
                      )}
                    </div>

                    {editorMessage && (
                      <div
                        className={`studio-feedback ${
                          editorMessage.type === "error" ? "is-error" : "is-success"
                        }`}
                      >
                        {editorMessage.text}
                      </div>
                    )}

                    <div className="studio-actions-row">
                      <button
                        type="submit"
                        className="button-primary"
                        disabled={isSavingLesson}
                      >
                        {isSavingLesson
                          ? "Saqlanmoqda..."
                          : "Videodars va 20 ta testni saqlaş"}
                      </button>
                      <button
                        type="button"
                        className="header-login"
                        onClick={() => setWorkspaceMode("student")}
                      >
                        Öquvçi körinişiga ötiş
                      </button>
                    </div>

                    {activeLesson.status === "ready" && (
                      <LessonCommentsSection lesson={activeLesson} user={user} />
                    )}
                  </form>
                )}
              </section>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

export default function PortalPage() {
  return (
    <Suspense fallback={<div className="portal-loading">Portal yuklanmoqda...</div>}>
      <PortalContent />
    </Suspense>
  );
}
