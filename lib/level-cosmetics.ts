"use client";

import { useEffect, useState } from "react";
import {
  loadWinterGameWallet,
  saveWinterGameWallet,
  WINTER_GAME_WALLET_EVENT,
} from "@/lib/winter-game-store";

export type AvatarFrameId =
  | "classic"
  | "frost"
  | "sakura"
  | "cyber"
  | "solar"
  | "elchi"
  | "dragon";

export type ProfileAuraId = "none" | "aurora" | "ember" | "starlight" | "royal";

export type ProfileTitleId =
  | "student"
  | "explorer"
  | "courier"
  | "ai_mage"
  | "speedster"
  | "legend";

export interface CosmeticItemDef<T extends string> {
  id: T;
  name: string;
  description: string;
  costCoins: number;
  freeAtLevel?: number;
  freeHint?: string;
  accentHex: string;
  secondaryHex: string;
}

export const AVATAR_FRAMES: CosmeticItemDef<AvatarFrameId>[] = [
  {
    id: "classic",
    name: "Oddiy Ramka",
    description: "Toza standart akademiya ramkasi",
    costCoins: 0,
    accentHex: "#0ea5e9",
    secondaryHex: "#38bdf8",
  },
  {
    id: "frost",
    name: "Qişki Kristal",
    description: "Muzdek moviy kristall nur halqasi",
    costCoins: 80,
    freeAtLevel: 2,
    freeHint: "2-darajada bepul",
    accentHex: "#38bdf8",
    secondaryHex: "#bae6fd",
  },
  {
    id: "sakura",
    name: "Sakura Nuri",
    description: "Yumşoq puşti-oltin anime halqasi",
    costCoins: 140,
    freeAtLevel: 3,
    freeHint: "3-darajada bepul",
    accentHex: "#f472b6",
    secondaryHex: "#fbcfe8",
  },
  {
    id: "cyber",
    name: "Kiber Neon",
    description: "Aylanuvçi elektr-moviy kiber halqa",
    costCoins: 200,
    freeAtLevel: 4,
    freeHint: "4-darajada bepul",
    accentHex: "#06b6d4",
    secondaryHex: "#6366f1",
  },
  {
    id: "solar",
    name: "Oltin Şafaq",
    description: "Qirollik oltin nurlari bilan ramka",
    costCoins: 320,
    freeAtLevel: 5,
    freeHint: "5-darajada bepul",
    accentHex: "#f59e0b",
    secondaryHex: "#fde68a",
  },
  {
    id: "elchi",
    name: "LEVEL Elçisi",
    description: "3 ta döst taklif qilgan elçilar uçun eksklyuziv ramka",
    costCoins: 420,
    freeHint: "3 ta döst taklif qilsangiz bepul",
    accentHex: "#10b981",
    secondaryHex: "#fbbf24",
  },
  {
    id: "dragon",
    name: "Muz Ajdahosi",
    description: "Afsonaviy muz va oltin çakmoq halqasi",
    costCoins: 500,
    freeAtLevel: 7,
    freeHint: "7-darajada bepul",
    accentHex: "#22d3ee",
    secondaryHex: "#f59e0b",
  },
];

export const PROFILE_AURAS: CosmeticItemDef<ProfileAuraId>[] = [
  {
    id: "none",
    name: "Aurasiz",
    description: "Sokin standart orqa fon",
    costCoins: 0,
    accentHex: "#64748b",
    secondaryHex: "#94a3b8",
  },
  {
    id: "aurora",
    name: "Şimoliy Şafaq",
    description: "Zumrad va moviy qutb yoğdusi",
    costCoins: 90,
    freeAtLevel: 2,
    freeHint: "2-darajada bepul",
    accentHex: "#10b981",
    secondaryHex: "#38bdf8",
  },
  {
    id: "ember",
    name: "Olovli Impuls",
    description: "Qizğin naranji energiya tölqini",
    costCoins: 160,
    freeAtLevel: 4,
    freeHint: "4-darajada bepul",
    accentHex: "#f97316",
    secondaryHex: "#fb7185",
  },
  {
    id: "starlight",
    name: "Yulduzli Koinot",
    description: "Tungi osmon va yaltiroq yulduzlar",
    costCoins: 260,
    freeAtLevel: 5,
    freeHint: "5-darajada bepul",
    accentHex: "#3b82f6",
    secondaryHex: "#a855f7",
  },
  {
    id: "royal",
    name: "Afsona Nuri",
    description: "Oltin-zangori çempion aurasi",
    costCoins: 420,
    freeAtLevel: 7,
    freeHint: "7-darajada bepul",
    accentHex: "#eab308",
    secondaryHex: "#06b6d4",
  },
];

