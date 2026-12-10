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

  if (wallet.dailyRunsDate !== today) {
    return {
      ...wallet,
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

  const merged = normalizeWalletForToday({
    ownerKey,
    coins: preferLocalBalance && localBase ? localBase.coins : remote.coins,
    totalCoinsEarned: Math.max(remote.totalCoinsEarned, localBase?.totalCoinsEarned ?? 0),
    bestScore: Math.max(remote.bestScore, localBase?.bestScore ?? 0),
    bestRunCoins: Math.max(remote.bestRunCoins, localBase?.bestRunCoins ?? 0),
    totalRuns: Math.max(remote.totalRuns, localBase?.totalRuns ?? 0),
    totalDeliveries: Math.max(remote.totalDeliveries, localBase?.totalDeliveries ?? 0),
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
  isPracticeMode: boolean;
}): {
  wallet: WinterGameWallet;
  coinsAwarded: number;
  firstRunWelcomeBonus: number;
} {
  const current = loadWinterGameWallet();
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
    dailyRunsUsed: canEarnCoins ? current.dailyRunsUsed + 1 : current.dailyRunsUsed,
    firstRunBonusClaimed: current.firstRunBonusClaimed || canEarnCoins,
  });

  return {
    wallet: nextWallet,
    coinsAwarded,
    firstRunWelcomeBonus,
  };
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
