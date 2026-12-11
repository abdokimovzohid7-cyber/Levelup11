import {
  PORTAL_PROMO_CODES_EVENT,
  loadPortalUser,
  loadPromoCodes,
  markLocalPromoCodeUsed,
  normalizePromoCode,
  upsertLocalPromoCode,
} from "@/lib/academy-data";

export const WINTER_GAME_STORAGE_KEY = "level-academy-winter-game-v1";
export const WINTER_GAME_LEADERBOARD_KEY = "level-academy-winter-leaderboard-v1";
export const WINTER_GAME_WALLET_EVENT = "level-academy-winter-wallet-changed";
export const SNOWMAN_BUILT_EVENT = "level-academy-snowman-built";

export const BASE_DAILY_COIN_RUNS = 5;
export const SNOWMAN_BONUS_RUNS = 2;
export const SHARE_BONUS_RUNS = 1;
export const SHARE_BONUS_COINS = 15;

export interface WinterPromoTier {
  id: string;
  discountPercent: number;
  costCoins: number;
  prefix: string;
  label: string;
  badge: string;
  description: string;
}

export const WINTER_PROMO_TIERS: WinterPromoTier[] = [
  {
    id: "tier-3",
    discountPercent: 3,
    costCoins: 120,
    prefix: "NY3",
    label: "-3% Boşlangiç kupon",
    badge: "Tez olinadi",
    description: "Istalgan kurs yoki paketga bir martalik 3% çegirma.",
  },
  {
    id: "tier-5",
    discountPercent: 5,
    costCoins: 260,
    prefix: "NY5",
    label: "-5% Kuryer kuponi",
    badge: "Ommabop",
    description: "1-yanvar pre-order xaridlari uçun 5% çegirma kuponi.",
  },
  {
    id: "tier-10",
    discountPercent: 10,
    costCoins: 550,
    prefix: "NY10",
    label: "-10% Qişki bonus",
    badge: "Tavsiya",
    description: "Barça kurslar va paketlar uçun 10% bayram çegirmasi.",
  },
  {
    id: "tier-15",
    discountPercent: 15,
    costCoins: 1050,
    prefix: "NY15",
    label: "-15% Elita Kuryeri",
    badge: "Katta tejov",
    description: "Yuqori ball töplaganlar uçun 15% maxsus çegirma.",
  },
  {
    id: "tier-20",
    discountPercent: 20,
    costCoins: 1750,
    prefix: "NY20",
    label: "-20% Super Yangi Yil",
    badge: "Maksimal",
    description: "Eng katta 20% Yangi Yil çegirmasi — barça kurslarda amal qiladi.",
  },
];

export type SleighSkinId = "classic" | "golden" | "frost" | "neon";

export interface SleighSkinDefinition {
  id: SleighSkinId;
  name: string;
  tagline: string;
  costCoins: number;
  accentColor: string;
  previewGradient: string;
  trailLabel: string;
}

export const SLEIGH_SKINS: SleighSkinDefinition[] = [
  {
    id: "classic",
    name: "Coca-Cola Klassik",
    tagline: "Qizil lakli bayram çanasi va oltin şula izi",
    costCoins: 0,
    accentColor: "#f43f5e",
    previewGradient: "linear-gradient(135deg, #be123c 0%, #e11d48 52%, #f59e0b 100%)",
    trailLabel: "Oltin yulduz izi",
  },
  {
    id: "golden",
    name: "Oltin Kuryer",
    tagline: "24K yaltiroq oltin korpus va zumrad bezaklar",
    costCoins: 180,
    accentColor: "#facc15",
    previewGradient: "linear-gradient(135deg, #b45309 0%, #f59e0b 52%, #fef08a 100%)",
    trailLabel: "Şampan-oltin nur",
  },
  {
    id: "frost",
    name: "Muz Ajdaho",
    tagline: "Kristall moviy korpus va qutb muz yaltiraşi",
    costCoins: 320,
    accentColor: "#38bdf8",
    previewGradient: "linear-gradient(135deg, #0369a1 0%, #0ea5e9 52%, #bae6fd 100%)",
    trailLabel: "Arktik muz şulasi",
  },
  {
    id: "neon",
    name: "Neon Kiber-Çana",
    tagline: "Tun binafşa korpus va elektr pushti neon izlar",
    costCoins: 480,
    accentColor: "#e879f9",
    previewGradient: "linear-gradient(135deg, #312e81 0%, #9333ea 52%, #f43f5e 100%)",
    trailLabel: "Kiber-neon plazma",
  },
];

