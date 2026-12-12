"use client";

export const TELEGRAM_BOT_USERNAME = "level_course_bot";
export const DUO_DISCOUNT_PERCENT = 20;
export const GUEST_PASS_DURATION_MS = 24 * 60 * 60 * 1000;

const PENDING_REF_KEY = "level-academy-pending-ref-v1";
const GUEST_PASSES_KEY = "level-academy-guest-passes-v1";
const DUO_INVITES_KEY = "level-academy-duo-invites-v1";
const SQUADS_KEY = "level-academy-squads-v1";
export const SQUADS_CHANGED_EVENT = "level-academy-squads-changed";

export function buildTelegramShareUrl(shareUrl: string, shareText: string): string {
  const safeUrl =
    /^https?:\/\//i.test(shareUrl.trim())
      ? shareUrl.trim()
      : `https://t.me/${TELEGRAM_BOT_USERNAME}`;
  return `https://t.me/share/url?url=${encodeURIComponent(safeUrl)}&text=${encodeURIComponent(shareText.trim())}`;
}

export function buildTelegramBotUrl(startParam?: string): string {
  const clean = (startParam ?? "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 60);
  return clean
    ? `https://t.me/${TELEGRAM_BOT_USERNAME}?start=${encodeURIComponent(clean)}`
    : `https://t.me/${TELEGRAM_BOT_USERNAME}`;
}

export function buildTelegramBotRefUrl(refCode: string): string {
  const clean = refCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 24);
  return clean ? buildTelegramBotUrl(`ref_${clean}`) : buildTelegramBotUrl();
}

export function buildTelegramBotDuoUrl(duoCode: string): string {
  const clean = duoCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 28);
  return clean ? buildTelegramBotUrl(`duo_${clean}`) : buildTelegramBotUrl();
}

function toBase64Url(jsonText: string): string {
  try {
    const bytes = new TextEncoder().encode(jsonText);
    let binary = "";
    bytes.forEach((b) => {
      binary += String.fromCharCode(b);
    });
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  } catch {
    return "";
  }
}

function fromBase64Url(token: string): string | null {
  try {
    if (!token || token.length > 1600) return null;
    const norm = token.replace(/-/g, "+").replace(/_/g, "/");
    const pad = norm.length % 4 === 0 ? "" : "=".repeat(4 - (norm.length % 4));
    const binary = atob(norm + pad);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

/* ============================================================================
   #1 MINI-TRAINER 1v1 CHALLENGE TOKENS
   ============================================================================ */
export type TrainerChallengeMode = "shortcuts" | "prompt" | "vocab";

export interface MiniTrainerChallengePayload {
  fromName: string;
  mode: TrainerChallengeMode;
  score: number;
  maxScore: number;
  timeSec: number;
  courseId: string;
  courseTitle: string;
}

export function encodeChallengeToken(payload: MiniTrainerChallengePayload): string {
  const compact = {
    n: payload.fromName.trim().slice(0, 40) || "LEVEL Öquvçisi",
    m: payload.mode,
    s: Math.max(0, Math.min(1000, Math.round(payload.score))),
    x: Math.max(1, Math.min(1000, Math.round(payload.maxScore))),
    t: Math.max(0, Math.min(3600, Math.round(payload.timeSec))),
    c: payload.courseId.trim().slice(0, 40),
    l: payload.courseTitle.trim().slice(0, 60),
  };
  return toBase64Url(JSON.stringify(compact));
}

export function decodeChallengeToken(
  token: string | null | undefined,
): MiniTrainerChallengePayload | null {
  if (!token) return null;
  const raw = fromBase64Url(token.trim());
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const mode = parsed.m;
    if (mode !== "shortcuts" && mode !== "prompt" && mode !== "vocab") {
      return null;
    }
    const score = Number(parsed.s);
    const maxScore = Number(parsed.x);
    const timeSec = Number(parsed.t);
    if (
      !Number.isFinite(score) ||
      !Number.isFinite(maxScore) ||
      !Number.isFinite(timeSec) ||
      maxScore <= 0
    ) {
      return null;
    }
    return {
      fromName:
        typeof parsed.n === "string" && parsed.n.trim()
          ? parsed.n.trim().slice(0, 40)
          : "LEVEL Öquvçisi",
      mode,
      score: Math.max(0, Math.min(1000, Math.round(score))),
      maxScore: Math.max(1, Math.min(1000, Math.round(maxScore))),
      timeSec: Math.max(0, Math.min(3600, Math.round(timeSec))),
      courseId:
        typeof parsed.c === "string" ? parsed.c.trim().slice(0, 40) : "computer",
      courseTitle:
        typeof parsed.l === "string" ? parsed.l.trim().slice(0, 60) : "LEVEL Kurs",
    };
  } catch {
    return null;
  }
}

/* ============================================================================
   #2 PENDING REFERRAL CODE PERSISTENCE
   ============================================================================ */
export function savePendingReferralCode(code: string): void {
  if (typeof window === "undefined") return;
  const clean = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 24);
  if (clean.length < 4) return;
  try {
    window.localStorage.setItem(PENDING_REF_KEY, clean);
  } catch {
    // Ignore storage quota errors
  }
}

