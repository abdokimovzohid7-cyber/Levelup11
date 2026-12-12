"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bell,
  BookOpen,
  Camera,
  Check,
  CheckCheck,
  CreditCard,
  Gift,
  GraduationCap,
  LogOut,
  MessageCircle,
  Moon,
  PlayCircle,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trash2,
  Trophy,
  UserCheck,
} from "lucide-react";
import { dispatchOpenGlobalSearch } from "@/app/components/GlobalSearchModal";
import {
  buildAdminAuthHeaders,
  clearMemoryAdminToken,
} from "@/lib/admin-session-memory";
import {
  AVATAR_PRESETS,
  AvatarPresetId,
  PORTAL_USER_EVENT,
  PortalUser,
  UserNotificationRecord,
  UserNotificationType,
  clearLocalNotifications,
  expandCourseIdsWithBundles,
  getAvatarGradient,
  getUserInitials,
  loadPortalUser,
  markAllLocalNotificationsRead,
  markLocalNotificationRead,
  savePortalUser,
  updatePortalAccountProfile,
} from "@/lib/academy-data";
import { onAuthStateChanged } from "firebase/auth";
import { useAcademyCourses, useUserNotifications } from "@/lib/use-courses";
import { compressAvatarImageFile } from "@/lib/avatar-utils";
import {
  auth,
  isGoogleAdminEmail,
  signOutFirebase,
} from "@/lib/firebase-client";
import {
  clearUserNotificationsInFirestore,
  markNotificationReadInFirestore,
  updateFirebaseUserProfile,
} from "@/lib/firebase-sync";

export function usePortalAuthState() {
  const [user, setUser] = useState<PortalUser | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;

    const syncUser = async () => {
      try {
        await auth.authStateReady();
      } catch {
        // Ignore if Firebase auth state readiness fails
      }

      const saved = loadPortalUser();
      if (!saved) {
        if (active) {
          setUser(null);
          setHydrated(true);
        }
        return;
      }

      if (saved.role === "instructor") {
        await auth.authStateReady().catch(() => {});
        if (!active) return;

        if (auth.currentUser && isGoogleAdminEmail(auth.currentUser.email)) {
          if (active) {
            setUser({
              ...saved,
              name: saved.name || auth.currentUser.displayName || "Admin",
              role: "instructor",
            });
            setHydrated(true);
          }
          return;
        }

        try {
          const res = await fetch("/api/auth/admin?session=1", {
            credentials: "same-origin",
            cache: "no-store",
            headers: buildAdminAuthHeaders(),
          });
          if (!active) return;
          if (res.ok) {
            const data = (await res.json()) as {
              authenticated?: boolean;
              login?: string;
            };
            if (data.authenticated) {
              setUser({
                ...saved,
                name: saved.name || data.login || "Admin",
                role: "instructor",
              });
              setHydrated(true);
              return;
            }
          }
          savePortalUser(null);
          setUser(null);
          setHydrated(true);
        } catch {
          if (!active) return;
          savePortalUser(null);
          setUser(null);
          setHydrated(true);
        }
        return;
      }

      if (active) {
        setUser(saved);
        setHydrated(true);
      }
    };

    syncUser();

    const handleChange = () => {
      syncUser();
    };

    const unsubscribeAuth = onAuthStateChanged(auth, () => {
      syncUser();
    });

    window.addEventListener(PORTAL_USER_EVENT, handleChange);
    window.addEventListener("storage", handleChange);
    return () => {
      active = false;
      unsubscribeAuth();
      window.removeEventListener(PORTAL_USER_EVENT, handleChange);
      window.removeEventListener("storage", handleChange);
    };
  }, []);

  return { user, hydrated };
}

export function useStickyHeaderScrolled(threshold = 18): boolean {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > threshold);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [threshold]);

  return scrolled;
}