export type WinterGameBadgeId =
  | "first_flight"
  | "gift_master"
  | "vip_courier"
  | "combo_champ"
  | "score_legend"
  | "skin_collector";

export interface WinterGameBadgeDefinition {
  id: WinterGameBadgeId;
  title: string;
  shortTitle: string;
  description: string;
  accentColor: string;
  glowColor: string;
  targetLabel: string;
}

export const WINTER_GAME_BADGES: WinterGameBadgeDefinition[] = [
  {
    id: "first_flight",
    title: "Ilk Parvoz",
    shortTitle: "Ilk parvoz",
    description: "Birinçi 3D kuryer parvozini muvaffaqiyatli yakunlaş",
    accentColor: "#38bdf8",
    glowColor: "rgba(56, 189, 248, 0.36)",
    targetLabel: "1 ta parvoz",
  },
  {
    id: "gift_master",
    title: "Sovğa Ustasi",
    shortTitle: "Sovğa ustasi",
    description: "Qorli uylar tomiga jami 20+ ta sovğa yetkaziş",
    accentColor: "#34d399",
    glowColor: "rgba(52, 211, 153, 0.36)",
    targetLabel: "20 ta sovğa",
  },
  {
    id: "vip_courier",
    title: "VIP Kuryer",
    shortTitle: "VIP kuryer",
    description: "3+ ta Oltin VIP uyga sovğa yetkaziş yoki 5 000+ ball",
    accentColor: "#facc15",
    glowColor: "rgba(250, 204, 21, 0.4)",
    targetLabel: "3 ta VIP uy",
  },
  {
    id: "combo_champ",
    title: "Kombo Ustasi",
    shortTitle: "Kombo x4+",
    description: "Bir parvozda x4 va undan yuqori komboga erişiş",
    accentColor: "#a78bfa",
    glowColor: "rgba(167, 139, 250, 0.4)",
    targetLabel: "x4 kombo",
  },
  {
    id: "score_legend",
    title: "TOP Rekordçi",
    shortTitle: "10K+ rekord",
    description: "Bir parvozda 10 000+ ball natijasini qayd etiş",
    accentColor: "#fb7185",
    glowColor: "rgba(251, 113, 133, 0.4)",
    targetLabel: "10 000 ball",
  },
  {
    id: "skin_collector",
    title: "Çana Kolleksioneri",
    shortTitle: "Kolleksioner",
    description: "Garajdan kamida 2 ta 3D çana dizaynini oçiş",
    accentColor: "#f59e0b",
    glowColor: "rgba(245, 158, 11, 0.4)",
    targetLabel: "2 ta çana",
  },
];

export interface RedeemedGameCoupon {
  id: string;
  code: string;
  discountPercent: number;
  costCoins: number;
  createdAt: string;
  expiresAt: string;
  usedAt?: string;
  usedOrderId?: string;
}

export interface WinterGameWallet {
  ownerKey: string;
  coins: number;
  totalCoinsEarned: number;
  bestScore: number;
  bestRunCoins: number;
  totalRuns: number;
  totalDeliveries: number;
  totalVipDeliveries?: number;
  bestCombo?: number;
  selectedSkin?: SleighSkinId;
  unlockedSkins?: SleighSkinId[];
  dailyRunsDate: string;
  dailyRunsUsed: number;
  dailyBonusRunsEarned: number;
  snowmanBonusDate: string;
  shareBonusDate?: string;
  firstRunBonusClaimed: boolean;
  soundEnabled: boolean;
  redeemedCoupons: RedeemedGameCoupon[];
  updatedAt: string;
}

export interface WinterGameLeaderboardEntry {
  uid: string;
  displayName: string;
  avatarTheme: string;
  bestScore: number;
  totalDeliveries: number;
  totalRuns: number;
  updatedAt: string;
}

export function getEarnedWinterBadgesFromStats(stats: {
  totalRuns: number;
  totalDeliveries: number;
  bestScore: number;
  totalVipDeliveries?: number;
  bestCombo?: number;
  unlockedSkinsCount?: number;
}): WinterGameBadgeDefinition[] {
  const earnedIds = new Set<WinterGameBadgeId>();
  if (stats.totalRuns >= 1) earnedIds.add("first_flight");
  if (stats.totalDeliveries >= 20) earnedIds.add("gift_master");
  if ((stats.totalVipDeliveries ?? 0) >= 3 || stats.bestScore >= 5000) {
    earnedIds.add("vip_courier");
  }
  if ((stats.bestCombo ?? 0) >= 4 || stats.bestScore >= 6500) {
    earnedIds.add("combo_champ");
  }
  if (stats.bestScore >= 10000) earnedIds.add("score_legend");
  if ((stats.unlockedSkinsCount ?? 1) >= 2) earnedIds.add("skin_collector");
  return WINTER_GAME_BADGES.filter((b) => earnedIds.has(b.id));
}

