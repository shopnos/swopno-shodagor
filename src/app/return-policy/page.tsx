import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "রিটার্ন ও রিফান্ড নীতি",
  description: "সিয়াবাহ ইয়াসমিন (Siyabah Yasmin)-এর রিটার্ন ও রিফান্ড নীতি — পণ্য যাচাই, রিটার্ন সময়সীমা ও রিফান্ড প্রক্রিয়া।",
};

const cardStyle = {
  backgroundColor: "#ffffff",
  border: "1px solid rgba(6, 69, 47, 0.14)",
  borderRadius: "16px",
};

export default function ReturnPolicyPage() {
  return (
    <main style={{ backgroundColor: "var(--cream, #fbf7ef)", color: "var(--ink, #17211b)" }} className="min-h-screen px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex items-center justify-between gap-3">
          <Link href="/" style={{ color: "var(--green, #06452f)" }} className="inline-flex items-center gap-2 text-sm font-semibold underline-offset-4 hover:underline">
            ← হোমে ফিরে যান
          </Link>
          <span style={{ backgroundColor: "var(--green2, #0d5c40)", color: "var(--cream, #fbf7ef)" }} className="rounded-full px-3 py-1 text-xs font-medium">
            সিয়াবাহ ইয়াসমিন
          </span>
        </div>

        <article style={cardStyle} className="p-6 shadow-sm sm:p-10">
          <h1 style={{ color: "var(--green, #06452f)" }} className="text-2xl font-bold tracking-tight sm:text-3xl">
            রিটার্ন ও রিফান্ড নীতি
          </h1>
          <div style={{ backgroundColor: "var(--gold, #c9a227)" }} className="mt-3 mb-6 h-1 w-16 rounded-full" />

          <p className="mb-6 text-sm leading-7 text-neutral-700 sm:text-base">
            গ্রাহক সন্তুষ্টিই আমাদের প্রধান লক্ষ্য। সিয়াবাহ ইয়াসমিন (Siyabah Yasmin) থেকে কেনা পণ্যে কোনো ত্রুটি বা অমিল থাকলে নিচের নীতিমালা অনুযায়ী সহজেই রিটার্ন বা রিফান্ডের জন্য আবেদন করতে পারবেন।
          </p>

          <section className="space-y-6 text-sm leading-7 text-neutral-800 sm:text-base">
            <div>
              <h2 style={{ color: "var(--green2, #0d5c40)" }} className="mb-2 text-lg font-semibold">১. পণ্য যাচাই</h2>
              <p>ডেলিভারি গ্রহণের সময় ডেলিভারিম্যানের উপস্থিতিতে পণ্যের প্যাকেট, পরিমাণ ও মান যাচাই করে নেওয়ার অনুরোধ রইল। কোনো সমস্যা দেখা দিলে সাথে সাথে আমাদের গ্রাহকসেবা নম্বরে জানান।</p>
            </div>

            <div>
              <h2 style={{ color: "var(--green2, #0d5c40)" }} className="mb-2 text-lg font-semibold">২. রিটার্ন সময়সীমা ও শর্ত</h2>
              <p>ভুল পণ্য, ক্ষতিগ্রস্ত প্যাকেট বা গুণগত ত্রুটি থাকলে পণ্য গ্রহণের ৩ দিনের মধ্যে অব্যবহৃত ও মূল প্যাকেজিং অবস্থায় রিটার্ন রিকোয়েস্ট জানাতে হবে। ব্যবহৃত বা ক্ষতিগ্রস্ত মূল প্যাকেজিংহীন পণ্য রিটার্নের আওতায় পড়বে না।</p>
            </div>

            <div>
              <h2 style={{ color: "var(--green2, #0d5c40)" }} className="mb-2 text-lg font-semibold">৩. রিফান্ড প্রক্রিয়া</h2>
              <p>রিটার্ন করা পণ্য হাতে পেয়ে যাচাইয়ের পর সাধারণত ৫ থেকে ৭ কার্যদিবসের মধ্যে আপনার নির্ধারিত পেমেন্ট মাধ্যমে (বিকাশ/নগদ/ব্যাংক) রিফান্ড সম্পন্ন করা হয়।</p>
            </div>
          </section>
        </article>
      </div>
    </main>
  );
}
