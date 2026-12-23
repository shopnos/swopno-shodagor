import Link from "next/link";

export default function NotFound() {
  return (
    <main style={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem 1.25rem", background: "radial-gradient(circle at top, rgba(217, 173, 69, 0.14), transparent 55%), var(--cream, #f8f5ee)", color: "var(--green, #06452f)" }}>
      <div style={{ width: "100%", maxWidth: "480px", background: "#ffffff", borderRadius: "20px", padding: "2.5rem 1.75rem", textAlign: "center", boxShadow: "0 12px 32px rgba(6, 69, 47, 0.08)", border: "1px solid rgba(6, 69, 47, 0.12)" }}>
        <div style={{ width: "76px", height: "76px", margin: "0 auto 1rem", borderRadius: "9999px", display: "flex", alignItems: "center", justifyContent: "center", border: "2px solid var(--gold, #d9ad45)", background: "var(--cream, #f8f5ee)", padding: "6px" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/siyabah-logo.webp" alt="সিয়াবাহ ইয়াসমিন" width={60} height={60} style={{ width: "60px", height: "60px", objectFit: "contain", borderRadius: "9999px" }} />
        </div>
        <p style={{ margin: "0 0 0.35rem", fontSize: "3.25rem", fontWeight: 800, lineHeight: 1, letterSpacing: "0.04em", color: "var(--gold, #d9ad45)" }}>৪০৪</p>
        <h1 style={{ margin: "0 0 0.65rem", fontSize: "1.45rem", fontWeight: 700, color: "var(--green, #06452f)", lineHeight: 1.35 }}>পৃষ্ঠাটি পাওয়া যায়নি</h1>
        <p style={{ margin: "0 0 1.75rem", fontSize: "0.95rem", color: "#4a5d55", lineHeight: 1.6 }}>আপনি যে পৃষ্ঠাটি খুঁজছেন তা সরানো হয়েছে বা আর নেই। অনুগ্রহ করে হোমপেজে ফিরুন অথবা আমাদের সব পণ্য দেখুন।</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", justifyContent: "center" }}>
          <Link href="/" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", borderRadius: "9999px", padding: "0.7rem 1.5rem", fontSize: "0.95rem", fontWeight: 600, background: "var(--green, #06452f)", color: "#ffffff", textDecoration: "none" }}>হোমপেজে ফিরুন</Link>
          <Link href="/shop" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", borderRadius: "9999px", padding: "0.7rem 1.5rem", fontSize: "0.95rem", fontWeight: 600, border: "1.5px solid var(--green2, #0b6844)", color: "var(--green, #06452f)", textDecoration: "none", background: "transparent" }}>সব পণ্য দেখুন</Link>
        </div>
      </div>
    </main>
  );
}