export function getWalletBadgeProgress(
  wallet: WinterGameWallet | null,
  badgeId: WinterGameBadgeId,
): { current: number; target: number; earned: boolean } {
  const w = wallet;
  const unlockedCount = Math.max(1, w?.unlockedSkins?.length ?? 1);
  if (badgeId === "first_flight") {
    const cur = w?.totalRuns ?? 0;
    return { current: Math.min(cur, 1), target: 1, earned: cur >= 1 };
  }
  if (badgeId === "gift_master") {
    const cur = w?.totalDeliveries ?? 0;
    return { current: Math.min(cur, 20), target: 20, earned: cur >= 20 };
  }
  if (badgeId === "vip_courier") {
    const vip = w?.totalVipDeliveries ?? 0;
    const earned = vip >= 3 || (w?.bestScore ?? 0) >= 5000;
    return { current: earned ? 3 : Math.min(vip, 3), target: 3, earned };
  }
  if (badgeId === "combo_champ") {
    const combo = w?.bestCombo ?? 1;
    const earned = combo >= 4 || (w?.bestScore ?? 0) >= 6500;
    return { current: earned ? 4 : Math.min(combo, 4), target: 4, earned };
  }
  if (badgeId === "score_legend") {
    const score = w?.bestScore ?? 0;
    return { current: Math.min(score, 10000), target: 10000, earned: score >= 10000 };
  }
  return {
    current: Math.min(unlockedCount, 2),
    target: 2,
    earned: unlockedCount >= 2,
  };
}