export const PROFILE_TITLES: CosmeticItemDef<ProfileTitleId>[] = [
  {
    id: "student",
    name: "LEVEL Öquvçisi",
    description: "Akademiya a’zosi unvoni",
    costCoins: 0,
    accentHex: "#0ea5e9",
    secondaryHex: "#38bdf8",
  },
  {
    id: "explorer",
    name: "Bilim Kaşfiyotçisi",
    description: "Yangi yönalişlarni zabt etuvçi",
    costCoins: 60,
    freeAtLevel: 2,
    freeHint: "2-darajada bepul",
    accentHex: "#10b981",
    secondaryHex: "#34d399",
  },
  {
    id: "courier",
    name: "Qişki Kuryer",
    description: "3D Qişki Kuryer öyini qahramoni",
    costCoins: 120,
    freeHint: "3D öyinda qatnaşib oçing",
    accentHex: "#38bdf8",
    secondaryHex: "#f43f5e",
  },
  {
    id: "ai_mage",
    name: "AI Sehrgar",
    description: "Sun’iy intellekt va prompt ustasi",
    costCoins: 180,
    freeAtLevel: 4,
    freeHint: "4-darajada bepul",
    accentHex: "#8b5cf6",
    secondaryHex: "#38bdf8",
  },
  {
    id: "speedster",
    name: "Tezkor Usta",
    description: "Amaliy trenajyorlarda ğolib bölgan",
    costCoins: 240,
    freeHint: "Trenajyor yutib bepul oçing",
    accentHex: "#f97316",
    secondaryHex: "#facc15",
  },
  {
    id: "legend",
    name: "LEVEL Afsonasi",
    description: "Eng yuqori darajali elit unvon",
    costCoins: 400,
    freeAtLevel: 6,
    freeHint: "6-darajada bepul",
    accentHex: "#eab308",
    secondaryHex: "#f97316",
  },
];

export interface UserCosmeticsState {
  equippedFrame: AvatarFrameId;
  equippedAura: ProfileAuraId;
  equippedTitle: ProfileTitleId;
  unlockedFrames: AvatarFrameId[];
  unlockedAuras: ProfileAuraId[];
  unlockedTitles: ProfileTitleId[];
  trainerWins: number;
}

export const DEFAULT_USER_COSMETICS: UserCosmeticsState = {
  equippedFrame: "classic",
  equippedAura: "none",
  equippedTitle: "student",
  unlockedFrames: ["classic"],
  unlockedAuras: ["none"],
  unlockedTitles: ["student"],
  trainerWins: 0,
};

const COSMETICS_STORAGE_KEY = "level-academy-cosmetics-v1";
export const LEVEL_COSMETICS_EVENT = "level-academy-cosmetics-updated";

function getStorageKey(uid?: string | null): string {
  const clean = (uid || "guest").trim().replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 64);
  return `${COSMETICS_STORAGE_KEY}:${clean || "guest"}`;
}

export function loadUserCosmetics(uid?: string | null): UserCosmeticsState {
  if (typeof window === "undefined") return DEFAULT_USER_COSMETICS;
  try {
    const raw = window.localStorage.getItem(getStorageKey(uid));
    if (!raw) return DEFAULT_USER_COSMETICS;
    const parsed = JSON.parse(raw) as Partial<UserCosmeticsState>;
    return {
      equippedFrame: parsed.equippedFrame ?? "classic",
      equippedAura: parsed.equippedAura ?? "none",
      equippedTitle: parsed.equippedTitle ?? "student",
      unlockedFrames: Array.from(
        new Set<AvatarFrameId>(["classic", ...(parsed.unlockedFrames ?? [])]),
      ),
      unlockedAuras: Array.from(
        new Set<ProfileAuraId>(["none", ...(parsed.unlockedAuras ?? [])]),
      ),
      unlockedTitles: Array.from(
        new Set<ProfileTitleId>(["student", ...(parsed.unlockedTitles ?? [])]),
      ),
      trainerWins: Math.max(0, Number(parsed.trainerWins) || 0),
    };
  } catch {
    return DEFAULT_USER_COSMETICS;
  }
}

