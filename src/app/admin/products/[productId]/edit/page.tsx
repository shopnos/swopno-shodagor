"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { AdminAddProductForm, type ProductDraft } from "@/components/admin/add-product-form";
import { useAuth } from "@/components/auth/auth-provider";
import { getAdminProduct, updateAdminProduct } from "@/lib/catalog/admin-api";
import { uploadProductMedia } from "@/lib/media/imagekit-upload";
import type { Product } from "@/types/catalog";

export default function EditAdminProductPage() {
  const params = useParams<{ productId: string }>();
  const router = useRouter();
  const { user, loading } = useAuth();
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
    if (!loading && user && (user.role === "super_admin" || user.role === "manager")) {
      getAdminProduct(params.productId).then(setProduct).catch((cause) => setError(cause instanceof Error ? cause.message : "পণ্য লোড করা যায়নি।"));
    }
  }, [loading, user, params.productId, router]);

  async function save(draft: ProductDraft) {
    setSaving(true); setError(""); setSaved(false);
    try { await updateAdminProduct(params.productId, draft); setSaved(true); }
    catch (cause) { throw cause; }
    finally { setSaving(false); }
  }

  if (loading || !user || (!product && !error)) return <main className="grid min-h-screen place-items-center bg-[#f7f5ef] p-6">পণ্যের তথ্য লোড হচ্ছে...</main>;
  if (user.role !== "super_admin" && user.role !== "manager") return <main className="p-8">প্রবেশাধিকার নেই।</main>;
  if (error) return <main className="mx-auto max-w-xl p-8"><p role="alert">{error}</p><Link href="/admin/products">পণ্যের তালিকায় ফিরুন</Link></main>;
  if (!product) return null;

  return <main className="min-h-screen bg-[#f7f5ef] px-4 py-8 text-[#172c27]"><div className="mx-auto max-w-4xl">
    <Link href="/admin/products" className="text-sm font-semibold text-[#0b6844]">← পণ্যের তালিকা</Link>
    {saved && <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">পণ্য আপডেট হয়েছে।</p>}
    {saving && <p className="mt-2 text-sm">সংরক্ষণ হচ্ছে...</p>}
    <div className="mt-5 rounded-2xl bg-white p-4 shadow-sm sm:p-7"><AdminAddProductForm initialProduct={product} onSave={save} onUploadImage={uploadProductMedia} onUploadVideo={uploadProductMedia} /></div>
  </div></main>;
}
