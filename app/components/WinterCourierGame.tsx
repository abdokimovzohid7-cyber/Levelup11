"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CalendarClock,
  Candy,
  Check,
  Clock,
  Copy,
  Crown,
  Flame,
  Gauge,
  Gift,
  Heart,
  Lock,
  Magnet,
  PackageCheck,
  Palette,
  Play,
  RotateCcw,
  Share2,
  ShieldAlert,
  Snowflake,
  Sparkles,
  Swords,
  Tag,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from "lucide-react";
import { auth } from "@/lib/firebase-client";
import {
  loadWinterGameLeaderboardFromFirestore,
  syncWinterGameLeaderboardToFirestore,
  syncWinterGameWalletToFirestore,
} from "@/lib/firebase-sync";
import { useWinterGameWallet } from "@/lib/use-courses";
import { winterGameAudio } from "@/lib/winter-game-audio";
import {
  CourierEngineController,
  CourierHudSnapshot,
  mountWinterCourierScene,
} from "@/lib/winter-courier-scene";
import {
  SLEIGH_SKINS,
  SleighSkinId,
  WINTER_GAME_BADGES,
  WINTER_PROMO_TIERS,
  WinterGameBadgeDefinition,
  WinterGameLeaderboardEntry,
  getActiveGameCoupons,
  getEarnedWinterBadgesFromStats,
  getJan1CountdownInfo,
  getRemainingDailyCoinRuns,
  getWalletBadgeProgress,
  grantShareBonusRun,
  loadLocalWinterLeaderboard,
  loadWinterGameWallet,
  recordWinterGameRunResult,
  redeemCoinsForPromoTier,
  toggleWinterGameSoundPref,
  unlockOrSelectSleighSkin,
} from "@/lib/winter-game-store";

const INITIAL_HUD: CourierHudSnapshot = {
  phase: "ready",
  timeLeft: 50,
  score: 0,
  coinsCollected: 0,
  deliveries: 0,
  vipDeliveries: 0,
  perfectDeliveries: 0,
  combo: 1,
  maxCombo: 1,
  comboTimer: 0,
  comboMaxTimer: 6.5,
  shields: 3,
  maxShields: 3,
  boostTimer: 0,
  magnetTimer: 0,
  candyRainTimer: 0,
  giantTimer: 0,
  slowMoTimer: 0,
  turboCharge: 0,
  turboTimer: 0,
  speedKmh: 91,
  dropCooldownRatio: 0,
  reticleLocked: false,
  isCountdownUrgent: false,
  lastEventLabel: null,
  stage: 1,
  stageName: "1-bosqiç · Sokin Qiş",
  stageMultiplier: 1,
  windDir: 0,
  trainActive: false,
  trainDeliveredCount: 0,
  bossActive: false,
  bossHp: 6,
  bossMaxHp: 6,
  bossDefeated: false,
  bossPhase2: false,
  bossIncomingAttack: false,
};

