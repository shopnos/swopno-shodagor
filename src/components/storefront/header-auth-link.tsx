"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth/auth-provider";

export function HeaderAuthLink({
  className = "header-pill header-pill-primary",
}: {
  className?: string;
}) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <Link className={className} href="/account">
        অ্যাকাউন্ট
      </Link>
    );
  }

  return (
    <Link className={className} href="/account">
      {user ? "অ্যাকাউন্ট" : "লগইন"}
    </Link>
  );
}
