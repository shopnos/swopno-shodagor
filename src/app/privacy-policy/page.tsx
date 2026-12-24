import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "গোপনীয়তা নীতি",
  description: "সিয়াবাহ ইয়াসমিন (Siyabah Yasmin)-এর গোপনীয়তা নীতি — অর্ডার তথ্য, কুকিজ/পিক্সেল ও ডেটা সুরক্ষা।",
};

const cardStyle = {
  backgroundColor: "#ffffff",
  border: "1px solid rgba(6, 69, 47, 0.14)",
  borderRadius: "16px",
};

export default function PrivacyPolicyPage() {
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
            গোপনীয়তা নীতি
          </h1>
          <div style={{ backgroundColor: "var(--gold, #c9a227)" }} className="mt-3 mb-6 h-1 w-16 rounded-full" />

          <p className="mb-6 text-sm leading-7 text-neutral-700 sm:text-base">
            সিয়াবাহ ইয়াসমিন (Siyabah Yasmin)-এ আপনার ব্যক্তিগত তথ্যের গোপনীয়তা ও নিরাপত্তা আমাদের কাছে অত্যন্ত গুরুত্বপূর্ণ। এই নীতিমালায় আমরা কীভাবে আপনার তথ্য সংগ্রহ, ব্যবহার ও সুরক্ষিত রাখি তা ব্যাখ্যা করা হয়েছে।
          </p>

          <section className="space-y-6 text-sm leading-7 text-neutral-800 sm:text-base">
            <div>
              <h2 style={{ color: "var(--green2, #0d5c40)" }} className="mb-2 text-lg font-semibold">১. অর্ডার ও গ্রাহক তথ্য</h2>
              <p>অর্ডার প্রক্রিয়াকরণ, ডেলিভারি নিশ্চিতকরণ এবং গ্রাহকসেবা প্রদানের জন্য আমরা আপনার নাম, মোবাইল নম্বর, ডেলিভারি ঠিকানা এবং অর্ডার সংক্রান্ত প্রয়োজনীয় তথ্য সংগ্রহ করি। এই তথ্য কেবল অর্ডার সম্পন্ন ও আপনার সাথে যোগাযোগের উদ্দেশ্যে ব্যবহৃত হয়।</p>
            </div>

            <div>
              <h2 style={{ color: "var(--green2, #0d5c40)" }} className="mb-2 text-lg font-semibold">২. কুকিজ ও পিক্সেল ব্যবহার</h2>
              <p>ওয়েবসাইটের কার্যকারিতা উন্নত করতে, আপনার শপিং অভিজ্ঞতা সহজ করতে এবং প্রাসঙ্গিক অফার ও বিজ্ঞাপন বিশ্লেষণের জন্য আমরা কুকিজ এবং অনুমোদিত অ্যানালিটিক্স/মার্কেটিং পিক্সেল ব্যবহার করতে পারি। আপনি চাইলে আপনার ব্রাউজার সেটিংস থেকে কুকিজ নিয়ন্ত্রণ বা বন্ধ করতে পারবেন।</p>
            </div>

            <div>
              <h2 style={{ color: "var(--green2, #0d5c40)" }} className="mb-2 text-lg font-semibold">৩. ডেটা সুরক্ষা ও শেয়ারিং</h2>
              <p>আপনার ব্যক্তিগত তথ্য সুরক্ষিত রাখতে আমরা আধুনিক নিরাপত্তা ব্যবস্থা অনুসরণ করি। আমরা আপনার কোনো তথ্য তৃতীয় পক্ষের কাছে বিক্রি করি না। শুধুমাত্র ডেলিভারি ও আইনি বাধ্যবাধকতার প্রয়োজনে বিশ্বস্ত কুরিয়ার বা সংশ্লিষ্ট সেবা প্রদানকারীর সাথে সীমিত প্রয়োজনীয় তথ্য শেয়ার করা হতে পারে।</p>
            </div>

            <div>
              <h2 style={{ color: "var(--green2, #0d5c40)" }} className="mb-2 text-lg font-semibold">৪. নীতিমালা পরিবর্তন ও যোগাযোগ</h2>
              <p>প্রয়োজনে এই গোপনীয়তা নীতি সময়ে সময়ে হালনাগাদ করা হতে পারে। গোপনীয়তা সংক্রান্ত কোনো প্রশ্ন থাকলে আমাদের <Link href="/contact" style={{ color: "var(--green, #06452f)" }} className="font-semibold underline">যোগাযোগ পেজ</Link>-এর মাধ্যমে আমাদের সাথে যোগাযোগ করুন।</p>
            </div>
          </section>
        </article>
      </div>
    </main>
  );
}
