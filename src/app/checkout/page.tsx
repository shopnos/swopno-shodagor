"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

export default function CheckoutPage() {
  const params = useSearchParams();
  const productId = params.get("productId");
  const quantity = Number(params.get("quantity") ?? "1");
  const hasSelection = Boolean(productId) && Number.isSafeInteger(quantity) && quantity > 0;

  return <main className="mx-auto min-h-screen max-w-xl bg-white px-5 py-12 text-[#172c27]">
    <Link href="/" className="text-sm font-semibold text-[#1d5949]">← স্বপ্ন সওদাগর</Link>
    <section className="mt-10 rounded-2xl border border-[#e6e9e2] p-6 shadow-sm">
      <p className="text-xs font-bold tracking-[.16em] text-[#9a8050]">CHECKOUT PREVIEW</p>
      <h1 className="mt-2 text-2xl font-bold">অর্ডার সম্পন্ন করার প্রস্তুতি</h1>
      {hasSelection ? (
        <p className="mt-4 text-sm leading-7">আপনার পণ্যের নির্বাচন গ্রহণ করা হয়েছে। পরিমাণ: {quantity}।</p>
      ) : (
        <p className="mt-4 text-sm leading-7">কোনো বৈধ পণ্য নির্বাচন পাওয়া যায়নি। পণ্যের পেজ থেকে আবার চেষ্টা করুন।</p>
      )}
      <div className="mt-5 rounded-xl bg-[#fff8e8] p-4 text-sm leading-7 text-[#73551c]">
        এই ডেভেলপমেন্ট সংস্করণে অর্ডার গ্রহণ এখনো চালু হয়নি। নিরাপদ সার্ভার-সাইড মূল্য ও স্টক যাচাই, COD অর্ডার তৈরি এবং ইনভেন্টরি রিজার্ভেশন যুক্ত না হওয়া পর্যন্ত কোনো অর্ডার জমা হবে না।
      </div>
      <Link href="/" className="mt-6 inline-flex rounded-lg bg-[#123b32] px-5 py-3 font-semibold text-white">শপে ফিরে যান</Link>
    </section>
  </main>;
}