export function saveUserCosmetics(
  state: UserCosmeticsState,
  uid?: string | null,
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(getStorageKey(uid), JSON.stringify(state));
    window.dispatchEvent(new Event(LEVEL_COSMETICS_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

export function isCosmeticUnlocked(
  category: "frame" | "aura" | "title",
  itemId: string,
  state: UserCosmeticsState,
  userLevel: number,
  winterRunsCount: number,
  referralCount = 0,
): boolean {
  if (category === "frame") {
    if (state.unlockedFrames.includes(itemId as AvatarFrameId)) return true;
    if (itemId === "elchi" && referralCount >= 3) return true;
    const def = AVATAR_FRAMES.find((f) => f.id === itemId);
    return Boolean(def?.freeAtLevel && userLevel >= def.freeAtLevel);
  }
  if (category === "aura") {
    if (state.unlockedAuras.includes(itemId as ProfileAuraId)) return true;
    const def = PROFILE_AURAS.find((a) => a.id === itemId);
    return Boolean(def?.freeAtLevel && userLevel >= def.freeAtLevel);
  }
  if (state.unlockedTitles.includes(itemId as ProfileTitleId)) return true;
  if (itemId === "courier" && winterRunsCount > 0) return true;
  if (itemId === "speedster" && state.trainerWins > 0) return true;
  const def = PROFILE_TITLES.find((t) => t.id === itemId);
  return Boolean(def?.freeAtLevel && userLevel >= def.freeAtLevel);
}

export function equipOrUnlockCosmetic(params: {
  uid?: string | null;
  category: "frame" | "aura" | "title";
  itemId: string;
  userLevel: number;
  winterRunsCount: number;
  referralCount?: number;
}): {
  ok: boolean;
  unlockedNow?: boolean;
  itemName?: string;
  error?: string;
  state: UserCosmeticsState;
} {
  const current = loadUserCosmetics(params.uid);
  const unlocked = isCosmeticUnlocked(
    params.category,
    params.itemId,
    current,
    params.userLevel,
    params.winterRunsCount,
    params.referralCount ?? 0,
  );

  const def =
    params.category === "frame"
      ? AVATAR_FRAMES.find((f) => f.id === params.itemId)
      : params.category === "aura"
        ? PROFILE_AURAS.find((a) => a.id === params.itemId)
        : PROFILE_TITLES.find((t) => t.id === params.itemId);

  if (!def) {
    return { ok: false, error: "Bezak topilmadi.", state: current };
  }

  let unlockedNow = false;
  if (!unlocked) {
    const wallet = loadWinterGameWallet();
    if (wallet.coins < def.costCoins) {
      return {
        ok: false,
        error: `Yetarli şirinlik yöq (${def.costCoins} kerak, sizda ${wallet.coins} bor). 3D öyinda şirinlik yiğing!`,
        state: current,
      };
    }
    const updatedWallet = {
      ...wallet,
      coins: Math.max(0, wallet.coins - def.costCoins),
      updatedAt: new Date().toISOString(),
    };
    saveWinterGameWallet(updatedWallet);
    window.dispatchEvent(new Event(WINTER_GAME_WALLET_EVENT));
    unlockedNow = true;
  }

  const next: UserCosmeticsState = {
    ...current,
    unlockedFrames:
      params.category === "frame"
        ? Array.from(new Set([...current.unlockedFrames, params.itemId as AvatarFrameId]))
        : current.unlockedFrames,
    unlockedAuras:
      params.category === "aura"
        ? Array.from(new Set([...current.unlockedAuras, params.itemId as ProfileAuraId]))
        : current.unlockedAuras,
    unlockedTitles:
      params.category === "title"
        ? Array.from(new Set([...current.unlockedTitles, params.itemId as ProfileTitleId]))
        : current.unlockedTitles,
    equippedFrame:
      params.category === "frame"
        ? (params.itemId as AvatarFrameId)
        : current.equippedFrame,
    equippedAura:
      params.category === "aura"
        ? (params.itemId as ProfileAuraId)
        : current.equippedAura,
    equippedTitle:
      params.category === "title"
        ? (params.itemId as ProfileTitleId)
        : current.equippedTitle,
  };

  saveUserCosmetics(next, params.uid);
  return { ok: true, unlockedNow, itemName: def.name, state: next };
}

export function recordMiniTrainerWin(uid?: string | null): UserCosmeticsState {
  const current = loadUserCosmetics(uid);
  const next: UserCosmeticsState = {
    ...current,
    trainerWins: current.trainerWins + 1,
    unlockedTitles: Array.from(new Set<ProfileTitleId>([...current.unlockedTitles, "speedster"])),
  };
  saveUserCosmetics(next, uid);
  return next;
}

export function getTitleLabel(id: ProfileTitleId): string {
  return PROFILE_TITLES.find((t) => t.id === id)?.name ?? "LEVEL Öquvçisi";
}

export function useLevelCosmetics(uid?: string | null): UserCosmeticsState {
  const [state, setState] = useState<UserCosmeticsState>(DEFAULT_USER_COSMETICS);

  useEffect(() => {
    const sync = () => setState(loadUserCosmetics(uid));
    sync();
    window.addEventListener(LEVEL_COSMETICS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(LEVEL_COSMETICS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [uid]);

  return state;
}
