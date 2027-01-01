"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export type PromoPopupData = {
  promoEnabled: boolean;
  promoTitle: string;
  promoMessage: string;
  promoCoupon: string;
  promoCtaText: string;
  promoCtaLink: string;
  promoDelaySec: number;
};

export function PromoOfferPopup({ data }: { data: PromoPopupData | null }) {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const blockedRoute =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/login");

  useEffect(() => {
    if (!data || !data.promoEnabled || blockedRoute) return;
    try {
      if (window.sessionStorage.getItem("sy_promo_popup_seen") === "1") return;
    } catch {
      // ignore
    }
    const timer = window.setTimeout(() => {
      setOpen(true);
      try {
        window.sessionStorage.setItem("sy_promo_popup_seen", "1");
      } catch {
        // ignore
      }
    }, Math.max(1, data.promoDelaySec || 4) * 1000);
    return () => window.clearTimeout(timer);
  }, [data, blockedRoute]);

  if (!open || !data) return null;

  async function copyCoupon() {
    if (!data?.promoCoupon) return;
    try {
      await navigator.clipboard.writeText(data.promoCoupon);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div
      className="fixed inset-0 z-[96] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={() => setOpen(false)}
    >
      <div
        className="relative w-full max-w-md rounded-2xl border p-6 text-center shadow-2xl"
        style={{
          background: "var(--panel)",
          borderColor: "var(--gold, #d9ad45)",
          color: "var(--ink)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="বন্ধ করুন"
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border text-sm font-bold"
          style={{ borderColor: "var(--line)", color: "var(--muted)" }}
        >
          ×
        </button>

        <span
          className="inline-block rounded-full border px-3 py-1 text-xs font-bold"
          style={{ borderColor: "var(--gold, #d9ad45)", color: "var(--gold, #d9ad45)" }}
        >
          সীমিত সময়ের অফার
        </span>

        <h2 className="mt-3 text-2xl font-bold leading-snug">{data.promoTitle}</h2>
        {data.promoMessage && (
          <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
            {data.promoMessage}
          </p>
        )}

        {data.promoCoupon && (
          <button
            type="button"
            onClick={() => void copyCoupon()}
            className="mt-4 inline-flex items-center gap-2 rounded-xl border border-dashed px-4 py-2 font-mono text-sm font-bold"
            style={{
              borderColor: "var(--gold, #d9ad45)",
              background: "rgba(217, 173, 69, 0.12)",
              color: "var(--gold, #d9ad45)",
            }}
          >
            <span>কুপন: {data.promoCoupon}</span>
            <span className="text-xs font-sans underline">
              {copied ? "কপি হয়েছে ✓" : "কপি"}
            </span>
          </button>
        )}

        <div className="mt-5 grid gap-2.5">
          <Link
            href={data.promoCtaLink || "/shop"}
            onClick={() => setOpen(false)}
            className="w-full rounded-xl py-3 text-sm font-bold text-white shadow"
            style={{ background: "#06452f", border: "1px solid #d9ad45" }}
          >
            {data.promoCtaText || "শপ দেখুন"}
          </Link>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="text-xs font-semibold underline"
            style={{ color: "var(--muted)" }}
          >
            এখন না, ধন্যবাদ
          </button>
        </div>
      </div>
    </div>
  );
}
