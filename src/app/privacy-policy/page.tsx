import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "গোপনীয়তা নীতি (Privacy Policy) | সিয়াবাহ ইয়াসমিন",
};

export default function PrivacyPolicyPage() {
  return (
    <main className="policy-page px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-sm">
          <Link href="/" className="policy-link">← সিয়াবাহ ইয়াসমিন</Link>
          <Link href="/shop" className="policy-link">শপে যান →</Link>
        </div>

        <article className="policy-card p-6 sm:p-8">
          <h1 className="policy-heading text-2xl font-bold sm:text-3xl">
            গোপনীয়তা নীতি (Privacy Policy)
          </h1>
          <p className="policy-muted mt-3 text-sm leading-7">
            সিয়াবাহ ইয়াসমিন (Siyabah Yasmin)-এ আপনার ব্যক্তিগত তথ্যের সুরক্ষাকে আমরা সর্বোচ্চ গুরুত্ব প্রদান করি।
            আমাদের ওয়েবসাইট ব্যবহার করার মাধ্যমে আপনি আমাদের এই গোপনীয়তা নীতি মেনে নিচ্ছেন।
          </p>

          <section className="mt-6 space-y-2">
            <h2 className="policy-heading text-lg font-bold">১. আমরা যেসব তথ্য সংগ্রহ করি</h2>
            <p className="policy-muted text-sm leading-7">
              অর্ডার প্রক্রিয়া ও উন্নত সেবা প্রদানের উদ্দেশ্যে আমরা নিম্নোক্ত তথ্যগুলো সংগ্রহ করে থাকি:
            </p>
            <ul className="policy-muted list-disc space-y-1.5 pl-5 text-sm leading-7">
              <li><strong>ব্যক্তিগত তথ্য:</strong> আপনার নাম, ডেলিভারি ঠিকানা, মোবাইল নম্বর এবং ইমেইল ঠিকানা।</li>
              <li><strong>অর্ডার ও পেমেন্ট তথ্য:</strong> আপনার অর্ডারকৃত পণ্যের বিবরণ এবং পেমেন্ট সংক্রান্ত তথ্য (যেমন: বিকাশ/নগদ ট্রানজেকশন আইডি)। আমরা আপনার কোনো পিন (PIN) বা গোপন পাসওয়ার্ড সংরক্ষণ করি না।</li>
              <li><strong>ডিভাইস ও ব্রাউজিং তথ্য:</strong> সাইটের পারফরম্যান্স উন্নতির জন্য আইপি (IP) ঠিকানা ও কুকিজ সম্পর্কিত সাময়িক তথ্য।</li>
            </ul>
          </section>

          <section className="mt-6 space-y-2">
            <h2 className="policy-heading text-lg font-bold">২. তথ্যের ব্যবহার</h2>
            <ul className="policy-muted list-disc space-y-1.5 pl-5 text-sm leading-7">
              <li>আপনার অর্ডারকৃত পণ্য সঠিক ঠিকানায় দ্রুত ডেলিভারি করার জন্য।</li>
              <li>অর্ডারের অবস্থা, রিটার্ন বা রিফান্ড সংক্রান্ত প্রয়োজনে যোগাযোগ করতে।</li>
              <li>গ্রাহক সেবার মান উন্নত করতে এবং যেকোনো প্রশ্ন বা সমস্যার সমাধান দিতে।</li>
            </ul>
          </section>

          <section className="mt-6 space-y-2">
            <h2 className="policy-heading text-lg font-bold">৩. তথ্যের সুরক্ষা ও শেয়ারিং</h2>
            <ul className="policy-muted list-disc space-y-1.5 pl-5 text-sm leading-7">
              <li><strong>কুরিয়ার সার্ভিস:</strong> ডেলিভারি সম্পন্ন করার জন্য আমরা কেবল অনুমোদিত কুরিয়ার সার্ভিসের সাথে নাম, ঠিকানা ও ফোন নম্বর শেয়ার করি।</li>
              <li><strong>তথ্য সুরক্ষা:</strong> আমরা কোনো অবস্থাতেই আপনার তথ্য কোনো তৃতীয় পক্ষের কাছে বিক্রি বা অপ্রয়োজনীয়ভাবে শেয়ার করি না।</li>
            </ul>
          </section>

          <section className="policy-item-card mt-6 rounded-xl p-4 text-sm leading-7">
            <h2 className="policy-heading font-bold">যোগাযোগের তথ্য</h2>
            <ul className="policy-muted mt-2 space-y-1">
              <li>মোবাইল / WhatsApp: <a className="policy-link" href="tel:01313112216">01313112216</a></li>
              <li>ইমেইল: <a className="policy-link" href="mailto:shopnosodagor@gmail.com">shopnosodagor@gmail.com</a></li>
              <li>ঠিকানা: H-717, Road-1, Chandrima Uddan, Mohammadpur, Dhaka-1207</li>
            </ul>
          </section>

          <nav className="mt-7 flex flex-wrap gap-x-4 gap-y-2 border-t border-[var(--border)] pt-4 text-xs">
            <Link href="/about" className="policy-link">আমাদের সম্পর্কে</Link>
            <Link href="/contact" className="policy-link">যোগাযোগ</Link>
            <Link href="/return-policy" className="policy-link">রিটার্ন পলিসি</Link>
            <Link href="/terms" className="policy-link">শর্তাবলী</Link>
          </nav>
        </article>
      </div>
    </main>
  );
}
