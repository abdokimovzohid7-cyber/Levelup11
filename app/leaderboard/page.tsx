"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Crown,
  Flame,
  Gift,
  Medal,
  Menu,
  Moon,
  RefreshCw,
  Search,
  Send,
  Shield,
  Smartphone,
  Sparkles,
  Sun,
  Trophy,
  Users,
  X,
  Zap,
} from "lucide-react";
import ViralLeaderboardSections from "@/app/components/ViralLeaderboardSections";
import { exportStoryCard9x16 } from "@/lib/story-card-export";
import { buildTelegramShareUrl } from "@/lib/viral-sharing";
import {
  GlobalSearchControl,
  HeaderProfileControl,
  NotificationBellControl,
  usePortalAuthState,
  useStickyHeaderScrolled,
} from "@/app/components/HeaderProfileMenu";
import {
  BADGE_DEFINITIONS,
  UserGamificationRecord,
  XP_DAILY_STREAK,
  XP_PER_CERTIFICATE,
  XP_PER_LESSON,
  XP_PER_QUIZ_PASS,
  XP_PERFECT_QUIZ_BONUS,
  computeLevelFromXp,
  getAvatarGradient,
  getUserInitials,
  recalculateLocalGamification,
} from "@/lib/academy-data";
import {
  loadLeaderboardFromFirestore,
  syncGamificationToFirestore,
} from "@/lib/firebase-sync";
import {
  useLeaderboard,
  useUserGamification,
  useWinterGameWallet,
} from "@/lib/use-courses";
import {
  SLEIGH_SKINS,
  WINTER_GAME_BADGES,
  getEarnedWinterBadgesFromStats,
} from "@/lib/winter-game-store";

function mergeLeaderboardRecords(
  remote: UserGamificationRecord[],
  local: UserGamificationRecord[],
  currentUserRecord: UserGamificationRecord | null,
): UserGamificationRecord[] {
  const byUid = new Map<string, UserGamificationRecord>();

  const pushRecord = (item: UserGamificationRecord) => {
    if (
      item.xp <= 0 &&
      item.lessonsCompleted <= 0 &&
      item.quizzesPassed <= 0
    ) {
      return;
    }
    const existing = byUid.get(item.uid);
    if (!existing || item.xp > existing.xp) {
      byUid.set(item.uid, item);
    }
  };

  local.forEach(pushRecord);
  remote.forEach(pushRecord);
  if (currentUserRecord) {
    pushRecord(currentUserRecord);
  }

  return Array.from(byUid.values()).sort((a, b) => {
    if (b.xp !== a.xp) return b.xp - a.xp;
    if (b.lessonsCompleted !== a.lessonsCompleted) {
      return b.lessonsCompleted - a.lessonsCompleted;
    }
    return b.streakDays - a.streakDays;
  });
}

