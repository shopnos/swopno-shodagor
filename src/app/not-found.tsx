import Link from "next/link";

export default function NotFound() {
  return (
    <main
      className="flex min-h-screen flex-col items-center justify-center px-6 py-16 text-center"
      style={{ background: "var(--bg)", color: "var(--ink)" }}
    >
      <div
        className="w-full max-w-md rounded-2xl border p-8 shadow-sm"
        style={{
          background: "var(--panel)",
          borderColor: "var(--line)",
        }}
      >
        <p
          className="text-5xl font-bold tracking-tight"
          style={{ color: "var(--gold, #d9ad45)" }}
        >
          ৪০৪
        </p>
        <h1
          className="mt-3 text-xl font-bold"
          style={{ color: "var(--ink)" }}
        >
          পৃষ্ঠাটি পাওয়া যায়নি
        </h1>
        <p
          className="mt-2 text-sm leading-relaxed"
          style={{ color: "var(--muted)" }}
        >
          আপনি যে পৃষ্ঠাটি খুঁজছেন তা সরানো হয়েছে বা আর নেই। অনুগ্রহ করে হোমপেজে ফিরুন অথবা আমাদের সব পণ্য দেখুন।
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/"
            className="rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
            style={{ background: "#06452f" }}
          >
            হোমপেজে ফিরুন
          </Link>
          <Link
            href="/shop"
            className="rounded-lg border px-5 py-2.5 text-sm font-semibold transition hover:opacity-90"
            style={{
              borderColor: "var(--gold, #d9ad45)",
              color: "var(--ink)",
            }}
          >
            সব পণ্য দেখুন
          </Link>
        </div>
      </div>
    </main>
  );
}