export function loadPendingReferralCode(): string {
  if (typeof window === "undefined") return "";
  try {
    return (window.localStorage.getItem(PENDING_REF_KEY) ?? "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, "")
      .slice(0, 24);
  } catch {
    return "";
  }
}

/* ============================================================================
   #5 DUO (-20%) GROUP INVITE HELPERS
   ============================================================================ */
export interface DuoInviteRecord {
  code: string;
  courseId: string;
  hostName: string;
  partnerName?: string;
  createdAt: string;
}

export function generateDuoCode(seedName: string): string {
  const cleanPrefix =
    seedName
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 3) || "LVL";
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `DUO-${cleanPrefix}${rand}`;
}

export function saveDuoInviteRecord(record: DuoInviteRecord): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(DUO_INVITES_KEY);
    const map: Record<string, DuoInviteRecord> = raw ? JSON.parse(raw) : {};
    map[record.courseId] = record;
    window.localStorage.setItem(DUO_INVITES_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadDuoInviteRecord(courseId: string): DuoInviteRecord | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(DUO_INVITES_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, DuoInviteRecord>;
    return map[courseId] ?? null;
  } catch {
    return null;
  }
}

/* ============================================================================
   #6 24-HOUR GUEST LESSON TICKET (MEHMON ÇIPTASI)
   ============================================================================ */
export interface GuestLessonPass {
  courseId: string;
  lessonId: string;
  lessonTitle: string;
  hostName: string;
  exp: number;
}

export function encodeGuestPassToken(pass: GuestLessonPass): string {
  const compact = {
    c: pass.courseId.trim().slice(0, 48),
    l: pass.lessonId.trim().slice(0, 96),
    t: pass.lessonTitle.trim().slice(0, 90),
    h: pass.hostName.trim().slice(0, 40) || "LEVEL Öquvçisi",
    e: Math.round(pass.exp),
  };
  return toBase64Url(JSON.stringify(compact));
}

export function decodeGuestPassToken(
  token: string | null | undefined,
): GuestLessonPass | null {
  if (!token) return null;
  const raw = fromBase64Url(token.trim());
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const courseId = typeof parsed.c === "string" ? parsed.c.trim().slice(0, 48) : "";
    const lessonId = typeof parsed.l === "string" ? parsed.l.trim().slice(0, 96) : "";
    const lessonTitle = typeof parsed.t === "string" ? parsed.t.trim().slice(0, 90) : "Dars";
    const hostName =
      typeof parsed.h === "string" && parsed.h.trim()
        ? parsed.h.trim().slice(0, 40)
        : "LEVEL Öquvçisi";
    const exp = Number(parsed.e);
    if (!courseId || !lessonId || !Number.isFinite(exp)) return null;
    // Reject expired tokens or unreasonably distant future tokens (> 48h)
    const now = Date.now();
    if (exp <= now || exp > now + 48 * 60 * 60 * 1000) return null;
    return { courseId, lessonId, lessonTitle, hostName, exp };
  } catch {
    return null;
  }
}

