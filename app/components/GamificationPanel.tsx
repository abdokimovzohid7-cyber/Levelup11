"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Crown,
  Flame,
  Layers,
  Lock,
  PlayCircle,
  Sparkles,
  Star,
  Trophy,
  Zap,
} from "lucide-react";
import {
  BADGE_DEFINITIONS,
  BadgeDefinition,
  PortalUser,
  XP_DAILY_STREAK,
  XP_PER_CERTIFICATE,
  XP_PER_LESSON,
  XP_PER_QUIZ_PASS,
  XP_PERFECT_QUIZ_BONUS,
  computeLevelFromXp,
  getAvatarGradient,
  getLocalDateKey,
  getUserInitials,
  recalculateLocalGamification,
} from "@/lib/academy-data";
import {
  loadLeaderboardFromFirestore,
  syncGamificationToFirestore,
} from "@/lib/firebase-sync";
import { useLeaderboard, useUserGamification } from "@/lib/use-courses";

interface GamificationPanelProps {
  user: PortalUser;
  compact?: boolean;
}

function renderBadgeIcon(iconKey: BadgeDefinition["iconKey"]) {
  switch (iconKey) {
    case "play":
      return <PlayCircle size={19} />;
    case "check":
      return <CheckCircle2 size={19} />;
    case "star":
      return <Star size={19} />;
    case "flame":
      return <Flame size={19} />;
    case "zap":
      return <Zap size={19} />;
    case "layers":
      return <Layers size={19} />;
    case "award":
      return <Award size={19} />;
    case "trophy":
      return <Trophy size={19} />;
  }
}

