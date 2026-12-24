"use client";

import { useSyncExternalStore } from "react";

export interface WishlistItem {
  slug: string;
  name: string;
  price?: number;
  image?: string;
}

const STORAGE_KEY = "siyabah_wishlist_v1";
const EVENT_NAME = "siyabah-wishlist-change";

function readWishlistRaw(): string {
  if (typeof window === "undefined") return "[]";
  try {
    return window.localStorage.getItem(STORAGE_KEY) || "[]";
  } catch {
    return "[]";
  }
}

function parseWishlist(raw: string): WishlistItem[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as WishlistItem[]) : [];
  } catch {
    return [];
  }
}

function subscribe(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(EVENT_NAME, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(EVENT_NAME, handler);
  };
}

export function WishlistButton({
  item,
  className = "",
}: {
  item: WishlistItem;
  className?: string;
}) {
  const raw = useSyncExternalStore(subscribe, readWishlistRaw, () => "[]");
  const list = parseWishlist(raw);
  const saved = list.some((entry) => entry.slug === item.slug);

  function toggle() {
    if (typeof window === "undefined") return;
    const current = parseWishlist(readWishlistRaw());
    const next = current.some((entry) => entry.slug === item.slug)
      ? current.filter((entry) => entry.slug !== item.slug)
      : [item, ...current].slice(0, 100);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(EVENT_NAME));
    } catch {
      // ignore storage quota errors
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={saved}
      aria-label={saved ? "উইশলিস্ট থেকে সরান" : "উইশলিস্টে যোগ করুন"}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
        saved
          ? "border-[#dc2626] bg-[#fef2f2] text-[#b91c1c]"
          : "border-[var(--border)] bg-white text-[var(--ink)] hover:border-[var(--green2)]"
      } ${className}`}
    >
      <span aria-hidden="true">{saved ? "♥" : "♡"}</span>
      <span>{saved ? "সংরক্ষিত" : "উইশলিস্ট"}</span>
    </button>
  );
}
