"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global app error:", error);
  }, [error]);

  return (
    <html lang="bn">
      <body style={{ margin: 0, fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", background: "#f8f5ee", color: "#06452f" }}>
        <main style={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem 1.25rem", background: "radial-gradient(circle at top, rgba(217, 173, 69, 0.16), transparent 55%), var(--cream, #f8f5ee)" }}>
          <div style={{ width: "100%", maxWidth: "460px", background: "#ffffff", borderRadius: "20px", padding: "2.25rem 1.75rem", textAlign: "center", boxShadow: "0 12px 32px rgba(6, 69, 47, 0.08)", border: "1px solid rgba(6, 69, 47, 0.12)" }}>
            <div style={{ width: "76px", height: "76px", margin: "0 auto 1.25rem", borderRadius: "9999px", display: "flex", alignItems: "center", justifyContent: "center", border: "2px solid var(--gold, #d9ad45)", background: "var(--cream, #f8f5ee)", padding: "6px" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/siyabah-logo.webp" alt="সিয়াবাহ ইয়াসমিন" width={60} height={60} style={{ width: "60px", height: "60px", objectFit: "contain", borderRadius: "9999px" }} />
            </div>
            <h1 style={{ margin: "0 0 0.65rem", fontSize: "1.4rem", fontWeight: 700, color: "var(--green, #06452f)", lineHeight: 1.35 }}>দুঃখিত, একটি অপ্রত্যাশিত ত্রুটি ঘটেছে</h1>
            <p style={{ margin: "0 0 1.5rem", fontSize: "0.95rem", color: "#4a5d55", lineHeight: 1.6 }}>সিয়াবাহ ইয়াসমিন ওয়েবসাইটটি এই মুহূর্তে লোড করা যাচ্ছে না। অনুগ্রহ করে আবার চেষ্টা করুন অথবা হোমপেজে ফিরে যান।</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", justifyContent: "center" }}>
              <button type="button" onClick={() => reset()} style={{ cursor: "pointer", border: "none", borderRadius: "9999px", padding: "0.7rem 1.5rem", fontSize: "0.95rem", fontWeight: 600, background: "var(--green, #06452f)", color: "#ffffff" }}>আবার চেষ্টা করুন</button>
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              <a href="/" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", borderRadius: "9999px", padding: "0.7rem 1.5rem", fontSize: "0.95rem", fontWeight: 600, border: "1.5px solid var(--green2, #0b6844)", color: "var(--green, #06452f)", textDecoration: "none", background: "transparent" }}>হোমপেজে ফিরুন</a>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
