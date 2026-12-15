"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from "react";
import Link from "next/link";
import { readCart, removeCartItem, updateCartQuantity, type CartItem } from "@/lib/storefront/cart";

export default function CartPage() {
  const [items, setItems] = useState<CartItem[]>([]);
  useEffect(() => {
    const refresh = () => setItems(readCart());
    refresh();
    window.addEventListener("swopno-cart-updated", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("swopno-cart-updated", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  return <main className="min-h-screen bg-[#f7f5ef] px-4 py-8 text-[#172c27]">
    <div className="mx-auto max-w-3xl">
      <Link href="/shop" className="text-sm font-semibold text-[#0b6844]">← শপে ফিরে যান</Link>
      <h1 className="mt-4 text-2xl font-bold">আপনার শপিং কার্ট</h1>
      {!items.length ? <section className="mt-6 rounded-xl bg-white p-8 text-center">
        <h2 className="font-semibold">কার্ট এখনো খালি</h2>
        <p className="mt-2 text-sm text-[#617169]">পছন্দের পণ্য কার্টে যোগ করে অর্ডার সম্পন্ন করুন।</p>
        <Link href="/shop" className="mt-5 inline-block rounded-lg bg-[#06452f] px-5 py-3 text-sm font-semibold text-white">পণ্য দেখুন</Link>
      </section> : <>
        <div className="mt-5 space-y-3">{items.map((item) => <article key={[item.productId,item.colorId,item.sizeId].join(":")} className="flex gap-3 rounded-xl bg-white p-4 shadow-sm">
          {item.imageUrl ? <img src={item.imageUrl} alt="" className="h-24 w-24 rounded-lg bg-[#f5f6f3] object-contain" /> : <div className="grid h-24 w-24 place-items-center rounded-lg bg-[#f5f6f3] text-xs text-[#617169]">ছবি নেই</div>}
          <div className="min-w-0 flex-1">
            <Link href={"/products/"+encodeURIComponent(item.slug)} className="font-semibold">{item.name}</Link>
            {(item.colorName || item.sizeName) && <p className="mt-1 text-xs text-[#617169]">{[item.colorName,item.sizeName].filter(Boolean).join(" / ")}</p>}
            <p className="mt-1 text-sm font-semibold">৳{item.unitPrice.toLocaleString("bn-BD")}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button type="button" aria-label="পরিমাণ কমান" onClick={() => setItems(updateCartQuantity(item.productId,item.colorId,item.sizeId,item.quantity-1))} disabled={item.quantity<=1} className="h-8 w-8 rounded border disabled:opacity-40">−</button>
              <span className="min-w-6 text-center text-sm">{item.quantity.toLocaleString("bn-BD")}</span>
              <button type="button" aria-label="পরিমাণ বাড়ান" onClick={() => setItems(updateCartQuantity(item.productId,item.colorId,item.sizeId,item.quantity+1))} disabled={item.quantity>=20} className="h-8 w-8 rounded border disabled:opacity-40">+</button>
              <button type="button" onClick={() => setItems(removeCartItem(item.productId,item.colorId,item.sizeId))} className="ml-2 text-xs font-semibold text-red-700">সরিয়ে ফেলুন</button>
            </div>
          </div>
          <strong className="whitespace-nowrap text-sm">৳{(item.unitPrice*item.quantity).toLocaleString("bn-BD")}</strong>
        </article>)}</div>
        <section className="mt-5 rounded-xl bg-white p-5 shadow-sm">
          <div className="flex justify-between text-sm"><span>পণ্যের মোট মূল্য</span><strong>৳{subtotal.toLocaleString("bn-BD")}</strong></div>
          <p className="mt-2 text-xs text-[#617169]">ডেলিভারি চার্জ Checkout-এ ঠিকানা ও এলাকা অনুযায়ী যোগ হবে।</p>
          <Link href="/checkout?cart=1" className="mt-4 block rounded-lg bg-[#06452f] px-5 py-3 text-center text-sm font-semibold text-white">Checkout-এ এগিয়ে যান</Link>
        </section>
      </>}
    </div>
  </main>;
}
