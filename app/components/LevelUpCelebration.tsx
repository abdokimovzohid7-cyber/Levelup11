"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Award, Crown, Sparkles, Trophy, X, Zap } from "lucide-react";
import {
  PORTAL_GAMIFICATION_EVENT,
  computeLevelFromXp,
  loadLocalGamification,
  loadPortalUser,
} from "@/lib/academy-data";

export type CelebrationKind =
  | "level_up"
  | "course_unlocked"
  | "certificate"
  | "trainer_win"
  | "cosmetic_unlock";

export interface LevelUpCelebrationPayload {
  kind: CelebrationKind;
  kicker?: string;
  title: string;
  subtitle: string;
  badgeText?: string;
  levelNumber?: number;
}

export const LEVEL_CELEBRATION_EVENT = "level-academy-celebration-trigger";
const LAST_SEEN_LEVEL_KEY = "level-academy-last-seen-level-v1";

export function dispatchLevelUpCelebration(
  payload: LevelUpCelebrationPayload,
): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<LevelUpCelebrationPayload>(LEVEL_CELEBRATION_EVENT, {
      detail: payload,
    }),
  );
}

function playCelebrationFanfare(kind: CelebrationKind): void {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const notes =
      kind === "level_up" || kind === "certificate"
        ? [523.25, 659.25, 783.99, 1046.5, 1318.51]
        : [440, 554.37, 659.25, 880];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === notes.length - 1 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.08 + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.45);
    });

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1200);
  } catch {
    // Audio playback optional
  }
}

export default function LevelUpCelebration() {
  const [active, setActive] = useState<(LevelUpCelebrationPayload & { id: number }) | null>(null);
  const timerRef = useRef<number | null>(null);

  const trigger = useCallback((payload: LevelUpCelebrationPayload) => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }
    const id = Date.now();
    setActive({ ...payload, id });
    playCelebrationFanfare(payload.kind);
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate?.([22, 40, 35]);
    }
    timerRef.current = window.setTimeout(() => {
      setActive((prev) => (prev?.id === id ? null : prev));
    }, 4800);
  }, []);

  const dismiss = useCallback(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setActive(null);
  }, []);

  useEffect(() => {
    const onCustom = (ev: Event) => {
      const detail = (ev as CustomEvent<LevelUpCelebrationPayload>).detail;
      if (detail?.title) trigger(detail);
    };

    const checkLevelProgress = () => {
      try {
        const user = loadPortalUser();
        if (!user) return;
        const uid =
          (user.id || user.email || user.contact || "local-student")
            .trim()
            .replace(/[^a-zA-Z0-9_\-]/g, "-")
            .slice(0, 120) || "local-student";
        const gam = loadLocalGamification(uid);
        if (!gam) return;
        const levelInfo = computeLevelFromXp(gam.xp);
        const key = `${LAST_SEEN_LEVEL_KEY}:${uid}`;
        const prevRaw = window.localStorage.getItem(key);
        if (prevRaw === null) {
          window.localStorage.setItem(key, String(levelInfo.level));
          return;
        }
        const prevLevel = Number(prevRaw) || 1;
        if (levelInfo.level > prevLevel) {
          window.localStorage.setItem(key, String(levelInfo.level));
          trigger({
            kind: "level_up",
            kicker: "DARAJA KÖTARILDI",
            title: `${levelInfo.level}-Daraja · ${levelInfo.title}`,
            subtitle: `Tabriklaymiz! Siz ${gam.xp.toLocaleString("ru-RU")} XP töplab yangi bosqiçga ötdingiz.`,
            badgeText: `LEVEL ${levelInfo.level}`,
            levelNumber: levelInfo.level,
          });
        }
      } catch {
        // Non-fatal
      }
    };

    checkLevelProgress();
    window.addEventListener(LEVEL_CELEBRATION_EVENT, onCustom);
    window.addEventListener(PORTAL_GAMIFICATION_EVENT, checkLevelProgress);
    return () => {
      window.removeEventListener(LEVEL_CELEBRATION_EVENT, onCustom);
      window.removeEventListener(PORTAL_GAMIFICATION_EVENT, checkLevelProgress);
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [trigger]);

  if (!active) return null;

  const Icon =
    active.kind === "level_up"
      ? Crown
      : active.kind === "certificate"
        ? Award
        : active.kind === "trainer_win"
          ? Zap
          : active.kind === "cosmetic_unlock"
            ? Sparkles
            : Trophy;

  return (
    <div
      key={active.id}
      className={`lvl-cel-overlay is-${active.kind}`}
      role="dialog"
      aria-live="assertive"
      aria-label={active.title}
      onClick={dismiss}
    >
      <div className="lvl-cel-rays" aria-hidden="true" />
      <div className="lvl-cel-ring" aria-hidden="true" />
      <div className="lvl-cel-sparks" aria-hidden="true">
        {Array.from({ length: 12 }).map((_, i) => (
          <span
            key={i}
            className="lvl-cel-spark"
            style={{ "--spark-i": i } as React.CSSProperties}
          />
        ))}
      </div>

      <div
        className="lvl-cel-card"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="lvl-cel-close"
          onClick={dismiss}
          aria-label="Yopiş"
        >
          <X size={16} />
        </button>

        <div className="lvl-cel-emblem">
          <Icon size={34} strokeWidth={2.2} />
          {active.badgeText && (
            <span className="lvl-cel-emblem-tag">{active.badgeText}</span>
          )}
        </div>

        <span className="lvl-cel-kicker">
          {active.kicker || "YANGI YUTUQ"}
        </span>
        <h3 className="lvl-cel-title">{active.title}</h3>
        <p className="lvl-cel-sub">{active.subtitle}</p>

        <button
          type="button"
          className="button-primary lvl-cel-btn"
          onClick={dismiss}
        >
          Davom etiş
        </button>
      </div>
    </div>
  );
}
