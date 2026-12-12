"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Eye,
  EyeOff,
  GraduationCap,
  ImagePlus,
  Lock,
  Mail,
  Menu,
  Moon,
  Phone,
  Plus,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Target,
  Trash2,
  User,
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
  AVATAR_PRESETS,
  AvatarPresetId,
  CourseId,
  getAvatarGradient,
  getUserInitials,
  savePortalUser,
  updatePortalAccountProfile,
  updatePortalStudentPassword,
} from "@/lib/academy-data";
import { useAcademyCourses } from "@/lib/use-courses";
import { compressAvatarImageFile } from "@/lib/avatar-utils";
import { auth, signOutFirebase } from "@/lib/firebase-client";
import { updateFirebaseUserProfile } from "@/lib/firebase-sync";

type SettingsTab = "general" | "security";

export default function ProfileSettingsPage() {
  const router = useRouter();
  const courses = useAcademyCourses();
  const { user, hydrated } = usePortalAuthState();
  const isScrolled = useStickyHeaderScrolled();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<SettingsTab>("general");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [contact, setContact] = useState("");
  const [courseId, setCourseId] = useState<CourseId>("computer");
  const [avatarTheme, setAvatarTheme] = useState<AvatarPresetId>("ocean");
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);
  const [goal, setGoal] = useState("");
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  const [profileFeedback, setProfileFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [securityFeedback, setSecurityFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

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

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setEmail(user.email ?? "");
    setContact(user.contact);
    setCourseId(user.courseId ?? "computer");
    setAvatarTheme(
      user.avatarTheme ?? (user.role === "instructor" ? "cobalt" : "ocean"),
    );
    setAvatarUrl(user.avatarUrl);
    setGoal(user.goal ?? "");
  }, [user]);

  const toggleTheme = () =>
    setTheme((current) => (current === "light" ? "dark" : "light"));

  const handlePhotoFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !user) return;

    setProfileFeedback(null);
    setIsUploadingPhoto(true);
    try {
      const dataUrl = await compressAvatarImageFile(file);
      const res = updatePortalAccountProfile({
        name: name.trim() || user.name,
        email: email.trim() || user.email || "",
        contact: contact.trim() || user.contact,
        courseId,
        avatarTheme,
        avatarUrl: dataUrl,
        goal,
      });

      if (!res.ok) {
        setProfileFeedback({ type: "error", text: res.error });
      } else {
        setAvatarUrl(dataUrl);
        if (auth.currentUser) {
          updateFirebaseUserProfile(auth.currentUser.uid, {
            name: name.trim() || user.name,
            email: email.trim() || user.email || "",
            contact: contact.trim() || user.contact,
            courseId,
            avatarTheme,
            avatarUrl: dataUrl,
            goal,
          }).catch(() => {});
        }
        setProfileFeedback({
          type: "success",
          text: "Profil rasmingiz saqlandi va yangilandi.",
        });
      }
    } catch (err) {
      setProfileFeedback({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Rasmni yuklaşda xatolik yuz berdi.",
      });
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleRemovePhoto = () => {
    if (!user) return;
    setProfileFeedback(null);
    const res = updatePortalAccountProfile({
      name: name.trim() || user.name,
      email: email.trim() || user.email || "",
      contact: contact.trim() || user.contact,
      courseId,
      avatarTheme,
      avatarUrl: "",
      goal,
    });
    if (res.ok) {
      setAvatarUrl(undefined);
      if (auth.currentUser) {
        updateFirebaseUserProfile(auth.currentUser.uid, {
          name: name.trim() || user.name,
          email: email.trim() || user.email || "",
          contact: contact.trim() || user.contact,
          courseId,
          avatarTheme,
          avatarUrl: "",
          goal,
        }).catch(() => {});
      }
      setProfileFeedback({
        type: "success",
        text: "Profil rasmi olib taşlandi.",
      });
    } else {
      setProfileFeedback({ type: "error", text: res.error });
    }
  };

  const handleAvatarPresetClick = (presetId: AvatarPresetId) => {
    setAvatarTheme(presetId);
    if (!user) return;
    const res = updatePortalAccountProfile({
      name: name.trim() || user.name,
      email: email.trim() || user.email || "",
      contact: contact.trim() || user.contact,
      courseId,
      avatarTheme: presetId,
      avatarUrl,
      goal,
    });
    if (res.ok) {
      if (auth.currentUser) {
        updateFirebaseUserProfile(auth.currentUser.uid, {
          name: name.trim() || user.name,
          email: email.trim() || user.email || "",
          contact: contact.trim() || user.contact,
          courseId,
          avatarTheme: presetId,
          avatarUrl,
          goal,
        }).catch(() => {});
      }
      setProfileFeedback({
        type: "success",
        text: "Profil rangi yangilandi.",
      });
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setProfileFeedback(null);
    const res = updatePortalAccountProfile({
      name,
      email,
      contact,
      courseId,
      avatarTheme,
      avatarUrl,
      goal,
    });
    if (!res.ok) {
      setProfileFeedback({ type: "error", text: res.error });
      return;
    }
    if (auth.currentUser) {
      updateFirebaseUserProfile(auth.currentUser.uid, {
        name,
        email,
        contact,
        courseId,
        avatarTheme,
        avatarUrl,
        goal,
      }).catch(() => {});
    }
    setProfileFeedback({
      type: "success",
      text: "Sozlamalar va şaxsiy ma’lumotlaringiz muvaffaqiyatli saqlandi.",
    });
  };

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityFeedback(null);
    if (newPassword !== confirmPassword) {
      setSecurityFeedback({
        type: "error",
        text: "Yangi parol va tasdiqlaş paroli mos kelmadi.",
      });
      return;
    }
    const res = updatePortalStudentPassword({
      currentPassword,
      newPassword,
    });
    if (!res.ok) {
      setSecurityFeedback({ type: "error", text: res.error });
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setSecurityFeedback({
      type: "success",
      text: "Parolingiz muvaffaqiyatli yangilandi.",
    });
  };

  const handleSignOut = () => {
    setMobileOpen(false);
    if (user?.role === "instructor") {
      fetch("/api/auth/admin", {
        method: "DELETE",
        headers: { "X-Requested-With": "fetch" },
        credentials: "same-origin",
      }).catch(() => {});
    }
    signOutFirebase().catch(() => {});
    savePortalUser(null);
    router.push("/");
  };

  const avatarGradient = getAvatarGradient(avatarTheme);
  const initials = getUserInitials(name || user?.name);

  return (
    <main className="profile-shell">
      <div className="site-background" aria-hidden="true" />

      <div className="announcement">
        <Sparkles size={14} /> Profil rasmi, şaxsiy ma’lumotlar va xavfsizlik sozlamalari{" "}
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
          <Link href="/certificates">Sertifikatlar</Link>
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
          <Link href="/certificates" onClick={() => setMobileOpen(false)}>
            Sertifikatlar
          </Link>
          <Link href="/profile" onClick={() => setMobileOpen(false)}>
            Mening profilim
          </Link>
          <Link
            href="/profile/settings"
            className="is-active-nav"
            onClick={() => setMobileOpen(false)}
          >
            Profil sozlamalari
          </Link>
          {user?.role === "instructor" && (
            <>
              <Link href="/admin" onClick={() => setMobileOpen(false)}>
                Admin paneli
              </Link>
              <Link href="/portal" onClick={() => setMobileOpen(false)}>
                Ustoz paneli
              </Link>
            </>
          )}
          <button
            className="mobile-theme-toggle"
            type="button"
            onClick={toggleTheme}
          >
            {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
            {theme === "light" ? "Tungi rejim" : "Kunduzgi rejim"}
          </button>
          {user && (
            <button
              type="button"
              className="mobile-nav-login"
              onClick={handleSignOut}
            >
              Hisobdan çiqiş
            </button>
          )}
        </nav>
      </header>

      <div className="profile-container section-wrap">
        {!hydrated ? (
          <div className="portal-loading">Sozlamalar yuklanmoqda...</div>
        ) : !user ? (
          <section
            className="profile-empty-gate"
            aria-label="Sozlamalarga kiriş"
          >
            <span className="section-kicker">PROFIL SOZLAMALARI</span>
            <h1>Sozlamalarni oçiş uçun hisobga kiring</h1>
            <p>
              Profil rasmini qöyiş, şaxsiy ma’lumotlarni tahrirlaş va parolni
              yangilaş uçun hisobingizga kiring.
            </p>
            <div className="profile-empty-actions">
              <Link href="/login" className="button-primary auth-animated-btn">
                Hisobga kiriş <ArrowRight size={16} className="btn-icon-shift" />
              </Link>
              <Link href="/register" className="header-login auth-animated-btn">
                Röyxatdan ötiş
              </Link>
            </div>
          </section>
        ) : (
          <div className="settings-page-wrapper">
            <div className="settings-top-bar">
              <Link href="/profile" className="portal-back-link auth-animated-btn">
                <ArrowLeft size={15} className="btn-icon-back" /> Mening
                profilimga qaytiş
              </Link>
              <Link href="/" className="header-login auth-animated-btn">
                Boş sahifa
              </Link>
            </div>

            <section
              className="profile-settings-window"
              aria-label="Profil sozlamalari oynasi"
            >
              <div className="settings-window-header">
                <div className="settings-window-title-block">
                  <span className="section-kicker">
                    <SlidersHorizontal size={13} /> PROFIL SOZLAMALARI OYNASI
                  </span>
                  <h1>Şaxsiy profil va rasm sozlamalari</h1>
                  <p>
                    Galereya yoki kompyuter xotirasidan profil rasmini yuklang,
                    ma’lumotlaringiz va xavfsizlikni boşqaring.
                  </p>
                </div>

                <div
                  className="profile-tabs-bar"
                  role="tablist"
                  aria-label="Sozlama bölimlari"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "general"}
                    className={`profile-tab-btn ${
                      activeTab === "general" ? "is-active" : ""
                    }`}
                    onClick={() => setActiveTab("general")}
                  >
                    <User size={15} /> Asosiy va Rasm
                  </button>
                  {user.role === "student" && (
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === "security"}
                      className={`profile-tab-btn ${
                        activeTab === "security" ? "is-active" : ""
                      }`}
                      onClick={() => setActiveTab("security")}
                    >
                      <Lock size={15} /> Parol va xavfsizlik
                    </button>
                  )}
                  <Link
                    href="/profile?tab=passport"
                    className="profile-tab-btn"
                  >
                    <Sparkles size={15} /> Pasport va Bezaklar
                  </Link>
                </div>
              </div>

              {activeTab === "general" && (
                <div key="settings-general" className="settings-window-body profile-tab-stage">
                  {/* Dedicated Circular Avatar Upload Stage with Camera+ Edge Icon */}
                  <div className="settings-avatar-card">
                    <div className="profile-avatar-circle-wrap">
                      <div
                        className="profile-avatar-large settings-avatar-circle"
                        style={
                          avatarUrl ? undefined : { background: avatarGradient }
                        }
                      >
                        {avatarUrl ? (
                          <img
                            src={avatarUrl}
                            alt={name || user.name}
                            className="profile-avatar-photo"
                          />
                        ) : (
                          <span>{initials}</span>
                        )}
                      </div>

                      <button
                        type="button"
                        className="avatar-camera-badge"
                        onClick={() => fileInputRef.current?.click()}
                        aria-label="Galereya yoki kompyuter xotirasidan rasm tanlaş"
                        title="Galereya yoki xotiradan rasm qöyiş"
                      >
                        <Camera size={16} strokeWidth={2.2} />
                        <span className="camera-plus-dot" aria-hidden="true">
                          <Plus size={10} strokeWidth={3} />
                        </span>
                      </button>

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="sr-only-file-input"
                        onChange={handlePhotoFileChange}
                      />
                    </div>

                    <div className="settings-avatar-details">
                      <span className="profile-role-line">
                        {user.role === "instructor" ? (
                          <>
                            <ShieldCheck size={14} /> Ustoz / Admin
                          </>
                        ) : (
                          <>
                            <GraduationCap size={14} /> Öquvçi hisobi
                          </>
                        )}
                      </span>
                      <h2>{name || user.name}</h2>
                      <p>
                        Doira çetidagi kamera+ tugmasini bosing yoki quyidan
                        telefon Galereyasi / kompyuter xotirasidan rasm tanlang.
                      </p>

                      <div className="settings-avatar-actions">
                        <button
                          type="button"
                          className="button-primary auth-animated-btn"
                          disabled={isUploadingPhoto}
                          onClick={() => fileInputRef.current?.click()}
                        >
                          <ImagePlus size={16} className="btn-icon-pop" />
                          {isUploadingPhoto
                            ? "Yuklanmoqda..."
                            : avatarUrl
                              ? "Yangi rasm tanlaş"
                              : "Xotira / Galereyadan rasm qöyiş"}
                        </button>

                        {avatarUrl && (
                          <button
                            type="button"
                            className="settings-remove-photo-btn"
                            onClick={handleRemovePhoto}
                          >
                            <Trash2 size={15} /> Rasmni olib taşlaş
                          </button>
                        )}
                      </div>

                      <div className="settings-swatch-inline">
                        <span>Orqa fon rangi:</span>
                        <div className="profile-palette-swatches">
                          {AVATAR_PRESETS.map((preset) => {
                            const active = avatarTheme === preset.id;
                            return (
                              <button
                                key={preset.id}
                                type="button"
                                className={`profile-swatch-lg ${
                                  active ? "is-active" : ""
                                }`}
                                style={{ background: preset.gradient }}
                                onClick={() =>
                                  handleAvatarPresetClick(preset.id)
                                }
                                aria-label={`${preset.label} rangini tanlaş`}
                                title={preset.label}
                              >
                                {active && <Check size={14} />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Personal Information Form */}
                  <form
                    className="profile-form-body"
                    onSubmit={handleSaveProfile}
                    noValidate
                  >
                    <div className="profile-form-grid">
                      <label className="enroll-field">
                        <span>Ism va familiya</span>
                        <div className="auth-input-icon-wrap">
                          <User
                            size={16}
                            className="auth-field-icon"
                            aria-hidden="true"
                          />
                          <input
                            type="text"
                            value={name}
                            onChange={(e) => {
                              setName(e.target.value);
                              setProfileFeedback(null);
                            }}
                            placeholder="Ismingizni kiriting"
                            required
                          />
                        </div>
                      </label>

                      <label className="enroll-field">
                        <span>Email manzili</span>
                        <div className="auth-input-icon-wrap">
                          <Mail
                            size={16}
                            className="auth-field-icon"
                            aria-hidden="true"
                          />
                          <input
                            type="email"
                            value={email}
                            onChange={(e) => {
                              setEmail(e.target.value);
                              setProfileFeedback(null);
                            }}
                            placeholder="ism@gmail.com"
                            disabled={user.role === "instructor"}
                          />
                        </div>
                      </label>
                    </div>

                    <div className="profile-form-grid">
                      <label className="enroll-field">
                        <span>Telefon raqam yoki Telegram</span>
                        <div className="auth-input-icon-wrap">
                          <Phone
                            size={16}
                            className="auth-field-icon"
                            aria-hidden="true"
                          />
                          <input
                            type="text"
                            value={contact}
                            onChange={(e) => {
                              setContact(e.target.value);
                              setProfileFeedback(null);
                            }}
                            placeholder="+998 90 123 45 67"
                            disabled={user.role === "instructor"}
                          />
                        </div>
                      </label>

                      <label className="enroll-field">
                        <span>Qiziqqan yönaliş</span>
                        <select
                          value={courseId}
                          onChange={(e) => {
                            setCourseId(e.target.value as CourseId);
                            setProfileFeedback(null);
                          }}
                          disabled={user.role === "instructor"}
                        >
                          {courses.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.number}. {c.title}
                              {c.comingSoon ? " (Tez kunda)" : ""}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <label className="enroll-field">
                      <span>Öquv maqsadingiz (ixtiyoriy)</span>
                      <div className="auth-input-icon-wrap">
                        <Target
                          size={16}
                          className="auth-field-icon"
                          aria-hidden="true"
                        />
                        <input
                          type="text"
                          value={goal}
                          onChange={(e) => {
                            setGoal(e.target.value);
                            setProfileFeedback(null);
                          }}
                          placeholder="Masalan: Excel va AI vositalarini işda qöllaş"
                        />
                      </div>
                    </label>

                    {profileFeedback && (
                      <div
                        className={`studio-feedback ${
                          profileFeedback.type === "error"
                            ? "is-error"
                            : "is-success"
                        }`}
                      >
                        {profileFeedback.text}
                      </div>
                    )}

                    <div className="profile-form-footer settings-save-row">
                      <button
                        type="submit"
                        className="button-primary auth-animated-btn"
                      >
                        <Save size={16} className="btn-icon-pop" />
                        Sozlamalarni saqlaş
                      </button>
                      <Link
                        href="/profile"
                        className="header-login auth-animated-btn"
                      >
                        Profilga qaytiş
                      </Link>
                    </div>
                  </form>
                </div>
              )}

              {activeTab === "security" && user.role === "student" && (
                <form
                  key="settings-security"
                  className="settings-window-body profile-form-body profile-tab-stage"
                  onSubmit={handleUpdatePassword}
                  noValidate
                >
                  <div className="profile-section-head">
                    <span className="section-kicker">XAVFSIZLIK</span>
                    <h2>Parolni yangilaş</h2>
                    <p>
                      Hisobingiz xavfsizligi uçun kamida 6 ta belgidan iborat
                      mustahkam parol tanlang.
                    </p>
                  </div>

                  <label className="enroll-field">
                    <span>Joriy parol</span>
                    <div className="auth-password-wrap auth-input-icon-wrap">
                      <Lock
                        size={16}
                        className="auth-field-icon"
                        aria-hidden="true"
                      />
                      <input
                        type={showPasswords ? "text" : "password"}
                        value={currentPassword}
                        onChange={(e) => {
                          setCurrentPassword(e.target.value);
                          setSecurityFeedback(null);
                        }}
                        placeholder="Hozirgi parolingiz"
                        autoComplete="current-password"
                        required
                      />
                      <button
                        type="button"
                        className="auth-eye-btn"
                        onClick={() => setShowPasswords((prev) => !prev)}
                        aria-label={
                          showPasswords
                            ? "Parollarni yaşiriş"
                            : "Parollarni körsatiş"
                        }
                      >
                        {showPasswords ? (
                          <EyeOff size={17} />
                        ) : (
                          <Eye size={17} />
                        )}
                      </button>
                    </div>
                  </label>

                  <div className="profile-form-grid">
                    <label className="enroll-field">
                      <span>Yangi parol</span>
                      <div className="auth-input-icon-wrap">
                        <Lock
                          size={16}
                          className="auth-field-icon"
                          aria-hidden="true"
                        />
                        <input
                          type={showPasswords ? "text" : "password"}
                          value={newPassword}
                          onChange={(e) => {
                            setNewPassword(e.target.value);
                            setSecurityFeedback(null);
                          }}
                          placeholder="Kamida 6 ta belgi"
                          autoComplete="new-password"
                          required
                        />
                      </div>
                    </label>

                    <label className="enroll-field">
                      <span>Yangi parolni tasdiqlaş</span>
                      <div className="auth-input-icon-wrap">
                        <Lock
                          size={16}
                          className="auth-field-icon"
                          aria-hidden="true"
                        />
                        <input
                          type={showPasswords ? "text" : "password"}
                          value={confirmPassword}
                          onChange={(e) => {
                            setConfirmPassword(e.target.value);
                            setSecurityFeedback(null);
                          }}
                          placeholder="Parolni qayta kiriting"
                          autoComplete="new-password"
                          required
                        />
                      </div>
                    </label>
                  </div>

                  {securityFeedback && (
                    <div
                      className={`studio-feedback ${
                        securityFeedback.type === "error"
                          ? "is-error"
                          : "is-success"
                      }`}
                    >
                      {securityFeedback.text}
                    </div>
                  )}

                  <div className="profile-form-footer settings-save-row">
                    <button
                      type="submit"
                      className="button-primary auth-animated-btn"
                    >
                      <ShieldCheck size={16} className="btn-icon-pop" />
                      Parolni yangilaş
                    </button>
                  </div>
                </form>
              )}
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
