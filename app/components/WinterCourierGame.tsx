"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Candy,
  Check,
  Copy,
  Crown,
  Gift,
  Heart,
  PackageCheck,
  Play,
  RotateCcw,
  Share2,
  ShieldAlert,
  Sparkles,
  Tag,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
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
  WINTER_PROMO_TIERS,
  WinterGameLeaderboardEntry,
  getActiveGameCoupons,
  getJan1CountdownInfo,
  getRemainingDailyCoinRuns,
  grantShareBonusRun,
  loadLocalWinterLeaderboard,
  recordWinterGameRunResult,
  redeemCoinsForPromoTier,
  toggleWinterGameSoundPref,
} from "@/lib/winter-game-store";

const INITIAL_HUD: CourierHudSnapshot = {
  phase: "ready",
  timeLeft: 50,
  score: 0,
  coinsCollected: 0,
  deliveries: 0,
  combo: 1,
  comboTimer: 0,
  shields: 3,
  maxShields: 3,
  boostTimer: 0,
  speedKmh: 91,
  dropCooldownRatio: 0,
  reticleLocked: false,
  lastEventLabel: null,
};

export default function WinterCourierGame() {
  const wallet = useWinterGameWallet();
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CourierEngineController | null>(null);
  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    lastX: number;
    lastY: number;
  }>({
    active: false,
    pointerId: -1,
    lastX: 0,
    lastY: 0,
  });

  const [hud, setHud] = useState<CourierHudSnapshot>(INITIAL_HUD);
  const [practiceRun, setPracticeRun] = useState(false);
  const practiceRunRef = useRef(false);
  const [runOutcome, setRunOutcome] = useState<{
    score: number;
    coinsCollected: number;
    deliveries: number;
    coinsAwarded: number;
    firstRunWelcomeBonus: number;
    wasPractice: boolean;
  } | null>(null);
  const [shopOpen, setShopOpen] = useState(false);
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

  useEffect(() => {
    if (wallet) {
      setSoundEnabled(wallet.soundEnabled);
      winterGameAudio.setEnabled(wallet.soundEnabled);
    }
  }, [wallet]);

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const controller = mountWinterCourierScene(host, {
      onHudUpdate(snapshot) {
        setHud(snapshot);
      },
      onSoundEvent(event) {
        if (event === "coin") winterGameAudio.playCoin();
        else if (event === "ring") winterGameAudio.playRingBoost();
        else if (event === "drop") winterGameAudio.playGiftDrop();
        else if (event === "delivery") winterGameAudio.playDeliveryHit();
        else if (event === "hit") winterGameAudio.playFrostHit();
        else if (event === "finish") winterGameAudio.playRunFinish();
      },
      onRunEnded(summary) {
        const isPractice = practiceRunRef.current;
        const saved = recordWinterGameRunResult({
          score: summary.score,
          coinsCollected: summary.coinsCollected,
          deliveriesCount: summary.deliveries,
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
          coinsAwarded: saved.coinsAwarded,
          firstRunWelcomeBonus: saved.firstRunWelcomeBonus,
          wasPractice: isPractice,
        });
      },
    });

    engineRef.current = controller;
    return () => {
      controller.dispose();
      engineRef.current = null;
    };
  }, [refreshLeaderboard]);

  const handleStartGame = useCallback(
    (forcePractice = false) => {
      winterGameAudio.unlock();
      const canEarn = !forcePractice && dailyRuns.remaining > 0;
      const isPractice = !canEarn;
      practiceRunRef.current = isPractice;
      setPracticeRun(isPractice);
      setRunOutcome(null);
      setShopOpen(false);
      setLeaderboardOpen(false);
      setRedeemFeedback(null);
      setShareFeedback(null);
      engineRef.current?.startRun();
    },
    [dailyRuns.remaining],
  );

  const handleDropGift = useCallback(() => {
    winterGameAudio.unlock();
    engineRef.current?.dropGift();
  }, []);

  // Keyboard bindings (WASD / Arrow keys + Space to drop gift)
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

  const handleShareInvite = async () => {
    winterGameAudio.unlock();
    const scoreText = wallet?.bestScore
      ? `Men LEVEL Academy Yangi Yil Kuryeri 3D öyinida ${wallet.bestScore.toLocaleString("ru-RU")} ball töpladim!`
      : "LEVEL Academy Yangi Yil Kuryeri 3D öyinini öynab, kurslarga -20% gaça promokod yuting!";
    const shareUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/winter-game`
        : "/winter-game";
    const fullText = `${scoreText} Siz ham sinab köring: ${shareUrl}`;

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
    <div className="wg-shell">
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
            lastX: e.clientX,
            lastY: e.clientY,
          };
          if (e.pointerType === "mouse") {
            const rect = e.currentTarget.getBoundingClientRect();
            const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
            engineRef.current?.setPointerSteer(nx * 1.15, ny * 0.9);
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
            const dx = (e.clientX - dragRef.current.lastX) / Math.max(160, rect.width * 0.42);
            const dy = (e.clientY - dragRef.current.lastY) / Math.max(140, rect.height * 0.38);
            dragRef.current.lastX = e.clientX;
            dragRef.current.lastY = e.clientY;
            engineRef.current?.nudgeSteer(dx, dy);
          }
        }}
        onPointerUp={(e) => {
          if (dragRef.current.pointerId === e.pointerId) {
            dragRef.current.active = false;
          }
          if (e.pointerType === "mouse") {
            engineRef.current?.setPointerSteer(null, null);
          }
        }}
        onPointerCancel={(e) => {
          if (dragRef.current.pointerId === e.pointerId) {
            dragRef.current.active = false;
          }
          engineRef.current?.setPointerSteer(null, null);
        }}
      />

      {/* Top HUD Bar */}
      <header className="wg-hud-top">
        <div className="wg-hud-left">
          {hud.phase !== "playing" && (
            <Link href="/" className="wg-hud-pill wg-back-link">
              <ArrowLeft size={16} />
              <span>Saytga</span>
            </Link>
          )}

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
            <div className="wg-stat-chip">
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
            className="wg-hud-pill wg-lb-trigger"
            onClick={() => {
              setShopOpen(false);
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
              setShopOpen(true);
            }}
          >
            <Tag size={15} />
            <span>Kuponlar (3%–20%)</span>
            {activeCoupons.length > 0 && (
              <b className="wg-coupon-count">{activeCoupons.length}</b>
            )}
          </button>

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

      {/* Live Event Callout Pill */}
      {hud.phase === "playing" && hud.lastEventLabel && (
        <div className="wg-event-toast" role="status">
          <Sparkles size={14} />
          <span>{hud.lastEventLabel}</span>
        </div>
      )}

      {/* Playing Bottom Touch + Drop Controls */}
      {hud.phase === "playing" && !shopOpen && (
        <div className="wg-controls-dock">
          <div className="wg-controls-hint">
            <span>
              <strong>Kompyuter:</strong> WASD / Yönaliş tugmalari +{" "}
              <kbd>Space</kbd> sovğa taşlaş
            </span>
            <span>
              <strong>Telefon:</strong> Ekranni surib boşqaring · nişon yaşil
              bölganida bosing
            </span>
          </div>

          <button
            type="button"
            className={`wg-drop-btn ${hud.reticleLocked ? "is-locked" : ""}`}
            onPointerDown={(e) => {
              e.stopPropagation();
              handleDropGift();
            }}
            onClick={(e) => {
              e.stopPropagation();
              handleDropGift();
            }}
          >
            <Gift size={24} />
            <div>
              <strong>{hud.reticleLocked ? "HOZIR TAŞLANG!" : "Sovğa taşlaş"}</strong>
              <small>Space / Tap</small>
            </div>
          </button>
        </div>
      )}

      {/* Ready / Start Modal Overlay */}
      {hud.phase === "ready" && !shopOpen && !leaderboardOpen && (
        <div className="wg-center-overlay">
          <div className="wg-lobby-card">
            <div className="wg-lobby-kicker">
              <CalendarClock size={14} />
              <span>
                1-YANVAR VIDEODARSLAR OÇILIŞIGAÇA{" "}
                {countdown.isLive ? "· OÇIQ!" : `(${countdown.days} KUN QOLDI)`}
              </span>
            </div>

            <h1>Yangi Yil Kuryeri 3D</h1>
            <p className="wg-lobby-sub">
              Coca-Cola bayram çanasini boşqaring, Yangi Yil şirinliklarini
              yiğing va qorli uylar tomiga sovğa yetkazib{" "}
              <strong>3% dan 20% gaça</strong> kurs promokodlarini qölga
              kiriting!
            </p>

            <div className="wg-lobby-stats-grid">
              <div className="wg-lobby-stat">
                <Candy size={18} className="wg-gold-icon" />
                <div>
                  <small>Balansingiz</small>
                  <strong>{(wallet?.coins ?? 0).toLocaleString("ru-RU")} şirinlik</strong>
                </div>
              </div>
              <div className="wg-lobby-stat">
                <Trophy size={18} className="wg-cyan-icon" />
                <div>
                  <small>Eng yaxşi natija</small>
                  <strong>{(wallet?.bestScore ?? 0).toLocaleString("ru-RU")} ball</strong>
                </div>
              </div>
              <div className="wg-lobby-stat">
                <Zap size={18} className="wg-emerald-icon" />
                <div>
                  <small>Bugungi parvozlar</small>
                  <strong>
                    {dailyRuns.remaining}/{dailyRuns.totalAllowed} ta qoldi
                  </strong>
                </div>
              </div>
            </div>

            <div className="wg-howto-strip">
              <div>
                <strong>1. Şirinlik va Xalqalar</strong>
                <span>Bayram konfetlari +10, yulduzli xalqalar tezkorlik beradi.</span>
              </div>
              <div>
                <strong>2. Tomga sovğa taşlang</strong>
                <span>Nişon yaşil yonganda Space/tugma orqali +35..65 şirinlik!</span>
              </div>
              <div>
                <strong>3. Döstga yuboriş & Qor bola</strong>
                <span>Döstga ulaşib +1 parvoz, qor bola yasab +2 parvoz oling!</span>
              </div>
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
                  <Play size={18} fill="currentColor" />
                  <span>Parvozni boşlaş (50s)</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="wg-primary-cta"
                  onClick={() => handleStartGame(true)}
                >
                  <Play size={18} fill="currentColor" />
                  <span>Erkin maşq parvozi</span>
                </button>
              )}

              <button
                type="button"
                className="wg-secondary-cta"
                onClick={() => setShopOpen(true)}
              >
                <Tag size={16} />
                <span>Promokodga almaştiriş</span>
              </button>

              <button
                type="button"
                className="wg-secondary-cta"
                onClick={handleShareInvite}
              >
                <Share2 size={15} />
                <span>
                  {dailyRuns.shareBonusActive
                    ? "Döstga ulaşiş"
                    : "Döstga yuboriş (+1 uriniş)"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* End of Run Summary Overlay */}
      {hud.phase === "ended" && runOutcome && !shopOpen && !leaderboardOpen && (
        <div className="wg-center-overlay">
          <div className="wg-lobby-card">
            <div className="wg-lobby-kicker">
              <Sparkles size={14} />
              <span>PARVOZ YAKUNLANDI</span>
            </div>

            <h2>
              {runOutcome.wasPractice
                ? "Maşq parvozi tugadi!"
                : `+${runOutcome.coinsAwarded} şirinlik yiğildi!`}
            </h2>

            {runOutcome.firstRunWelcomeBonus > 0 && (
              <p className="wg-bonus-badge-line">
                Birinçi parvoz bonusi: +{runOutcome.firstRunWelcomeBonus} şirinlik qöşildi!
              </p>
            )}

            <div className="wg-lobby-stats-grid">
              <div className="wg-lobby-stat">
                <Trophy size={18} className="wg-cyan-icon" />
                <div>
                  <small>Umumiy ball</small>
                  <strong>{runOutcome.score.toLocaleString("ru-RU")}</strong>
                </div>
              </div>
              <div className="wg-lobby-stat">
                <PackageCheck size={18} className="wg-emerald-icon" />
                <div>
                  <small>Yetkazilgan sovğa</small>
                  <strong>{runOutcome.deliveries} ta uy</strong>
                </div>
              </div>
              <div className="wg-lobby-stat">
                <Candy size={18} className="wg-gold-icon" />
                <div>
                  <small>Jami balans</small>
                  <strong>{(wallet?.coins ?? 0).toLocaleString("ru-RU")} şirinlik</strong>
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
                onClick={handleShareInvite}
              >
                <Share2 size={15} />
                <span>
                  {dailyRuns.shareBonusActive
                    ? "Natijani ulaşiş"
                    : "Döstga yuboriş (+1 uriniş +15)"}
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
                onClick={handleShareInvite}
              >
                <Share2 size={13} />{" "}
                {dailyRuns.shareBonusActive ? "Ulaşiş" : "Döstga yuboriş (+1)"}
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
                          {c.usedAt ? "İşlatilgan" : `${c.expiresAt} gaça faol`}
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
