import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { getServerFirestore } from "@/lib/firebase-admin";
import {
  claimInitialAdminCredentialsAsync,
  getAdminAuthStatusAsync,
  signAdminTokenAsync,
  verifyAdminCredentialsAsync,
  verifyAdminTokenAsync,
} from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ADMIN_COOKIE_NAME = "level_admin_session";

function isHttpsRequest(request: NextRequest): boolean {
  const proto = request.headers.get("x-forwarded-proto") ?? "";
  return proto.split(",")[0]?.trim() === "https" || request.nextUrl.protocol === "https:";
}

function attachAdminSessionCookie(
  request: NextRequest,
  response: NextResponse,
  token: string,
) {
  const secure = isHttpsRequest(request);
  response.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    secure,
    sameSite: secure ? "none" : "lax",
    partitioned: secure,
    path: "/",
    maxAge: 60 * 60 * 12,
  });
}

function clearAdminSessionCookie(request: NextRequest, response: NextResponse) {
  const secure = isHttpsRequest(request);
  response.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    secure,
    sameSite: secure ? "none" : "lax",
    partitioned: secure,
    path: "/",
    maxAge: 0,
  });
}

function readAdminToken(request: NextRequest): string | null {
  const authHeader = request.headers.get("authorization") ?? "";
  if (authHeader.startsWith("Bearer ")) {
    const bearer = authHeader.slice(7).trim();
    if (bearer.length > 0) return bearer;
  }
  const cookieToken = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  return cookieToken && cookieToken.length > 0 ? cookieToken : null;
}

export async function GET(request: NextRequest) {
  const token = readAdminToken(request);
  const checked = token ? await verifyAdminTokenAsync(token) : { valid: false };

  if (
    request.nextUrl.searchParams.get("session") === "1" ||
    (request.headers.get("authorization") ?? "").startsWith("Bearer ")
  ) {
    if (!checked.valid) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }
    return NextResponse.json({
      authenticated: true,
      login: checked.login,
      role: checked.role,
    });
  }

  const status = await getAdminAuthStatusAsync();
  return NextResponse.json({
    ...status,
    authenticated: checked.valid,
  });
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    const raw = await request.json();
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return NextResponse.json({ error: "Notöğri sörav formati." }, { status: 400 });
    }
    body = raw as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Yaroqsiz JSON ma’lumot." }, { status: 400 });
  }

  const action = typeof body.action === "string" ? body.action : "verify";
  const login = typeof body.login === "string" ? body.login : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (login.trim().length < 2 || login.trim().length > 80) {
    return NextResponse.json(
      { error: "Admin loginni töğri kiriting." },
      { status: 400 },
    );
  }
  if (password.length < 4 || password.length > 128) {
    return NextResponse.json(
      { error: "Parol uzunligi notöğri." },
      { status: 400 },
    );
  }

  if (action === "claim") {
    const claimed = await claimInitialAdminCredentialsAsync(login, password);
    if (!claimed.ok) {
      return NextResponse.json({ error: claimed.error }, { status: 409 });
    }
    const token = await signAdminTokenAsync(claimed.displayLogin, "admin");
    const response = NextResponse.json({
      ok: true,
      role: "admin",
      displayLogin: claimed.displayLogin,
      token,
    });
    attachAdminSessionCookie(request, response, token);
    return response;
  }

  const verified = await verifyAdminCredentialsAsync(login, password);
  if (verified.ok) {
    const token = await signAdminTokenAsync(verified.displayLogin, "admin");
    const response = NextResponse.json({
      ok: true,
      role: "admin",
      displayLogin: verified.displayLogin,
      token,
    });
    attachAdminSessionCookie(request, response, token);
    return response;
  }

  try {
    const normalized = login.trim().toLowerCase();
    const teacherRef = getServerFirestore()
      .collection("academy_teachers")
      .doc(normalized);
    const teacherSnap = await teacherRef.get();
    if (teacherSnap.exists) {
      const teacher = teacherSnap.data() as
        | {
            salt?: string;
            passwordHash?: string;
            displayName?: string;
            active?: boolean;
          }
        | undefined;
      if (teacher?.active !== false && teacher?.salt && teacher?.passwordHash) {
        const derived = crypto.scryptSync(password, teacher.salt, 64);
        const expected = Buffer.from(teacher.passwordHash, "hex");
        if (
          derived.length === expected.length &&
          crypto.timingSafeEqual(derived, expected)
        ) {
          const displayLogin =
            typeof teacher.displayName === "string" && teacher.displayName.trim()
              ? teacher.displayName
              : login.trim();
          const token = await signAdminTokenAsync(displayLogin, "instructor");
          const response = NextResponse.json({
            ok: true,
            role: "instructor",
            displayLogin,
            token,
          });
          attachAdminSessionCookie(request, response, token);
          return response;
        }
      }
    }
  } catch (error) {
    console.error("Teacher authentication unavailable:", error);
    // Keep student Firebase sign-in working if optional staff store is not configured.
  }

  return NextResponse.json(
    {
      error: verified.error,
      notConfigured: Boolean(verified.notConfigured),
    },
    { status: 401 },
  );
}

export async function DELETE(request: NextRequest) {
  const origin = request.headers.get("origin");
  const expectedHost =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const requestedWith = request.headers.get("x-requested-with");

  if (origin && expectedHost) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== expectedHost) {
        return NextResponse.json({ error: "Ruxsat etilmagan manba." }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "Notöğri Origin sarlavhasi." }, { status: 403 });
    }
  } else if (requestedWith !== "fetch") {
    return NextResponse.json({ error: "CSRF tekşiruvi muvaffaqiyatsiz." }, { status: 403 });
  }

  const response = NextResponse.json({ ok: true });
  clearAdminSessionCookie(request, response);
  return response;
}
