import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { getServerFirestore } from "@/lib/firebase-admin";
import { verifyAdminTokenAsync } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const COOKIE = "level_admin_session";

async function isAdmin(request: NextRequest): Promise<boolean> {
  const authHeader = request.headers.get("authorization") ?? "";
  const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const token = bearer || (request.cookies.get(COOKIE)?.value ?? "");
  const session = token ? await verifyAdminTokenAsync(token) : { valid: false };
  return Boolean(session.valid && session.role === "admin");
}

function validOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin && host) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  return request.headers.get("x-requested-with") === "fetch";
}

export async function GET(request: NextRequest) {
  if (!(await isAdmin(request))) {
    return NextResponse.json({ error: "Faqat Admin uçun." }, { status: 403 });
  }
  try {
    const snapshot = await getServerFirestore()
      .collection("academy_teachers")
      .orderBy("createdAt", "desc")
      .get();
    const teachers = snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        login: typeof data.login === "string" ? data.login : doc.id,
        displayName: typeof data.displayName === "string" ? data.displayName : "",
        active: data.active !== false,
        createdAt: typeof data.createdAt === "string" ? data.createdAt : null,
      };
    });
    return NextResponse.json({ teachers });
  } catch (error) {
    console.error("Teacher list failed:", error);
    return NextResponse.json(
      {
        error:
          "Ustozlar bazasiga ulanib bölmadi. Firebase server kalitini tekşiring.",
      },
      { status: 503 },
    );
  }
}

export async function POST(request: NextRequest) {
  if (!(await isAdmin(request))) {
    return NextResponse.json({ error: "Faqat Admin uçun." }, { status: 403 });
  }
  if (!validOrigin(request)) {
    return NextResponse.json(
      { error: "Sörov manbasi tasdiqlanmadi." },
      { status: 403 },
    );
  }

  let body: Record<string, unknown>;
  try {
    const raw = await request.json();
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      throw new Error("invalid");
    }
    body = raw as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Notöğri sörov." }, { status: 400 });
  }

  const displayName =
    typeof body.displayName === "string" ? body.displayName.trim() : "";
  const login = typeof body.login === "string" ? body.login.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const normalized = login.toLowerCase();

  if (displayName.length < 2 || displayName.length > 80) {
    return NextResponse.json(
      { error: "Ustoz ismini töğri kiriting." },
      { status: 400 },
    );
  }
  if (!/^[a-zA-Z0-9._-]{3,32}$/.test(login)) {
    return NextResponse.json(
      {
        error:
          "Login 3–32 belgi bölsin; faqat lotin harflari, raqam, nuqta, _ yoki - işlating.",
      },
      { status: 400 },
    );
  }
  if (password.length < 10 || password.length > 128) {
    return NextResponse.json(
      { error: "Vaqtinçalik parol kamida 10 belgidan iborat bölsin." },
      { status: 400 },
    );
  }

  try {
    const db = getServerFirestore();
    const ref = db.collection("academy_teachers").doc(normalized);
    const exists = await ref.get();
    if (exists.exists) {
      return NextResponse.json(
        { error: "Bu login band. Boşqa login tanlang." },
        { status: 409 },
      );
    }

    const salt = crypto.randomBytes(16).toString("hex");
    const passwordHash = crypto.scryptSync(password, salt, 64).toString("hex");
    const nowIso = new Date().toISOString();

    await ref.create({
      login,
      displayName,
      salt,
      passwordHash,
      active: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    return NextResponse.json(
      { ok: true, teacher: { id: normalized, login, displayName, active: true } },
      { status: 201 },
    );
  } catch (error) {
    console.error("Teacher creation failed:", error);
    return NextResponse.json(
      {
        error:
          "Ustoz hisobi yaratilmadi. Firebase server kaliti va Firestore ruxsatlarini tekşiring.",
      },
      { status: 503 },
    );
  }
}

export async function PATCH(request: NextRequest) {
  if (!(await isAdmin(request))) {
    return NextResponse.json({ error: "Faqat Admin uçun." }, { status: 403 });
  }
  if (!validOrigin(request)) {
    return NextResponse.json(
      { error: "Sörov manbasi tasdiqlanmadi." },
      { status: 403 },
    );
  }

  try {
    const raw = (await request.json()) as { login?: unknown; active?: unknown };
    const login =
      typeof raw?.login === "string" ? raw.login.trim().toLowerCase() : "";
    if (!/^[a-z0-9._-]{3,32}$/.test(login) || typeof raw?.active !== "boolean") {
      return NextResponse.json({ error: "Ma’lumotlar notöğri." }, { status: 400 });
    }

    const ref = getServerFirestore().collection("academy_teachers").doc(login);
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Ustoz topilmadi." }, { status: 404 });
    }

    await ref.update({
      active: raw.active,
      updatedAt: new Date().toISOString(),
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Teacher update failed:", error);
    return NextResponse.json(
      { error: "Ustoz holatini yangilab bölmadi." },
      { status: 503 },
    );
  }
}