export function saveUnlockedGuestLesson(pass: GuestLessonPass): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(GUEST_PASSES_KEY);
    const list: GuestLessonPass[] = raw ? JSON.parse(raw) : [];
    const now = Date.now();
    const cleaned = list.filter(
      (item) =>
        item &&
        item.exp > now &&
        !(item.courseId === pass.courseId && item.lessonId === pass.lessonId),
    );
    cleaned.unshift(pass);
    window.localStorage.setItem(GUEST_PASSES_KEY, JSON.stringify(cleaned.slice(0, 20)));
  } catch {
    // Ignore storage errors
  }
}

export function getActiveGuestLessonPass(
  courseId: string,
  lessonId: string,
): GuestLessonPass | null {
  if (typeof window === "undefined" || !courseId || !lessonId) return null;
  try {
    const raw = window.localStorage.getItem(GUEST_PASSES_KEY);
    if (!raw) return null;
    const list: GuestLessonPass[] = JSON.parse(raw);
    const now = Date.now();
    const match = list.find(
      (item) =>
        item &&
        item.courseId === courseId &&
        item.lessonId === lessonId &&
        item.exp > now,
    );
    return match ?? null;
  } catch {
    return null;
  }
}

export function formatRemainingPassTime(exp: number, nowMs: number): string {
  const diff = Math.max(0, exp - nowMs);
  const totalMins = Math.floor(diff / 60000);
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hours <= 0 && mins <= 0) return "1 daqiqadan kam";
  if (hours <= 0) return `${mins} daqiqa`;
  return `${hours} soat ${mins} daqiqa`;
}

/* ============================================================================
   #8 WEEKLY SQUADS / CLANS (3-5 PERSON STUDY SQUADS)
   ============================================================================ */
export interface SquadMember {
  uid: string;
  name: string;
  xp: number;
  joinedAt: string;
}

export interface AcademySquad {
  code: string;
  name: string;
  emblem: string;
  leaderUid: string;
  leaderName: string;
  members: SquadMember[];
  createdAt: string;
}

export const SQUAD_EMBLEMS = ["⚡", "🔥", "🦊", "🐉", "🚀", "❄️", "👑", "🎯"];

export function loadLocalSquads(): AcademySquad[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SQUADS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AcademySquad[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalSquads(squads: AcademySquad[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SQUADS_KEY, JSON.stringify(squads.slice(0, 40)));
    window.dispatchEvent(new Event(SQUADS_CHANGED_EVENT));
  } catch {
    // Ignore storage errors
  }
}

export function createLocalSquad(params: {
  name: string;
  emblem: string;
  leaderUid: string;
  leaderName: string;
  leaderXp: number;
}): AcademySquad {
  const cleanName = params.name.trim().slice(0, 32) || "LEVEL Jamoasi";
  const prefix =
    cleanName
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 3) || "KLN";
  const code = `SQ-${prefix}${Math.floor(100 + Math.random() * 900)}`;
  const now = new Date().toISOString();
  const squad: AcademySquad = {
    code,
    name: cleanName,
    emblem: SQUAD_EMBLEMS.includes(params.emblem) ? params.emblem : "⚡",
    leaderUid: params.leaderUid,
    leaderName: params.leaderName,
    members: [
      {
        uid: params.leaderUid,
        name: params.leaderName,
        xp: Math.max(0, Math.round(params.leaderXp)),
        joinedAt: now,
      },
    ],
    createdAt: now,
  };
  const current = loadLocalSquads().filter(
    (s) => !s.members.some((m) => m.uid === params.leaderUid),
  );
  saveLocalSquads([squad, ...current]);
  return squad;
}

