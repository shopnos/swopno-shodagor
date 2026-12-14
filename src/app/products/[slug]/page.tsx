"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ProductDetailsPage } from "@/components/storefront/product-details";
import { getActiveProductBySlug } from "@/lib/catalog/firestore";
import type { Product } from "@/types/catalog";

export default function ProductRoute() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [loadedSlug, setLoadedSlug] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    getActiveProductBySlug(params.slug)
      .then((result) => {
        if (cancelled) return;
        setProduct(result);
        setError("");
        setLoadedSlug(params.slug);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setError(cause instanceof Error ? cause.message : "পণ্য লোড করা যায়নি।");
        setProduct(null);
        setLoadedSlug(params.slug);
      });
    return () => { cancelled = true; };
  }, [params.slug]);

  if (loadedSlug !== params.slug) return <main className="min-h-screen p-8 text-center">পণ্যের তথ্য লোড হচ্ছে...</main>;
  if (error) return <main className="mx-auto min-h-screen max-w-xl p-8 text-center"><h1>পণ্য দেখানো যাচ্ছে না</h1><p role="alert">{error}</p><Link href="/">হোম পেজে ফিরুন</Link></main>;
  if (!product) return <main className="mx-auto min-h-screen max-w-xl p-8 text-center"><h1>পণ্য পাওয়া যায়নি</h1><p>পণ্যটি সরানো হয়েছে অথবা বর্তমানে বিক্রির জন্য নেই।</p><Link href="/">হোম পেজে ফিরুন</Link></main>;

  return <div className="min-h-screen bg-white">
    <div className="mx-auto max-w-6xl px-4 py-5"><Link href="/" className="text-sm font-semibold text-[#1d5949]">← স্বপ্ন সওদাগর</Link></div>
    <ProductDetailsPage
      product={product}
      onProceedToCheckout={(selection) => {
        const query = new URLSearchParams({
          productId: selection.productId,
          slug: product.slug,
          quantity: String(selection.quantity),
          ...(selection.colorId ? { colorId: selection.colorId } : {}),
          ...(selection.sizeId ? { sizeId: selection.sizeId } : {}),
        });
        router.push(`/checkout?${query.toString()}`);
      }}
    />
  </div>;
}
