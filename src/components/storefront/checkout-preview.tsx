"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import type { Product } from "@/types/catalog";
import { CartCheckout } from "@/components/storefront/cart-checkout";
import { getAvailableColorSizeStock } from "@/lib/catalog/validation";

const delivery = { dhaka: 70, nearby: 100, outside: 120 } as const;

function SingleProductCheckout() {
  const params = useSearchParams();
  const productId = params.get("productId") ?? "";
  const slug = params.get("slug") ?? "";
  const colorId = params.get("colorId") ?? "";
  const sizeId = params.get("sizeId") ?? "";
  const quantity = Number(params.get("quantity") ?? "1");
  const [product, setProduct] = useState<Product | null>(null);
  const [requestId] = useState(() => crypto.randomUUID());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [zone, setZone] = useState<keyof typeof delivery>("dhaka");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState<{ orderNumber: string; total: number } | null>(null);

  const invalidSelection = !productId || !slug || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 20;

  useEffect(() => {
    if (invalidSelection) return;
    let cancelled = false;
    fetch("/api/store/products/" + encodeURIComponent(slug), { cache: "no-store" })
      .then(async (r) => { if (!r.ok) throw new Error("পণ্যটি পাওয়া যাচ্ছে না।"); return r.json(); })
      .then((data) => { if (!cancelled && data.product?.id === productId) setProduct(data.product as Product); else if (!cancelled) setError("পণ্যের তথ্য মেলেনি।"); })
      .catch((cause) => { if (!cancelled) setError(cause instanceof Error ? cause.message : "পণ্য লোড করা যায়নি।"); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [productId, slug, quantity, invalidSelection]);

  const color = product?.colors?.find((item) => item.id === colorId);
  const size = color?.sizes.find((item) => item.id === sizeId);
  const stock = !product ? 0 : product.productType === "simple"
    ? Math.max(0, (product.stockQuantity ?? 0) - (product.reservedQuantity ?? 0))
    : color && size ? getAvailableColorSizeStock(color, size) : 0;
  const unitPrice = !product ? 0 : product.productType === "simple"
    ? (product.salePrice ?? product.price ?? 0)
    : color && size ? (size.salePrice ?? color.salePrice ?? size.price ?? color.price ?? 0) : 0;
  const subtotal = unitPrice * quantity;
  const total = subtotal + delivery[zone];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!product || quantity > stock || (product.productType === "variable" && (!color || !size))) {
      setError("নির্বাচিত পণ্যের স্টক বা ভ্যারিয়েশন আর পাওয়া যাচ্ছে না।"); return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId, productId, colorId, sizeId, quantity, customerName: name, phone, address, deliveryZone: zone, note }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "অর্ডার গ্রহণ করা যায়নি।");
      setConfirmed(result.order);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "অর্ডার গ্রহণ করা যায়নি।"); }
    finally { setBusy(false); }
  }

  if (invalidSelection) return <main className="mx-auto min-h-screen max-w-xl p-8 text-center"><p>পণ্যের নির্বাচন সঠিক নয়। পণ্যের পেজ থেকে আবার নির্বাচন করুন।</p><Link href="/">হোম পেজে ফিরুন</Link></main>;
  if (loading) return <main className="mx-auto min-h-screen max-w-xl p-8 text-center">পণ্যের তথ্য যাচাই হচ্ছে...</main>;
  if (confirmed) return <main className="mx-auto min-h-screen max-w-xl bg-white px-5 py-12 text-[#172c27]"><section className="rounded-2xl border border-[#dce8df] p-6"><h1 className="text-2xl font-bold">অর্ডার গ্রহণ করা হয়েছে</h1><p className="mt-3">অর্ডার নম্বর: <strong>{confirmed.orderNumber}</strong></p><p className="mt-2">সর্বমোট: <strong>৳{confirmed.total.toLocaleString("bn-BD")}</strong></p><p className="mt-4 text-sm leading-7">পণ্য হাতে পেয়ে দেখে তারপর মূল্য পরিশোধ করবেন। অর্ডার নিশ্চিত করতে আমাদের প্রতিনিধি প্রয়োজনে যোগাযোগ করবেন।</p><Link href="/" className="mt-6 inline-block rounded-lg bg-[#06452f] px-5 py-3 font-semibold text-white">শপে ফিরে যান</Link></section></main>;
  if (!product) return <main className="mx-auto min-h-screen max-w-xl p-8 text-center"><p role="alert">{error}</p><Link href="/">হোম পেজে ফিরুন</Link></main>;

  return <main className="mx-auto min-h-screen max-w-xl bg-white px-5 py-10 text-[#172c27]">
    <Link href="/" className="text-sm font-semibold text-[#0b6844]">← Siyabah Yasmin</Link>
    <h1 className="mt-6 text-2xl font-bold">অর্ডার সম্পন্ন করুন</h1>
    <section className="mt-5 rounded-xl border border-[#e6e9e2] p-4"><h2 className="font-semibold">{product.name}</h2>
      {product.productType === "variable" && <p className="mt-1 text-sm text-[#617169]">{color?.name ?? "রঙ পাওয়া যায়নি"} / {size?.size ?? "সাইজ পাওয়া যায়নি"}</p>}
      <p className="mt-2 text-sm">পরিমাণ: {quantity} × ৳{unitPrice.toLocaleString("bn-BD")}</p><p className="mt-1 text-sm">উপলভ্য স্টক: {stock.toLocaleString("bn-BD")}</p></section>
    <form onSubmit={submit} className="mt-5 space-y-4">
      <label className="block text-sm font-medium">আপনার নাম<input className="mt-1 w-full rounded-lg border p-3" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label className="block text-sm font-medium">মোবাইল নম্বর<input className="mt-1 w-full rounded-lg border p-3" required inputMode="tel" maxLength={20} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX" /></label>
      <label className="block text-sm font-medium">সম্পূর্ণ ঠিকানা<textarea className="mt-1 w-full rounded-lg border p-3" required maxLength={500} rows={3} value={address} onChange={(e) => setAddress(e.target.value)} /></label>
      <label className="block text-sm font-medium">ডেলিভারি এলাকা<select className="mt-1 w-full rounded-lg border p-3" value={zone} onChange={(e) => setZone(e.target.value as keyof typeof delivery)}><option value="dhaka">ঢাকা সিটি (৳৭০)</option><option value="nearby">ঢাকার আশপাশ (৳১০০)</option><option value="outside">ঢাকার বাইরে (৳১২০)</option></select></label>
      <label className="block text-sm font-medium">অতিরিক্ত নির্দেশনা (ঐচ্ছিক)<textarea className="mt-1 w-full rounded-lg border p-3" rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} /></label>
      <section className="rounded-xl bg-[#f7f8f5] p-4 text-sm"><div className="flex justify-between"><span>পণ্যের মূল্য</span><span>৳{subtotal.toLocaleString("bn-BD")}</span></div><div className="mt-2 flex justify-between"><span>ডেলিভারি চার্জ</span><span>৳{delivery[zone].toLocaleString("bn-BD")}</span></div><div className="mt-3 flex justify-between border-t pt-3 text-base font-bold"><span>সর্বমোট</span><span>৳{total.toLocaleString("bn-BD")}</span></div><p className="mt-3 text-xs text-[#617169]">পেমেন্ট: ক্যাশ অন ডেলিভারি। পণ্য হাতে পেয়ে দেখে তারপর টাকা দেবেন।</p></section>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={busy || stock < quantity || unitPrice <= 0} className="w-full rounded-lg bg-[#06452f] px-5 py-3 font-semibold text-white disabled:opacity-50">{busy ? "অর্ডার জমা হচ্ছে..." : "অর্ডার নিশ্চিত করুন"}</button>
    </form>
  </main>;
}

export function CheckoutPreview() {
  const params = useSearchParams();
  return params.get("cart") === "1" ? <CartCheckout /> : <SingleProductCheckout />;
}