function getTodayDateString(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function getPreOrderExpiryDate(): string {
  // Valid through Jan 15 following the current holiday season
  const now = new Date();
  const year = now.getMonth() >= 10 ? now.getFullYear() + 1 : now.getFullYear();
  return `${year}-01-15`;
}

export function getJan1CountdownInfo(): {
  targetLabel: string;
  days: number;
  hours: number;
  minutes: number;
  isLive: boolean;
} {
  const now = new Date();
  const targetYear =
    now.getMonth() === 0 && now.getDate() === 1
      ? now.getFullYear()
      : now.getMonth() >= 1
        ? now.getFullYear() + 1
        : now.getFullYear();
  const target = new Date(targetYear, 0, 1, 0, 0, 0);
  const diffMs = target.getTime() - now.getTime();
  if (diffMs <= 0) {
    return {
      targetLabel: "1-yanvar · Videodarslar oçiq",
      days: 0,
      hours: 0,
      minutes: 0,
      isLive: true,
    };
  }
  const days = Math.floor(diffMs / 86400000);
  const hours = Math.floor((diffMs % 86400000) / 3600000);
  const minutes = Math.floor((diffMs % 3600000) / 60000);
  return {
    targetLabel: `1-yanvargaça (${targetYear})`,
    days,
    hours,
    minutes,
    isLive: false,
  };
}

function resolveWalletOwnerKey(): string {
  const user = loadPortalUser();
  return user?.id || "guest";
}

function createDefaultWallet(ownerKey: string): WinterGameWallet {
  const today = getTodayDateString();
  return {
    ownerKey,
    coins: 0,
    totalCoinsEarned: 0,
    bestScore: 0,
    bestRunCoins: 0,
    totalRuns: 0,
    totalDeliveries: 0,
    totalVipDeliveries: 0,
    bestCombo: 1,
    selectedSkin: "classic",
    unlockedSkins: ["classic"],
    dailyRunsDate: today,
    dailyRunsUsed: 0,
    dailyBonusRunsEarned: 0,
    snowmanBonusDate: "",
    shareBonusDate: "",
    firstRunBonusClaimed: false,
    soundEnabled: true,
    redeemedCoupons: [],
    updatedAt: new Date().toISOString(),
  };
}

function normalizeSkins(wallet: WinterGameWallet): {
  selectedSkin: SleighSkinId;
  unlockedSkins: SleighSkinId[];
} {
  const validIds = new Set<SleighSkinId>(SLEIGH_SKINS.map((s) => s.id));
  const rawList = Array.isArray(wallet.unlockedSkins) ? wallet.unlockedSkins : [];
  const unlockedSet = new Set<SleighSkinId>(["classic"]);
  for (const id of rawList) {
    if (validIds.has(id)) unlockedSet.add(id);
  }
  const unlockedSkins = Array.from(unlockedSet);
  const selectedSkin: SleighSkinId =
    wallet.selectedSkin && unlockedSet.has(wallet.selectedSkin)
      ? wallet.selectedSkin
      : "classic";
  return { selectedSkin, unlockedSkins };
}

function normalizeWalletForToday(wallet: WinterGameWallet): WinterGameWallet {
  const today = getTodayDateString();
  const promoMap = new Map(
    loadPromoCodes().map((p) => [normalizePromoCode(p.code), p]),
  );

  const syncedCoupons = (wallet.redeemedCoupons || []).map((c) => {
    const matched = promoMap.get(normalizePromoCode(c.code));
    if (matched?.usedAt && !c.usedAt) {
      return {
        ...c,
        usedAt: matched.usedAt,
        usedOrderId: matched.usedOrderId,
      };
    }
    return c;
  });

  const { selectedSkin, unlockedSkins } = normalizeSkins(wallet);

  if (wallet.dailyRunsDate !== today) {
    return {
      ...wallet,
      selectedSkin,
      unlockedSkins,
      totalVipDeliveries: wallet.totalVipDeliveries ?? 0,
      bestCombo: wallet.bestCombo ?? 1,
      dailyRunsDate: today,
      dailyRunsUsed: 0,
      dailyBonusRunsEarned:
        wallet.snowmanBonusDate === today || wallet.shareBonusDate === today
          ? wallet.dailyBonusRunsEarned
          : 0,
      redeemedCoupons: syncedCoupons,
    };
  }

  return {
    ...wallet,
    selectedSkin,
    unlockedSkins,
    totalVipDeliveries: wallet.totalVipDeliveries ?? 0,
    bestCombo: wallet.bestCombo ?? 1,
    redeemedCoupons: syncedCoupons,
  };
}

function readWalletStore(): Record<string, WinterGameWallet> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(WINTER_GAME_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, WinterGameWallet>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeWalletStore(store: Record<string, WinterGameWallet>): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(WINTER_GAME_STORAGE_KEY, JSON.stringify(store));
  window.dispatchEvent(new Event(WINTER_GAME_WALLET_EVENT));
}

export function loadWinterGameWallet(): WinterGameWallet {
  const ownerKey = resolveWalletOwnerKey();
  if (typeof window === "undefined") {
    return createDefaultWallet(ownerKey);
  }
  const store = readWalletStore();
  let current = store[ownerKey];

  // Seamlessly merge guest progress if signed-in user has no wallet yet
  if (!current && ownerKey !== "guest" && store.guest) {
    current = {
      ...store.guest,
      ownerKey,
      updatedAt: new Date().toISOString(),
    };
    store[ownerKey] = current;
    writeWalletStore(store);
  }

  if (!current) {
    current = createDefaultWallet(ownerKey);
  }

  return normalizeWalletForToday(current);
}

export function saveWinterGameWallet(wallet: WinterGameWallet): WinterGameWallet {
  const ownerKey = resolveWalletOwnerKey();
  const normalized = normalizeWalletForToday({
    ...wallet,
    ownerKey,
    updatedAt: new Date().toISOString(),
  });
  const store = readWalletStore();
  store[ownerKey] = normalized;
  writeWalletStore(store);
  return normalized;
}

export function syncGameCouponsIntoLocalPromoStore(
  coupons: RedeemedGameCoupon[],
): void {
  if (typeof window === "undefined" || !Array.isArray(coupons) || coupons.length === 0) {
    return;
  }
  const existingMap = new Map(
    loadPromoCodes().map((p) => [normalizePromoCode(p.code), p]),
  );
  let changed = false;
  for (const coupon of coupons) {
    const cleanCode = normalizePromoCode(coupon.code);
    if (!cleanCode) continue;
    const existing = existingMap.get(cleanCode);
    const mergedUsedAt = coupon.usedAt || existing?.usedAt;
    const mergedUsedOrderId = coupon.usedOrderId || existing?.usedOrderId;
    if (
      !existing ||
      (mergedUsedAt && !existing.usedAt) ||
      existing.active !== !mergedUsedAt
    ) {
      upsertLocalPromoCode({
        id: cleanCode,
        code: cleanCode,
        discountPercent: Math.max(3, Math.min(95, Math.round(coupon.discountPercent))),
        courseId: "all",
        description: `-${Math.round(coupon.discountPercent)}% Yangi Yil Kuryeri 3D mukofoti`,
        active: !mergedUsedAt,
        expiresAt: coupon.expiresAt || getPreOrderExpiryDate(),
        singleUse: true,
        usedAt: mergedUsedAt,
        usedOrderId: mergedUsedOrderId,
        source: "winter_game",
      });
      changed = true;
    }
  }
  if (changed) {
    window.dispatchEvent(new Event(PORTAL_PROMO_CODES_EVENT));
  }
}

export function hydrateWinterGameWalletFromCloud(
  uid: string,
  remote: WinterGameWallet | null,
): { wallet: WinterGameWallet; needsCloudPush: boolean } {
  const ownerKey = uid || resolveWalletOwnerKey();
  const store = readWalletStore();
  const existingUserWallet = store[ownerKey];
  const guestWallet = ownerKey !== "guest" ? store.guest : undefined;
  const localBase = existingUserWallet ?? guestWallet ?? null;

  if (!remote) {
    const localResolved = normalizeWalletForToday(
      localBase ? { ...localBase, ownerKey } : createDefaultWallet(ownerKey),
    );
    store[ownerKey] = localResolved;
    writeWalletStore(store);
    syncGameCouponsIntoLocalPromoStore(localResolved.redeemedCoupons);
    const hasLocalProgress =
      localResolved.totalRuns > 0 ||
      localResolved.coins > 0 ||
      localResolved.redeemedCoupons.length > 0 ||
      Boolean(localResolved.snowmanBonusDate);
    return { wallet: localResolved, needsCloudPush: hasLocalProgress };
  }

  // Merge coupons by code, preserving usedAt/usedOrderId from either side
  const couponMap = new Map<string, RedeemedGameCoupon>();
  for (const c of remote.redeemedCoupons || []) {
    const clean = normalizePromoCode(c.code);
    if (clean) couponMap.set(clean, { ...c, code: clean });
  }
  if (localBase) {
    for (const c of localBase.redeemedCoupons || []) {
      const clean = normalizePromoCode(c.code);
      if (!clean) continue;
      const prev = couponMap.get(clean);
      if (!prev) {
        couponMap.set(clean, { ...c, code: clean });
      } else if ((c.usedAt && !prev.usedAt) || (!prev.usedOrderId && c.usedOrderId)) {
        couponMap.set(clean, {
          ...prev,
          usedAt: prev.usedAt || c.usedAt,
          usedOrderId: prev.usedOrderId || c.usedOrderId,
        });
      }
    }
  }

  const mergedCoupons = Array.from(couponMap.values())
    .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))
    .slice(0, 40);

  const remoteUpdated = new Date(remote.updatedAt || 0).getTime();
  const localUpdated = localBase ? new Date(localBase.updatedAt || 0).getTime() : 0;
  const preferLocalBalance = Boolean(
    localBase &&
      localBase.totalRuns > remote.totalRuns &&
      localUpdated > remoteUpdated,
  );

  const today = getTodayDateString();
  const sameDayRunsUsed =
    remote.dailyRunsDate === today && localBase?.dailyRunsDate === today
      ? Math.max(remote.dailyRunsUsed, localBase.dailyRunsUsed)
      : remote.dailyRunsDate === today
        ? remote.dailyRunsUsed
        : localBase?.dailyRunsDate === today
          ? localBase.dailyRunsUsed
          : 0;
  const sameDayBonus =
    remote.dailyRunsDate === today && localBase?.dailyRunsDate === today
      ? Math.max(remote.dailyBonusRunsEarned, localBase.dailyBonusRunsEarned)
      : remote.dailyRunsDate === today
        ? remote.dailyBonusRunsEarned
        : localBase?.dailyRunsDate === today
          ? localBase.dailyBonusRunsEarned
          : 0;

  const mergedSkinsSet = new Set<SleighSkinId>([
    "classic",
    ...(remote.unlockedSkins ?? []),
    ...(localBase?.unlockedSkins ?? []),
  ]);
  const mergedSelectedSkin: SleighSkinId =
    localBase?.selectedSkin && mergedSkinsSet.has(localBase.selectedSkin)
      ? localBase.selectedSkin
      : remote.selectedSkin && mergedSkinsSet.has(remote.selectedSkin)
        ? remote.selectedSkin
        : "classic";

  const merged = normalizeWalletForToday({
    ownerKey,
    coins: preferLocalBalance && localBase ? localBase.coins : remote.coins,
    totalCoinsEarned: Math.max(remote.totalCoinsEarned, localBase?.totalCoinsEarned ?? 0),
    bestScore: Math.max(remote.bestScore, localBase?.bestScore ?? 0),
    bestRunCoins: Math.max(remote.bestRunCoins, localBase?.bestRunCoins ?? 0),
    totalRuns: Math.max(remote.totalRuns, localBase?.totalRuns ?? 0),
    totalDeliveries: Math.max(remote.totalDeliveries, localBase?.totalDeliveries ?? 0),
    totalVipDeliveries: Math.max(
      remote.totalVipDeliveries ?? 0,
      localBase?.totalVipDeliveries ?? 0,
    ),
    bestCombo: Math.max(remote.bestCombo ?? 1, localBase?.bestCombo ?? 1),
    selectedSkin: mergedSelectedSkin,
    unlockedSkins: Array.from(mergedSkinsSet),
    dailyRunsDate: today,
    dailyRunsUsed: sameDayRunsUsed,
    dailyBonusRunsEarned: sameDayBonus,
    snowmanBonusDate:
      remote.snowmanBonusDate >= (localBase?.snowmanBonusDate ?? "")
        ? remote.snowmanBonusDate
        : localBase?.snowmanBonusDate ?? "",
    shareBonusDate:
      (remote.shareBonusDate ?? "") >= (localBase?.shareBonusDate ?? "")
        ? remote.shareBonusDate ?? ""
        : localBase?.shareBonusDate ?? "",
    firstRunBonusClaimed:
      remote.firstRunBonusClaimed || Boolean(localBase?.firstRunBonusClaimed),
    soundEnabled: localBase ? localBase.soundEnabled : remote.soundEnabled,
    redeemedCoupons: mergedCoupons,
    updatedAt: new Date().toISOString(),
  });

  store[ownerKey] = merged;
  writeWalletStore(store);
  syncGameCouponsIntoLocalPromoStore(merged.redeemedCoupons);

  const couponsChanged =
    mergedCoupons.length !== (remote.redeemedCoupons || []).length ||
    mergedCoupons.some((c) => {
      const r = (remote.redeemedCoupons || []).find(
        (rc) => normalizePromoCode(rc.code) === c.code,
      );
      return !r || Boolean(c.usedAt) !== Boolean(r.usedAt);
    });
  const needsCloudPush =
    preferLocalBalance ||
    couponsChanged ||
    merged.bestScore > remote.bestScore ||
    merged.totalRuns > remote.totalRuns ||
    merged.snowmanBonusDate > remote.snowmanBonusDate ||
    (merged.shareBonusDate ?? "") > (remote.shareBonusDate ?? "");

  return { wallet: merged, needsCloudPush };
}