function formatNotifRelative(iso: string): string {
  try {
    const diffMs = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return "Hozirgina";
    if (mins < 60) return `${mins} daq oldin`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours} soat oldin`;
    return new Date(iso).toLocaleDateString("uz-UZ", {
      month: "short",
      day: "numeric",
    });
  } catch {
    return "Yaqinda";
  }
}

function renderNotifTypeIcon(type: UserNotificationType) {
  switch (type) {
    case "payment":
      return <CreditCard size={15} />;
    case "reply":
      return <MessageCircle size={15} />;
    case "lesson":
      return <PlayCircle size={15} />;
    case "referral":
      return <Gift size={15} />;
    default:
      return <Sparkles size={15} />;
  }
}

export function GlobalSearchControl() {
  return (
    <button
      type="button"
      className="theme-toggle global-search-trigger auth-animated-icon-btn"
      onClick={() => dispatchOpenGlobalSearch()}
      aria-label="Tezkor qidiruv (Ctrl+K)"
      title="Qidiruv (Ctrl+K)"
    >
      <Search size={16} />
      <kbd className="global-search-kbd">Ctrl+K</kbd>
    </button>
  );
}

export function NotificationBellControl() {
  const router = useRouter();
  const { user, hydrated } = usePortalAuthState();
  const notifications = useUserNotifications();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent | TouchEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  if (!hydrated || !user) {
    return null;
  }

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleOpenItem = (item: UserNotificationRecord) => {
    if (!item.read) {
      markLocalNotificationRead(item.id, true);
      if (auth.currentUser) {
        markNotificationReadInFirestore(auth.currentUser.uid, item.id, true).catch(
          () => {},
        );
      }
    }
    setOpen(false);
    if (item.href) {
      router.push(item.href);
    }
  };

  const handleMarkAllRead = () => {
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;
    markAllLocalNotificationsRead(user.id);
    if (auth.currentUser) {
      unread.forEach((item) => {
        markNotificationReadInFirestore(
          auth.currentUser!.uid,
          item.id,
          true,
        ).catch(() => {});
      });
    }
  };

  const handleClearAll = () => {
    const ids = notifications.map((n) => n.id);
    clearLocalNotifications(user.id);
    if (auth.currentUser && ids.length > 0) {
      clearUserNotificationsInFirestore(auth.currentUser.uid, ids).catch(() => {});
    }
  };

  return (
    <div className="notification-bell-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`theme-toggle notification-bell-trigger auth-animated-icon-btn ${
          open ? "is-open" : ""
        }`}
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={`Bildirişnomalar (${unreadCount} ta öqilmagan)`}
        title="Bildirişnomalar"
      >
        <Bell size={17} />
        {unreadCount > 0 && (
          <span className="notification-bell-badge" aria-hidden="true">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className="notification-bell-popover"
          role="dialog"
          aria-label="Bildirişnomalar ruyxati"
        >
          <div className="notification-pop-head">
            <div>
              <strong>Bildirişnomalar</strong>
              {unreadCount > 0 && (
                <span className="notification-unread-pill">
                  {unreadCount} ta yangi
                </span>
              )}
            </div>
            {notifications.length > 0 && (
              <div className="notification-head-actions">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    className="notification-action-btn"
                    onClick={handleMarkAllRead}
                    title="Barçasini öqilgan deb belgilaş"
                  >
                    <CheckCheck size={13} /> Öqildi
                  </button>
                )}
                <button
                  type="button"
                  className="notification-action-btn is-danger"
                  onClick={handleClearAll}
                  title="Bildirişnomalarni tozalaş"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            )}
          </div>

          <div className="notification-pop-list">
            {notifications.length === 0 ? (
              <div className="notification-empty">
                <Bell size={20} />
                <p>Hozirça yangi bildirişnomalar yöq.</p>
                <span>
                  Tölov holati, ustoz javobi yoki referal bonuslari şu yerda
                  körişadi.
                </span>
              </div>
            ) : (
              notifications.slice(0, 20).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`notification-pop-item ${item.read ? "is-read" : "is-unread"}`}
                  onClick={() => handleOpenItem(item)}
                >
                  <span className={`notification-type-icon is-${item.type}`}>
                    {renderNotifTypeIcon(item.type)}
                  </span>
                  <span className="notification-item-body">
                    <span className="notification-item-top">
                      <strong>{item.title}</strong>
                      {!item.read && <span className="notification-unread-dot" />}
                    </span>
                    <span className="notification-item-msg">{item.message}</span>
                    <small>{formatNotifRelative(item.createdAt)}</small>
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

interface HeaderProfileControlProps {
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onOpenChange?: (open: boolean) => void;
}

export function HeaderProfileControl({
  theme,
  onToggleTheme,
  onOpenChange,
}: HeaderProfileControlProps) {
  const router = useRouter();
  const { user, hydrated } = usePortalAuthState();
  const courses = useAcademyCourses();
  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;

    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
        onOpenChange?.(false);
      }
    };

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        onOpenChange?.(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [menuOpen, onOpenChange]);

  const toggleMenu = () => {
    const next = !menuOpen;
    setMenuOpen(next);
    onOpenChange?.(next);
  };

  const closeMenu = () => {
    setMenuOpen(false);
    onOpenChange?.(false);
  };

  const handleAvatarPresetChange = (presetId: AvatarPresetId) => {
    if (!user) return;
    updatePortalAccountProfile({
      name: user.name,
      email: user.email ?? "",
      contact: user.contact,
      courseId: user.courseId,
      avatarTheme: presetId,
      goal: user.goal,
    });
    if (auth.currentUser) {
      updateFirebaseUserProfile(auth.currentUser.uid, {
        name: user.name,
        email: user.email ?? "",
        contact: user.contact,
        courseId: user.courseId,
        avatarTheme: presetId,
        avatarUrl: user.avatarUrl,
        goal: user.goal,
      }).catch(() => {});
    }
  };

  const handleAvatarPhotoUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !user) return;
    try {
      const dataUrl = await compressAvatarImageFile(file);
      updatePortalAccountProfile({
        name: user.name,
        email: user.email ?? "",
        contact: user.contact,
        courseId: user.courseId,
        avatarTheme: user.avatarTheme,
        avatarUrl: dataUrl,
        goal: user.goal,
      });
      if (auth.currentUser) {
        updateFirebaseUserProfile(auth.currentUser.uid, {
          name: user.name,
          email: user.email ?? "",
          contact: user.contact,
          courseId: user.courseId,
          avatarTheme: user.avatarTheme,
          avatarUrl: dataUrl,
          goal: user.goal,
        }).catch(() => {});
      }
    } catch {
      // Ignore invalid or unreadable files silently in header quick picker
    }
  };

  const handleSignOut = () => {
    closeMenu();
    clearMemoryAdminToken();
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

  if (!hydrated) {
    return null;
  }

  if (!user) {
    return (
      <>
        <Link className="header-login" href="/login">
          Kiriş
        </Link>
        <Link className="header-cta" href="/register">
          Röyxatdan ötiş <ArrowRight size={16} />
        </Link>
      </>
    );
  }

  const initials = getUserInitials(user.name);
  const avatarGradient = getAvatarGradient(
    user.avatarTheme ?? (user.role === "instructor" ? "cobalt" : "ocean"),
  );
  const selectedCourse =
    courses.find((c) => c.id === user.courseId) ?? courses[0];
  const hasPurchased =
    expandCourseIdsWithBundles(user.purchasedCourseIds).length > 0;

  return (
    <div className="header-profile-wrap" ref={containerRef}>
      <button
        type="button"
        className={`header-profile-trigger ${menuOpen ? "is-open" : ""}`}
        style={user.avatarUrl ? undefined : { background: avatarGradient }}
        onClick={toggleMenu}
        aria-expanded={menuOpen}
        aria-haspopup="menu"
        aria-label={`${user.name} — profil va sozlamalar`}
        title={`${user.name} (${user.role === "instructor" ? "Ustoz / Admin" : "Öquvçi"})`}
      >
        {user.avatarUrl ? (
          <img
            src={user.avatarUrl}
            alt={user.name}
            className="header-profile-avatar-img"
          />
        ) : (
          <span className="header-profile-initials">{initials}</span>
        )}
      </button>

      {menuOpen && (
        <div
          className="header-profile-popover"
          role="menu"
          aria-label="Profil sozlamalari"
        >
          <div className="profile-pop-head">
            <div className="profile-pop-avatar-wrap">
              <div
                className="profile-pop-avatar"
                style={user.avatarUrl ? undefined : { background: avatarGradient }}
                aria-hidden="true"
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="profile-avatar-photo"
                  />
                ) : (
                  initials
                )}
              </div>
              <label
                className="avatar-camera-badge is-compact"
                title="Galereya yoki xotiradan rasm qöyiş"
                aria-label="Profil rasmini yuklaş"
              >
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only-file-input"
                  onChange={handleAvatarPhotoUpload}
                />
                <Camera size={12} strokeWidth={2.2} />
                <span className="camera-plus-dot" aria-hidden="true">
                  <Plus size={8} strokeWidth={3} />
                </span>
              </label>
            </div>
            <div className="profile-pop-identity">
              <span className="profile-pop-role">
                {user.role === "instructor" ? (
                  <>
                    <ShieldCheck size={12} /> Ustoz / Admin
                  </>
                ) : (
                  <>
                    <GraduationCap size={12} /> Öquvçi profili
                  </>
                )}
              </span>
              <strong>{user.name}</strong>
              <small>{user.email || user.contact}</small>
            </div>
          </div>

          <div className="profile-pop-section">
            <div className="profile-pop-row-label">
              <span>Profil rangi</span>
              <div className="profile-swatch-row" role="group" aria-label="Profil rangi">
                {AVATAR_PRESETS.map((preset) => {
                  const isActive =
                    (user.avatarTheme ??
                      (user.role === "instructor" ? "cobalt" : "ocean")) ===
                    preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      className={`profile-swatch-btn ${isActive ? "is-active" : ""}`}
                      style={{ background: preset.gradient }}
                      onClick={() => handleAvatarPresetChange(preset.id)}
                      aria-label={`${preset.label} rangini tanlaş`}
                      title={preset.label}
                    >
                      {isActive && <Check size={11} />}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              className="profile-pop-theme-row"
              onClick={onToggleTheme}
            >
              <span>
                {theme === "light" ? <Moon size={15} /> : <Sun size={15} />}
                Köriniş rejimi
              </span>
              <strong>{theme === "light" ? "Kunduzgi" : "Tungi"}</strong>
            </button>
          </div>

          {user.role === "student" && (
            <div className="profile-pop-course-note">
              <span>Tanlangan yönaliş: {selectedCourse.title}</span>
              <small>
                {hasPurchased
                  ? "Umrbod kiriş faol · Barça darslar oçiq"
                  : "1 marta tölov qilinadi · Umrbod kiriş"}
              </small>
            </div>
          )}

          <nav className="profile-pop-links" aria-label="Profil bölimlari">
            <Link
              href="/profile?tab=passport"
              className="profile-pop-link"
              role="menuitem"
              onClick={closeMenu}
            >
              <Sparkles size={15} />
              <span>LEVEL Pasport va Bezaklar</span>
              <ArrowRight size={14} className="pop-link-arrow" />
            </Link>
            <Link
              href="/profile/settings"
              className="profile-pop-link"
              role="menuitem"
              onClick={closeMenu}
            >
              <SlidersHorizontal size={15} />
              <span>Profil sozlamalari</span>
              <ArrowRight size={14} className="pop-link-arrow" />
            </Link>
            <Link
              href="/profile?tab=courses"
              className="profile-pop-link"
              role="menuitem"
              onClick={closeMenu}
            >
              <BookOpen size={15} />
              <span>Mening kurslarim</span>
              <ArrowRight size={14} className="pop-link-arrow" />
            </Link>
            <Link
              href="/leaderboard"
              className="profile-pop-link"
              role="menuitem"
              onClick={closeMenu}
            >
              <Trophy size={15} />
              <span>Öquvçilar reytingi</span>
              <ArrowRight size={14} className="pop-link-arrow" />
            </Link>
            {user.role === "instructor" && (
              <>
                <Link
                  href="/admin"
                  className="profile-pop-link"
                  role="menuitem"
                  onClick={closeMenu}
                >
                  <ShieldCheck size={15} />
                  <span>Admin paneli</span>
                  <ArrowRight size={14} className="pop-link-arrow" />
                </Link>
                <Link
                  href="/portal"
                  className="profile-pop-link"
                  role="menuitem"
                  onClick={closeMenu}
                >
                  <UserCheck size={15} />
                  <span>Ustoz paneli</span>
                  <ArrowRight size={14} className="pop-link-arrow" />
                </Link>
              </>
            )}
          </nav>

          <div className="profile-pop-foot">
            <button
              type="button"
              className="profile-pop-logout"
              onClick={handleSignOut}
            >
              <LogOut size={15} /> Hisobdan çiqiş
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
