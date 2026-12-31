"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

type SortOption = "default" | "price_asc" | "price_desc" | "newest";

type StoreProduct = {
  id: string; slug: string; name: string; shortDescription: string; categoryName: string;
  productType: "simple" | "variable"; imageUrl: string | null; price: number; salePrice?: number; discountPercent?: number; stock: number;
  createdAt?: string | number | { seconds?: number; _seconds?: number } | null;
};

function getCreatedAtMs(value: StoreProduct["createdAt"]): number {
  if (!value) return 0;
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (typeof value === "object") {
    const secs = typeof value.seconds === "number" ? value.seconds : typeof value._seconds === "number" ? value._seconds : 0;
    return Number.isFinite(secs) ? secs * 1000 : 0;
  }
  return 0;
}

export default function ShopPage() {
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("সব");
  const [sortBy, setSortBy] = useState<SortOption>("default");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let cancelled = false;
    fetch("/api/store/products", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "পণ্যের তালিকা লোড হয়নি।");
        if (!cancelled) {
          setProducts(data.products ?? []);
          setHasMore(Boolean(data.hasMore));
          setNextCursor(typeof data.nextCursor === "string" ? data.nextCursor : null);
        }
      })
      .catch((cause) => { if (!cancelled) setError(cause instanceof Error ? cause.message : "পণ্য লোড করা যায়নি।"); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);
  async function loadMore() {
    if (!hasMore || !nextCursor || loadingMore) return;
    setLoadingMore(true);
    setLoadMoreError(null);
    try {
      const response = await fetch(`/api/store/products?cursor=${encodeURIComponent(nextCursor)}`, { cache: "no-store" });
      if (!response.ok) throw new Error("আরও পণ্য লোড করা যায়নি। আবার চেষ্টা করুন।");
      const data = await response.json();
      const incoming: StoreProduct[] = Array.isArray(data.products) ? data.products : [];
      setProducts((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...incoming.filter((p) => !seen.has(p.id))];
      });
      setHasMore(Boolean(data.hasMore));
      setNextCursor(typeof data.nextCursor === "string" ? data.nextCursor : null);
    } catch {
      setLoadMoreError("আরও পণ্য লোড করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setLoadingMore(false);
    }
  }
  const categories = useMemo(() => ["সব", ...new Set(products.map((item) => item.categoryName).filter(Boolean))], [products]);
  const visible = useMemo(() => {
    const filtered = products.filter((item) =>
      (category === "সব" || item.categoryName === category) &&
      (item.name.toLocaleLowerCase("bn").includes(search.toLocaleLowerCase("bn")) ||
        item.shortDescription.toLocaleLowerCase("bn").includes(search.toLocaleLowerCase("bn")))
    );
    if (sortBy === "default") return filtered;
    const sorted = [...filtered];
    if (sortBy === "price_asc") {
      sorted.sort((a, b) => (a.salePrice ?? a.price) - (b.salePrice ?? b.price));
    } else if (sortBy === "price_desc") {
      sorted.sort((a, b) => (b.salePrice ?? b.price) - (a.salePrice ?? a.price));
    } else if (sortBy === "newest") {
      sorted.sort((a, b) => getCreatedAtMs(b.createdAt) - getCreatedAtMs(a.createdAt));
    }
    return sorted;
  }, [products, category, search, sortBy]);
  return <main className="min-h-screen bg-[#f7f5ef] px-4 py-7 text-[#172c27]">
    <div className="mx-auto max-w-6xl">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div><Link href="/" className="text-sm font-semibold text-[#0b6844]">← Siyabah Yasmin</Link><h1 className="mt-3 text-2xl font-bold">সব পণ্য</h1><p className="mt-1 text-sm text-[#617169]">পছন্দের পণ্য বেছে নিন, কার্টে যোগ করুন, তারপর COD-তে অর্ডার করুন।</p></div>
        <div className="flex gap-2"><Link href="/cart" className="shop-compact-btn rounded-lg border bg-white px-3 py-2 text-xs font-semibold sm:px-4 sm:text-sm">কার্ট</Link><Link href="/order-tracking" className="shop-compact-btn rounded-lg border bg-white px-3 py-2 text-xs font-semibold sm:px-4 sm:text-sm">অর্ডার ট্র্যাক</Link></div>
      </header>
      <section className="mt-5 flex flex-wrap gap-2 rounded-xl bg-white p-3 sm:gap-3 sm:p-4">
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="পণ্যের নাম দিয়ে খুঁজুন" className="shop-compact-input min-w-[200px] flex-1 rounded-lg border px-3 py-2 text-xs sm:p-3 sm:text-sm" />
        <select value={category} onChange={(event) => setCategory(event.target.value)} className="shop-compact-select rounded-lg border px-3 py-2 text-xs sm:p-3 sm:text-sm"><option value="সব">সব ক্যাটাগরি</option>{categories.filter((item) => item !== "সব").map((item) => <option key={item} value={item}>{item}</option>)}</select>
        <select aria-label="পণ্য সাজানোর ক্রম" value={sortBy} onChange={(event) => setSortBy(event.target.value as SortOption)} className="shop-compact-select rounded-lg border px-3 py-2 text-xs sm:p-3 sm:text-sm">
          <option value="default">সাজান: ডিফল্ট</option>
          <option value="price_asc">দাম: কম থেকে বেশি</option>
          <option value="price_desc">দাম: বেশি থেকে কম</option>
          <option value="newest">নতুন পণ্য আগে</option>
        </select>
      </section>
      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {loading ? <p className="mt-6 text-sm">পণ্য লোড হচ্ছে...</p> : !visible.length ? <p className="mt-6 rounded-xl bg-white p-8 text-center text-sm text-[#617169]">এই অনুসন্ধানে কোনো পণ্য পাওয়া যায়নি।</p> :
        <><section className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{visible.map((product) => <article key={product.id} className="overflow-hidden rounded-xl bg-white shadow-sm">
          <Link href={"/products/"+encodeURIComponent(product.slug)} className="block">
            <div className="relative aspect-square bg-[#f2f3ef]">{product.discountPercent && product.discountPercent > 0 ? (<span className="absolute left-2 top-2 rounded-full bg-[#b42318] px-2 py-0.5 text-[11px] font-bold text-white">-{product.discountPercent.toLocaleString("bn-BD")}%</span>) : null}{product.imageUrl ? <img src={product.imageUrl} alt={product.name} className="h-full w-full object-contain" /> : <div className="grid h-full place-items-center text-xs text-[#75827a]">ছবি নেই</div>}</div>
            <div className="p-3"><h2 className="line-clamp-2 min-h-10 text-sm font-semibold">{product.name}</h2><div className="mt-2 flex flex-wrap items-center gap-1.5"><p className="text-sm font-bold text-[var(--price-color)]">৳{(product.salePrice ?? product.price).toLocaleString("bn-BD")}</p>{product.salePrice !== undefined && product.price > product.salePrice && (<del className="text-xs text-[var(--muted)]">৳{product.price.toLocaleString("bn-BD")}</del>)}</div><p className={product.stock > 0 ? "mt-1 text-xs text-green-700" : "mt-1 text-xs text-red-700"}>{product.stock > 0 ? "স্টকে আছে" : "স্টক নেই"}</p><div className="mt-2.5 w-full rounded-lg bg-[#06452f] py-2 text-center text-xs font-bold text-white sm:text-sm">বিস্তারিত ও অর্ডার</div></div>
          </Link>
        </article>)}</section>
        {hasMore && (
          <div className="mt-8 flex flex-col items-center gap-2">
            {loadMoreError && <p className="text-xs text-[#b42318]">{loadMoreError}</p>}
            <Button variant="secondary" size="lg" disabled={loadingMore} onClick={loadMore}>
              {loadingMore ? "লোড হচ্ছে..." : "আরও দেখুন"}
            </Button>
          </div>
        )}</>}
    </div>
  </main>;
}