export function getRemainingDailyCoinRuns(wallet: WinterGameWallet): {
  remaining: number;
  totalAllowed: number;
  used: number;
  snowmanBonusActive: boolean;
  shareBonusActive: boolean;
} {
  const today = getTodayDateString();
  const normalized = normalizeWalletForToday(wallet);
  const totalAllowed = BASE_DAILY_COIN_RUNS + normalized.dailyBonusRunsEarned;
  const remaining = Math.max(0, totalAllowed - normalized.dailyRunsUsed);
  return {
    remaining,
    totalAllowed,
    used: normalized.dailyRunsUsed,
    snowmanBonusActive: normalized.snowmanBonusDate === today,
    shareBonusActive: normalized.shareBonusDate === today,
  };
}

export function grantSnowmanBonusRun(): {
  granted: boolean;
  wallet: WinterGameWallet;
} {
  const today = getTodayDateString();
  const current = loadWinterGameWallet();
  if (current.snowmanBonusDate === today) {
    return { granted: false, wallet: current };
  }
  const updated = saveWinterGameWallet({
    ...current,
    snowmanBonusDate: today,
    dailyBonusRunsEarned: current.dailyBonusRunsEarned + SNOWMAN_BONUS_RUNS,
    coins: current.coins + 20,
    totalCoinsEarned: current.totalCoinsEarned + 20,
  });
  return { granted: true, wallet: updated };
}

