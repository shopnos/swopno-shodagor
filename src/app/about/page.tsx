import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "আমাদের সম্পর্কে",
  description: "সিয়াবাহ ইয়াসমিন (Siyabah Yasmin) পরিচিতি — মান, বিশ্বস্ততা ও গ্রাহকসেবা।",
};

const cardStyle = {
  backgroundColor: "#ffffff",
  border: "1px solid rgba(6, 69, 47, 0.14)",
  borderRadius: "16px",
};

export default function AboutPage() {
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
            আমাদের সম্পর্কে
          </h1>
          <div style={{ backgroundColor: "var(--gold, #c9a227)" }} className="mt-3 mb-6 h-1 w-16 rounded-full" />

          <p className="mb-6 text-sm leading-7 text-neutral-700 sm:text-base">
            সিয়াবাহ ইয়াসমিন (Siyabah Yasmin) একটি বিশ্বস্ত অনলাইন শপ, যেখানে রুচিশীল ও মানসম্মত পণ্য সাশ্রয়ী মূল্যে গ্রাহকদের দোরগোড়ায় পৌঁছে দেওয়ার লক্ষ্য নিয়ে আমরা কাজ করি।
          </p>

          <section className="space-y-6 text-sm leading-7 text-neutral-800 sm:text-base">
            <div>
              <h2 style={{ color: "var(--green2, #0d5c40)" }} className="mb-2 text-lg font-semibold">১. আমাদের পরিচয়</h2>
              <p>প্রাত্যহিক প্রয়োজন ও বিশেষ পছন্দের কথা মাথায় রেখে আমরা প্রতিটি পণ্য যত্নসহকারে বাছাই করি। সহজ অর্ডার প্রক্রিয়া ও স্বচ্ছ সেবার মাধ্যমে আমরা বাংলাদেশের গ্রাহকদের আস্থা অর্জনে প্রতিশ্রুতিবদ্ধ।</p>
            </div>

            <div>
              <h2 style={{ color: "var(--green2, #0d5c40)" }} className="mb-2 text-lg font-semibold">২. মানের নিশ্চয়তা</h2>
              <p>ডিসপ্যাচের আগে প্রতিটি পণ্য সতর্কতার সাথে যাচাই ও নিরাপদে প্যাকেজিং করা হয়, যাতে আপনি অক্ষত ও মানসম্মত পণ্য হাতে পান।</p>
            </div>

            <div>
              <h2 style={{ color: "var(--green2, #0d5c40)" }} className="mb-2 text-lg font-semibold">৩. গ্রাহকসেবা</h2>
              <p>অর্ডার সংক্রান্ত যেকোনো তথ্য, পরামর্শ বা সহায়তার জন্য আমাদের গ্রাহকসেবা দল সর্বদা প্রস্তুত। আমাদের সাথে যুক্ত হতে <Link href="/contact" style={{ color: "var(--green, #06452f)" }} className="font-semibold underline">যোগাযোগ পেজ</Link> দেখুন।</p>
            </div>
          </section>
        </article>
      </div>
    </main>
  );
}
