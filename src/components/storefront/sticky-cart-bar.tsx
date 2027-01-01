"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { readCart } from "@/lib/storefront/cart";

export function StickyCartBar() {
  const pathname = usePathname() || "/";
  const [count, setCount] = useState(0);
  const [exitOpen, setExitOpen] = useState(false);

  const isAllowedRoute =
    pathname === "/" ||
    pathname.startsWith("/shop") ||
    pathname.startsWith("/categories") ||
    pathname.startsWith("/category");

  useEffect(() => {
    const sync = () => {
      try {
        const items = readCart();
        const totalQty = items.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);
        setCount(totalQty);
      } catch {
        setCount(0);
      }
    };
    queueMicrotask(sync);
    window.addEventListener("storage", sync);
    window.addEventListener("focus", sync);
    const interval = window.setInterval(sync, 2500);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("focus", sync);
      window.clearInterval(interval);
    };
  }, [pathname]);

  useEffect(() => {
    if (!isAllowedRoute || count <= 0) return;
    const onMouseLeave = (event: MouseEvent) => {
      if (event.clientY > 4) return;
      try {
        if (window.sessionStorage.getItem("sy_exit_cart_seen") === "1") return;
        window.sessionStorage.setItem("sy_exit_cart_seen", "1");
      } catch {
        // ignore storage errors
      }
      setExitOpen(true);
    };
    document.addEventListener("mouseleave", onMouseLeave);
    return () => document.removeEventListener("mouseleave", onMouseLeave);
  }, [isAllowedRoute, count]);

  if (!isAllowedRoute || count <= 0) return null;

  return (
    <>
      <div
        className="fixed inset-x-0 bottom-0 z-40 border-t px-4 py-2.5 shadow-2xl backdrop-blur-md"
        style={{
          background: "rgba(6, 69, 47, 0.96)",
          borderColor: "rgba(217, 173, 69, 0.7)",
          paddingBottom: "max(0.65rem, env(safe-area-inset-bottom))",
        }}
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <div className="min-w-0 text-white">
            <p className="text-xs font-medium text-[#f6df9a]">আপনার শপিং কার্ট</p>
            <p className="truncate text-sm font-bold">
              {count.toLocaleString("bn-BD")}টি পণ্য কার্টে আছে
            </p>
          </div>
          <Link
            href="/cart"
            className="shrink-0 rounded-full px-5 py-2.5 text-sm font-bold shadow transition hover:opacity-95"
            style={{ background: "#d9ad45", color: "#06452f" }}
          >
            কার্ট ও অর্ডার →
          </Link>
        </div>
      </div>

      {exitOpen && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setExitOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border p-6 text-center shadow-2xl"
            style={{
              background: "var(--panel)",
              borderColor: "var(--gold, #d9ad45)",
              color: "var(--ink)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--gold, #d9ad45)" }}>
              কার্ট রিমাইন্ডার
            </p>
            <h2 className="mt-2 text-lg font-bold">
              আপনার কার্টে {count.toLocaleString("bn-BD")}টি পণ্য অপেক্ষা করছে!
            </h2>
            <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>
              স্টক শেষ হওয়ার আগেই অর্ডারটি নিশ্চিত করুন—সারা দেশে ক্যাশ অন ডেলিভারি।
            </p>
            <div className="mt-5 grid gap-2.5">
              <Link
                href="/checkout?cart=1"
                onClick={() => setExitOpen(false)}
                className="w-full rounded-xl py-3 text-sm font-bold text-white"
                style={{ background: "#06452f", border: "1px solid #d9ad45" }}
              >
                এখনই অর্ডার সম্পন্ন করুন →
              </Link>
              <button
                type="button"
                onClick={() => setExitOpen(false)}
                className="w-full rounded-xl border py-2.5 text-sm font-semibold"
                style={{ borderColor: "var(--line)", color: "var(--muted)" }}
              >
                পরে দেখব
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