export default function GamificationPanel({
  user,
  compact = false,
}: GamificationPanelProps) {
  const gamification = useUserGamification();
  const leaderboard = useLeaderboard();
  const [loadingBoard, setLoadingBoard] = useState(false);

  useEffect(() => {
    const res = recalculateLocalGamification(user);
    syncGamificationToFirestore(res.record).catch(() => {});

    let active = true;
    setLoadingBoard(true);
    loadLeaderboardFromFirestore(15)
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingBoard(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const xp = gamification?.xp ?? 0;
  const levelInfo = computeLevelFromXp(xp);
  const streakDays = gamification?.streakDays ?? 0;
  const longestStreak = gamification?.longestStreak ?? 0;
  const todayKey = getLocalDateKey();
  const activeToday = gamification?.lastActiveDate === todayKey;
  const unlockedSet = new Set(gamification?.badges ?? []);
  const xpRemaining = Math.max(0, levelInfo.nextLevelXp - xp);

  return (
    <section className="gamification-panel" aria-label="XP, nişonlar va reyting">
      <div className="gamification-hero-grid">
        <div className="xp-progress-card">
          <div className="xp-card-top">
            <span className="xp-level-pill">
              <Sparkles size={13} /> {levelInfo.level}-DARAJA
            </span>
            <strong className="xp-total-badge">{xp.toLocaleString("ru-RU")} XP</strong>
          </div>

          <h3>{levelInfo.title}</h3>
          <p className="xp-next-hint">
            Keyingi darajaga ({levelInfo.level + 1}-daraja) yana{" "}
            <strong>{xpRemaining} XP</strong> qoldi
          </p>

          <div
            className="xp-bar-track"
            role="progressbar"
            aria-valuenow={levelInfo.progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="xp-bar-fill"
              style={{ width: `${levelInfo.progressPercent}%` }}
            />
          </div>

          <div className="xp-rules-chips">
            <span>Dars +{XP_PER_LESSON} XP</span>
            <span>Test +{XP_PER_QUIZ_PASS} XP</span>
            <span>100% +{XP_PERFECT_QUIZ_BONUS} XP</span>
            <span>Kunlik +{XP_DAILY_STREAK} XP</span>
            <span>Sertifikat +{XP_PER_CERTIFICATE} XP</span>
          </div>
        </div>

        <div className={`streak-card ${activeToday ? "is-lit" : ""}`}>
          <div className="streak-head">
            <div className="streak-flame-orb" aria-hidden="true">
              <Flame size={22} />
            </div>
            <div>
              <span>Kunlik seriya</span>
              <strong>{streakDays} kun</strong>
            </div>
            <small className="streak-best-pill">
              Rekord: {longestStreak} kun
            </small>
          </div>

          <p className="streak-status-note">
            {activeToday
              ? "Bugungi öquv faolligingiz qayd etildi! Ertaga ham davom eting."
              : "Bugun kamida 1 ta dars yoki test topşiring va seriyani davom ettiring."}
          </p>

          <div className="gamification-mini-metrics">
            <div>
              <small>Darslar</small>
              <strong>{gamification?.lessonsCompleted ?? 0}</strong>
            </div>
            <div>
              <small>Testlar</small>
              <strong>{gamification?.quizzesPassed ?? 0}</strong>
            </div>
            <div>
              <small>100% test</small>
              <strong>{gamification?.perfectQuizzes ?? 0}</strong>
            </div>
            <div>
              <small>Sertifikat</small>
              <strong>{gamification?.certificatesCount ?? 0}</strong>
            </div>
          </div>
        </div>
      </div>

      {!compact && (
        <div className="gamification-lower-grid">
          <div className="gamification-subcard">
            <div className="gamification-subhead">
              <span className="section-kicker">
                <Trophy size={13} /> YUTUQLAR VA NIŞONLAR
              </span>
              <span className="badges-count-pill">
                {unlockedSet.size} / {BADGE_DEFINITIONS.length} oçilgan
              </span>
            </div>

            <div className="badges-showcase-grid">
              {BADGE_DEFINITIONS.map((badge) => {
                const unlocked = unlockedSet.has(badge.id);
                return (
                  <div
                    key={badge.id}
                    className={`badge-tile tone-${badge.tone} ${
                      unlocked ? "is-unlocked" : "is-locked"
                    }`}
                  >
                    <div className="badge-tile-icon">
                      {unlocked ? renderBadgeIcon(badge.iconKey) : <Lock size={17} />}
                    </div>
                    <div className="badge-tile-body">
                      <div className="badge-tile-title-row">
                        <strong>{badge.title}</strong>
                        {unlocked && <span>Oçilgan</span>}
                      </div>
                      <p>{unlocked ? badge.description : badge.criteriaHint}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="leaderboard-card gamification-subcard">
            <div className="gamification-subhead">
              <span className="section-kicker">
                <Crown size={13} /> ENG FAOL ÖQUVÇILAR REYTINGI
              </span>
              <div className="leaderboard-head-right">
                {loadingBoard && (
                  <small className="leaderboard-sync-hint">Yangilanmoqda...</small>
                )}
                <Link href="/leaderboard" className="leaderboard-view-all-link">
                  Töliq reyting <ArrowRight size={13} />
                </Link>
              </div>
            </div>

            {leaderboard.length === 0 ? (
              <div className="leaderboard-empty-state">
                Hozirça reytingda yozuvlar yöq. Darslarni va testlarni yakunlab
                birinçi örinni egallang!
              </div>
            ) : (
              <div className="leaderboard-list">
                {leaderboard.slice(0, 10).map((entry, idx) => {
                  const rank = idx + 1;
                  const isMe =
                    gamification?.uid === entry.uid ||
                    user.id === entry.uid ||
                    user.name.trim().toLowerCase() ===
                      entry.displayName.trim().toLowerCase();
                  return (
                    <div
                      key={entry.uid}
                      className={`leaderboard-row ${isMe ? "is-current-user" : ""} ${
                        rank <= 3 ? `is-rank-${rank}` : ""
                      }`}
                    >
                      <span className="leaderboard-rank">#{rank}</span>
                      <span
                        className="leaderboard-avatar"
                        style={{ background: getAvatarGradient(entry.avatarTheme) }}
                      >
                        {getUserInitials(entry.displayName)}
                      </span>
                      <div className="leaderboard-info">
                        <strong>
                          {entry.displayName}
                          {isMe && <em className="leaderboard-me-tag">Siz</em>}
                        </strong>
                        <small>
                          {entry.level}-daraja · {entry.streakDays} kun seriya ·{" "}
                          {entry.badges.length} nişon
                        </small>
                      </div>
                      <span className="leaderboard-xp">{entry.xp.toLocaleString("ru-RU")} XP</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
