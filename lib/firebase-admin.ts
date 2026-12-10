import "server-only";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import firebaseConfig from "@/firebase-applet-config.json";

let cachedApp: App | null = null;

function getAdminApp(): App {
  if (cachedApp) return cachedApp;
  const existing = getApps().find((item) => item.name === "level-academy-server");
  if (existing) {
    cachedApp = existing;
    return existing;
  }

  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON sozlanmagan.");
  }

  let serviceAccount: Record<string, unknown>;
  try {
    serviceAccount = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON notöğri JSON formatida.");
  }

  cachedApp = initializeApp(
    {
      credential: cert(serviceAccount as unknown as Parameters<typeof cert>[0]),
      projectId:
        typeof serviceAccount.project_id === "string"
          ? serviceAccount.project_id
          : firebaseConfig.projectId,
    },
    "level-academy-server",
  );
  return cachedApp;
}

export function getServerFirestore() {
  const app = getAdminApp();
  const databaseId =
    process.env.FIREBASE_DATABASE_ID ||
    firebaseConfig.firestoreDatabaseId ||
    "(default)";
  return databaseId && databaseId !== "(default)"
    ? getFirestore(app, databaseId)
    : getFirestore(app);
}