export function grantShareBonusRun(): {
  granted: boolean;
  wallet: WinterGameWallet;
} {
  const today = getTodayDateString();
  const current = loadWinterGameWallet();
  if (current.shareBonusDate === today) {
    return { granted: false, wallet: current };
  }
  const updated = saveWinterGameWallet({
    ...current,
    shareBonusDate: today,
    dailyBonusRunsEarned: current.dailyBonusRunsEarned + SHARE_BONUS_RUNS,
    coins: current.coins + SHARE_BONUS_COINS,
    totalCoinsEarned: current.totalCoinsEarned + SHARE_BONUS_COINS,
  });
  return { granted: true, wallet: updated };
}

export function loadLocalWinterLeaderboard(): WinterGameLeaderboardEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(WINTER_GAME_LEADERBOARD_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as WinterGameLeaderboardEntry[];
    return Array.isArray(parsed)
      ? parsed.sort((a, b) => b.bestScore - a.bestScore).slice(0, 20)
      : [];
  } catch {
    return [];
  }
}

export function saveLocalWinterLeaderboard(
  entries: WinterGameLeaderboardEntry[],
): WinterGameLeaderboardEntry[] {
  const sorted = [...entries]
    .sort((a, b) => b.bestScore - a.bestScore)
    .slice(0, 20);
  if (typeof window !== "undefined") {
    window.localStorage.setItem(
      WINTER_GAME_LEADERBOARD_KEY,
      JSON.stringify(sorted),
    );
  }
  return sorted;
}

