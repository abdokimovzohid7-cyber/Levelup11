import crypto from "crypto";

interface ClaimedAdminStore {
  loginNormalized: string;
  displayLogin: string;
  salt: string;
  passwordHash: string;
}

const globalForAdmin = globalThis as unknown as {
  __levelAdminClaimed?: ClaimedAdminStore;
  __levelSessionKey?: Buffer;
};

function getSessionKey(): Buffer {
  const envSecret = process.env.ADMIN_SESSION_SECRET;
  if (envSecret && envSecret.length >= 16) {
    return crypto.createHash("sha256").update(envSecret).digest();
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
  const envLogin = process.env.ADMIN_LOGIN?.trim() ?? "";
  const envPassword = process.env.ADMIN_PASSWORD ?? "";
  const configured = envLogin.length > 0 && envPassword.length > 0;
  const claimed = Boolean(globalForAdmin.__levelAdminClaimed);
  return { configured, claimed };
}

export function claimInitialAdminCredentials(
  login: string,
  password: string,
): { ok: true; displayLogin: string } | { ok: false; error: string } {
  const status = getAdminAuthStatus();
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

  globalForAdmin.__levelAdminClaimed = {
    loginNormalized: cleanLogin.toLowerCase(),
    displayLogin: cleanLogin,
    salt,
    passwordHash: hash,
  };

  return { ok: true, displayLogin: cleanLogin };
}

export function verifyAdminCredentials(
  login: string,
  password: string,
): { ok: true; displayLogin: string } | { ok: false; error: string } {
  const cleanLogin = login.trim();
  const envLogin = process.env.ADMIN_LOGIN?.trim() ?? "";
  const envPassword = process.env.ADMIN_PASSWORD ?? "";

  if (envLogin.length > 0 && envPassword.length > 0) {
    const loginOk = safeEqualText(cleanLogin.toLowerCase(), envLogin.toLowerCase());
    const passOk = safeEqualText(password, envPassword);
    if (!loginOk || !passOk) {
      return { ok: false, error: "Admin login yoki parol notöğri." };
    }
    return { ok: true, displayLogin: envLogin };
  }

  const claimed = globalForAdmin.__levelAdminClaimed;
  if (!claimed) {
    return {
      ok: false,
      error: "Admin hisobi hali faollaştirilmagan. Birinçi marta login va parol belgilang.",
    };
  }

  const loginOk = safeEqualText(cleanLogin.toLowerCase(), claimed.loginNormalized);
  const derivedHex = crypto.scryptSync(password, claimed.salt, 64).toString("hex");
  const hashOk = crypto.timingSafeEqual(
    Buffer.from(derivedHex, "hex"),
    Buffer.from(claimed.passwordHash, "hex"),
  );

  if (!loginOk || !hashOk) {
    return { ok: false, error: "Admin login yoki parol notöğri." };
  }

  return { ok: true, displayLogin: claimed.displayLogin };
}

export function signAdminToken(
  displayLogin: string,
  role: "admin" | "instructor" = "admin",
): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: displayLogin,
      role,
      exp: Date.now() + 1000 * 60 * 60 * 12,
    }),
    "utf8",
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionKey())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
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
    .createHmac("sha256", getSessionKey())
    .update(payload)
    .digest("base64url");

  const sigBuf = Buffer.from(sig, "utf8");
  const expBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false };
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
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
