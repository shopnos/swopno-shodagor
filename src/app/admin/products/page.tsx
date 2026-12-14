"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { getAdminProducts, type AdminProductListItem } from "@/lib/catalog/admin-api";

function money(value: number | null) {
  return value === null ? "—" : `৳${value.toLocaleString("bn-BD")}`;
}

function statusLabel(status: string) {
  if (status === "active") return "প্রকাশিত";
  if (status === "archived") return "আর্কাইভ";
  return "Draft";
}

export default function AdminProductsPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [products, setProducts] = useState<AdminProductListItem[]>([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");

  const loadProducts = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      setProducts(await getAdminProducts());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "পণ্যের তালিকা লোড করা যায়নি।");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  useEffect(() => {
    if (loading || !user || (user.role !== "super_admin" && user.role !== "manager")) return;
    let cancelled = false;
    getAdminProducts()
      .then((items) => { if (!cancelled) setProducts(items); })
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : "পণ্যের তালিকা লোড করা যায়নি।");
      })
      .finally(() => { if (!cancelled) setBusy(false); });
    return () => { cancelled = true; };
  }, [loading, user]);

  if (loading || !user) {
    return <main className="grid min-h-screen place-items-center bg-[#f7f5ef] p-6 text-[#172c27]">অ্যাকাউন্ট যাচাই হচ্ছে...</main>;
  }

  if (user.role !== "super_admin" && user.role !== "manager") {
    return <main className="min-h-screen bg-[#f7f5ef] p-6 text-[#172c27]"><section className="mx-auto max-w-xl rounded-2xl bg-white p-6"><h1 className="text-xl font-bold">প্রবেশাধিকার নেই</h1><p className="mt-2 text-sm">পণ্যের তালিকা দেখতে Super Admin অথবা Manager অনুমতি প্রয়োজন।</p><Link className="mt-5 inline-block text-sm font-semibold text-[#1d5949]" href="/account">অ্যাকাউন্টে ফিরে যান</Link></section></main>;
  }

  return (
    <main className="min-h-screen bg-[#f7f5ef] px-4 py-7 text-[#172c27]">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link href="/account" className="text-sm font-semibold text-[#1d5949]">← অ্যাকাউন্ট</Link>
            <h1 className="mt-3 text-2xl font-bold">পণ্য ব্যবস্থাপনা</h1>
            <p className="mt-1 text-sm text-[#617169]">সর্বশেষ ১০০টি পণ্য। নতুন পণ্য যোগ করলে সেটি Draft হিসেবে থাকবে।</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => void loadProducts()} disabled={busy} className="rounded-lg border border-[#cbd8cf] bg-white px-4 py-3 text-sm font-semibold disabled:opacity-50">রিফ্রেশ</button>
            <Link href="/admin/products/new" className="rounded-lg bg-[#123b32] px-4 py-3 text-sm font-semibold text-white">+ নতুন পণ্য</Link>
          </div>
        </div>

        {error && <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
        <section className="mt-6 overflow-hidden rounded-2xl bg-white shadow-sm">
          {busy ? <p className="p-6 text-sm text-[#617169]">পণ্যের তালিকা লোড হচ্ছে...</p> :
            products.length === 0 ? <div className="p-8 text-center"><h2 className="font-semibold">এখনো কোনো পণ্য পাওয়া যায়নি</h2><p className="mt-2 text-sm text-[#617169]">প্রথম পণ্যটি যোগ করতে “নতুন পণ্য” বাটনে চাপ দিন।</p></div> :
            <div className="divide-y divide-[#edf1ed]">
              {products.map((product) => (
                <article key={product.id} className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold">{product.name}</h2>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${product.status === "active" ? "bg-green-50 text-green-800" : product.status === "archived" ? "bg-slate-100 text-slate-700" : "bg-amber-50 text-amber-800"}`}>{statusLabel(product.status)}</span>
                    </div>
                    <p className="mt-1 break-all text-xs text-[#75827a]">ID: {product.id}</p>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#53645b]">
                      <span>{product.productType === "simple" ? "Simple" : "Variable"}</span>
                      {product.productType === "simple" && <span>SKU: {product.sku || "—"}</span>}
                      {product.productType === "simple" && <span>মূল্য: {money(product.salePrice ?? product.price)}</span>}
                      {product.productType === "variable" && <span>ভ্যারিয়েশন: {product.variantCount.toLocaleString("bn-BD")}</span>}
                      <span>উপলভ্য স্টক: {product.stockQuantity.toLocaleString("bn-BD")}</span>
                    </div>
                  </div>
                  <Link href={`/admin/products/${product.id}/edit`} className="rounded-lg border border-[#cbd8cf] px-4 py-2 text-sm font-semibold text-[#1d5949]">সম্পাদনা</Link>
                </article>
              ))}
            </div>
          }
        </section>
        <p className="mt-3 text-xs text-[#75827a]">নিরাপত্তার জন্য এই তালিকা সার্ভার-সাইড Admin SDK দিয়ে লোড হয়। Firestore-এর সাধারণ client read permission পরিবর্তন করা হয়নি।</p>
      </div>
    </main>
  );
}
