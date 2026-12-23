export default function Loading() {
  return (
    <main role="status" aria-live="polite" aria-busy="true" style={{ minHeight: "100dvh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "2rem 1.25rem", background: "radial-gradient(circle at top, rgba(217, 173, 69, 0.14), transparent 55%), var(--cream, #f8f5ee)", color: "var(--green, #06452f)", textAlign: "center" }}>
      <style>{`@keyframes sy-spin{to{transform:rotate(360deg)}}@keyframes sy-pulse{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(0.95);opacity:0.85}}@media(prefers-reduced-motion:reduce){.sy-spinner-ring,.sy-logo-pulse{animation:none!important}}`}</style>
      <div style={{ position: "relative", width: "96px", height: "96px", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "1.5rem" }}>
        <div className="sy-spinner-ring" style={{ position: "absolute", inset: 0, borderRadius: "9999px", border: "3px solid rgba(6, 69, 47, 0.14)", borderTopColor: "var(--gold, #d9ad45)", borderRightColor: "var(--green2, #0b6844)", animation: "sy-spin 1.1s linear infinite" }} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/siyabah-logo.webp" alt="সিয়াবাহ ইয়াসমিন" width={68} height={68} className="sy-logo-pulse" style={{ width: "68px", height: "68px", objectFit: "contain", borderRadius: "9999px", backgroundColor: "#ffffff", padding: "6px", boxShadow: "0 4px 16px rgba(6, 69, 47, 0.12)", animation: "sy-pulse 1.8s ease-in-out infinite" }} />
      </div>
      <p style={{ margin: 0, fontSize: "1.05rem", fontWeight: 600, color: "var(--green, #06452f)", lineHeight: 1.5 }}>পৃষ্ঠাটি লোড হচ্ছে… অনুগ্রহ করে একটু অপেক্ষা করুন</p>
    </main>
  );
}
