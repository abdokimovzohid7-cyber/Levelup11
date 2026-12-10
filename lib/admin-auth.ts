import crypto from "crypto";
import { getServerFirestore } from "@/lib/firebase-admin";

interface ClaimedAdminStore {
  loginNormalized: string;
  displayLogin: string;
  salt: string;
  passwordHash: string;
}

const ADMIN_AUTH_COLLECTION = "academy_admin_auth";
const ADMIN_AUTH_DOC_ID = "primary";

const globalForAdmin = globalThis as unknown as {
  __levelAdminClaimed?: ClaimedAdminStore;
  __levelSessionKey?: Buffer;
};

function stripEnvQuotes(value: string): string {
  const trimmed = value.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function getConfiguredEnvCredentials(): { login: string; password: string } {
  const login = stripEnvQuotes(process.env.ADMIN_LOGIN ?? "");
  const rawPass = (process.env.ADMIN_PASSWORD ?? "").replace(
    /^[\r\n]+|[\r\n]+$/g,
    "",
  );
  const password = stripEnvQuotes(rawPass);
  return { login, password };
}

async function loadClaimedAdminFromStore(): Promise<ClaimedAdminStore | null> {
  if (globalForAdmin.__levelAdminClaimed) {
    return globalForAdmin.__levelAdminClaimed;
  }
  try {
    const snap = await getServerFirestore()
      .collection(ADMIN_AUTH_COLLECTION)
      .doc(ADMIN_AUTH_DOC_ID)
      .get();
    if (!snap.exists) return null;
    const data = snap.data() as Partial<ClaimedAdminStore> | undefined;
    if (
      typeof data?.loginNormalized === "string" &&
      typeof data?.displayLogin === "string" &&
      typeof data?.salt === "string" &&
      typeof data?.passwordHash === "string" &&
      data.loginNormalized.length > 0 &&
      data.salt.length > 0 &&
      data.passwordHash.length > 0
    ) {
      const hydrated: ClaimedAdminStore = {
        loginNormalized: data.loginNormalized,
        displayLogin: data.displayLogin,
        salt: data.salt,
        passwordHash: data.passwordHash,
      };
      globalForAdmin.__levelAdminClaimed = hydrated;
      return hydrated;
    }
  } catch {
    // Optional server Firestore unavailable (e.g. FIREBASE_SERVICE_ACCOUNT_JSON unset)
  }
  return null;
}

function deriveSessionKey(claimedOverride?: ClaimedAdminStore | null): Buffer {
  const envSecret = stripEnvQuotes(process.env.ADMIN_SESSION_SECRET ?? "");
  if (envSecret.length >= 16) {
    return crypto.createHash("sha256").update(envSecret).digest();
  }
  const { login, password } = getConfiguredEnvCredentials();
  if (login.length > 0 && password.length > 0) {
    // Deterministic across Vercel serverless instances without hardcoding any secret
    return crypto
      .createHmac("sha256", "level-academy-admin-session-v1")
      .update(`${login}\0${password}`)
      .digest();
  }
  const claimed = claimedOverride ?? globalForAdmin.__levelAdminClaimed;
  if (claimed) {
    // Deterministic across serverless cold starts when claimed hash is stored in Firestore
    return crypto
      .createHmac("sha256", "level-academy-claimed-session-v1")
      .update(`${claimed.loginNormalized}\0${claimed.salt}\0${claimed.passwordHash}`)
      .digest();
  }
  if (!globalForAdmin.__levelSessionKey) {
    globalForAdmin.__levelSessionKey = crypto.randomBytes(32);
  }
  return globalForAdmin.__levelSessionKey;
}

function safeEqualText(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function getAdminAuthStatus(): {
  configured: boolean;
  claimed: boolean;
} {
  const { login: envLogin, password: envPassword } =
    getConfiguredEnvCredentials();
  const configured = envLogin.length > 0 && envPassword.length > 0;
  const claimed = Boolean(globalForAdmin.__levelAdminClaimed);
  return { configured, claimed };
}

export async function getAdminAuthStatusAsync(): Promise<{
  configured: boolean;
  claimed: boolean;
  persistentStore: boolean;
}> {
  const { login: envLogin, password: envPassword } =
    getConfiguredEnvCredentials();
  const configured = envLogin.length > 0 && envPassword.length > 0;
  const persistentStore = Boolean(
    configured || process.env.FIREBASE_SERVICE_ACCOUNT_JSON,
  );
  if (configured) {
    return { configured: true, claimed: true, persistentStore: true };
  }
  const claimedRecord = await loadClaimedAdminFromStore();
  return {
    configured: false,
    claimed: Boolean(claimedRecord),
    persistentStore,
  };
}

export async function claimInitialAdminCredentialsAsync(
  login: string,
  password: string,
): Promise<
  { ok: true; displayLogin: string } | { ok: false; error: string }
> {
  const status = await getAdminAuthStatusAsync();
  if (status.configured) {
    return {
      ok: false,
      error: "Admin hisobi muhit sozlamalari orqali allaqaçon faollaştirilgan.",
    };
  }
  if (status.claimed) {
    return {
      ok: false,
      error: "Admin hisobi allaqaçon yaratilgan. Login va parol bilan kiring.",
    };
  }

  const cleanLogin = login.trim();
  if (cleanLogin.length < 3) {
    return {
      ok: false,
      error: "Admin login kamida 3 ta belgidan iborat bölişi kerak.",
    };
  }
  if (password.length < 6) {
    return {
      ok: false,
      error: "Admin paroli kamida 6 ta belgidan iborat bölişi kerak.",
    };
  }

  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  const record: ClaimedAdminStore = {
    loginNormalized: cleanLogin.toLowerCase(),
    displayLogin: cleanLogin,
    salt,
    passwordHash: hash,
  };

  try {
    const ref = getServerFirestore()
      .collection(ADMIN_AUTH_COLLECTION)
      .doc(ADMIN_AUTH_DOC_ID);
    await ref.create({
      ...record,
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    const code =
      err && typeof err === "object" && "code" in err
        ? String((err as { code?: unknown }).code ?? "")
        : "";
    if (code === "6" || code.toLowerCase().includes("already")) {
      return {
        ok: false,
        error: "Admin hisobi allaqaçon yaratilgan. Login va parol bilan kiring.",
      };
    }
    // If optional server Firestore is unconfigured, fall back to in-memory claim
  }

  globalForAdmin.__levelAdminClaimed = record;
  return { ok: true, displayLogin: cleanLogin };
}

export async function verifyAdminCredentialsAsync(
  login: string,
  password: string,
): Promise<
  | { ok: true; displayLogin: string }
  | { ok: false; error: string; notConfigured?: boolean }
> {
  const cleanLogin = login.trim();
  const { login: envLogin, password: envPassword } =
    getConfiguredEnvCredentials();

  if (envLogin.length > 0 && envPassword.length > 0) {
    const loginOk = safeEqualText(
      cleanLogin.toLowerCase(),
      envLogin.toLowerCase(),
    );
    const passOk = safeEqualText(password, envPassword);
    if (!loginOk || !passOk) {
      return { ok: false, error: "Admin login yoki parol notöğri." };
    }
    return { ok: true, displayLogin: envLogin };
  }

  const claimed = await loadClaimedAdminFromStore();
  if (!claimed) {
    return {
      ok: false,
      notConfigured: true,
      error:
        "Admin login va paroli hali serverda sozlanmagan. Vercel Settings → Environment Variables bölimiga ADMIN_LOGIN va ADMIN_PASSWORD qöşing yoki Google Admin orqali kiring.",
    };
  }

  const loginOk = safeEqualText(
    cleanLogin.toLowerCase(),
    claimed.loginNormalized,
  );
  const derivedHex = crypto
    .scryptSync(password, claimed.salt, 64)
    .toString("hex");
  const hashOk = crypto.timingSafeEqual(
    Buffer.from(derivedHex, "hex"),
    Buffer.from(claimed.passwordHash, "hex"),
  );

  if (!loginOk || !hashOk) {
    return { ok: false, error: "Admin login yoki parol notöğri." };
  }

  return { ok: true, displayLogin: claimed.displayLogin };
}

export async function signAdminTokenAsync(
  displayLogin: string,
  role: "admin" | "instructor" = "admin",
): Promise<string> {
  const claimed = await loadClaimedAdminFromStore();
  const key = deriveSessionKey(claimed);
  const payload = Buffer.from(
    JSON.stringify({
      sub: displayLogin,
      role,
      exp: Date.now() + 1000 * 60 * 60 * 12,
    }),
    "utf8",
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", key)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export async function verifyAdminTokenAsync(token: string): Promise<{
  valid: boolean;
  login?: string;
  role?: "admin" | "instructor";
}> {
  const parts = token.split(".");
  if (parts.length !== 2) return { valid: false };
  const [payload, sig] = parts;
  const claimed = await loadClaimedAdminFromStore();
  const key = deriveSessionKey(claimed);
  const expectedSig = crypto
    .createHmac("sha256", key)
    .update(payload)
    .digest("base64url");

  const sigBuf = Buffer.from(sig, "utf8");
  const expBuf = Buffer.from(expectedSig, "utf8");
  if (
    sigBuf.length !== expBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expBuf)
  ) {
    return { valid: false };
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as {
      sub?: string;
      role?: string;
      exp?: number;
    };
    if (
      (parsed.role !== "admin" && parsed.role !== "instructor") ||
      typeof parsed.exp !== "number" ||
      parsed.exp < Date.now() ||
      typeof parsed.sub !== "string"
    ) {
      return { valid: false };
    }
    return { valid: true, login: parsed.sub, role: parsed.role };
  } catch {
    return { valid: false };
  }
}

export function verifyAdminToken(token: string): {
  valid: boolean;
  login?: string;
  role?: "admin" | "instructor";
} {
  const parts = token.split(".");
  if (parts.length !== 2) return { valid: false };
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", deriveSessionKey())
    .update(payload)
    .digest("base64url");

  const sigBuf = Buffer.from(sig, "utf8");
  const expBuf = Buffer.from(expectedSig, "utf8");
  if (
    sigBuf.length !== expBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expBuf)
  ) {
    return { valid: false };
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as {
      sub?: string;
      role?: string;
      exp?: number;
    };
    if (
      (parsed.role !== "admin" && parsed.role !== "instructor") ||
      typeof parsed.exp !== "number" ||
      parsed.exp < Date.now() ||
      typeof parsed.sub !== "string"
    ) {
      return { valid: false };
    }
    return { valid: true, login: parsed.sub, role: parsed.role };
  } catch {
    return { valid: false };
  }
}
