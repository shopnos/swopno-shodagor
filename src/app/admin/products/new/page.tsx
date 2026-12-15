"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AdminAddProductForm, type ProductDraft } from "@/components/admin/add-product-form";
import { useAuth } from "@/components/auth/auth-provider";
import { createAdminProduct } from "@/lib/catalog/admin-api";
import { uploadProductMedia } from "@/lib/media/imagekit-upload";

export default function NewAdminProductPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [saved, setSaved] = useState<{ id: string; slug: string } | null>(null);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  async function saveProduct(draft: ProductDraft) {
    const product = await createAdminProduct(draft);
    setSaved({ id: product.id, slug: product.slug });
  }

  if (loading || !user) {
    return <main className="grid min-h-screen place-items-center bg-[#f7f5ef] p-6 text-[#172c27]">অ্যাকাউন্ট যাচাই হচ্ছে...</main>;
  }

  if (user.role !== "super_admin" && user.role !== "manager") {
    return (
      <main className="min-h-screen bg-[#f7f5ef] p-6 text-[#172c27]">
        <section className="mx-auto max-w-xl rounded-2xl bg-white p-6 shadow-sm">
          <h1 className="text-xl font-bold">প্রবেশাধিকার নেই</h1>
          <p className="mt-2 text-sm text-[#617169]">পণ্য যোগ করতে Super Admin অথবা Manager অনুমতি প্রয়োজন।</p>
          <Link className="mt-5 inline-block text-sm font-semibold text-[#0b6844]" href="/account">অ্যাকাউন্টে ফিরে যান</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f7f5ef] px-4 py-8 text-[#172c27]">
      <div className="mx-auto max-w-4xl">
        <Link href="/account" className="text-sm font-semibold text-[#0b6844]">← অ্যাকাউন্ট</Link>
        {saved ? (
          <section className="mt-6 rounded-2xl border border-[#dce8df] bg-white p-6 shadow-sm">
            <h1 className="text-xl font-bold">পণ্য Draft হিসেবে সংরক্ষিত হয়েছে</h1>
            <p className="mt-3 text-sm">Product ID: <code>{saved.id}</code></p>
            <p className="mt-2 text-sm">Slug: <code>{saved.slug}</code></p>
            <p className="mt-4 text-sm text-[#617169]">পণ্যটি Draft অবস্থায় সংরক্ষিত আছে, তাই এখনো ক্রেতারা দেখতে পাবেন না। ক্যাটাগরি, বিবরণ, ছবি ও দেওয়া মূল্য-স্টকের তথ্য সংরক্ষিত হয়েছে।</p>
            <button type="button" onClick={() => setSaved(null)} className="mt-5 rounded-lg bg-[#06452f] px-4 py-3 text-sm font-semibold text-white">আরেকটি পণ্য যোগ করুন</button>
          </section>
        ) : (
          <div className="mt-5 rounded-2xl bg-white p-4 shadow-sm sm:p-7">
            <AdminAddProductForm onSave={saveProduct} onUploadImage={uploadProductMedia} onUploadVideo={uploadProductMedia} />
          </div>
        )}
      </div>
    </main>
  );
}