export function upsertLocalWinterLeaderboardEntry(
  entry: WinterGameLeaderboardEntry,
): WinterGameLeaderboardEntry[] {
  const current = loadLocalWinterLeaderboard();
  const filtered = current.filter((item) => item.uid !== entry.uid);
  return saveLocalWinterLeaderboard([entry, ...filtered]);
}

export function recordWinterGameRunResult(result: {
  score: number;
  coinsCollected: number;
  deliveriesCount: number;
  vipDeliveriesCount?: number;
  maxCombo?: number;
  isPracticeMode: boolean;
}): {
  wallet: WinterGameWallet;
  coinsAwarded: number;
  firstRunWelcomeBonus: number;
  newlyEarnedBadges: WinterGameBadgeDefinition[];
} {
  const current = loadWinterGameWallet();
  const prevBadges = new Set(
    getEarnedWinterBadgesFromStats({
      totalRuns: current.totalRuns,
      totalDeliveries: current.totalDeliveries,
      bestScore: current.bestScore,
      totalVipDeliveries: current.totalVipDeliveries,
      bestCombo: current.bestCombo,
      unlockedSkinsCount: current.unlockedSkins?.length ?? 1,
    }).map((b) => b.id),
  );

  const dailyInfo = getRemainingDailyCoinRuns(current);
  const canEarnCoins = !result.isPracticeMode && dailyInfo.remaining > 0;

  const firstRunWelcomeBonus =
    canEarnCoins && !current.firstRunBonusClaimed ? 25 : 0;
  const coinsAwarded = canEarnCoins
    ? Math.max(0, Math.round(result.coinsCollected)) + firstRunWelcomeBonus
    : 0;

  const nextWallet = saveWinterGameWallet({
    ...current,
    coins: current.coins + coinsAwarded,
    totalCoinsEarned: current.totalCoinsEarned + coinsAwarded,
    bestScore: Math.max(current.bestScore, Math.round(result.score)),
    bestRunCoins: Math.max(current.bestRunCoins, coinsAwarded),
    totalRuns: current.totalRuns + 1,
    totalDeliveries: current.totalDeliveries + Math.max(0, result.deliveriesCount),
    totalVipDeliveries:
      (current.totalVipDeliveries ?? 0) + Math.max(0, result.vipDeliveriesCount ?? 0),
    bestCombo: Math.max(current.bestCombo ?? 1, Math.round(result.maxCombo ?? 1)),
    dailyRunsUsed: canEarnCoins ? current.dailyRunsUsed + 1 : current.dailyRunsUsed,
    firstRunBonusClaimed: current.firstRunBonusClaimed || canEarnCoins,
  });

  const nextBadges = getEarnedWinterBadgesFromStats({
    totalRuns: nextWallet.totalRuns,
    totalDeliveries: nextWallet.totalDeliveries,
    bestScore: nextWallet.bestScore,
    totalVipDeliveries: nextWallet.totalVipDeliveries,
    bestCombo: nextWallet.bestCombo,
    unlockedSkinsCount: nextWallet.unlockedSkins?.length ?? 1,
  });
  const newlyEarnedBadges = nextBadges.filter((b) => !prevBadges.has(b.id));

  return {
    wallet: nextWallet,
    coinsAwarded,
    firstRunWelcomeBonus,
    newlyEarnedBadges,
  };
}

