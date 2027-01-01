"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("App route error:", error);
  }, [error]);

  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-[var(--background,#f8f5ee)] px-5 py-8 text-[var(--foreground,#06452f)]">
      <div className="w-full max-w-[460px] rounded-[20px] border border-[var(--border,rgba(6,69,47,0.12))] bg-[var(--card,#ffffff)] px-7 py-9 text-center shadow-lg">
        <div className="mx-auto mb-5 flex h-[76px] w-[76px] items-center justify-center rounded-full border-2 border-[#d9ad45] bg-[var(--background,#f8f5ee)] p-1.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/siyabah-logo.webp"
            alt="সিয়াবাহ ইয়াসমিন"
            width={60}
            height={60}
            className="h-[60px] w-[60px] rounded-full object-contain"
          />
        </div>
        <h1 className="mb-2.5 text-[1.4rem] font-bold leading-snug text-[var(--foreground,#06452f)]">
          দুঃখিত, পৃষ্ঠাটি লোড করা যায়নি
        </h1>
        <p className="mb-6 text-[0.95rem] leading-relaxed text-[var(--muted,#4a5d55)]">
          সিয়াবাহ ইয়াসমিন স্টোরে একটি সাময়িক সমস্যা দেখা দিয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন অথবা হোমপেজে ফিরে যান।
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="cursor-pointer rounded-full bg-[#06452f] px-6 py-2.5 text-[0.95rem] font-semibold text-white transition hover:bg-[#0b6844]"
          >
            আবার চেষ্টা করুন
          </button>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-full border border-[var(--border,#0b6844)] px-6 py-2.5 text-[0.95rem] font-semibold text-[var(--foreground,#06452f)] transition hover:bg-black/5"
          >
            হোমপেজে ফিরুন
          </Link>
        </div>
      </div>
    </main>
  );
}
