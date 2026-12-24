import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "শর্তাবলী",
  description: "সিয়াবাহ ইয়াসমিন (Siyabah Yasmin)-এর ব্যবহারের শর্তাবলী — অর্ডার, মূল্য, ডেলিভারি ও বাতিল নিয়ম।",
};

const cardStyle = {
  backgroundColor: "#ffffff",
  border: "1px solid rgba(6, 69, 47, 0.14)",
  borderRadius: "16px",
};

export default function TermsPage() {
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
            শর্তাবলী
          </h1>
          <div style={{ backgroundColor: "var(--gold, #c9a227)" }} className="mt-3 mb-6 h-1 w-16 rounded-full" />

          <p className="mb-6 text-sm leading-7 text-neutral-700 sm:text-base">
            সিয়াবাহ ইয়াসমিন (Siyabah Yasmin) ওয়েবসাইট ব্যবহার ও অর্ডার করার মাধ্যমে আপনি নিচের শর্তাবলীতে সম্মত হচ্ছেন।
          </p>

          <section className="space-y-6 text-sm leading-7 text-neutral-800 sm:text-base">
            <div>
              <h2 style={{ color: "var(--green2, #0d5c40)" }} className="mb-2 text-lg font-semibold">১. অর্ডার ও নিশ্চিতকরণ</h2>
              <p>ওয়েবসাইটে প্রদত্ত সকল অর্ডার স্টক প্রাপ্যতা ও তথ্য যাচাই সাপেক্ষে নিশ্চিত করা হয়। সঠিক নাম, মোবাইল নম্বর এবং পূর্ণ ঠিকানা প্রদান করা গ্রাহকের দায়িত্ব।</p>
            </div>

            <div>
              <h2 style={{ color: "var(--green2, #0d5c40)" }} className="mb-2 text-lg font-semibold">২. মূল্য ও পেমেন্ট</h2>
              <p>পণ্যের প্রদর্শিত মূল্য যেকোনো সময় পরিবর্তন হতে পারে, তবে নিশ্চিতকৃত অর্ডারের ক্ষেত্রে অর্ডারের সময়ের মূল্যই প্রযোজ্য হবে। নির্ধারিত ডেলিভারি চার্জ অর্ডার সারাংশে স্পষ্টভাবে উল্লেখ থাকে।</p>
            </div>

            <div>
              <h2 style={{ color: "var(--green2, #0d5c40)" }} className="mb-2 text-lg font-semibold">৩. ডেলিভারি নিয়ম</h2>
              <p>ঢাকার ভেতরে ও বাইরে কুরিয়ার সেবার মাধ্যমে পণ্য ডেলিভারি করা হয়। অবস্থান, কুরিয়ার সময়সূচি ও অনিবার্য পরিস্থিতির কারণে ডেলিভারির সময়ে কিছুটা পরিবর্তন হতে পারে।</p>
            </div>

            <div>
              <h2 style={{ color: "var(--green2, #0d5c40)" }} className="mb-2 text-lg font-semibold">৪. অর্ডার বাতিল নিয়ম</h2>
              <p>পণ্য ডিসপ্যাচ বা কুরিয়ারে হস্তান্তরের আগেই আপনি আমাদের সাথে যোগাযোগ করে অর্ডার বাতিল করতে পারবেন। অযৌক্তিক বা ভুয়া অর্ডার বাতিল করার অধিকার সিয়াবাহ ইয়াসমিন সংরক্ষণ করে।</p>
            </div>
          </section>
        </article>
      </div>
    </main>
  );
}
