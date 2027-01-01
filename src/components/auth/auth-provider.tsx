"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Unsubscribe } from "firebase/auth";
import { isFirebaseConfigured } from "@/lib/firebase/client";
import { logout as firebaseLogout, subscribeToAuthenticatedUser } from "@/lib/firebase/auth";
import type { AuthenticatedUser } from "@/types/auth";
import { SiteAppearanceClient } from "@/components/storefront/site-appearance-client";

type AuthContextValue = {
  user: AuthenticatedUser | null;
  loading: boolean;
  error: string | null;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured) return;

    let active = true;
    let unsubscribe: Unsubscribe | undefined;

    try {
      unsubscribe = subscribeToAuthenticatedUser(
        (nextUser) => {
          if (!active) return;
          setUser(nextUser);
          setLoading(false);
          setError(null);
        },
        (cause) => {
          if (!active) return;
          setError(cause.message);
          setLoading(false);
        },
      );
    } catch (cause) {
      const message =
        cause instanceof Error ? cause.message : "Authentication could not be initialized.";
      queueMicrotask(() => {
        if (!active) return;
        setError(message);
        setLoading(false);
      });
    }

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  const handleLogout = useCallback(async () => {
    await firebaseLogout();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, error, logout: handleLogout }),
    [user, loading, error, handleLogout],
  );

  return <AuthContext.Provider value={value}>{children}<SiteAppearanceClient /></AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }
  return context;
}
