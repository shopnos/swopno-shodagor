import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "রিটার্ন ও রিফান্ড নীতি | সিয়াবাহ ইয়াসমিন",
};

export default function ReturnPolicyPage() {
  return (
    <main className="policy-page px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-sm">
          <Link href="/" className="policy-link">← সিয়াবাহ ইয়াসমিন</Link>
          <Link href="/shop" className="policy-link">শপে যান →</Link>
        </div>

        <article className="policy-card p-6 sm:p-8">
          <h1 className="policy-heading text-2xl font-bold sm:text-3xl">
            রিটার্ন ও রিফান্ড নীতি (Return &amp; Refund Policy)
          </h1>
          <p className="policy-muted mt-3 text-sm leading-7">
            সিয়াবাহ ইয়াসমিন (Siyabah Yasmin)-এ আপনার সন্তুষ্টি আমাদের প্রথম অগ্রাধিকার। অর্ডার করার পর সর্বোচ্চ ৪৮ ঘণ্টার মধ্যে কুরিয়ারে বুকিং করা হয় এবং সাধারণ অবস্থায় ৫–৬ কর্মদিবসের মধ্যে ডেলিভারি সম্পন্ন হয়।
          </p>

          <section className="mt-6 space-y-2">
            <h2 className="policy-heading text-lg font-bold">১. পণ্য যাচাই ও তাৎক্ষণিক রিটার্ন</h2>
            <ul className="policy-muted list-disc space-y-1.5 pl-5 text-sm leading-7">
              <li>কাস্টমারকে অবশ্যই ডেলিভারি ম্যানের উপস্থিতিতে প্যাকেট খুলে পণ্য চেক করে নিতে হবে।</li>
              <li>পণ্য ক্ষতিগ্রস্ত, ভুল বা ত্রুটিপূর্ণ হলে তৎক্ষণাৎ ডেলিভারি ম্যানের কাছে ফেরত দিতে পারবেন।</li>
              <li>পরবর্তীতে কোনো সমস্যার জন্য আনবক্সিং ভিডিওসহ আমাদের সাথে যোগাযোগ করলে দ্রুত পরিবর্তন বা রিফান্ড প্রদান করা হবে।</li>
            </ul>
          </section>

          <section className="mt-6 space-y-2">
            <h2 className="policy-heading text-lg font-bold">২. রিটার্ন ও এক্সচেঞ্জের শর্তাবলী</h2>
            <ul className="policy-muted list-disc space-y-1.5 pl-5 text-sm leading-7">
              <li>পণ্য গ্রহণের ৩ দিনের মধ্যে অক্ষত অবস্থায় এক্সচেঞ্জ বা রিটার্নের অনুরোধ করা যাবে।</li>
              <li>পণ্য ব্যবহারের পর বা ধোয়ার পর কোনো রিটার্ন বা এক্সচেঞ্জ গ্রহণযোগ্য হবে না।</li>
              <li>ইলেকট্রনিক্স ও গ্যাজেট আইটেমের ক্ষেত্রে আসল মোড়ক/প্যাকেজিং অক্ষত রাখা বাধ্যতামূলক।</li>
              <li>ইচ্ছাকৃতভাবে পণ্য রিসিভ না করলে কাস্টমারকে ডেলিভারি চার্জ বহন করতে হবে।</li>
            </ul>
          </section>

          <section className="mt-6 space-y-2">
            <h2 className="policy-heading text-lg font-bold">৩. মূল্য ফেরত (Refund) প্রক্রিয়া</h2>
            <p className="policy-muted text-sm leading-7">
              পণ্য আমাদের কাছে ফেরত পৌঁছানোর ও যাচাই করার পর <strong>১২ ঘণ্টা থেকে সর্বোচ্চ ৩ কর্মদিবসের মধ্যে</strong> আপনার বিকাশ বা নগদ নম্বরে টাকা রিফান্ড করা হয়।
            </p>
          </section>

          <section className="policy-item-card mt-6 rounded-xl p-4 text-sm leading-7">
            <h2 className="policy-heading font-bold">সহায়তার জন্য যোগাযোগ</h2>
            <ul className="policy-muted mt-2 space-y-1">
              <li>Call / WhatsApp: <a className="policy-link" href="tel:01313112216">01313112216</a></li>
              <li>ইমেইল: <a className="policy-link" href="mailto:shopnosodagor@gmail.com">shopnosodagor@gmail.com</a></li>
              <li>ঠিকানা: H-717, Road-1, Chandrima Uddan, Mohammadpur, Dhaka-1207</li>
            </ul>
          </section>

          <nav className="mt-7 flex flex-wrap gap-x-4 gap-y-2 border-t border-[var(--border)] pt-4 text-xs">
            <Link href="/about" className="policy-link">আমাদের সম্পর্কে</Link>
            <Link href="/contact" className="policy-link">যোগাযোগ</Link>
            <Link href="/privacy-policy" className="policy-link">প্রাইভেসি পলিসি</Link>
            <Link href="/terms" className="policy-link">শর্তাবলী</Link>
          </nav>
        </article>
      </div>
    </main>
  );
}
