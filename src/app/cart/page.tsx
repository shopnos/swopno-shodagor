"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from "react";
import Link from "next/link";
import { readCart, removeCartItem, updateCartQuantity, type CartItem } from "@/lib/storefront/cart";
import { StoreHeader, StoreFooter } from "@/components/storefront/site-chrome";

function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

export default function CartPage() {
  const [items, setItems] = useState<CartItem[]>([]); const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    const refresh = () => setItems(readCart());
    const id = window.requestAnimationFrame(() => { refresh(); setHydrated(true); });
    window.addEventListener("swopno-cart-updated", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("swopno-cart-updated", refresh);
      window.removeEventListener("storage", refresh); window.cancelAnimationFrame(id);
    };
  }, []);
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  return <><StoreHeader /><main className="min-h-screen bg-[#f7f5ef] dark:bg-[#0e1714] px-4 py-8 text-[#172c27] dark:text-[#f3f7f4]">
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-2"><Link href="/shop" className="text-sm font-semibold text-[#0b6844]">← শপে ফিরে যান</Link><Link href="/order-tracking" className="text-xs font-semibold text-[#617169] dark:text-[#b4c4bc] hover:underline">অর্ডার ট্র্যাক</Link></div>
      <h1 className="mt-4 text-2xl font-bold text-[#172c27] dark:text-[#f3f7f4]">আপনার শপিং কার্ট</h1>
      {!hydrated ? <section className="mt-6 rounded-xl border p-8 text-center" style={{ background: "var(--panel)", borderColor: "var(--line)" }}><p className="text-sm" style={{ color: "var(--muted)" }}>কার্ট লোড হচ্ছে...</p></section> : !items.length ? <section className="mt-6 rounded-xl border p-8 text-center" style={{ background: "var(--panel)", borderColor: "var(--line)" }}>
        <h2 className="font-semibold" style={{ color: "var(--ink)" }}>কার্ট এখনো খালি</h2>
        <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>পছন্দের পণ্য কার্টে যোগ করে অর্ডার সম্পন্ন করুন।</p>
        <Link href="/shop" className="mt-5 inline-block rounded-lg bg-[#06452f] px-5 py-3 text-sm font-semibold text-white">পণ্য দেখুন</Link>
      </section> : <>
        <div className="mt-5 space-y-3">{items.map((item) => <article key={[item.productId,item.colorId,item.sizeId].join(":")} className="flex gap-3 rounded-xl bg-white dark:bg-[#132920] border border-[var(--border)] p-4 shadow-sm">
          {item.imageUrl ? <img src={item.imageUrl} alt={decodeHtmlEntities(item.name)} className="h-24 w-24 rounded-lg bg-[#f5f6f3] object-contain" /> : <div className="grid h-24 w-24 place-items-center rounded-lg bg-[#f5f6f3] text-xs text-[#617169] dark:text-[#b4c4bc]">ছবি নেই</div>}
          <div className="min-w-0 flex-1">
            <Link href={"/products/"+encodeURIComponent(item.slug)} className="font-semibold text-[#172c27] dark:text-[#f3f7f4]">{decodeHtmlEntities(item.name)}</Link>
            {(item.colorName || item.sizeName) && <p className="mt-1 text-xs text-[#617169] dark:text-[#b4c4bc]">{[item.colorName,item.sizeName].filter(Boolean).join(" / ")}</p>}
            <p className="mt-1 text-sm font-semibold" style={{ color: "var(--price-color)" }}>৳{item.unitPrice.toLocaleString("bn-BD")}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button type="button" aria-label="পরিমাণ কমান" onClick={() => setItems(updateCartQuantity(item.productId,item.colorId,item.sizeId,item.quantity-1))} disabled={item.quantity<=1} className="h-8 w-8 rounded border disabled:opacity-40">−</button>
              <span className="min-w-6 text-center text-sm">{item.quantity.toLocaleString("bn-BD")}</span>
              <button type="button" aria-label="পরিমাণ বাড়ান" onClick={() => setItems(updateCartQuantity(item.productId,item.colorId,item.sizeId,item.quantity+1))} disabled={item.quantity>=20} className="h-8 w-8 rounded border disabled:opacity-40">+</button>
              <button type="button" onClick={() => setItems(removeCartItem(item.productId,item.colorId,item.sizeId))} className="ml-2 text-xs font-semibold text-red-700">সরিয়ে ফেলুন</button>
            </div>
          </div>
          <strong className="whitespace-nowrap text-sm" style={{ color: "var(--price-color)" }}>৳{(item.unitPrice*item.quantity).toLocaleString("bn-BD")}</strong>
        </article>)}</div>
        <section className="mt-5 rounded-xl bg-white dark:bg-[#132920] border border-[var(--border)] p-5 shadow-sm">
          <div className="flex justify-between text-sm"><span className="text-[#172c27] dark:text-[#f3f7f4]">পণ্যের মোট মূল্য</span><strong style={{ color: "var(--price-color)" }}>৳{subtotal.toLocaleString("bn-BD")}</strong></div>
          <p className="mt-2 text-xs text-[#617169] dark:text-[#b4c4bc]">ডেলিভারি চার্জ Checkout-এ ঠিকানা ও এলাকা অনুযায়ী যোগ হবে।</p>
          <Link href="/checkout?cart=1" className="mt-4 block rounded-lg bg-[#06452f] px-5 py-3 text-center text-sm font-semibold text-white">Checkout-এ এগিয়ে যান</Link>
        </section>
      </>}
    </div>
  </main><StoreFooter /></>;
}
