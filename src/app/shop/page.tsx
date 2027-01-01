"use client";
/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

type SortOption = "default" | "price_asc" | "price_desc" | "newest";

type StoreProduct = {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  categoryName: string;
  productType: "simple" | "variable";
  imageUrl: string | null;
  price: number;
  salePrice?: number;
  discountPercent?: number;
  stock: number;
  createdAt?: string | number | { seconds?: number; _seconds?: number } | null;
};

function decodeHtmlEntities(str: string): string {
  if (!str) return "";
  return str
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&#x27;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&nbsp;/gi, " ");
}

function normalizeProduct(raw: StoreProduct): StoreProduct {
  return {
    ...raw,
    name: decodeHtmlEntities(raw.name ?? ""),
    categoryName: decodeHtmlEntities(raw.categoryName ?? ""),
  };
}

function getCreatedAtMs(value: StoreProduct["createdAt"]): number {
  if (!value) return 0;
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (typeof value === "object") {
    const secs =
      typeof value.seconds === "number"
        ? value.seconds
        : typeof value._seconds === "number"
          ? value._seconds
          : 0;
    return Number.isFinite(secs) ? secs * 1000 : 0;
  }
  return 0;
}

function readCartCount(): number {
  if (typeof window === "undefined") return 0;
  try {
    const candidateKeys = [
      "siyabah-shop-cart",
      "siyabah_cart",
      "storefront_cart",
      "cart_items",
      "cart",
    ];
    for (const key of candidateKeys) {
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const parsed: unknown = JSON.parse(raw);
      const list = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === "object" && Array.isArray((parsed as { items?: unknown[] }).items)
          ? (parsed as { items: unknown[] }).items
          : null;
      if (list) {
        return list.reduce<number>((sum, item) => {
          if (item && typeof item === "object") {
            const qty = Number(
              (item as { quantity?: unknown; qty?: unknown }).quantity ??
                (item as { qty?: unknown }).qty ??
                1
            );
            return sum + (Number.isFinite(qty) && qty > 0 ? qty : 0);
          }
          return sum;
        }, 0);
      }
    }
  } catch {
    return 0;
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
  const [inStockOnly, setInStockOnly] = useState(false);
  const [onSaleOnly, setOnSaleOnly] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const paramCategory = new URLSearchParams(window.location.search).get("category");
      if (paramCategory && paramCategory.trim()) {
       window.requestAnimationFrame(() =>  setCategory(decodeHtmlEntities(paramCategory.trim())));
      } const paramQ = new URLSearchParams(window.location.search).get("q"); if (paramQ && paramQ.trim()) { window.requestAnimationFrame(() => setSearch(decodeHtmlEntities(paramQ.trim()))); }
    } catch {
      // ignore invalid URL search params
    }
  }, []);

  useEffect(() => {
    const syncCart = () => setCartCount(readCartCount());
    syncCart();
    window.addEventListener("storage", syncCart);
    window.addEventListener("focus", syncCart);
    window.addEventListener("swopno-cart-updated", syncCart);
    return () => {
      window.removeEventListener("storage", syncCart);
      window.removeEventListener("focus", syncCart);
      window.removeEventListener("swopno-cart-updated", syncCart);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/store/products", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "পণ্যের তালিকা লোড হয়নি।");
        if (!cancelled) {
          const incoming: StoreProduct[] = Array.isArray(data.products)
            ? data.products.map(normalizeProduct)
            : [];
          setProducts(incoming);
          setHasMore(Boolean(data.hasMore));
          setNextCursor(typeof data.nextCursor === "string" ? data.nextCursor : null);
        }
      })
      .catch((cause) => {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : "পণ্য লোড করা যায়নি।");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const loadMore = useCallback(async () => {
    if (!hasMore || !nextCursor || loadingMore) return;
    setLoadingMore(true);
    setLoadMoreError(null);
    try {
      const response = await fetch(
        `/api/store/products?cursor=${encodeURIComponent(nextCursor)}`,
        { cache: "no-store" }
      );
      if (!response.ok) throw new Error("আরও পণ্য লোড করা যায়নি। আবার চেষ্টা করুন।");
      const data = await response.json();
      const incoming: StoreProduct[] = Array.isArray(data.products)
        ? data.products.map(normalizeProduct)
        : [];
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
  }, [hasMore, nextCursor, loadingMore]);

  useEffect(() => {
    if (!hasMore || !nextCursor || loadingMore) return;
    const node = sentinelRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void loadMore();
        }
      },
      { rootMargin: "240px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, nextCursor, loadingMore, loadMore]);

  const categories = useMemo(
    () => ["সব", ...new Set(products.map((item) => item.categoryName).filter(Boolean))],
    [products]
  );

  const visible = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("bn");
    const filtered = products.filter((item) => {
      const matchCategory = category === "সব" || item.categoryName === category;
      const matchSearch =
        !query ||
        item.name.toLocaleLowerCase("bn").includes(query) ||
        item.shortDescription.toLocaleLowerCase("bn").includes(query);
      const matchStock = !inStockOnly || item.stock > 0;
      const hasDiscount =
        (item.discountPercent !== undefined && item.discountPercent > 0) ||
        (item.salePrice !== undefined && item.price > item.salePrice);
      const matchSale = !onSaleOnly || hasDiscount;
      return matchCategory && matchSearch && matchStock && matchSale;
    });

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
  }, [products, category, search, sortBy, inStockOnly, onSaleOnly]);

  const hasActiveFilter =
    search.trim() !== "" ||
    category !== "সব" ||
    sortBy !== "default" ||
    inStockOnly ||
    onSaleOnly;

  function resetFilters() {
    setSearch("");
    setCategory("সব");
    setSortBy("default");
    setInStockOnly(false);
    setOnSaleOnly(false);
  }

  return (
    <main className="min-h-screen bg-[#f7f5ef] px-2.5 py-4 text-[#172c27] dark:bg-[#0f1714] dark:text-[#edf3ef] sm:px-4 sm:py-6">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-start justify-between gap-2 sm:items-center sm:gap-3">
          <div className="min-w-0">
            <Link
              href="/"
              className="text-xs font-semibold text-[#0b6844] hover:underline dark:text-[#7ee0b4] sm:text-sm"
            >
              ← Siyabah Yasmin
            </Link>
            <h1 className="mt-1 text-lg font-bold leading-tight sm:mt-2 sm:text-2xl">
              সব পণ্য
            </h1>
            <p className="mt-0.5 text-[11px] text-[#617169] dark:text-[#9cb0a7] sm:text-sm">
              পছন্দের পণ্য বেছে নিন, কার্টে যোগ করুন, তারপর COD-তে অর্ডার করুন।
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Link
              href="/cart"
              className="shop-compact-btn inline-flex items-center gap-1 rounded-lg border border-[#d6ddd8] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#172c27] shadow-xs transition hover:border-[#06452f] dark:border-[#2a3b34] dark:bg-[#16211d] dark:text-[#edf3ef] sm:px-3.5 sm:py-2 sm:text-sm"
            >
              <span>কার্ট</span>
              {cartCount > 0 ? (
                <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[#06452f] px-1.5 py-0.5 text-[10px] font-bold leading-none text-white dark:bg-[#f6df9a] dark:text-[#10241d]">
                  {cartCount.toLocaleString("bn-BD")}
                </span>
              ) : null}
            </Link>
            <Link
              href="/order-tracking"
              className="shop-compact-btn rounded-lg border border-[#d6ddd8] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#172c27] shadow-xs transition hover:border-[#06452f] dark:border-[#2a3b34] dark:bg-[#16211d] dark:text-[#edf3ef] sm:px-3.5 sm:py-2 sm:text-sm"
            >
              অর্ডার ট্র্যাক
            </Link>
          </div>
        </header>

        <section className="mt-3 space-y-2 rounded-xl border border-[#e3e7e2] bg-white p-2.5 shadow-xs dark:border-[#24342d] dark:bg-[#16211d] sm:mt-4 sm:space-y-2.5 sm:p-3.5">
          {/* Search box with clear button */}
          <div className="relative">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="পণ্যের নাম দিয়ে খুঁজুন..."
              className="shop-compact-input w-full rounded-lg border border-[#d6ddd8] bg-[#fafbf9] py-1.5 pl-3 pr-8 text-xs text-[#172c27] outline-none focus:border-[#06452f] dark:border-[#2a3b34] dark:bg-[#101916] dark:text-[#edf3ef] sm:py-2 sm:text-sm"
            />
            {search ? (
              <button
                type="button"
                aria-label="সার্চ মুছুন"
                onClick={() => setSearch("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full px-1.5 py-0.5 text-sm font-bold leading-none text-[#617169] hover:bg-[#e9edea] hover:text-[#172c27] dark:text-[#9cb0a7] dark:hover:bg-[#24342d] dark:hover:text-white"
              >
                ×
              </button>
            ) : null}
          </div>

          {/* Category & Sort dropdowns in a single compact row */}
          <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
            <select
              aria-label="ক্যাটাগরি ফিল্টার"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="shop-compact-select w-full truncate rounded-lg border border-[#d6ddd8] bg-[#fafbf9] px-2 py-1.5 text-xs text-[#172c27] outline-none focus:border-[#06452f] dark:border-[#2a3b34] dark:bg-[#101916] dark:text-[#edf3ef] sm:px-3 sm:py-2 sm:text-sm"
            >
              <option value="সব">সব ক্যাটাগরি</option>
              {categories
                .filter((item) => item !== "সব")
                .map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
            </select>
            <select
              aria-label="পণ্য সাজানোর ক্রম"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value as SortOption)}
              className="shop-compact-select w-full truncate rounded-lg border border-[#d6ddd8] bg-[#fafbf9] px-2 py-1.5 text-xs text-[#172c27] outline-none focus:border-[#06452f] dark:border-[#2a3b34] dark:bg-[#101916] dark:text-[#edf3ef] sm:px-3 sm:py-2 sm:text-sm"
            >
              <option value="default">সাজান: ডিফল্ট</option>
              <option value="price_asc">দাম: কম থেকে বেশি</option>
              <option value="price_desc">দাম: বেশি থেকে কম</option>
              <option value="newest">নতুন পণ্য আগে</option>
            </select>
          </div>

          {/* 1-tap horizontal scrollable category chips */}
          {categories.length > 1 ? (
            <div className="flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {categories.map((item) => {
                const active = category === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setCategory(item)}
                    className={
                      active
                        ? "shrink-0 whitespace-nowrap rounded-full border border-[#06452f] bg-[#06452f] px-2.5 py-1 text-[11px] font-semibold text-white dark:border-[#f6df9a] dark:bg-[#f6df9a] dark:text-[#10241d]"
                        : "shrink-0 whitespace-nowrap rounded-full border border-[#d6ddd8] bg-[#fafbf9] px-2.5 py-1 text-[11px] font-medium text-[#344941] hover:border-[#06452f] dark:border-[#2a3b34] dark:bg-[#101916] dark:text-[#c9d7d0]"
                    }
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          ) : null}

          {/* Toggle chips, counter & reset button */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                aria-pressed={inStockOnly}
                onClick={() => setInStockOnly((prev) => !prev)}
                className={
                  inStockOnly
                    ? "rounded-full border border-emerald-700 bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white dark:border-emerald-400 dark:bg-emerald-500/25 dark:text-emerald-200"
                    : "rounded-full border border-[#d6ddd8] bg-white px-2.5 py-1 text-[11px] font-medium text-[#344941] hover:border-emerald-700 dark:border-[#2a3b34] dark:bg-[#101916] dark:text-[#c9d7d0]"
                }
              >
                স্টকে আছে
              </button>
              <button
                type="button"
                aria-pressed={onSaleOnly}
                onClick={() => setOnSaleOnly((prev) => !prev)}
                className={
                  onSaleOnly
                    ? "rounded-full border border-[#b42318] bg-[#b42318] px-2.5 py-1 text-[11px] font-semibold text-white dark:border-rose-400 dark:bg-rose-500/25 dark:text-rose-200"
                    : "rounded-full border border-[#d6ddd8] bg-white px-2.5 py-1 text-[11px] font-medium text-[#344941] hover:border-[#b42318] dark:border-[#2a3b34] dark:bg-[#101916] dark:text-[#c9d7d0]"
                }
              >
                ছাড়ের পণ্য
              </button>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-[#617169] dark:text-[#9cb0a7] sm:text-xs">
              <span>{visible.length.toLocaleString("bn-BD")}টি পণ্য দেখাচ্ছে</span>
              {hasActiveFilter || (!loading && visible.length === 0) ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="font-semibold text-[#b42318] underline underline-offset-2 hover:text-[#8a1911] dark:text-rose-300"
                >
                  রিসেট
                </button>
              ) : null}
            </div>
          </div>
        </section>

        {error && (
          <p
            role="alert"
            className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-700 dark:bg-red-950/50 dark:text-red-200 sm:text-sm"
          >
            {error}
          </p>
        )}

        {loading ? (
          <p className="mt-6 text-center text-sm text-[#617169] dark:text-[#9cb0a7]">
            পণ্য লোড হচ্ছে...
          </p>
        ) : !visible.length ? (
          <div className="mt-5 rounded-xl border border-[#e3e7e2] bg-white p-6 text-center dark:border-[#24342d] dark:bg-[#16211d] sm:p-8">
            <p className="text-sm text-[#617169] dark:text-[#9cb0a7]">
              এই অনুসন্ধানে কোনো পণ্য পাওয়া যায়নি।
            </p>
            {hasActiveFilter ? (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 rounded-lg bg-[#06452f] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#085c3e] dark:bg-[#f6df9a] dark:text-[#10241d]"
              >
                ফিল্টার রিসেট করুন
              </button>
            ) : null}
          </div>
        ) : (
          <>
            <section className="mt-3 grid grid-cols-2 gap-2.5 sm:mt-4 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
              {visible.map((product) => (
                <article
                  key={product.id}
                  className="overflow-hidden rounded-xl border border-[#e3e7e2] bg-white shadow-xs transition hover:shadow-md dark:border-[#24342d] dark:bg-[#16211d]"
                >
                  <Link
                    href={"/products/" + encodeURIComponent(product.slug)}
                    className="flex h-full flex-col"
                  >
                    <div className="relative aspect-square w-full overflow-hidden bg-[#f2f3ef] dark:bg-[#1a2420]">
                      {product.discountPercent && product.discountPercent > 0 ? (
                        <span className="absolute left-1.5 top-1.5 z-10 rounded-full bg-[#b42318] px-1.5 py-0.5 text-[10px] font-bold text-white shadow-xs sm:left-2 sm:top-2 sm:px-2 sm:text-[11px]">
                          -{product.discountPercent.toLocaleString("bn-BD")}%
                        </span>
                      ) : null}
                      {product.imageUrl ? (
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="h-full w-full object-cover transition duration-300 hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="grid h-full w-full place-items-center text-xs text-[#75827a] dark:text-[#8ea39a]">
                          ছবি নেই
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-2.5 sm:p-3">
                      {product.categoryName ? (
                        <span className="mb-1 inline-block w-fit max-w-full truncate rounded bg-[#eef4f0] px-1.5 py-0.5 text-[10px] font-medium text-[#2d5243] dark:bg-[#21332c] dark:text-[#9dd9be]">
                          {product.categoryName}
                        </span>
                      ) : null}
                      <h2 className="line-clamp-2 min-h-[2.25rem] text-xs font-semibold leading-snug text-[#172c27] dark:text-[#edf3ef] sm:min-h-[2.5rem] sm:text-sm">
                        {product.name}
                      </h2>
                      <div className="mt-1.5 flex flex-wrap items-baseline gap-1.5">
                        <p
                          className="text-base font-extrabold text-[#06452f] dark:text-[#f6df9a] sm:text-lg"
                          style={{ color: "var(--price-color)" }}
                        >
                          ৳{(product.salePrice ?? product.price).toLocaleString("bn-BD")}
                        </p>
                        {product.salePrice !== undefined && product.price > product.salePrice && (
                          <del className="text-[11px] text-[#75827a] dark:text-[#8ea39a] sm:text-xs">
                            ৳{product.price.toLocaleString("bn-BD")}
                          </del>
                        )}
                      </div>
                      <p
                        className={
                          product.stock > 0
                            ? "mt-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 sm:text-xs"
                            : "mt-0.5 text-[11px] font-medium text-red-700 dark:text-red-400 sm:text-xs"
                        }
                      >
                        {product.stock > 0 ? "স্টকে আছে" : "স্টক নেই"}
                      </p>
                      <div className="mt-auto pt-2">
                        <div className="w-full rounded-lg bg-[#06452f] py-1.5 text-center text-[11px] font-bold text-white transition hover:bg-[#085c3e] dark:bg-[#1f6e4f] dark:hover:bg-[#25805c] sm:py-2 sm:text-xs">
                          বিস্তারিত ও অর্ডার
                        </div>
                      </div>
                    </div>
                  </Link>
                </article>
              ))}
            </section>

            {/* Auto-load sentinel for infinite scroll */}
            {hasMore && (
              <div ref={sentinelRef} className="mt-6 flex flex-col items-center gap-2">
                {loadMoreError ? (
                  <p className="text-xs text-[#b42318] dark:text-rose-300">
                    {loadMoreError}
                  </p>
                ) : null}
                {loadingMore ? (
                  <div className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-medium text-[#172c27] shadow-xs dark:bg-[#16211d] dark:text-[#edf3ef]">
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#06452f] border-t-transparent dark:border-[#f6df9a] dark:border-t-transparent" />
                    <span>আরও পণ্য লোড হচ্ছে...</span>
                  </div>
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={loadingMore}
                    onClick={() => void loadMore()}
                  >
                    আরও দেখুন
                  </Button>
                )}
              </div>
            )}
          </>
        )}

        <footer className="luxury-footer mt-10">
          <div className="luxury-footer-grid">
            <div className="luxury-footer-brand">
              <p className="text-lg font-bold text-[#f6df9a]">Siyabah Yasmin</p>
              <p className="luxury-footer-desc">
                ক্যাশ অন ডেলিভারি · দ্রুত হোম ডেলিভারি · ৩ দিনে সহজ রিটার্ন।
              </p>
            </div>
            <div className="luxury-footer-col">
              <h3 className="luxury-footer-title">প্রয়োজনীয় লিংক</h3>
              <nav className="luxury-footer-links" aria-label="তথ্য ও নীতিমালা">
                <Link href="/">হোম</Link>
                <Link href="/cart">শপিং কার্ট</Link>
                <Link href="/order-tracking">অর্ডার ট্র্যাক</Link>
                <Link href="/account">অ্যাকাউন্ট</Link>
                <Link href="/about">আমাদের সম্পর্কে</Link>
                <Link href="/contact">যোগাযোগ</Link>
                <Link href="/return-policy">রিটার্ন নীতি</Link>
                <Link href="/privacy-policy">প্রাইভেসি পলিসি</Link>
                <Link href="/terms">শর্তাবলি</Link>
              </nav>
            </div>
          </div>
          <div className="luxury-footer-bottom">
            <span>© {new Date().getFullYear()} সিয়াবাহ ইয়াসমিন (Siyabah Yasmin)</span>
            <span>ঢাকা, বাংলাদেশ</span>
          </div>
        </footer>
      </div>
    </main>
  );
}
