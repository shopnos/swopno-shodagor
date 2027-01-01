import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "শর্তাবলী (Terms & Conditions) | সিয়াবাহ ইয়াসমিন",
};

export default function TermsPage() {
  return (
    <main className="policy-page px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-sm">
          <Link href="/" className="policy-link">← সিয়াবাহ ইয়াসমিন</Link>
          <Link href="/shop" className="policy-link">শপে যান →</Link>
        </div>

        <article className="policy-card p-6 sm:p-8">
          <h1 className="policy-heading text-2xl font-bold sm:text-3xl">
            শর্তাবলী (Terms &amp; Conditions)
          </h1>
          <p className="policy-muted mt-3 text-sm leading-7">
            সিয়াবাহ ইয়াসমিন (Siyabah Yasmin) ওয়েবসাইটে আপনাকে স্বাগতম। আমাদের ওয়েবসাইট ব্যবহার বা যেকোনো পণ্য অর্ডার করার আগে অনুগ্রহ করে নিচের শর্তাবলীগুলো সতর্কতার সাথে পড়ুন। ওয়েবসাইট ব্যবহার এবং অর্ডার সম্পন্ন করার মাধ্যমে আপনি আমাদের শর্তাবলীতে সম্মতি প্রদান করছেন।
          </p>

          <section className="mt-6 space-y-2">
            <h2 className="policy-heading text-lg font-bold">১. অ্যাকাউন্ট ও ব্যবহারকারীর দায়বদ্ধতা</h2>
            <ul className="policy-muted list-disc space-y-1.5 pl-5 text-sm leading-7">
              <li>ওয়েবসাইটে অর্ডার করার জন্য সঠিক নাম, ঠিকানা ও সচল মোবাইল নম্বর প্রদান করা বাধ্যতামূলক।</li>
              <li>ভুল তথ্য প্রদানের কারণে ডেলিভারি বিলম্বিত বা বাতিল হলে তার দায় সিয়াবাহ ইয়াসমিন বহন করবে না।</li>
            </ul>
          </section>

          <section className="mt-6 space-y-2">
            <h2 className="policy-heading text-lg font-bold">২. পণ্য ও মূল্য নির্ধারণ নীতি</h2>
            <ul className="policy-muted list-disc space-y-1.5 pl-5 text-sm leading-7">
              <li>ওয়েবসাইটে প্রদর্শিত পণ্যের মূল্য এবং বিবরণ যেকোনো সময় পূর্বঘোষণা ছাড়াই পরিবর্তন হতে পারে।</li>
              <li>পণ্য স্টকে না থাকলে বা অনাকাঙ্ক্ষিত কোনো কারিগরি ভুলের কারণে অর্ডার বাতিল করার অধিকার আমরা সংরক্ষণ করি।</li>
            </ul>
          </section>

          <section className="mt-6 space-y-2">
            <h2 className="policy-heading text-lg font-bold">৩. অর্ডার ও পেমেন্ট</h2>
            <ul className="policy-muted list-disc space-y-1.5 pl-5 text-sm leading-7">
              <li>আমরা ক্যাশ অন ডেলিভারি (Cash on Delivery) এবং অনলাইন পেমেন্ট (বিকাশ/নগদ) গ্রহণ করি।</li>
              <li>অগ্রিম পেমেন্টের ক্ষেত্রে ট্রানজেকশন তথ্য যাচাই-বাছাইয়ের পর অর্ডার চূড়ান্ত করা হবে।</li>
            </ul>
          </section>

          <section className="mt-6 space-y-2">
            <h2 className="policy-heading text-lg font-bold">৪. ডেলিভারি ও পণ্য চেক</h2>
            <ul className="policy-muted list-disc space-y-1.5 pl-5 text-sm leading-7">
              <li>অর্ডার পাওয়ার পর সর্বোচ্চ ৪৮ ঘণ্টার মধ্যে কুরিয়ারে বুকিং করা হয় এবং সাধারণ অবস্থায় ৫–৬ কর্মদিবসের মধ্যে ডেলিভারি সম্পন্ন হয়।</li>
              <li><strong>কুরিয়ার ম্যানের সামনে পণ্য চেক:</strong> কাস্টমারকে অবশ্যই কুরিয়ার প্রতিনিধির উপস্থিতিতে প্যাকেট খুলে পণ্য চেক করে নিতে হবে। কোনো ত্রুটি থাকলে তৎক্ষণাৎ ফেরত দিতে হবে।</li>
            </ul>
          </section>

          <section className="mt-6 space-y-2">
            <h2 className="policy-heading text-lg font-bold">৫. রিটার্ন ও রিফান্ড</h2>
            <ul className="policy-muted list-disc space-y-1.5 pl-5 text-sm leading-7">
              <li>পণ্য ব্যবহারের পর বা ধোয়ার পর কোনো রিটার্ন বা এক্সচেঞ্জ গ্রহণযোগ্য হবে না।</li>
              <li>ইলেকট্রনিক্স ও গ্যাজেট আইটেমের ক্ষেত্রে রিটার্ন করার জন্য আসল মোড়ক/প্যাকেজিং অক্ষত রাখা বাধ্যতামূলক।</li>
              <li>ইচ্ছাকৃতভাবে পণ্য রিসিভ না করলে কাস্টমারকে ডেলিভারি চার্জ বহন করতে হবে।</li>
            </ul>
          </section>

          <section className="mt-6 space-y-2">
            <h2 className="policy-heading text-lg font-bold">৬. শর্তাবলী পরিবর্তন</h2>
            <p className="policy-muted text-sm leading-7">
              সিয়াবাহ ইয়াসমিন যেকোনো সময় কোনো পূর্বঘোষণা ছাড়াই এই শর্তাবলী পরিবর্তন বা পরিমার্জন করার পূর্ণ অধিকার রাখে।
            </p>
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
            <Link href="/privacy-policy" className="policy-link">প্রাইভেসি পলিসি</Link>
          </nav>
        </article>
      </div>
    </main>
  );
}
