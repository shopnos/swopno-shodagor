import "server-only";

import { timingSafeEqual } from "node:crypto";

import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

function getAdminApp() {
  const existing = getApps()[0];
  if (existing) return existing;

  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

  if (serviceAccountJson) {
    let serviceAccount: Record<string, unknown>;
    try {
      serviceAccount = JSON.parse(serviceAccountJson) as Record<string, unknown>;
    } catch {
      throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON must contain valid JSON.");
    }
    return initializeApp({
      credential: cert(serviceAccount as Parameters<typeof cert>[0]),
      ...(projectId ? { projectId } : {}),
    });
  }

  if (process.env.GOOGLE_APPLICATION_CREDENTIALS && projectId) {
    return initializeApp({ credential: applicationDefault(), projectId });
  }

  throw new Error(
    "Firebase Admin is not configured. Add server-side Firebase Admin credentials to the hosting environment.",
  );
}

export function getAdminServices() {
  const app = getAdminApp();
  return { auth: getAuth(app), db: getFirestore(app) };
}

export async function verifyAdminRequest(request: Request) {
  const authorization = request.headers.get("authorization") ?? "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) throw new Error("UNAUTHENTICATED");

  const { auth } = getAdminServices();
  let decoded;
  try {
    decoded = await auth.verifyIdToken(match[1], true);
  } catch {
    throw new Error("UNAUTHENTICATED");
  }
  if (!decoded.email_verified) throw new Error("EMAIL_NOT_VERIFIED");
  return decoded;
}

export function isBootstrapSecretValid(provided: string | null) {
  const expected = process.env.ADMIN_BOOTSTRAP_SECRET;
  if (!expected || expected.length < 32 || !provided) return false;
  const left = Buffer.from(expected, "utf8");
  const right = Buffer.from(provided, "utf8");
  return left.length === right.length && timingSafeEqual(left, right);
}
