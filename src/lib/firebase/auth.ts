"use client";

import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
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
  const normalizedEmail = email.trim().toLowerCase();
  const credential = await createUserWithEmailAndPassword(
    getConfiguredAuth(),
    normalizedEmail,
    password,
  );
  return credential.user;
}

/** Sign in an existing account using Firebase Authentication. */
export async function loginWithEmail(email: string, password: string): Promise<User> {
  const normalizedEmail = email.trim().toLowerCase();
  const credential = await signInWithEmailAndPassword(
    getConfiguredAuth(),
    normalizedEmail,
    password,
  );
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