export default function LeaderboardPage() {
  const { user, hydrated } = usePortalAuthState();
  const isScrolled = useStickyHeaderScrolled();
  const localLeaderboard = useLeaderboard();
  const userGamification = useUserGamification();
  const winterWallet = useWinterGameWallet();

  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [remoteEntries, setRemoteEntries] = useState<UserGamificationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [leaderboardTab, setLeaderboardTab] = useState<
    "xp" | "squads" | "referrals"
  >("xp");
  const [exportingRankStory, setExportingRankStory] = useState(false);
  const [clientOrigin, setClientOrigin] = useState("https://level-academy.uz");

  useEffect(() => {
    setClientOrigin(window.location.origin);
    const savedTheme = window.localStorage.getItem("level-academy-theme");
    if (savedTheme === "dark" || savedTheme === "light") {
      setTheme(savedTheme);
    }
    try {
      const sp = new URLSearchParams(window.location.search);
      const tabParam = sp.get("tab");
      if (tabParam === "squads" || sp.get("joinSquad")) {
        setLeaderboardTab("squads");
      } else if (tabParam === "referrals") {
        setLeaderboardTab("referrals");
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    window.localStorage.setItem("level-academy-theme", theme);
  }, [theme]);

  const toggleTheme = () =>
    setTheme((current) => (current === "light" ? "dark" : "light"));

  const fetchLeaderboard = useCallback(async (isManual = false) => {
    if (isManual) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    try {
      const rows = await loadLeaderboardFromFirestore(50);
      setRemoteEntries(rows);
    } catch {
      // Fall back gracefully to locally cached leaderboard entries
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchLeaderboard(false);
  }, [fetchLeaderboard]);

  useEffect(() => {
    if (!user) return;
    const res = recalculateLocalGamification(user);
    syncGamificationToFirestore(res.record).catch(() => {});
  }, [user]);

  const rankedEntries = useMemo(
    () =>
      mergeLeaderboardRecords(remoteEntries, localLeaderboard, userGamification),
    [remoteEntries, localLeaderboard, userGamification],
  );

  const isCurrentUserEntry = useCallback(
    (entry: UserGamificationRecord) => {
      if (!user && !userGamification) return false;
      if (userGamification?.uid && entry.uid === userGamification.uid) {
        return true;
      }
      if (user?.id && entry.uid === user.id) return true;
      if (
        user?.name &&
        entry.displayName.trim().toLowerCase() === user.name.trim().toLowerCase()
      ) {
        return true;
      }
      return false;
    },
    [user, userGamification],
  );

  const myRankIndex = useMemo(
    () => rankedEntries.findIndex((entry) => isCurrentUserEntry(entry)),
    [rankedEntries, isCurrentUserEntry],
  );

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filteredWithRanks = useMemo(() => {
    const mapped = rankedEntries.map((entry, idx) => ({
      entry,
      rank: idx + 1,
    }));
    if (!normalizedSearch) return mapped;
    return mapped.filter(({ entry }) =>
      entry.displayName.toLowerCase().includes(normalizedSearch),
    );
  }, [rankedEntries, normalizedSearch]);

  const showPodium = !normalizedSearch && rankedEntries.length > 0;
  const podiumEntries = showPodium ? rankedEntries.slice(0, 3) : [];
  const tableRows = showPodium ? filteredWithRanks.slice(3) : filteredWithRanks;

  const myXp = userGamification?.xp ?? 0;
  const myLevelInfo = computeLevelFromXp(myXp);
  const myXpRemaining = Math.max(0, myLevelInfo.nextLevelXp - myXp);
  const myStreak = userGamification?.streakDays ?? 0;
  const myBadgesCount = userGamification?.badges?.length ?? 0;
  const myWinterBadges = useMemo(
    () =>
      winterWallet
        ? getEarnedWinterBadgesFromStats({
            totalRuns: winterWallet.totalRuns,
            totalDeliveries: winterWallet.totalDeliveries,
            bestScore: winterWallet.bestScore,
            totalVipDeliveries: winterWallet.totalVipDeliveries,
            bestCombo: winterWallet.bestCombo,
            unlockedSkinsCount: winterWallet.unlockedSkins?.length ?? 1,
          })
        : [],
    [winterWallet],
  );
  const myActiveSkin =
    SLEIGH_SKINS.find((s) => s.id === (winterWallet?.selectedSkin ?? "classic")) ??
    SLEIGH_SKINS[0];

  return (
    <main id="top" className="leaderboard-page-main">
      <div className="site-background" aria-hidden="true" />

      <div className="announcement">
        <Trophy size={14} /> LEVEL Academy öquvçilar reytingi — darslar va
        testlar orqali XP yiğing <ArrowRight size={14} />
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
          <Link href="/#bundles">Paketlar</Link>
          <Link href="/teachers">Ustozlar</Link>
          <Link href="/leaderboard" className="is-active-nav">
            Reyting
          </Link>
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
              theme === "light"
                ? "Tungi rejimga ötiş"
                : "Kunduzgi rejimga ötiş"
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
          <Link href="/#bundles" onClick={() => setMobileOpen(false)}>
            Paketlar
          </Link>
          <Link href="/teachers" onClick={() => setMobileOpen(false)}>
            Ustozlar
          </Link>
          <Link
            href="/leaderboard"
            className="is-active-nav"
            onClick={() => setMobileOpen(false)}
          >
            Reyting (Leaderboard)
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
          <button
            className="mobile-theme-toggle"
            type="button"
            onClick={toggleTheme}
          >
            {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
            {theme === "light" ? "Tungi rejim" : "Kunduzgi rejim"}
          </button>
          {user?.role === "instructor" && (
            <Link
              className="mobile-nav-cta"
              href="/admin"
              onClick={() => setMobileOpen(false)}
            >
              Admin paneli <ArrowRight size={15} />
            </Link>
          )}
        </nav>
      </header>

      <section className="section-wrap leaderboard-page-section">
        <div className="leaderboard-hero-head">
          <div className="leaderboard-hero-copy">
            <div className="leaderboard-breadcrumb">
              <Link href="/" className="leaderboard-back-link">
                <ArrowLeft size={14} /> Boş sahifaga qaytiş
              </Link>
            </div>
            <div className="section-kicker">05 / ÖQUVÇILAR REYTINGI</div>
            <h1>
              Eng faol öquvçilar <span>Leaderboard</span>
            </h1>
            <p>
              Darslarni yakunlaş, testlardan muvaffaqiyatli ötiş va kunlik
              seriyalar orqali XP yiğing. TOP öquvçilar qatoriga qöşilib
              bilimingizni natijaga aylantiring.
            </p>
          </div>

          <div className="leaderboard-hero-actions">
            <div className="leaderboard-stat-chip">
              <Users size={15} />
              <span>
                Faol iştirakçilar:{" "}
                <strong>{rankedEntries.length}</strong>
              </span>
            </div>

            <div className="leaderboard-cta-group">
              <button
                type="button"
                className="leaderboard-refresh-btn"
                onClick={() => fetchLeaderboard(true)}
                disabled={refreshing}
              >
                <RefreshCw
                  size={15}
                  className={refreshing ? "spin-icon" : ""}
                />
                {refreshing ? "Yangilanmoqda..." : "Yangilaş"}
              </button>

              {hydrated && user ? (
                <Link
                  href="/xp"
                  className="button-primary leaderboard-primary-cta"
                >
                  <Sparkles size={15} /> Mening XP va nişonlarim{" "}
                  <ArrowRight size={15} />
                </Link>
              ) : (
                <Link
                  href="/register"
                  className="button-primary leaderboard-primary-cta"
                >
                  <Trophy size={15} /> Reytingga qöşiliş{" "}
                  <ArrowRight size={15} />
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Signed-in Student / Instructor Personal Rank Summary */}
        {hydrated && user ? (
          <div className="leaderboard-my-card">
            <div className="leaderboard-my-identity">
              <div
                className="leaderboard-my-avatar"
                style={
                  user.avatarUrl
                    ? undefined
                    : {
                        background: getAvatarGradient(
                          user.avatarTheme ??
                            (user.role === "instructor" ? "cobalt" : "ocean"),
                        ),
                      }
                }
              >
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.name} />
                ) : (
                  <span>{getUserInitials(user.name)}</span>
                )}
              </div>

              <div>
                <span className="leaderboard-my-kicker">
                  SIZNING JORIY NATIJANGIZ
                </span>
                <h2>{user.name}</h2>
                <p>
                  {myLevelInfo.level}-daraja · {myLevelInfo.title}
                </p>
              </div>
            </div>

            <div className="leaderboard-my-progress">
              <div className="leaderboard-my-progress-top">
                <span>Keyingi darajaga ({myLevelInfo.level + 1}-daraja)</span>
                <strong>
                  {myXpRemaining > 0
                    ? `yana ${myXpRemaining.toLocaleString("ru-RU")} XP`
                    : "Maksimal daraja!"}
                </strong>
              </div>
              <div
                className="xp-bar-track"
                role="progressbar"
                aria-valuenow={myLevelInfo.progressPercent}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="xp-bar-fill"
                  style={{ width: `${myLevelInfo.progressPercent}%` }}
                />
              </div>
            </div>

            <div className="leaderboard-my-metrics">
              <div className="leaderboard-metric-box">
                <small>Örningiz</small>
                <strong>
                  {myRankIndex >= 0 ? `#${myRankIndex + 1}` : "—"}
                </strong>
              </div>
              <div className="leaderboard-metric-box">
                <small>Jami XP</small>
                <strong>{myXp.toLocaleString("ru-RU")}</strong>
              </div>
              <div className="leaderboard-metric-box">
                <small>Seriya</small>
                <strong>
                  <Flame size={14} /> {myStreak} kun
                </strong>
              </div>
              <div className="leaderboard-metric-box">
                <small>Nişonlar</small>
                <strong>
                  {myBadgesCount + myWinterBadges.length}/
                  {BADGE_DEFINITIONS.length + WINTER_GAME_BADGES.length}
                </strong>
              </div>
            </div>

            <div className="leaderboard-my-share-row">
              <button
                type="button"
                className="header-login is-story-btn"
                disabled={exportingRankStory}
                onClick={async () => {
                  setExportingRankStory(true);
                  try {
                    await exportStoryCard9x16({
                      theme: "rank",
                      kicker: "LEVEL ACADEMY REYTINGI",
                      headline:
                        myRankIndex >= 0
                          ? `TOP #${myRankIndex + 1} Örin!`
                          : `${myLevelInfo.level}-Daraja · ${myLevelInfo.title}`,
                      subheadline: `${myXp.toLocaleString("ru-RU")} XP · ${myStreak} kunlik faollik seriyasi`,
                      studentName: user.name,
                      initials: getUserInitials(user.name),
                      badgeText:
                        myRankIndex >= 0 ? `RANK #${myRankIndex + 1}` : `LVL ${myLevelInfo.level}`,
                      stats: [
                        { label: "Reyting", value: myRankIndex >= 0 ? `#${myRankIndex + 1}` : "TOP" },
                        { label: "Jami XP", value: `${myXp.toLocaleString("ru-RU")}` },
                        { label: "Seriya", value: `${myStreak} kun` },
                        { label: "Nişonlar", value: `${myBadgesCount + myWinterBadges.length} ta` },
                      ],
                      footerNote: "Reytingda men bilan bellaş!",
                      qrSeed: `rank:${user.id}:${myXp}`,
                      fileName: "level-story-rank.png",
                    });
                  } finally {
                    setExportingRankStory(false);
                  }
                }}
              >
                <Smartphone size={14} />{" "}
                {exportingRankStory ? "Stories..." : "Stories (9:16)"}
              </button>
              <a
                href={buildTelegramShareUrl(
                  `${clientOrigin}/leaderboard`,
                  `🏆 Men LEVEL Academy reytingida ${myRankIndex >= 0 ? `#${myRankIndex + 1}-örindaman` : `${myLevelInfo.level}-darajadaman`} (${myXp.toLocaleString("ru-RU")} XP)! Sen ham qöşil va bellaş:`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="header-login is-tg-btn"
              >
                <Send size={14} /> Telegramda ulaşiş
              </a>
            </div>
          </div>
        ) : (
          hydrated && (
            <div className="leaderboard-guest-banner">
              <div className="leaderboard-guest-copy">
                <Crown size={18} />
                <div>
                  <strong>Siz ham reytingda qatnaşing!</strong>
                  <p>
                    Bepul röyxatdan öting, darslar va testlarni bajaring hamda
                    TOP-10 öquvçilar safiga kiring.
                  </p>
                </div>
              </div>
              <div className="leaderboard-guest-actions">
                <Link href="/login" className="header-login">
                  Kiriş
                </Link>
                <Link href="/register" className="button-primary">
                  Boşlaş <ArrowRight size={15} />
                </Link>
              </div>
            </div>
          )
        )}

        {/* Leaderboard Mode Tabs: XP | Weekly Squads (Clans) | Top Inviters */}
        <div
          className="leaderboard-mode-tabs"
          role="tablist"
          aria-label="Reyting bölimlari"
        >
          <button
            type="button"
            role="tab"
            aria-selected={leaderboardTab === "xp"}
            className={`leaderboard-mode-tab ${leaderboardTab === "xp" ? "is-active" : ""}`}
            onClick={() => setLeaderboardTab("xp")}
          >
            <Trophy size={15} /> XP Reytingi
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={leaderboardTab === "squads"}
            className={`leaderboard-mode-tab ${leaderboardTab === "squads" ? "is-active" : ""}`}
            onClick={() => setLeaderboardTab("squads")}
          >
            <Shield size={15} /> Jamoalar (Klanlar)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={leaderboardTab === "referrals"}
            className={`leaderboard-mode-tab ${leaderboardTab === "referrals" ? "is-active" : ""}`}
            onClick={() => setLeaderboardTab("referrals")}
          >
            <Gift size={15} /> Eng faol taklifçilar
          </button>
        </div>

        {leaderboardTab !== "xp" && (
          <ViralLeaderboardSections
            activeTab={leaderboardTab}
            user={user}
            myXp={myXp}
          />
        )}

        {leaderboardTab === "xp" && (
          <>
        {/* Top 3 Podium */}
        {loading && rankedEntries.length === 0 ? (
          <div className="leaderboard-loading-grid" aria-busy="true">
            <div className="leaderboard-skeleton-card" />
            <div className="leaderboard-skeleton-card is-tall" />
            <div className="leaderboard-skeleton-card" />
          </div>
        ) : (
          showPodium && (
            <section
              className="leaderboard-podium-grid"
              aria-label="TOP 3 öquvçilar"
            >
              {podiumEntries.map((entry, idx) => {
                const rank = idx + 1;
                const levelInfo = computeLevelFromXp(entry.xp);
                const isMe = isCurrentUserEntry(entry);
                return (
                  <article
                    key={entry.uid}
                    className={`leaderboard-podium-card is-podium-${rank} ${
                      isMe ? "is-current-user" : ""
                    }`}
                  >
                    <div className="leaderboard-podium-top">
                      <span className="leaderboard-podium-medal">
                        {rank === 1 ? (
                          <Crown size={16} />
                        ) : (
                          <Medal size={16} />
                        )}
                        #{rank} ÖRIN
                      </span>
                      {isMe && <span className="leaderboard-me-tag">Siz</span>}
                    </div>

                    <div
                      className="leaderboard-podium-avatar"
                      style={{
                        background: getAvatarGradient(entry.avatarTheme),
                      }}
                    >
                      {getUserInitials(entry.displayName)}
                    </div>

                    <h3 title={entry.displayName}>{entry.displayName}</h3>
                    <p className="leaderboard-podium-level">
                      {entry.level}-daraja · {levelInfo.title}
                    </p>

                    <div className="leaderboard-podium-xp">
                      <Zap size={15} />
                      <span>{entry.xp.toLocaleString("ru-RU")} XP</span>
                    </div>

                    <div className="leaderboard-podium-stats">
                      <span>
                        <BookOpen size={13} /> {entry.lessonsCompleted} dars
                      </span>
                      <span>
                        <Flame size={13} /> {entry.streakDays} kun
                      </span>
                      <span>
                        <Award size={13} />{" "}
                        {entry.badges.length + (isMe ? myWinterBadges.length : 0)} nişon
                      </span>
                    </div>
                  </article>
                );
              })}
            </section>
          )
        )}

        {/* 3D Kuryer Achievement Badges Showcase Strip */}
        <section
          className="lb-winter-badges-card"
          aria-label="Yangi Yil Kuryeri 3D yutuq nişonlari"
        >
          <div className="lb-winter-badges-head">
            <div>
              <span className="section-kicker">
                <Sparkles size={13} /> YANGI YIL KURYERI 3D · YUTUQ NIŞONLARI
              </span>
              <h3>
                3D Kuryer nişonlaringiz ({myWinterBadges.length}/{WINTER_GAME_BADGES.length})
              </h3>
              <p>
                Faol 3D çana: <strong>{myActiveSkin.name}</strong> · Eng yaxşi rekord:{" "}
                <strong>{(winterWallet?.bestScore ?? 0).toLocaleString("ru-RU")} ball</strong>
              </p>
            </div>
            <Link href="/winter-game" className="button-primary">
              <Trophy size={15} /> Garaj va Öyin <ArrowRight size={14} />
            </Link>
          </div>
          <div className="profile-winter-badges-strip">
            {WINTER_GAME_BADGES.map((badge) => {
              const unlocked = myWinterBadges.some((b) => b.id === badge.id);
              return (
                <div
                  key={badge.id}
                  className={`profile-winter-badge-chip${unlocked ? " is-unlocked" : " is-locked"}`}
                  title={badge.description}
                  style={
                    unlocked
                      ? {
                          borderColor: badge.accentColor,
                          boxShadow: `0 6px 18px -8px ${badge.glowColor}`,
                        }
                      : undefined
                  }
                >
                  <Award
                    size={13}
                    style={{ color: unlocked ? badge.accentColor : undefined }}
                  />
                  <span>{badge.title}</span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Full Ranking List */}
        <section
          className="leaderboard-board-card"
          aria-label="Öquvçilar umumiy reytingi"
        >
          <div className="leaderboard-toolbar">
            <div>
              <h2>
                {showPodium && rankedEntries.length > 3
                  ? "Barça iştirakçilar"
                  : "Reyting jadvali"}
              </h2>
              <p>
                {rankedEntries.length > 0
                  ? `Jami ${rankedEntries.length} nafar faol öquvçi XP böyiça tartiblangan`
                  : "Faollik qayd etilişi bilan öquvçilar röyxati şu yerda körinadi"}
              </p>
            </div>

            <div className="leaderboard-search-box">
              <Search size={15} className="leaderboard-search-icon" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ism böyiça qidiriş..."
                aria-label="Reytingdan ism böyiça qidiriş"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="leaderboard-search-clear"
                  onClick={() => setSearchQuery("")}
                  aria-label="Qidiruvni tozalaş"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>

          {!loading && rankedEntries.length === 0 ? (
            <div className="leaderboard-empty-state">
              Hozirça reytingda yozuvlar yöq. Darslar va testlarni yakunlab
              birinçi örinni egallang!
            </div>
          ) : filteredWithRanks.length === 0 ? (
            <div className="leaderboard-empty-state">
              “{searchQuery}” böyiça öquvçi topilmadi. Boşqa ism bilan
              qidirib köring.
            </div>
          ) : tableRows.length === 0 ? (
            <div className="leaderboard-top3-only-note">
              Hozirça TOP-3 yetakçilar körsatilmoqda. Yangi öquvçilar XP
              yiğişi bilan umumiy röyxat kengayadi.
            </div>
          ) : (
            <div className="leaderboard-full-list">
              {tableRows.map(({ entry, rank }) => {
                const isMe = isCurrentUserEntry(entry);
                const levelInfo = computeLevelFromXp(entry.xp);
                return (
                  <div
                    key={entry.uid}
                    className={`leaderboard-row leaderboard-full-row ${
                      isMe ? "is-current-user" : ""
                    } ${rank <= 3 ? `is-rank-${rank}` : ""}`}
                  >
                    <span className="leaderboard-rank">#{rank}</span>
                    <span
                      className="leaderboard-avatar"
                      style={{
                        background: getAvatarGradient(entry.avatarTheme),
                      }}
                    >
                      {getUserInitials(entry.displayName)}
                    </span>

                    <div className="leaderboard-info">
                      <strong>
                        {entry.displayName}
                        {isMe && <em className="leaderboard-me-tag">Siz</em>}
                      </strong>
                      <small>
                        {entry.level}-daraja ({levelInfo.title}) ·{" "}
                        {entry.lessonsCompleted} dars · {entry.quizzesPassed}{" "}
                        test · {entry.streakDays} kun seriya ·{" "}
                        {entry.badges.length} nişon
                      </small>
                    </div>

                    <span className="leaderboard-xp">
                      {entry.xp.toLocaleString("ru-RU")} XP
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* XP Rules Guide Strip */}
        <section
          className="leaderboard-xp-guide"
          aria-label="XP yiğiş qoidalari"
        >
          <div className="leaderboard-xp-guide-copy">
            <span className="section-kicker">XP QOIDALARI</span>
            <h3>Reytingda qanday kötariliş mumkin?</h3>
            <p>
              Har bir tugallangan video dars, muvaffaqiyatli test va kunlik
              muntazamlik hisobingizga avtomatik XP qöşadi.
            </p>
          </div>

          <div className="leaderboard-xp-pills">
            <span>Dars yakunlaş +{XP_PER_LESSON} XP</span>
            <span>Test topşiriş +{XP_PER_QUIZ_PASS} XP</span>
            <span>100% test natijasi +{XP_PERFECT_QUIZ_BONUS} XP</span>
            <span>Kunlik seriya +{XP_DAILY_STREAK} XP</span>
            <span>Sertifikat oliş +{XP_PER_CERTIFICATE} XP</span>
          </div>

          <Link href="/#courses" className="button-primary">
            Kurslarni köriş <ArrowRight size={15} />
          </Link>
        </section>
          </>
        )}
      </section>

      <footer className="footer">
        <Link className="brand level-brand" href="/">
          <img
            className="level-logo-image footer-level-logo"
            src="/images/level-academy-logo.png"
            alt="LEVEL Academy"
          />
        </Link>
        <span>© 2026 LEVEL Academy · Barça huquqlar himoyalangan</span>
        <Link href="/">Boş sahifaga qaytiş</Link>
      </footer>
    </main>
  );
}
