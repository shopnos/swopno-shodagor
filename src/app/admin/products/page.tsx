"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { getAdminProducts, type AdminProductListItem } from "@/lib/catalog/admin-api";
import { auth } from "@/lib/firebase/client";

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
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [publishingAll, setPublishingAll] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "draft">("all");
  const [typeFilter, setTypeFilter] = useState<"all" | "simple" | "variable">("all");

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

  const updateStatus = useCallback(async (productId: string, status: "active" | "draft") => {
    setUpdatingId(productId);
    setError("");
    setNotice("");
    try {
      const token = await auth!.currentUser!.getIdToken();
      const response = await fetch(`/api/admin/products/${productId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      const result = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "পণ্যের স্ট্যাটাস আপডেট করা যায়নি।");
      setProducts((prev) => prev.map((item) => (item.id === productId ? { ...item, status } : item)));
      setNotice(status === "active" ? "পণ্যটি প্রকাশিত হয়েছে।" : "পণ্যটি Draft করা হয়েছে।");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "পণ্যের স্ট্যাটাস আপডেট করা যায়নি।");
    } finally {
      setUpdatingId(null);
    }
  }, []);

  const publishAllDrafts = useCallback(async () => {
    const drafts = products.filter((item) => item.status === "draft");
    if (drafts.length === 0) return;
    setPublishingAll(true);
    setError("");
    setNotice("");
    try {
      const token = await auth!.currentUser!.getIdToken();
      let publishedCount = 0;
      for (const product of drafts) {
        const response = await fetch(`/api/admin/products/${product.id}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: "active" }),
        });
        const result = await response.json().catch(() => ({})) as { error?: string };
        if (!response.ok) throw new Error(result.error ?? "পণ্য প্রকাশ করা যায়নি।");
        publishedCount += 1;
        setProducts((prev) => prev.map((item) => (item.id === product.id ? { ...item, status: "active" } : item)));
      }
      setNotice(`${publishedCount}টি পণ্য প্রকাশিত হয়েছে।`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "সব Draft প্রকাশ করা যায়নি।");
    } finally {
      setPublishingAll(false);
    }
  }, [products]);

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
    return <main className="grid min-h-screen place-items-center p-6" style={{ background: "var(--bg)", color: "var(--ink)" }}>অ্যাকাউন্ট যাচাই হচ্ছে...</main>;
  }

  if (user.role !== "super_admin" && user.role !== "manager") {
    return <main className="min-h-screen p-6" style={{ background: "var(--bg)", color: "var(--ink)" }}><section className="mx-auto max-w-xl rounded-2xl border p-6" style={{ background: "var(--panel)", borderColor: "var(--line)", color: "var(--ink)" }}><h1 className="text-xl font-bold">প্রবেশাধিকার নেই</h1><p className="mt-2 text-sm">পণ্যের তালিকা দেখতে Super Admin অথবা Manager অনুমতি প্রয়োজন।</p><Link className="mt-5 inline-block text-sm font-semibold text-[#0b6844]" href="/account">অ্যাকাউন্টে ফিরে যান</Link></section></main>;
  }

  const draftCount = products.filter((item) => item.status === "draft").length;
  const normalizedQuery = query.trim().toLowerCase();
  const filteredProducts = products.filter((product) => {
    if (statusFilter !== "all" && product.status !== statusFilter) return false;
    if (typeFilter !== "all" && product.productType !== typeFilter) return false;
    if (!normalizedQuery) return true;
    return (
      product.name.toLowerCase().includes(normalizedQuery) ||
      (product.sku ?? "").toLowerCase().includes(normalizedQuery) ||
      product.id.toLowerCase().includes(normalizedQuery)
    );
  });

  return (
    <main className="min-h-screen px-4 py-7" style={{ background: "var(--bg)", color: "var(--ink)" }}>
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link href="/account" className="text-sm font-semibold text-[#0b6844]">← অ্যাকাউন্ট</Link>
            <h1 className="mt-3 text-2xl font-bold">পণ্য ব্যবস্থাপনা</h1>
            <p className="mt-1 text-sm " style={{ color: "var(--muted)" }}>সর্বশেষ ১০০টি পণ্য। নতুন পণ্য যোগ করলে সেটি Draft হিসেবে থাকবে।</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {draftCount > 0 && (
              <button type="button" onClick={() => void publishAllDrafts()} disabled={busy || publishingAll || updatingId !== null} className="rounded-lg bg-green-700 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">
                {publishingAll ? "প্রকাশ হচ্ছে..." : "সব Draft প্রকাশ করুন"}
              </button>
            )}
            <button type="button" onClick={() => void loadProducts()} disabled={busy || publishingAll} className="rounded-lg border px-4 py-3 text-sm font-semibold disabled:opacity-50" style={{ background: "var(--panel)", borderColor: "var(--line)", color: "var(--ink)" }}>রিফ্রেশ</button>
            <Link href="/admin/products/new" className="rounded-lg bg-[#06452f] px-4 py-3 text-sm font-semibold text-white">+ নতুন পণ্য</Link>
          </div>
        </div>

        {notice && <div role="status" className="mt-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">{notice}</div>}
        {error && <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
        <div className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl border p-3.5" style={{ background: "var(--panel)", borderColor: "var(--line)", color: "var(--ink)" }}>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="পণ্য খুঁজুন..." className="min-w-[200px] flex-1 rounded-lg border px-3 py-2 text-sm outline-none placeholder:opacity-60" style={{ background: "var(--bg)", borderColor: "var(--line)", color: "var(--ink)" }} />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as "all" | "active" | "draft")} className="rounded-lg border px-3 py-2 text-sm outline-none" style={{ background: "var(--bg)", borderColor: "var(--line)", color: "var(--ink)" }}>
            <option value="all">সব স্ট্যাটাস</option>
            <option value="active">প্রকাশিত</option>
            <option value="draft">Draft</option>
          </select>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as "all" | "simple" | "variable")} className="rounded-lg border px-3 py-2 text-sm outline-none" style={{ background: "var(--bg)", borderColor: "var(--line)", color: "var(--ink)" }}>
            <option value="all">সব ধরন</option>
            <option value="simple">Simple</option>
            <option value="variable">Variable</option>
          </select>
          <span className="text-xs font-semibold" style={{ color: "var(--ink)" }}>মোট: {filteredProducts.length.toLocaleString("bn-BD")}টি</span>
        </div>
        <section className="mt-4 overflow-hidden rounded-2xl border shadow-sm" style={{ background: "var(--panel)", borderColor: "var(--line)", color: "var(--ink)" }}>
          {busy ? <p className="p-6 text-sm " style={{ color: "var(--muted)" }}>পণ্যের তালিকা লোড হচ্ছে...</p> :
            products.length === 0 ? <div className="p-8 text-center"><h2 className="font-semibold">এখনো কোনো পণ্য পাওয়া যায়নি</h2><p className="mt-2 text-sm " style={{ color: "var(--muted)" }}>প্রথম পণ্যটি যোগ করতে “নতুন পণ্য” বাটনে চাপ দিন।</p></div> :
            <div className="divide-y divide-[#edf1ed]">
              {filteredProducts.length === 0 ? <div className="p-8 text-center text-sm " style={{ color: "var(--muted)" }}>ফিল্টারের সাথে মিলছে এমন কোনো পণ্য পাওয়া যায়নি।</div> : filteredProducts.map((product) => (
                <article key={product.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold">{product.name}</h2>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${product.status === "active" ? "bg-green-50 text-green-800" : product.status === "archived" ? "bg-slate-100 text-slate-700" : "bg-amber-50 text-amber-800"}`}>{statusLabel(product.status)}</span>
                    </div>
                    <p className="mt-1 break-all text-xs " style={{ color: "var(--muted)" }}>ID: {product.id}</p>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm " style={{ color: "var(--muted)" }}>
                      <span>{product.productType === "simple" ? "Simple" : "Variable"}</span>
                      {product.productType === "simple" && <span>SKU: {product.sku || "—"}</span>}
                      {product.productType === "simple" && <span>মূল্য: {money(product.salePrice ?? product.price)}</span>}
                      {product.productType === "variable" && <span>ভ্যারিয়েশন: {product.variantCount.toLocaleString("bn-BD")}</span>}
                      <span>উপলভ্য স্টক: {product.stockQuantity.toLocaleString("bn-BD")}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
                    <button
                      type="button"
                      onClick={() => void updateStatus(product.id, product.status === "active" ? "draft" : "active")}
                      disabled={publishingAll || updatingId === product.id}
                      className={`rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50 ${product.status === "active" ? "border border-amber-300 bg-amber-50 text-amber-900" : "bg-[#0b6844] text-white"}`}
                    >
                      {updatingId === product.id ? "অপেক্ষা..." : product.status === "active" ? "Draft করুন" : "প্রকাশ করুন"}
                    </button>
                    <Link href={`/admin/products/${product.id}/edit`} className="rounded-lg border border-[#cbd8cf] px-4 py-2 text-sm font-semibold text-[#0b6844]">সম্পাদনা</Link>
                  </div>
                </article>
              ))}
            </div>
          }
        </section>
        <p className="mt-3 text-xs " style={{ color: "var(--muted)" }}>নিরাপত্তার জন্য এই তালিকা সার্ভার-সাইড Admin SDK দিয়ে লোড হয়। Firestore-এর সাধারণ client read permission পরিবর্তন করা হয়নি।</p>
      </div>
    </main>
  );
}
