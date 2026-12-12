"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Candy,
  Check,
  Crown,
  Lock,
  Sparkles,
  Wand2,
} from "lucide-react";
import { dispatchLevelUpCelebration } from "@/app/components/LevelUpCelebration";
import {
  AVATAR_FRAMES,
  PROFILE_AURAS,
  PROFILE_TITLES,
  UserCosmeticsState,
  equipOrUnlockCosmetic,
  getTitleLabel,
  isCosmeticUnlocked,
} from "@/lib/level-cosmetics";

interface AvatarCosmeticsShopProps {
  uid?: string | null;
  studentName: string;
  initials: string;
  avatarUrl?: string;
  avatarGradient: string;
  userLevel: number;
  coins: number;
  winterRunsCount: number;
  referralCount?: number;
  cosmetics: UserCosmeticsState;
}

type ShopCategory = "frame" | "aura" | "title";

export default function AvatarCosmeticsShop({
  uid,
  studentName,
  initials,
  avatarUrl,
  avatarGradient,
  userLevel,
  coins,
  winterRunsCount,
  referralCount = 0,
  cosmetics,
}: AvatarCosmeticsShopProps) {
  const [category, setCategory] = useState<ShopCategory>("frame");
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const items =
    category === "frame"
      ? AVATAR_FRAMES
      : category === "aura"
        ? PROFILE_AURAS
        : PROFILE_TITLES;

  const equippedId =
    category === "frame"
      ? cosmetics.equippedFrame
      : category === "aura"
        ? cosmetics.equippedAura
        : cosmetics.equippedTitle;

  const handleSelectItem = (itemId: string) => {
    setFeedback(null);
    const res = equipOrUnlockCosmetic({
      uid,
      category,
      itemId,
      userLevel,
      winterRunsCount,
      referralCount,
    });
    if (!res.ok) {
      setFeedback({ type: "error", text: res.error || "Xatolik yuz berdi." });
      return;
    }
    if (res.unlockedNow) {
      dispatchLevelUpCelebration({
        kind: "cosmetic_unlock",
        kicker: "YANGI BEZAK OÇILDI",
        title: res.itemName || "Yangi bezak",
        subtitle:
          "Tabriklaymiz! Yangi bezak profil avataringiz va LEVEL Pasportingizga darhol taqildi.",
        badgeText: "TAQILDI",
      });
      setFeedback({
        type: "success",
        text: `“${res.itemName}” oçildi va avataringizga taqildi!`,
      });
    } else {
      setFeedback({
        type: "success",
        text: `“${res.itemName}” faollaştirildi.`,
      });
    }
  };

  return (
    <section className="cosmetics-shop-card" aria-label="Avatar va Aura dükkoni">
      <div className="cosmetics-shop-head">
        <div>
          <span className="section-kicker">
            <Wand2 size={13} /> QAHRAMON BEZAKLARI
          </span>
          <h3>Avatar Ramkasi, Aura va Unvonlar</h3>
        </div>
        <div className="cosmetics-balance-strip">
          <span className="cosmetics-balance-val tabular-nums">
            <Candy size={14} /> {coins.toLocaleString("ru-RU")} şirinlik
          </span>
          <Link href="/winter-game" className="cosmetics-earn-link">
            3D öyinda yiğiş →
          </Link>
        </div>
      </div>

      {/* Live Equipped Hero Preview */}
      <div className={`cosmetics-preview-stage cosmetic-aura-${cosmetics.equippedAura}`}>
        <div className={`cosmetics-preview-ring cosmetic-frame-${cosmetics.equippedFrame}`}>
          <div
            className="cosmetics-preview-avatar"
            style={avatarUrl ? undefined : { background: avatarGradient }}
          >
            {avatarUrl ? (
              <img src={avatarUrl} alt={studentName} />
            ) : (
              <span>{initials}</span>
            )}
          </div>
        </div>
        <div className="cosmetics-preview-meta">
          <strong>{studentName}</strong>
          <span className="cosmetics-preview-title">
            <Crown size={13} /> {getTitleLabel(cosmetics.equippedTitle)}
          </span>
          <small>
            Daraja {userLevel} · Ramka va aura LEVEL Pasportingizda ham körinadi
          </small>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="cosmetics-tabs" role="tablist" aria-label="Bezak turlari">
        <button
          type="button"
          role="tab"
          aria-selected={category === "frame"}
          className={category === "frame" ? "is-active" : ""}
          onClick={() => {
            setCategory("frame");
            setFeedback(null);
          }}
        >
          <Sparkles size={13} /> Ramkalar ({AVATAR_FRAMES.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={category === "aura"}
          className={category === "aura" ? "is-active" : ""}
          onClick={() => {
            setCategory("aura");
            setFeedback(null);
          }}
        >
          <Wand2 size={13} /> Auralar ({PROFILE_AURAS.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={category === "title"}
          className={category === "title" ? "is-active" : ""}
          onClick={() => {
            setCategory("title");
            setFeedback(null);
          }}
        >
          <Crown size={13} /> Unvonlar ({PROFILE_TITLES.length})
        </button>
      </div>

      {feedback && (
        <p
          className={`cosmetics-feedback ${
            feedback.type === "error" ? "is-error" : "is-success"
          }`}
          role="status"
        >
          {feedback.text}
        </p>
      )}

      <div className="cosmetics-grid">
        {items.map((item) => {
          const unlocked = isCosmeticUnlocked(
            category,
            item.id,
            cosmetics,
            userLevel,
            winterRunsCount,
            referralCount,
          );
          const equipped = equippedId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`cosmetic-item-card${equipped ? " is-equipped" : ""}${
                !unlocked ? " is-locked" : ""
              }`}
              onClick={() => handleSelectItem(item.id)}
            >
              <div className="cosmetic-item-top">
                {category === "frame" ? (
                  <span
                    className={`cosmetic-swatch-ring cosmetic-frame-${item.id}`}
                    aria-hidden="true"
                  >
                    <span>{initials}</span>
                  </span>
                ) : category === "aura" ? (
                  <span
                    className={`cosmetic-swatch-aura cosmetic-aura-${item.id}`}
                    aria-hidden="true"
                  />
                ) : (
                  <span
                    className="cosmetic-swatch-title"
                    style={{
                      background: `linear-gradient(135deg, ${item.accentHex}, ${item.secondaryHex})`,
                    }}
                    aria-hidden="true"
                  >
                    <Crown size={14} />
                  </span>
                )}

                <span className="cosmetic-status-text">
                  {equipped ? (
                    <>
                      <Check size={12} /> Faol
                    </>
                  ) : unlocked ? (
                    "Oçiq"
                  ) : (
                    <>
                      <Lock size={11} /> {item.costCoins} şirinlik
                    </>
                  )}
                </span>
              </div>

              <strong>{item.name}</strong>
              <small>{item.description}</small>
              {!unlocked && item.freeHint && (
                <span className="cosmetic-free-hint">{item.freeHint}</span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