export default function WinterCourierGame() {
  const wallet = useWinterGameWallet();
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CourierEngineController | null>(null);
  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    originX: number;
    originY: number;
    lastX: number;
    lastY: number;
  }>({
    active: false,
    pointerId: -1,
    originX: 0,
    originY: 0,
    lastX: 0,
    lastY: 0,
  });

  const [hud, setHud] = useState<CourierHudSnapshot>(INITIAL_HUD);
  const [touchPad, setTouchPad] = useState<{
    x: number;
    y: number;
    dx: number;
    dy: number;
  } | null>(null);
  const [practiceRun, setPracticeRun] = useState(false);
  const practiceRunRef = useRef(false);
  const [runOutcome, setRunOutcome] = useState<{
    score: number;
    coinsCollected: number;
    deliveries: number;
    vipDeliveries: number;
    maxCombo: number;
    coinsAwarded: number;
    firstRunWelcomeBonus: number;
    wasPractice: boolean;
    newlyEarnedBadges: WinterGameBadgeDefinition[];
    bossDefeated: boolean;
    duelWon: boolean;
  } | null>(null);
  const [duelTarget, setDuelTarget] = useState<{
    score: number;
    challenger: string;
  } | null>(null);
  const duelTargetRef = useRef<{ score: number; challenger: string } | null>(null);
  const [duelWonInRun, setDuelWonInRun] = useState(false);
  const duelWonInRunRef = useRef(false);
  const [displayOutcome, setDisplayOutcome] = useState<{
    score: number;
    coinsAwarded: number;
  }>({ score: 0, coinsAwarded: 0 });
  const [shopOpen, setShopOpen] = useState(false);
  const [garageOpen, setGarageOpen] = useState(false);
  const [garageTab, setGarageTab] = useState<"skins" | "badges">("skins");
  const [skinFeedback, setSkinFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [leaderboardEntries, setLeaderboardEntries] = useState<
    WinterGameLeaderboardEntry[]
  >([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [redeemFeedback, setRedeemFeedback] = useState<{
    type: "error" | "success";
    text: string;
    code?: string;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeTip, setActiveTip] = useState<number>(0);

  const countdown = useMemo(() => getJan1CountdownInfo(), []);
  const dailyRuns = useMemo(
    () =>
      wallet
        ? getRemainingDailyCoinRuns(wallet)
        : {
            remaining: 5,
            totalAllowed: 5,
            used: 0,
            snowmanBonusActive: false,
            shareBonusActive: false,
          },
    [wallet],
  );
  const activeCoupons = useMemo(
    () => (wallet ? getActiveGameCoupons(wallet) : []),
    [wallet],
  );
  const earnedBadges = useMemo(
    () =>
      wallet
        ? getEarnedWinterBadgesFromStats({
            totalRuns: wallet.totalRuns,
            totalDeliveries: wallet.totalDeliveries,
            bestScore: wallet.bestScore,
            totalVipDeliveries: wallet.totalVipDeliveries,
            bestCombo: wallet.bestCombo,
            unlockedSkinsCount: wallet.unlockedSkins?.length ?? 1,
          })
        : [],
    [wallet],
  );
  const selectedSkin: SleighSkinId = wallet?.selectedSkin ?? "classic";
  const unlockedSkins = useMemo(
    () => new Set<SleighSkinId>(wallet?.unlockedSkins ?? ["classic"]),
    [wallet],
  );

  const refreshLeaderboard = useCallback(async () => {
    setLeaderboardLoading(true);
    try {
      const list = await loadWinterGameLeaderboardFromFirestore(10);
      setLeaderboardEntries(list);
    } catch {
      setLeaderboardEntries(loadLocalWinterLeaderboard().slice(0, 10));
    } finally {
      setLeaderboardLoading(false);
    }
  }, []);

  useEffect(() => {
    setLeaderboardEntries(loadLocalWinterLeaderboard().slice(0, 10));
    refreshLeaderboard();
  }, [refreshLeaderboard]);

  // Parse Friend Duel Challenge URL params (?challengeScore=5000&challenger=Name)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const rawScore = Number(params.get("challengeScore"));
    if (Number.isFinite(rawScore) && rawScore >= 300 && rawScore <= 500000) {
      const cleanName = (params.get("challenger") || "Döstingiz")
        .trim()
        .slice(0, 24);
      const parsed = {
        score: Math.round(rawScore),
        challenger: cleanName || "Döstingiz",
      };
      duelTargetRef.current = parsed;
      setDuelTarget(parsed);
    }
  }, []);

  useEffect(() => {
    if (wallet) {
      setSoundEnabled(wallet.soundEnabled);
      winterGameAudio.setEnabled(wallet.soundEnabled);
      engineRef.current?.setSleighSkin(wallet.selectedSkin ?? "classic");
    }
  }, [wallet]);

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const controller = mountWinterCourierScene(host, {
      onHudUpdate(snapshot) {
        setHud(snapshot);
        const duel = duelTargetRef.current;
        if (
          duel &&
          snapshot.phase === "playing" &&
          !duelWonInRunRef.current &&
          snapshot.score >= duel.score
        ) {
          duelWonInRunRef.current = true;
          setDuelWonInRun(true);
          engineRef.current?.triggerChallengeWinBonus();
        }
      },
      onSoundEvent(event, meta) {
        const vibrate = (pattern: number | number[]) => {
          try {
            if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
              navigator.vibrate(pattern);
            }
          } catch {
            // Ignore unsupported haptic environments
          }
        };
        if (event === "coin") winterGameAudio.playCoin(meta?.combo ?? 1);
        else if (event === "ring") {
          winterGameAudio.playRingBoost();
          vibrate(14);
        } else if (event === "drop") {
          winterGameAudio.playGiftDrop();
          vibrate(10);
        } else if (event === "delivery") {
          winterGameAudio.playDeliveryHit();
          vibrate(18);
        } else if (event === "vipDelivery") {
          winterGameAudio.playVipDelivery();
          vibrate([18, 30, 26]);
        } else if (event === "powerup") {
          winterGameAudio.playPowerUp();
          vibrate(16);
        } else if (event === "shield") {
          winterGameAudio.playShieldRestore();
          vibrate(16);
        } else if (event === "turbo") {
          winterGameAudio.playTurboActivate();
          vibrate([20, 28, 32]);
        } else if (event === "smash") {
          winterGameAudio.playHazardSmash();
          vibrate(15);
        } else if (event === "bossAppear") {
          winterGameAudio.setBossMusicMode(true);
          winterGameAudio.playBossAppear();
          vibrate([26, 40, 26]);
        } else if (event === "bossHit") {
          winterGameAudio.playBossHit();
          vibrate([18, 20, 18]);
        } else if (event === "bossDefeat") {
          winterGameAudio.setBossMusicMode(false);
          winterGameAudio.playBossDefeat();
          vibrate([25, 30, 35, 30, 45]);
        } else if (event === "bossParry") {
          winterGameAudio.playBossParry();
          vibrate([20, 22, 34]);
        } else if (event === "perfectDrop") {
          winterGameAudio.playPerfectDrop();
          vibrate([16, 20, 26]);
        } else if (event === "timeBonus") {
          winterGameAudio.playTimeBonus();
          vibrate(16);
        } else if (event === "candyRain") {
          winterGameAudio.playCandyRain();
          vibrate([15, 22, 18]);
        } else if (event === "mysteryBox") {
          winterGameAudio.playMysteryBox();
          vibrate([18, 24, 28]);
        } else if (event === "trainWhistle") {
          winterGameAudio.playTrainWhistle();
          vibrate([22, 30, 22]);
        } else if (event === "trainHit") {
          winterGameAudio.playTrainHit();
          vibrate([18, 24, 28]);
        } else if (event === "stageUp") {
          winterGameAudio.playStageUp();
          vibrate([18, 24, 24]);
        } else if (event === "windGust") {
          winterGameAudio.playWindGust();
        } else if (event === "challengeWon") {
          winterGameAudio.playChallengeWon();
          vibrate([22, 26, 36]);
        } else if (event === "tick") winterGameAudio.playCountdownTick(meta?.secLeft ?? 5);
        else if (event === "hit") {
          winterGameAudio.playFrostHit();
          vibrate([32, 24, 32]);
        } else if (event === "finish") {
          winterGameAudio.stopMusic();
          winterGameAudio.playRunFinish();
          setTouchPad(null);
        }
      },
      onRunEnded(summary) {
        const isPractice = practiceRunRef.current;
        const saved = recordWinterGameRunResult({
          score: summary.score,
          coinsCollected: summary.coinsCollected,
          deliveriesCount: summary.deliveries,
          vipDeliveriesCount: summary.vipDeliveries,
          maxCombo: summary.maxCombo,
          isPracticeMode: isPractice,
        });
        if (auth.currentUser) {
          syncWinterGameWalletToFirestore(saved.wallet).catch(() => {});
          syncWinterGameLeaderboardToFirestore(saved.wallet)
            .then(() => refreshLeaderboard())
            .catch(() => {});
        }
        setRunOutcome({
          score: summary.score,
          coinsCollected: summary.coinsCollected,
          deliveries: summary.deliveries,
          vipDeliveries: summary.vipDeliveries,
          maxCombo: summary.maxCombo,
          coinsAwarded: saved.coinsAwarded,
          firstRunWelcomeBonus: saved.firstRunWelcomeBonus,
          wasPractice: isPractice,
          newlyEarnedBadges: saved.newlyEarnedBadges,
          bossDefeated: summary.bossDefeated,
          duelWon: duelWonInRunRef.current,
        });
      },
    });

    engineRef.current = controller;
    const initialSkin = loadWinterGameWallet().selectedSkin ?? "classic";
    controller.setSleighSkin(initialSkin);
    return () => {
      winterGameAudio.stopMusic();
      controller.dispose();
      engineRef.current = null;
    };
  }, [refreshLeaderboard]);

  // Smooth score & sweets count-up on end screen
  useEffect(() => {
    if (!runOutcome) {
      setDisplayOutcome({ score: 0, coinsAwarded: 0 });
      return;
    }
    let raf = 0;
    const duration = 760;
    const start = performance.now();
    const targetScore = runOutcome.score;
    const targetCoins = runOutcome.coinsAwarded;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplayOutcome({
        score: Math.round(targetScore * eased),
        coinsAwarded: Math.round(targetCoins * eased),
      });
      if (p < 1) {
        raf = window.requestAnimationFrame(step);
      }
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [runOutcome]);

  const handleStartGame = useCallback(
    (forcePractice = false) => {
      winterGameAudio.unlock();
      winterGameAudio.startMusic();
      const canEarn = !forcePractice && dailyRuns.remaining > 0;
      const isPractice = !canEarn;
      practiceRunRef.current = isPractice;
      duelWonInRunRef.current = false;
      setDuelWonInRun(false);
      setPracticeRun(isPractice);
      setRunOutcome(null);
      setShopOpen(false);
      setGarageOpen(false);
      setLeaderboardOpen(false);
      setRedeemFeedback(null);
      setSkinFeedback(null);
      setShareFeedback(null);
      engineRef.current?.startRun();
    },
    [dailyRuns.remaining],
  );

  const handleSelectOrUnlockSkin = (skinId: SleighSkinId) => {
    winterGameAudio.unlock();
    const res = unlockOrSelectSleighSkin(skinId);
    if (!res.ok) {
      setSkinFeedback({ type: "error", text: res.error });
      return;
    }
    engineRef.current?.setSleighSkin(skinId);
    if (res.action === "unlocked") {
      winterGameAudio.playPromoRedeem();
      if (auth.currentUser) {
        syncWinterGameWalletToFirestore(res.wallet).catch(() => {});
      }
      setSkinFeedback({
        type: "success",
        text: `«${res.skin.name}» 3D çanasi oçildi va tanlandi!`,
      });
    } else {
      winterGameAudio.playPowerUp();
      setSkinFeedback({
        type: "success",
        text: `«${res.skin.name}» 3D çanasi faollaştirildi!`,
      });
    }
  };

  const handleDropGift = useCallback(() => {
    winterGameAudio.unlock();
    engineRef.current?.dropGift();
  }, []);

  const handleActivateTurbo = useCallback(() => {
    winterGameAudio.unlock();
    engineRef.current?.activateTurbo();
  }, []);

  // Keyboard bindings (WASD / Arrow keys + Space to drop gift + Shift for Super Turbo)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (shopOpen) return;
      const code = e.code;
      if (
        code === "ArrowLeft" ||
        code === "KeyA" ||
        code === "ArrowRight" ||
        code === "KeyD" ||
        code === "ArrowUp" ||
        code === "KeyW" ||
        code === "ArrowDown" ||
        code === "KeyS"
      ) {
        e.preventDefault();
        if (code === "ArrowLeft" || code === "KeyA") {
          engineRef.current?.setKeyboardInput({ left: true });
        } else if (code === "ArrowRight" || code === "KeyD") {
          engineRef.current?.setKeyboardInput({ right: true });
        } else if (code === "ArrowUp" || code === "KeyW") {
          engineRef.current?.setKeyboardInput({ up: true });
        } else if (code === "ArrowDown" || code === "KeyS") {
          engineRef.current?.setKeyboardInput({ down: true });
        }
      } else if (code === "Space" || code === "KeyE") {
        e.preventDefault();
        if (hud.phase === "playing") {
          engineRef.current?.dropGift();
        }
      } else if (code === "ShiftLeft" || code === "ShiftRight" || code === "KeyQ") {
        if (hud.phase === "playing") {
          e.preventDefault();
          engineRef.current?.activateTurbo();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === "ArrowLeft" || code === "KeyA") {
        engineRef.current?.setKeyboardInput({ left: false });
      } else if (code === "ArrowRight" || code === "KeyD") {
        engineRef.current?.setKeyboardInput({ right: false });
      } else if (code === "ArrowUp" || code === "KeyW") {
        engineRef.current?.setKeyboardInput({ up: false });
      } else if (code === "ArrowDown" || code === "KeyS") {
        engineRef.current?.setKeyboardInput({ down: false });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [hud.phase, shopOpen]);

  const handleToggleSound = () => {
    winterGameAudio.unlock();
    const next = !soundEnabled;
    setSoundEnabled(next);
    winterGameAudio.setEnabled(next);
    const updated = toggleWinterGameSoundPref(next);
    if (auth.currentUser) {
      syncWinterGameWalletToFirestore(updated).catch(() => {});
    }
  };

  const handleRedeemTier = (tierId: string) => {
    winterGameAudio.unlock();
    const res = redeemCoinsForPromoTier(tierId);
    if (!res.ok) {
      setRedeemFeedback({ type: "error", text: res.error });
      return;
    }
    if (auth.currentUser) {
      syncWinterGameWalletToFirestore(res.wallet).catch(() => {});
    }
    winterGameAudio.playPromoRedeem();
    setRedeemFeedback({
      type: "success",
      text: `Tabriklaymiz! -${res.coupon.discountPercent}% promokodingiz tayyor:`,
      code: res.coupon.code,
    });
  };

  const handleCopyPromo = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      setCopiedCode(null);
    }
  };

  const handleShareInvite = async (overrideScore?: number) => {
    winterGameAudio.unlock();
    const challengeScore = Math.max(
      0,
      Math.round(
        typeof overrideScore === "number" && overrideScore > 0
          ? overrideScore
          : wallet?.bestScore ?? 0,
      ),
    );
    const playerName =
      auth.currentUser?.displayName?.trim().split(/\s+/)[0] || "Kuryer";
    const baseUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/winter-game`
        : "/winter-game";
    const shareUrl =
      challengeScore >= 300
        ? `${baseUrl}?challengeScore=${challengeScore}&challenger=${encodeURIComponent(playerName)}`
        : baseUrl;
    const scoreText =
      challengeScore >= 300
        ? `Men LEVEL Academy Yangi Yil Kuryeri 3D öyinida ${challengeScore.toLocaleString("ru-RU")} ball töpladim! Çellenj: natijamni yengib +150 şirinlik oling!`
        : "LEVEL Academy Yangi Yil Kuryeri 3D öyinini öynab, kurslarga -20% gaça promokod yuting!";
    const fullText = `${scoreText} ${shareUrl}`;

    let sharedOk = false;
    try {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        await navigator.share({
          title: "LEVEL Academy — Yangi Yil Kuryeri 3D",
          text: scoreText,
          url: shareUrl,
        });
        sharedOk = true;
      } else if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(fullText);
        sharedOk = true;
      }
    } catch {
      // If user dismissed share sheet or clipboard unavailable, still allow copy fallback
      try {
        await navigator.clipboard.writeText(fullText);
        sharedOk = true;
      } catch {
        sharedOk = false;
      }
    }

    const bonus = grantShareBonusRun();
    if (bonus.granted) {
      winterGameAudio.playPromoRedeem();
      if (auth.currentUser) {
        syncWinterGameWalletToFirestore(bonus.wallet).catch(() => {});
      }
      setShareFeedback(
        sharedOk
          ? "Havola ulaşildi! Bugun uçun +1 qöşimça parvoz va +15 şirinlik qöşildi!"
          : "+1 qöşimça parvoz va +15 şirinlik qöşildi! Endi havolani döstlaringizga yuboring.",
      );
    } else {
      setShareFeedback(
        sharedOk
          ? "Taklif havolasi nusxalandi! (Bugungi +1 parvoz bonusi allaqaçon olingan)"
          : "Bugungi +1 parvoz bonusi allaqaçon faollaştirilgan.",
      );
    }
  };

  return (
    <div className={`wg-shell${hud.phase === "playing" ? " is-playing" : ""}`}>
      {/* Isolated WebGL Canvas Host */}
      <div
        ref={canvasHostRef}
        className="wg-canvas-host"
        onPointerDown={(e) => {
          if (hud.phase !== "playing" || shopOpen) return;
          winterGameAudio.unlock();
          dragRef.current = {
            active: true,
            pointerId: e.pointerId,
            originX: e.clientX,
            originY: e.clientY,
            lastX: e.clientX,
            lastY: e.clientY,
          };
          if (e.pointerType === "mouse") {
            const rect = e.currentTarget.getBoundingClientRect();
            const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
            engineRef.current?.setPointerSteer(nx * 1.15, ny * 0.9);
          } else {
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // Pointer capture optional
            }
            const rect = e.currentTarget.getBoundingClientRect();
            setTouchPad({
              x: e.clientX - rect.left,
              y: e.clientY - rect.top,
              dx: 0,
              dy: 0,
            });
          }
        }}
        onPointerMove={(e) => {
          if (hud.phase !== "playing" || shopOpen) return;
          if (e.pointerType === "mouse") {
            const rect = e.currentTarget.getBoundingClientRect();
            const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
            engineRef.current?.setPointerSteer(nx * 1.15, ny * 0.9);
          } else if (
            dragRef.current.active &&
            dragRef.current.pointerId === e.pointerId
          ) {
            const rect = e.currentTarget.getBoundingClientRect();
            // Tuned one-thumb mobile sensitivity for effortless edge-to-edge steering
            const dx = (e.clientX - dragRef.current.lastX) / Math.max(125, rect.width * 0.34);
            const dy = (e.clientY - dragRef.current.lastY) / Math.max(115, rect.height * 0.3);
            dragRef.current.lastX = e.clientX;
            dragRef.current.lastY = e.clientY;
            engineRef.current?.nudgeSteer(dx, dy);

            const offX = e.clientX - dragRef.current.originX;
            const offY = e.clientY - dragRef.current.originY;
            const dist = Math.hypot(offX, offY);
            const maxR = 26;
            const clampScale = dist > maxR ? maxR / dist : 1;
            setTouchPad({
              x: dragRef.current.originX - rect.left,
              y: dragRef.current.originY - rect.top,
              dx: offX * clampScale,
              dy: offY * clampScale,
            });
          }
        }}
        onPointerUp={(e) => {
          if (dragRef.current.pointerId === e.pointerId) {
            dragRef.current.active = false;
            setTouchPad(null);
          }
          if (e.pointerType === "mouse") {
            engineRef.current?.setPointerSteer(null, null);
          }
        }}
        onPointerCancel={(e) => {
          if (dragRef.current.pointerId === e.pointerId) {
            dragRef.current.active = false;
            setTouchPad(null);
          }
          engineRef.current?.setPointerSteer(null, null);
        }}
      />

      {/* Mobile Floating Touch-Drag Steering Indicator */}
      {hud.phase === "playing" && touchPad && (
        <div
          className="wg-touch-pad"
          style={{ left: `${touchPad.x}px`, top: `${touchPad.y}px` }}
          aria-hidden="true"
        >
          <span
            className="wg-touch-knob"
            style={{
              transform: `translate(${touchPad.dx}px, ${touchPad.dy}px)`,
            }}
          />
        </div>
      )}

      {/* Top HUD Bar */}
      <header className="wg-hud-top">
        <div className="wg-hud-left">
          <Link
            href="/"
            className={`wg-hud-pill wg-back-link${hud.phase === "playing" ? " is-compact-exit" : ""}`}
            aria-label="Saytga qaytiş"
            title="Saytga qaytiş"
          >
            <ArrowLeft size={16} className="wg-back-arrow" />
            <span>{hud.phase === "playing" ? "Çiqiş" : "Saytga"}</span>
          </Link>

          <div className="wg-hud-pill wg-wallet-pill" title="Jami şirinliklaringiz">
            <Candy size={16} className="wg-gold-icon" />
            <strong className="tabular-nums">
              {(wallet?.coins ?? 0).toLocaleString("ru-RU")}
            </strong>
            <span>şirinlik</span>
          </div>
        </div>

        {hud.phase === "playing" && (
          <div className="wg-hud-center">
            <div
              className={`wg-stat-chip is-stage is-stage-${hud.stage}`}
              title={hud.stageName}
            >
              <Sparkles size={13} />
              <strong>
                {hud.stage}-bosqiç{hud.stageMultiplier > 1 ? ` ×${hud.stageMultiplier}` : ""}
              </strong>
            </div>
            <div className={`wg-stat-chip${hud.isCountdownUrgent ? " is-urgent" : ""}`}>
              <Timer size={15} />
              <strong className="tabular-nums">{Math.ceil(hud.timeLeft)}s</strong>
            </div>
            <div className="wg-stat-chip is-gold">
              <Candy size={15} />
              <strong className="tabular-nums">+{hud.coinsCollected}</strong>
            </div>
            <div className="wg-stat-chip is-emerald">
              <PackageCheck size={15} />
              <strong className="tabular-nums">{hud.deliveries}</strong>
            </div>
            {hud.combo > 1 && (
              <div className="wg-stat-chip is-combo">
                <Zap size={14} />
                <strong>x{hud.combo}</strong>
                <span className="wg-combo-meter" aria-hidden="true">
                  <i
                    style={{
                      width: `${Math.max(0, Math.min(100, (hud.comboTimer / Math.max(0.1, hud.comboMaxTimer)) * 100))}%`,
                    }}
                  />
                </span>
              </div>
            )}
            {hud.turboTimer > 0 && (
              <div className="wg-stat-chip is-turbo">
                <Flame size={14} />
                <strong className="tabular-nums">2× {Math.ceil(hud.turboTimer)}s</strong>
              </div>
            )}
            {hud.giantTimer > 0 && (
              <div className="wg-stat-chip is-giant">
                <Crown size={14} />
                <strong className="tabular-nums">GIGANT {Math.ceil(hud.giantTimer)}s</strong>
              </div>
            )}
            {hud.slowMoTimer > 0 && (
              <div className="wg-stat-chip is-slowmo">
                <Clock size={14} />
                <strong className="tabular-nums">SEKIN {Math.ceil(hud.slowMoTimer)}s</strong>
              </div>
            )}
            {hud.candyRainTimer > 0 && (
              <div className="wg-stat-chip is-rain">
                <Candy size={14} />
                <strong className="tabular-nums">YOMĞIR {Math.ceil(hud.candyRainTimer)}s</strong>
              </div>
            )}
            {hud.magnetTimer > 0 && (
              <div className="wg-stat-chip is-magnet">
                <Magnet size={14} />
                <strong className="tabular-nums">{Math.ceil(hud.magnetTimer)}s</strong>
              </div>
            )}
            {(hud.boostTimer > 0 || hud.turboTimer > 0) && (
              <div className="wg-stat-chip is-speed">
                <Gauge size={14} />
                <strong className="tabular-nums">{hud.speedKmh} km/s</strong>
              </div>
            )}
            <div className="wg-shields-row" aria-label={`Qalqonlar: ${hud.shields}`}>
              {Array.from({ length: hud.maxShields }).map((_, idx) => (
                <Heart
                  key={idx}
                  size={15}
                  className={idx < hud.shields ? "wg-heart-on" : "wg-heart-off"}
                  fill={idx < hud.shields ? "currentColor" : "none"}
                />
              ))}
            </div>
            {practiceRun && (
              <div className="wg-stat-chip" title="Bugungi şirinlikli parvozlar tugagan">
                <span>Maşq</span>
              </div>
            )}
          </div>
        )}

        <div className="wg-hud-right">
          <button
            type="button"
            className="wg-hud-pill wg-garage-trigger"
            onClick={() => {
              setShopOpen(false);
              setLeaderboardOpen(false);
              setSkinFeedback(null);
              setGarageOpen(true);
            }}
          >
            <Palette size={15} className="wg-cyan-icon" />
            <span>Çanalar & Nişonlar</span>
            {earnedBadges.length > 0 && (
              <b className="wg-badge-count">{earnedBadges.length}/{WINTER_GAME_BADGES.length}</b>
            )}
          </button>

          <button
            type="button"
            className="wg-hud-pill wg-lb-trigger"
            onClick={() => {
              setShopOpen(false);
              setGarageOpen(false);
              setLeaderboardOpen(true);
              refreshLeaderboard();
            }}
          >
            <Trophy size={15} className="wg-gold-icon" />
            <span>TOP-10</span>
          </button>

          <button
            type="button"
            className="wg-hud-pill wg-shop-trigger"
            onClick={() => {
              setLeaderboardOpen(false);
              setGarageOpen(false);
              setShopOpen(true);
            }}
          >
            <Tag size={15} />
            <span>Kuponlar (3%–20%)</span>
            {activeCoupons.length > 0 && (
              <b className="wg-coupon-count">{activeCoupons.length}</b>
            )}
          </button>

          {hud.phase === "playing" && (
            <Link
              href="/"
              className="wg-icon-btn wg-mobile-playing-exit"
              aria-label="Öyindan çiqiş"
              title="Öyindan çiqiş"
            >
              <X size={17} />
            </Link>
          )}

          <button
            type="button"
            className="wg-icon-btn"
            onClick={handleToggleSound}
            aria-label={soundEnabled ? "Ovozni öçiriş" : "Ovozni yoqiş"}
          >
            {soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
          </button>
        </div>
      </header>

      {/* Active Battle, Express Train, Crosswind & Duel HUD Stack */}
      {hud.phase === "playing" &&
        (hud.bossActive || hud.trainActive || hud.windDir !== 0 || duelTarget) && (
          <div className="wg-battle-hud-stack">
            {hud.bossActive && (
              <div
                className={`wg-boss-hud-bar${hud.bossPhase2 ? " is-enraged" : ""}`}
                role="status"
              >
                <div className="wg-boss-hud-head">
                  <span className="wg-boss-hud-title">
                    <Snowflake size={15} />{" "}
                    {hud.bossPhase2
                      ? "MUZ AJDAHOSI · ĞAZAB FAZASI!"
                      : "MUZ AJDAHOSI · BOSS"}
                  </span>
                  <strong className="tabular-nums">
                    {hud.bossHp}/{hud.bossMaxHp} HP · +300 şirinlik
                  </strong>
                </div>
                <div className="wg-boss-hp-track">
                  <div
                    className="wg-boss-hp-fill"
                    style={{
                      width: `${Math.max(0, Math.min(100, (hud.bossHp / hud.bossMaxHp) * 100))}%`,
                    }}
                  />
                </div>
                {hud.bossIncomingAttack && (
                  <div className="wg-boss-parry-alert">
                    <Zap size={13} />
                    <span>MUZ ŞARI UÇMOQDA! Space / Bosing = Qaytarib ot (2× ZARBA)</span>
                  </div>
                )}
              </div>
            )}

            {hud.trainActive && (
              <div className="wg-train-hud-pill" role="status">
                <Gift size={14} />
                <span>
                  POLAR EXPRESS · {hud.trainDeliveredCount}/3 vagon (+120 şirinlik)
                </span>
              </div>
            )}

            {hud.windDir !== 0 && (
              <div className="wg-wind-hud-pill" role="status">
                <Wind size={14} />
                <span>
                  {hud.windDir > 0 ? "QIŞKI ŞAMOL →" : "← QIŞKI ŞAMOL"}
                </span>
              </div>
            )}

            {duelTarget && (
              <div className={`wg-duel-hud-bar${duelWonInRun ? " is-won" : ""}`}>
                <div className="wg-duel-hud-head">
                  <span>
                    <Swords size={14} />{" "}
                    {duelWonInRun
                      ? `ÇELLENJ YENGILDI! (${duelTarget.challenger})`
                      : `ÇELLENJ: ${duelTarget.challenger} (${duelTarget.score.toLocaleString("ru-RU")} ball)`}
                  </span>
                  <strong className="tabular-nums">
                    {duelWonInRun
                      ? "+150 şirinlik!"
                      : `${Math.min(100, Math.round((hud.score / duelTarget.score) * 100))}%`}
                  </strong>
                </div>
                <div className="wg-duel-track">
                  <div
                    className="wg-duel-fill"
                    style={{
                      width: `${Math.min(100, Math.round((hud.score / duelTarget.score) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

      {/* Live Event Callout Pill */}
      {hud.phase === "playing" && hud.lastEventLabel && (
        <div
          className={`wg-event-toast${
            hud.bossActive || hud.trainActive || hud.windDir !== 0 || duelTarget
              ? " is-shifted"
              : ""
          }`}
          role="status"
        >
          <Sparkles size={14} />
          <span>{hud.lastEventLabel}</span>
        </div>
      )}

      {/* Playing Bottom Touch + Turbo + Drop Controls */}
      {hud.phase === "playing" && !shopOpen && (
        <div className="wg-controls-dock">
          <div className="wg-controls-hint">
            <span>
              <strong>Kompyuter:</strong> WASD / Yönaliş +{" "}
              <kbd>Space</kbd> sovğa · <kbd>Shift</kbd> Super Turbo
            </span>
            <span>
              <strong>Telefon:</strong> Ekranni surib boşqaring · nişon yaşil/oltin
              bölganida bosing
            </span>
          </div>

          <div className="wg-dock-actions">
            <button
              type="button"
              disabled={hud.turboTimer <= 0 && hud.turboCharge < 100}
              className={`wg-turbo-btn${
                hud.turboTimer > 0
                  ? " is-active"
                  : hud.turboCharge >= 100
                    ? " is-ready"
                    : ""
              }`}
              onPointerDown={(e) => {
                e.stopPropagation();
                handleActivateTurbo();
              }}
              onClick={(e) => {
                e.stopPropagation();
                handleActivateTurbo();
              }}
            >
              <span
                className="wg-turbo-fill"
                style={{
                  width: `${
                    hud.turboTimer > 0
                      ? Math.max(0, Math.min(100, (hud.turboTimer / 5.5) * 100))
                      : hud.turboCharge
                  }%`,
                }}
              />
              <Flame size={20} className="wg-turbo-ico" />
              <div className="wg-turbo-copy">
                <strong>
                  {hud.turboTimer > 0
                    ? `TURBO FAOL (${Math.ceil(hud.turboTimer)}s)`
                    : hud.turboCharge >= 100
                      ? "SUPER TURBO!"
                      : `Turbo ${hud.turboCharge}%`}
                </strong>
                <small>
                  {hud.turboTimer > 0
                    ? "2× şirinlik · Daxlsiz"
                    : hud.turboCharge >= 100
                      ? "Shift / Bosing"
                      : "Şirinlik yiğib töldiring"}
                </small>
              </div>
            </button>

            <button
              type="button"
              className={`wg-drop-btn${
                hud.bossIncomingAttack
                  ? " is-parry-ready"
                  : hud.bossActive
                    ? " is-boss-shot"
                    : hud.reticleLocked
                      ? " is-locked"
                      : ""
              }`}
              onPointerDown={(e) => {
                e.stopPropagation();
                handleDropGift();
              }}
              onClick={(e) => {
                e.stopPropagation();
                handleDropGift();
              }}
            >
              {hud.bossIncomingAttack ? (
                <Zap size={24} />
              ) : hud.bossActive ? (
                <Snowflake size={24} />
              ) : (
                <Gift size={24} />
              )}
              <div>
                <strong>
                  {hud.bossIncomingAttack
                    ? "QAYTARIB OTING! 2×"
                    : hud.bossActive
                      ? hud.reticleLocked
                        ? "SOVĞA + ZARBA!"
                        : "QOR TÖPI OTING!"
                      : hud.reticleLocked
                        ? "HOZIR TAŞLANG!"
                        : "Sovğa taşlaş"}
                </strong>
                <small>
                  {hud.bossIncomingAttack
                    ? "Muz şarini qaytaring!"
                    : hud.bossActive
                      ? `Muz Ajdahosi (${hud.bossHp}/${hud.bossMaxHp} HP)`
                      : "Space / Tap"}
                </small>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Ready / Start Modal Overlay */}
      {hud.phase === "ready" && !shopOpen && !leaderboardOpen && !garageOpen && (
        <div className="wg-center-overlay">
          <div className="wg-lobby-card">
            <div className="wg-lobby-top-row">
              <div className="wg-lobby-kicker">
                <CalendarClock size={14} />
                <span>
                  1-YANVAR VIDEODARSLAR OÇILIŞIGAÇA{" "}
                  {countdown.isLive ? "· OÇIQ!" : `(${countdown.days} KUN QOLDI)`}
                </span>
              </div>

              <Link
                href="/"
                className="wg-card-exit-btn"
                aria-label="Sahifaga qaytiş"
              >
                <ArrowLeft size={14} className="wg-back-arrow" />
                <span>Çiqiş</span>
              </Link>
            </div>

            <h1>Yangi Yil Kuryeri 3D</h1>
            <p className="wg-lobby-sub">
              Coca-Cola bayram çanasini boşqaring, Yangi Yil şirinliklarini
              yiğing va qorli uylar tomiga sovğa yetkazib{" "}
              <strong>3% dan 20% gaça</strong> kurs promokodlarini qölga
              kiriting!
            </p>

            {duelTarget && (
              <div className="wg-duel-lobby-banner">
                <span className="wg-duel-banner-ico">
                  <Swords size={18} />
                </span>
                <div>
                  <strong>
                    Döst çellenji: {duelTarget.challenger} sizni duelga çaqirdi!
                  </strong>
                  <span>
                    <strong>{duelTarget.score.toLocaleString("ru-RU")} ball</strong>{" "}
                    natijasini yengsangiz parvoz içida <strong>+150 şirinlik</strong>{" "}
                    bonus olasiz!
                  </span>
                </div>
              </div>
            )}

            <div className="wg-lobby-stats-grid">
              <div className="wg-lobby-stat is-gold-stat">
                <span className="wg-stat-ico-badge is-gold">
                  <Candy size={18} />
                </span>
                <div>
                  <small>Balansingiz</small>
                  <strong className="tabular-nums">
                    {(wallet?.coins ?? 0).toLocaleString("ru-RU")} şirinlik
                  </strong>
                </div>
              </div>
              <div className="wg-lobby-stat is-cyan-stat">
                <span className="wg-stat-ico-badge is-cyan">
                  <Trophy size={18} />
                </span>
                <div>
                  <small>Eng yaxşi natija</small>
                  <strong className="tabular-nums">
                    {(wallet?.bestScore ?? 0).toLocaleString("ru-RU")} ball
                  </strong>
                </div>
              </div>
              <div className="wg-lobby-stat is-emerald-stat">
                <span className="wg-stat-ico-badge is-emerald">
                  <Zap size={18} />
                </span>
                <div>
                  <small>Bugungi parvozlar</small>
                  <strong className="tabular-nums">
                    {dailyRuns.remaining}/{dailyRuns.totalAllowed} ta qoldi
                  </strong>
                </div>
              </div>
            </div>

            <div className="wg-howto-strip">
              <button
                type="button"
                className={`wg-info-card is-magnet${activeTip === 0 ? " is-highlighted" : ""}`}
                onClick={() => setActiveTip(0)}
                onMouseEnter={() => setActiveTip(0)}
              >
                <span className="wg-info-card-head">
                  <span className="wg-info-icon-orb is-magnet">
                    <Sparkles size={16} />
                  </span>
                  <span className="wg-info-step">01</span>
                </span>
                <strong>Sirli Sandiq & +5s Soat</strong>
                <span>
                  Gigant çana, Sekin vaqt, Şirinlik yomğiri va +5s oltin soatni tuting!
                </span>
              </button>

              <button
                type="button"
                className={`wg-info-card is-vip${activeTip === 1 ? " is-highlighted" : ""}`}
                onClick={() => setActiveTip(1)}
                onMouseEnter={() => setActiveTip(1)}
              >
                <span className="wg-info-card-head">
                  <span className="wg-info-icon-orb is-vip">
                    <Crown size={16} />
                  </span>
                  <span className="wg-info-step">02</span>
                </span>
                <strong>Polar Express & Perfect 3×</strong>
                <span>
                  Poyezd vagonlariga (+120) va uy markaziga aniq taşlab 3× ball oling!
                </span>
              </button>

              <button
                type="button"
                className={`wg-info-card is-turbo${activeTip === 2 ? " is-highlighted" : ""}`}
                onClick={() => setActiveTip(2)}
                onMouseEnter={() => setActiveTip(2)}
              >
                <span className="wg-info-card-head">
                  <span className="wg-info-icon-orb is-turbo">
                    <Snowflake size={16} />
                  </span>
                  <span className="wg-info-step">03</span>
                </span>
                <strong>Muz Ajdahosi & Parry 2×</strong>
                <span>
                  Ajdaho otgan muz şarini Space bilan qaytarib 2× zarba bering!
                </span>
              </button>
            </div>

            {shareFeedback && (
              <p className="wg-share-feedback">{shareFeedback}</p>
            )}

            <div className="wg-lobby-actions">
              {dailyRuns.remaining > 0 ? (
                <button
                  type="button"
                  className="wg-primary-cta"
                  onClick={() => handleStartGame(false)}
                >
                  <Play size={18} fill="currentColor" className="wg-cta-ico" />
                  <span>Parvozni boşlaş (50s)</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="wg-primary-cta"
                  onClick={() => handleStartGame(true)}
                >
                  <Play size={18} fill="currentColor" className="wg-cta-ico" />
                  <span>Erkin maşq parvozi</span>
                </button>
              )}

              <button
                type="button"
                className="wg-secondary-cta wg-promo-cta"
                onClick={() => setShopOpen(true)}
              >
                <Tag size={16} className="wg-cta-ico" />
                <span>Promokodga almaştiriş</span>
              </button>

              <button
                type="button"
                className="wg-secondary-cta wg-garage-cta"
                onClick={() => {
                  setGarageTab("skins");
                  setSkinFeedback(null);
                  setGarageOpen(true);
                }}
              >
                <Palette size={16} className="wg-cta-ico" />
                <span>3D Çanalar ({unlockedSkins.size}/{SLEIGH_SKINS.length})</span>
              </button>

              <button
                type="button"
                className="wg-secondary-cta wg-share-cta"
                onClick={() => handleShareInvite()}
              >
                <Swords size={15} className="wg-cta-ico" />
                <span>
                  {dailyRuns.shareBonusActive
                    ? "Döstga çellenj yuboriş"
                    : "Döstga çellenj (+1 uriniş)"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* End of Run Summary Overlay */}
      {hud.phase === "ended" && runOutcome && !shopOpen && !leaderboardOpen && !garageOpen && (
        <div className="wg-center-overlay">
          <div className="wg-lobby-card wg-end-card">
            <div className="wg-confetti-layer" aria-hidden="true">
              {Array.from({ length: 14 }).map((_, idx) => (
                <span key={idx} className={`wg-confetti-piece is-c${(idx % 5) + 1}`} />
              ))}
            </div>

            <div className="wg-lobby-kicker">
              <Sparkles size={14} />
              <span>PARVOZ YAKUNLANDI</span>
            </div>

            <h2 className="tabular-nums">
              {runOutcome.wasPractice
                ? "Maşq parvozi tugadi!"
                : `+${displayOutcome.coinsAwarded.toLocaleString("ru-RU")} şirinlik yiğildi!`}
            </h2>

            {runOutcome.firstRunWelcomeBonus > 0 && (
              <p className="wg-bonus-badge-line">
                Birinçi parvoz bonusi: +{runOutcome.firstRunWelcomeBonus} şirinlik qöşildi!
              </p>
            )}

            {runOutcome.bossDefeated && (
              <p className="wg-end-special-banner is-boss">
                <Snowflake size={15} /> QOR QIROLI YENGILDI! Jackpot bonusi (+300 şirinlik) qöşildi!
              </p>
            )}

            {duelTarget && (
              <p className={`wg-end-special-banner ${runOutcome.duelWon ? "is-duel-win" : "is-duel-try"}`}>
                <Swords size={15} />{" "}
                {runOutcome.duelWon
                  ? `ĞALABA! ${duelTarget.challenger} rekordini (${duelTarget.score.toLocaleString("ru-RU")} ball) yengdingiz (+150 şirinlik)!`
                  : `${duelTarget.challenger} çellenji (${duelTarget.score.toLocaleString("ru-RU")} ball) uçun yana ${(Math.max(1, duelTarget.score - runOutcome.score)).toLocaleString("ru-RU")} ball kerak!`}
              </p>
            )}

            {runOutcome.newlyEarnedBadges.length > 0 && (
              <div className="wg-new-badges-banner">
                <span className="wg-new-badges-label">
                  <Award size={15} /> Yangi yutuq nişoni oçildi!
                </span>
                <div className="wg-new-badges-list">
                  {runOutcome.newlyEarnedBadges.map((b) => (
                    <span
                      key={b.id}
                      className="wg-earned-badge-chip"
                      style={{
                        borderColor: b.accentColor,
                        boxShadow: `0 0 14px ${b.glowColor}`,
                      }}
                    >
                      <Award size={12} style={{ color: b.accentColor }} />
                      {b.title}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="wg-lobby-stats-grid is-four">
              <div className="wg-lobby-stat">
                <Trophy size={18} className="wg-cyan-icon" />
                <div>
                  <small>Umumiy ball</small>
                  <strong className="tabular-nums">
                    {displayOutcome.score.toLocaleString("ru-RU")}
                  </strong>
                </div>
              </div>
              <div className="wg-lobby-stat">
                <PackageCheck size={18} className="wg-emerald-icon" />
                <div>
                  <small>Yetkazilgan sovğa</small>
                  <strong>
                    {runOutcome.deliveries} ta uy
                    {runOutcome.vipDeliveries > 0 ? ` (${runOutcome.vipDeliveries} VIP)` : ""}
                  </strong>
                </div>
              </div>
              <div className="wg-lobby-stat">
                <Zap size={18} className="wg-gold-icon" />
                <div>
                  <small>Maksimal kombo</small>
                  <strong>x{runOutcome.maxCombo}</strong>
                </div>
              </div>
              <div className="wg-lobby-stat">
                <Candy size={18} className="wg-gold-icon" />
                <div>
                  <small>Jami balans</small>
                  <strong className="tabular-nums">
                    {(wallet?.coins ?? 0).toLocaleString("ru-RU")} şirinlik
                  </strong>
                </div>
              </div>
            </div>

            {runOutcome.wasPractice && (
              <p className="wg-practice-note">
                <ShieldAlert size={15} /> Bugungi şirinlikli {dailyRuns.totalAllowed} ta
                parvoz sarflandi. Döstingizga ulaşib +1 parvoz yoki boş sahifada{" "}
                <strong>qor bola</strong> yasab yana +2 parvoz olişingiz mumkin!
              </p>
            )}

            {shareFeedback && (
              <p className="wg-share-feedback">{shareFeedback}</p>
            )}

            <div className="wg-lobby-actions">
              <button
                type="button"
                className="wg-primary-cta"
                onClick={() => handleStartGame(dailyRuns.remaining <= 0)}
              >
                <RotateCcw size={17} />
                <span>
                  {dailyRuns.remaining > 0
                    ? `Yana uçiş (${dailyRuns.remaining} qoldi)`
                    : "Maşqni davom ettiriş"}
                </span>
              </button>

              <button
                type="button"
                className="wg-secondary-cta"
                onClick={() => handleShareInvite(runOutcome.score)}
              >
                <Swords size={15} />
                <span>
                  {dailyRuns.shareBonusActive
                    ? "Natijamni yeng! (Çellenj)"
                    : "Çellenj yuboriş (+1 uriniş +15)"}
                </span>
              </button>

              <button
                type="button"
                className="wg-secondary-cta"
                onClick={() => setShopOpen(true)}
              >
                <Tag size={16} />
                <span>Promokod oliş ({wallet?.coins ?? 0})</span>
              </button>

              <Link href="/" className="wg-secondary-cta wg-return-home-cta">
                <ArrowLeft size={16} />
                <span>Sahifaga qaytiş</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* TOP-10 Live Leaderboard Modal */}
      {leaderboardOpen && (
        <div
          className="wg-shop-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLeaderboardOpen(false);
          }}
        >
          <div className="wg-shop-modal" role="dialog" aria-modal="true">
            <div className="wg-shop-head">
              <div>
                <span className="wg-shop-kicker">JONLI REYTING · YANGI YIL KURYERI 3D</span>
                <h2>TOP-10 eng yaxşi kuryerlar</h2>
              </div>
              <button
                type="button"
                className="wg-icon-btn"
                onClick={() => setLeaderboardOpen(false)}
                aria-label="Reytingni yopiş"
              >
                <X size={18} />
              </button>
            </div>

            <div className="wg-shop-balance-bar">
              <div>
                <Trophy size={17} className="wg-gold-icon" />
                <span>
                  Sizning rekordingiz:{" "}
                  <strong>{(wallet?.bestScore ?? 0).toLocaleString("ru-RU")} ball</strong>
                </span>
              </div>
              <button
                type="button"
                className="wg-copy-mini-btn"
                onClick={() => handleShareInvite()}
              >
                <Share2 size={13} />{" "}
                {dailyRuns.shareBonusActive ? "Çellenj ulaşiş" : "Çellenj yuboriş (+1)"}
              </button>
            </div>

            {shareFeedback && (
              <p className="wg-share-feedback">{shareFeedback}</p>
            )}

            {!auth.currentUser && (
              <p className="wg-cloud-signin-note">
                Natijangiz TOP-10 reytingda va barça qurilmalarda saqlanişi uçun{" "}
                <Link href="/login">hisobingizga kiring</Link>.
              </p>
            )}

            {leaderboardLoading && leaderboardEntries.length === 0 ? (
              <p className="wg-lb-empty">Reyting yuklanmoqda...</p>
            ) : leaderboardEntries.length === 0 ? (
              <p className="wg-lb-empty">
                Hali reyting böş — birinçi parvozni yakunlab #1 örinni egallang!
              </p>
            ) : (
              <div className="wg-lb-list">
                {leaderboardEntries.map((entry, idx) => {
                  const isMe = auth.currentUser?.uid === entry.uid;
                  const rowBadges = getEarnedWinterBadgesFromStats({
                    totalRuns: entry.totalRuns,
                    totalDeliveries: entry.totalDeliveries,
                    bestScore: entry.bestScore,
                    totalVipDeliveries: isMe ? wallet?.totalVipDeliveries : undefined,
                    bestCombo: isMe ? wallet?.bestCombo : undefined,
                    unlockedSkinsCount: isMe ? wallet?.unlockedSkins?.length : 1,
                  });
                  return (
                    <div
                      key={entry.uid}
                      className={`wg-lb-row${isMe ? " is-me" : ""}${
                        idx < 3 ? ` is-rank-${idx + 1}` : ""
                      }`}
                    >
                      <div className="wg-lb-rank">
                        {idx === 0 ? <Crown size={15} /> : `#${idx + 1}`}
                      </div>
                      <div className="wg-lb-player">
                        <strong>
                          {entry.displayName} {isMe ? "(Siz)" : ""}
                        </strong>
                        <small>
                          {entry.totalDeliveries} ta sovğa · {entry.totalRuns} ta parvoz
                        </small>
                        {rowBadges.length > 0 && (
                          <div className="wg-mini-badges-row">
                            {rowBadges.slice(0, 4).map((b) => (
                              <span
                                key={b.id}
                                className="wg-mini-badge"
                                title={b.description}
                                style={{ borderColor: b.accentColor }}
                              >
                                <Award size={10} style={{ color: b.accentColor }} />
                                {b.shortTitle}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="wg-lb-score tabular-nums">
                        <strong>{entry.bestScore.toLocaleString("ru-RU")}</strong>
                        <span>ball</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3D Sleigh Skins Garage & Achievement Badges Modal */}
      {garageOpen && (
        <div
          className="wg-shop-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setGarageOpen(false);
          }}
        >
          <div className="wg-shop-modal wg-garage-modal" role="dialog" aria-modal="true">
            <div className="wg-shop-head">
              <div>
                <span className="wg-shop-kicker">GARAJ VA YUTUQLAR · YANGI YIL KURYERI 3D</span>
                <h2>3D Çanalar dökoni va Nişonlar</h2>
              </div>
              <button
                type="button"
                className="wg-icon-btn"
                onClick={() => setGarageOpen(false)}
                aria-label="Garajni yopiş"
              >
                <X size={18} />
              </button>
            </div>

            <div className="wg-garage-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={garageTab === "skins"}
                className={`wg-garage-tab${garageTab === "skins" ? " is-active" : ""}`}
                onClick={() => setGarageTab("skins")}
              >
                <Palette size={15} />
                <span>3D Çanalar ({unlockedSkins.size}/{SLEIGH_SKINS.length})</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={garageTab === "badges"}
                className={`wg-garage-tab${garageTab === "badges" ? " is-active" : ""}`}
                onClick={() => setGarageTab("badges")}
              >
                <Award size={15} />
                <span>Yutuq Nişonlari ({earnedBadges.length}/{WINTER_GAME_BADGES.length})</span>
              </button>
            </div>

            {garageTab === "skins" ? (
              <>
                <div className="wg-shop-balance-bar">
                  <div>
                    <Candy size={18} className="wg-gold-icon" />
                    <span>
                      Mavjud balans:{" "}
                      <strong>{(wallet?.coins ?? 0).toLocaleString("ru-RU")} şirinlik</strong>
                    </span>
                  </div>
                  <span className="wg-garage-live-note">
                    <Sparkles size={13} /> Tanlangan çana 3D sahnada darhol yangilanadi
                  </span>
                </div>

                {skinFeedback && (
                  <div
                    className={`wg-redeem-feedback ${
                      skinFeedback.type === "error" ? "is-error" : "is-success"
                    }`}
                  >
                    <span>{skinFeedback.text}</span>
                  </div>
                )}

                <div className="wg-skins-grid">
                  {SLEIGH_SKINS.map((skin) => {
                    const isUnlocked = unlockedSkins.has(skin.id) || skin.costCoins === 0;
                    const isSelected = selectedSkin === skin.id;
                    const canAfford = (wallet?.coins ?? 0) >= skin.costCoins;
                    return (
                      <div
                        key={skin.id}
                        className={`wg-skin-card${isSelected ? " is-selected" : ""}${
                          isUnlocked ? " is-unlocked" : ""
                        }`}
                      >
                        <div
                          className="wg-skin-preview"
                          style={{ background: skin.previewGradient }}
                        >
                          <span className="wg-skin-trail-label">
                            <Sparkles size={12} /> {skin.trailLabel}
                          </span>
                          {isSelected && (
                            <span className="wg-skin-equipped-mark">
                              <Check size={12} /> Tanlangan
                            </span>
                          )}
                        </div>
                        <div className="wg-skin-body">
                          <strong>{skin.name}</strong>
                          <p>{skin.tagline}</p>
                          <div className="wg-skin-foot">
                            <span className="wg-skin-price">
                              {isUnlocked ? (
                                "Oçilgan"
                              ) : (
                                <>
                                  <Candy size={13} className="wg-gold-icon" />
                                  {skin.costCoins} şirinlik
                                </>
                              )}
                            </span>
                            <button
                              type="button"
                              disabled={!isUnlocked && !canAfford}
                              className={`wg-skin-action-btn${isSelected ? " is-active" : ""}`}
                              onClick={() => handleSelectOrUnlockSkin(skin.id)}
                            >
                              {isSelected
                                ? "Faol"
                                : isUnlocked
                                  ? "Tanlaş"
                                  : canAfford
                                    ? "Oçiş"
                                    : "Yetmaydi"}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <>
                <div className="wg-shop-balance-bar">
                  <div>
                    <Award size={18} className="wg-gold-icon" />
                    <span>
                      Oçilgan nişonlar:{" "}
                      <strong>
                        {earnedBadges.length} / {WINTER_GAME_BADGES.length}
                      </strong>
                    </span>
                  </div>
                  <span className="wg-garage-live-note">
                    Nişonlar profil va reytingda ham körinadi
                  </span>
                </div>

                <div className="wg-badges-grid">
                  {WINTER_GAME_BADGES.map((badge) => {
                    const prog = getWalletBadgeProgress(wallet, badge.id);
                    const pct = Math.min(100, Math.round((prog.current / Math.max(1, prog.target)) * 100));
                    return (
                      <div
                        key={badge.id}
                        className={`wg-badge-card${prog.earned ? " is-earned" : " is-locked"}`}
                        style={
                          prog.earned
                            ? {
                                borderColor: badge.accentColor,
                                boxShadow: `0 12px 26px -14px ${badge.glowColor}`,
                              }
                            : undefined
                        }
                      >
                        <div className="wg-badge-card-top">
                          <span
                            className="wg-badge-medallion"
                            style={{
                              color: prog.earned ? badge.accentColor : "#64748b",
                              borderColor: prog.earned
                                ? badge.accentColor
                                : "rgba(148,163,184,0.28)",
                              boxShadow: prog.earned ? `0 0 18px ${badge.glowColor}` : "none",
                            }}
                          >
                            {prog.earned ? <Award size={19} /> : <Lock size={16} />}
                          </span>
                          <span className="wg-badge-status">
                            {prog.earned ? "Oçilgan ✓" : badge.targetLabel}
                          </span>
                        </div>
                        <strong>{badge.title}</strong>
                        <p>{badge.description}</p>
                        <div className="wg-badge-progress-bar">
                          <span
                            style={{
                              width: `${pct}%`,
                              background: prog.earned ? badge.accentColor : "#38bdf8",
                            }}
                          />
                        </div>
                        <small className="tabular-nums">
                          {prog.current.toLocaleString("ru-RU")} / {prog.target.toLocaleString("ru-RU")}
                        </small>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Promo Exchange Shop Drawer / Modal */}
      {shopOpen && (
        <div
          className="wg-shop-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShopOpen(false);
          }}
        >
          <div className="wg-shop-modal" role="dialog" aria-modal="true">
            <div className="wg-shop-head">
              <div>
                <span className="wg-shop-kicker">1-YANVAR PRE-ORDER ÇEGIRMALARI</span>
                <h2>Şirinliklarni promokodga almaştiriş</h2>
              </div>
              <button
                type="button"
                className="wg-icon-btn"
                onClick={() => setShopOpen(false)}
                aria-label="Oynani yopiş"
              >
                <X size={18} />
              </button>
            </div>

            <div className="wg-shop-balance-bar">
              <div>
                <Candy size={18} className="wg-gold-icon" />
                <span>
                  Mavjud balans:{" "}
                  <strong>{(wallet?.coins ?? 0).toLocaleString("ru-RU")} şirinlik</strong>
                </span>
              </div>
              <Link href="/#courses" className="wg-use-courses-link">
                Kurslarda işlatiş <ArrowRight size={14} />
              </Link>
            </div>

            {redeemFeedback && (
              <div
                className={`wg-redeem-feedback ${
                  redeemFeedback.type === "error" ? "is-error" : "is-success"
                }`}
              >
                <span>{redeemFeedback.text}</span>
                {redeemFeedback.code && (
                  <div className="wg-redeem-code-pill">
                    <code>{redeemFeedback.code}</code>
                    <button
                      type="button"
                      onClick={() => handleCopyPromo(redeemFeedback.code!)}
                    >
                      {copiedCode === redeemFeedback.code ? (
                        <>
                          <Check size={13} /> Nusxalandi
                        </>
                      ) : (
                        <>
                          <Copy size={13} /> Nusxa
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="wg-tiers-grid">
              {WINTER_PROMO_TIERS.map((tier) => {
                const canAfford = (wallet?.coins ?? 0) >= tier.costCoins;
                return (
                  <div
                    key={tier.id}
                    className={`wg-tier-card ${canAfford ? "is-affordable" : ""}`}
                  >
                    <div className="wg-tier-top">
                      <span className="wg-tier-percent">-{tier.discountPercent}%</span>
                      <span className="wg-tier-badge">{tier.badge}</span>
                    </div>
                    <strong>{tier.label}</strong>
                    <p>{tier.description}</p>
                    <div className="wg-tier-foot">
                      <span className="wg-tier-cost">
                        <Candy size={14} className="wg-gold-icon" />
                        {tier.costCoins} şirinlik
                      </span>
                      <button
                        type="button"
                        disabled={!canAfford}
                        className="wg-tier-btn"
                        onClick={() => handleRedeemTier(tier.id)}
                      >
                        {canAfford ? "Almaştiriş" : "Yetmaydi"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {wallet && wallet.redeemedCoupons.length > 0 && (
              <div className="wg-my-coupons-section">
                <h3>Siz olgan promokodlar ({wallet.redeemedCoupons.length})</h3>
                <div className="wg-my-coupons-list">
                  {wallet.redeemedCoupons.map((c) => (
                    <div
                      key={c.id}
                      className={`wg-my-coupon-row ${c.usedAt ? "is-used" : ""}`}
                    >
                      <div>
                        <code>{c.code}</code>
                        <small>
                          -{c.discountPercent}% çegirma ·{" "}
                          {c.usedAt ? "Işlatilgan" : `${c.expiresAt} gaça faol`}
                        </small>
                      </div>
                      {!c.usedAt && (
                        <button
                          type="button"
                          className="wg-copy-mini-btn"
                          onClick={() => handleCopyPromo(c.code)}
                        >
                          {copiedCode === c.code ? (
                            <>
                              <Check size={13} /> Nusxalandi
                            </>
                          ) : (
                            <>
                              <Copy size={13} /> Nusxa
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
