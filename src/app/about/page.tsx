import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "আমাদের সম্পর্কে | সিয়াবাহ ইয়াসমিন",
};

export default function AboutPage() {
  return (
    <main className="policy-page px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-sm">
          <Link href="/" className="policy-link">← সিয়াবাহ ইয়াসমিন</Link>
          <Link href="/shop" className="policy-link">শপে যান →</Link>
        </div>

        <article className="policy-card p-6 sm:p-8">
          <h1 className="policy-heading text-2xl font-bold sm:text-3xl">
            আমাদের সম্পর্কে (About Us)
          </h1>
          <p className="policy-muted mt-3 text-sm leading-7">
            সিয়াবাহ ইয়াসমিন (Siyabah Yasmin)-এ আপনাকে স্বাগতম। আমরা পরিবারের নিত্যপ্রয়োজনীয় ফ্যাশন, শাড়ি, শীতের পোশাক ও বাছাইকৃত পণ্য সুলভ মূল্যে সরাসরি আপনার দোরগোড়ায় পৌঁছে দেওয়ার প্রতিশ্রুতি নিয়ে কাজ করছি।
          </p>

          <section className="mt-6 space-y-2">
            <h2 className="policy-heading text-lg font-bold">আমাদের পরিচয়</h2>
            <p className="policy-muted text-sm leading-7">
              মানসম্মত পণ্য, স্বচ্ছ মূল্য ও আন্তরিক গ্রাহকসেবা — এই তিনটি মূল নীতির ওপর ভিত্তি করে সিয়াবাহ ইয়াসমিন পরিচালিত হয়। প্রতিটি পণ্য ডেলিভারির আগে আমরা যত্নসহকারে যাচাই করি।
            </p>
          </section>

          <section className="mt-6 space-y-2">
            <h2 className="policy-heading text-lg font-bold">মানের নিশ্চয়তা</h2>
            <p className="policy-muted text-sm leading-7">
              আমরা সারাদেশে ক্যাশ অন ডেলিভারি সুবিধা দিই যাতে আপনি পণ্য হাতে পেয়ে দেখে নিশ্চিন্তে মূল্য পরিশোধ করতে পারেন। কোনো ত্রুটি থাকলে রয়েছে সহজ রিটার্ন ও এক্সচেঞ্জ সুবিধা।
            </p>
          </section>

          <section className="policy-item-card mt-6 rounded-xl p-4 text-sm leading-7">
            <h2 className="policy-heading font-bold">যোগাযোগ ও ঠিকানা</h2>
            <ul className="policy-muted mt-2 space-y-1">
              <li>মোবাইল / WhatsApp: <a className="policy-link" href="tel:01313112216">01313112216</a></li>
              <li>ইমেইল: <a className="policy-link" href="mailto:shopnosodagor@gmail.com">shopnosodagor@gmail.com</a></li>
              <li>ঠিকানা: H-717, Road-1, Chandrima Uddan, Mohammadpur, Dhaka-1207</li>
            </ul>
          </section>

          <nav className="mt-7 flex flex-wrap gap-x-4 gap-y-2 border-t border-[var(--border)] pt-4 text-xs">
            <Link href="/contact" className="policy-link">যোগাযোগ</Link>
            <Link href="/return-policy" className="policy-link">রিটার্ন পলিসি</Link>
            <Link href="/privacy-policy" className="policy-link">প্রাইভেসি পলিসি</Link>
            <Link href="/terms" className="policy-link">শর্তাবলী</Link>
          </nav>
        </article>
      </div>
    </main>
  );
}