export function encodeSquadInviteToken(squad: AcademySquad): string {
  const compact = {
    c: squad.code,
    n: squad.name.slice(0, 32),
    e: squad.emblem,
    lu: squad.leaderUid.slice(0, 64),
    ln: squad.leaderName.slice(0, 40),
    m: squad.members.slice(0, 5).map((mem) => ({
      u: mem.uid.slice(0, 64),
      n: mem.name.slice(0, 40),
      x: Math.max(0, Math.round(mem.xp)),
    })),
  };
  return toBase64Url(JSON.stringify(compact));
}

export function decodeSquadInviteToken(
  token: string | null | undefined,
): AcademySquad | null {
  if (!token) return null;
  const raw = fromBase64Url(token.trim());
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const code = typeof parsed.c === "string" ? parsed.c.trim().slice(0, 20) : "";
    const name = typeof parsed.n === "string" ? parsed.n.trim().slice(0, 32) : "";
    if (!code || !name) return null;
    const rawMembers = Array.isArray(parsed.m) ? parsed.m : [];
    const members: SquadMember[] = rawMembers
      .slice(0, 5)
      .map((item: unknown) => {
        const obj = (item ?? {}) as Record<string, unknown>;
        return {
          uid: typeof obj.u === "string" ? obj.u.slice(0, 64) : "member",
          name: typeof obj.n === "string" ? obj.n.slice(0, 40) : "Öquvçi",
          xp: Math.max(0, Math.round(Number(obj.x) || 0)),
          joinedAt: new Date().toISOString(),
        };
      });
    return {
      code,
      name,
      emblem:
        typeof parsed.e === "string" && SQUAD_EMBLEMS.includes(parsed.e)
          ? parsed.e
          : "⚡",
      leaderUid:
        typeof parsed.lu === "string" ? parsed.lu.slice(0, 64) : "leader",
      leaderName:
        typeof parsed.ln === "string" ? parsed.ln.slice(0, 40) : "Sardor",
      members,
      createdAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function joinLocalSquad(params: {
  squad: AcademySquad;
  userUid: string;
  userName: string;
  userXp: number;
}): { ok: boolean; squad?: AcademySquad; error?: string } {
  const existingList = loadLocalSquads();
  const targetIdx = existingList.findIndex(
    (s) => s.code.toUpperCase() === params.squad.code.toUpperCase(),
  );
  const target: AcademySquad =
    targetIdx >= 0
      ? { ...existingList[targetIdx], members: [...existingList[targetIdx].members] }
      : { ...params.squad, members: [...params.squad.members] };

  const alreadyIdx = target.members.findIndex((m) => m.uid === params.userUid);
  if (alreadyIdx >= 0) {
    target.members[alreadyIdx] = {
      ...target.members[alreadyIdx],
      name: params.userName,
      xp: Math.max(target.members[alreadyIdx].xp, Math.round(params.userXp)),
    };
  } else {
    if (target.members.length >= 5) {
      return { ok: false, error: "Bu jamoa tölib bölgan (maksimum 5 nafar)." };
    }
    target.members.push({
      uid: params.userUid,
      name: params.userName,
      xp: Math.max(0, Math.round(params.userXp)),
      joinedAt: new Date().toISOString(),
    });
  }

  const nextList = existingList.filter(
    (s) => s.code.toUpperCase() !== target.code.toUpperCase(),
  );
  nextList.unshift(target);
  saveLocalSquads(nextList);
  return { ok: true, squad: target };
}

export function computeSquadTotalXp(squad: AcademySquad): {
  baseXp: number;
  bonusMultiplier: number;
  totalXp: number;
} {
  const baseXp = squad.members.reduce((sum, m) => sum + (m.xp || 0), 0);
  const count = squad.members.length;
  const bonusMultiplier = count >= 5 ? 1.25 : count >= 3 ? 1.15 : 1;
  return {
    baseXp,
    bonusMultiplier,
    totalXp: Math.round(baseXp * bonusMultiplier),
  };
}
