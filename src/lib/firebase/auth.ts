"use client";

import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type User,
  type Unsubscribe,
} from "firebase/auth";
import { auth } from "@/lib/firebase/client";
import { toAuthenticatedUser, type AuthenticatedUser } from "@/types/auth";

function getConfiguredAuth() {
  if (!auth) {
    throw new Error(
      "Firebase is not configured. Add the Firebase web app environment variables before using authentication.",
    );
  }
  return auth;
}

/** Create an email/password account. Role assignment is never done here. */
export async function registerWithEmail(email: string, password: string): Promise<User> {
  const credential = await createUserWithEmailAndPassword(
    getConfiguredAuth(),
    email.trim().toLowerCase(),
    password,
  );
  try {
    await sendEmailVerification(credential.user);
  } catch (error) {
    await signOut(getConfiguredAuth());
    throw error;
  }
  await signOut(getConfiguredAuth());
  return credential.user;
}

/**
 * Resend verification for an existing account without leaving an unverified
 * user signed in. Returns already-verified when Firebase reports the email
 * has since been verified.
 */
export async function resendVerificationEmail(
  email: string,
  password: string,
): Promise<"sent" | "already-verified"> {
  const configuredAuth = getConfiguredAuth();
  const credential = await signInWithEmailAndPassword(
    configuredAuth,
    email.trim().toLowerCase(),
    password,
  );

  try {
    await credential.user.reload();
    if (credential.user.emailVerified) return "already-verified";
    await sendEmailVerification(credential.user);
    return "sent";
  } finally {
    await signOut(configuredAuth);
  }
}

/** Sign in only after the account email has been verified. */
export async function loginWithEmail(email: string, password: string): Promise<User> {
  const credential = await signInWithEmailAndPassword(
    getConfiguredAuth(),
    email.trim().toLowerCase(),
    password,
  );
  await credential.user.reload();
  if (!credential.user.emailVerified) {
    await signOut(getConfiguredAuth());
    throw new Error("EMAIL_NOT_VERIFIED");
  }
  return credential.user;
}

export async function requestPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(getConfiguredAuth(), email.trim().toLowerCase());
}

export async function logout(): Promise<void> {
  await signOut(getConfiguredAuth());
}

/**
 * Subscribe to auth state. The role is read from Firebase's signed ID-token
 * custom claims; it is not read from a client-editable Firestore profile.
 */
export function subscribeToAuthenticatedUser(
  callback: (user: AuthenticatedUser | null) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  return onAuthStateChanged(
    getConfiguredAuth(),
    (user) => {
      if (!user) {
        callback(null);
        return;
      }

      if (!user.emailVerified) {
        void signOut(getConfiguredAuth()).then(() => callback(null)).catch((error: unknown) => {
          onError?.(error instanceof Error ? error : new Error("Unable to sign out unverified user."));
        });
        return;
      }

      void toAuthenticatedUser(user)
        .then(callback)
        .catch((error: unknown) => {
          onError?.(error instanceof Error ? error : new Error("Unable to read user token."));
          callback(null);
        });
    },
    (error) => onError?.(error),
  );
}