export function unlockOrSelectSleighSkin(skinId: SleighSkinId):
  | {
      ok: true;
      wallet: WinterGameWallet;
      action: "unlocked" | "selected";
      skin: SleighSkinDefinition;
    }
  | { ok: false; error: string } {
  const skin = SLEIGH_SKINS.find((s) => s.id === skinId);
  if (!skin) {
    return { ok: false, error: "Tanlangan çana dizayni topilmadi." };
  }
  const current = loadWinterGameWallet();
  const unlocked = new Set<SleighSkinId>(current.unlockedSkins ?? ["classic"]);
  if (unlocked.has(skinId) || skin.costCoins === 0) {
    unlocked.add(skinId);
    const updated = saveWinterGameWallet({
      ...current,
      selectedSkin: skinId,
      unlockedSkins: Array.from(unlocked),
    });
    return { ok: true, wallet: updated, action: "selected", skin };
  }
  if (current.coins < skin.costCoins) {
    const need = skin.costCoins - current.coins;
    return {
      ok: false,
      error: `«${skin.name}» çanasini oçiş uçun yana ${need} şirinlik kerak.`,
    };
  }
  unlocked.add(skinId);
  const updated = saveWinterGameWallet({
    ...current,
    coins: current.coins - skin.costCoins,
    selectedSkin: skinId,
    unlockedSkins: Array.from(unlocked),
  });
  return { ok: true, wallet: updated, action: "unlocked", skin };
}

export function toggleWinterGameSoundPref(enabled: boolean): WinterGameWallet {
  const current = loadWinterGameWallet();
  return saveWinterGameWallet({
    ...current,
    soundEnabled: enabled,
  });
}

function generatePromoCodeSuffix(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 4; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

export function redeemCoinsForPromoTier(tierId: string):
  | { ok: true; wallet: WinterGameWallet; coupon: RedeemedGameCoupon }
  | { ok: false; error: string } {
  const tier = WINTER_PROMO_TIERS.find((t) => t.id === tierId);
  if (!tier) {
    return { ok: false, error: "Tanlangan kupon darajasi topilmadi." };
  }

  const current = loadWinterGameWallet();
  if (current.coins < tier.costCoins) {
    const need = tier.costCoins - current.coins;
    return {
      ok: false,
      error: `Uşbu promokod uçun yana ${need} şirinlik kerak.`,
    };
  }

  const code = `${tier.prefix}-${generatePromoCodeSuffix()}`;
  const expiresAt = getPreOrderExpiryDate();
  const createdAt = new Date().toISOString();

  upsertLocalPromoCode({
    id: code,
    code,
    discountPercent: tier.discountPercent,
    courseId: "all",
    description: `${tier.label} (Yangi Yil Kuryeri 3D mukofoti)`,
    active: true,
    expiresAt,
    singleUse: true,
    source: "winter_game",
  });

  const coupon: RedeemedGameCoupon = {
    id: `wg-${Date.now()}`,
    code,
    discountPercent: tier.discountPercent,
    costCoins: tier.costCoins,
    createdAt,
    expiresAt,
  };

  const nextWallet = saveWinterGameWallet({
    ...current,
    coins: current.coins - tier.costCoins,
    redeemedCoupons: [coupon, ...current.redeemedCoupons],
  });

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(PORTAL_PROMO_CODES_EVENT));
  }

  return { ok: true, wallet: nextWallet, coupon };
}

export function markGameCouponUsedInCheckout(
  rawCode: string,
  orderId?: string,
): void {
  const cleanCode = normalizePromoCode(rawCode);
  if (!cleanCode) return;

  markLocalPromoCodeUsed(cleanCode, orderId);

  const store = readWalletStore();
  let changed = false;
  const now = new Date().toISOString();
  for (const key of Object.keys(store)) {
    const w = store[key];
    if (!w || !Array.isArray(w.redeemedCoupons)) continue;
    const hasMatch = w.redeemedCoupons.some(
      (c) => normalizePromoCode(c.code) === cleanCode && !c.usedAt,
    );
    if (hasMatch) {
      store[key] = {
        ...w,
        redeemedCoupons: w.redeemedCoupons.map((c) =>
          normalizePromoCode(c.code) === cleanCode && !c.usedAt
            ? { ...c, usedAt: now, usedOrderId: orderId }
            : c,
        ),
        updatedAt: now,
      };
      changed = true;
    }
  }
  if (changed) {
    writeWalletStore(store);
  }
}

export function getActiveGameCoupons(
  wallet?: WinterGameWallet,
): RedeemedGameCoupon[] {
  const target = wallet ?? loadWinterGameWallet();
  const today = getTodayDateString();
  return target.redeemedCoupons.filter(
    (c) => !c.usedAt && (!c.expiresAt || c.expiresAt >= today),
  );
}
