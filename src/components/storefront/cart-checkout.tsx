"use client";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import type { Product } from "@/types/catalog";
import { getAvailableColorSizeStock } from "@/lib/catalog/validation";
import { clearCart, readCart, type CartItem } from "@/lib/storefront/cart";

type CheckoutLineView = {
  cartItem: CartItem;
  product: Product;
  unitPrice: number;
  stock: number;
  variantName: string;
};
const delivery = { dhaka: 70, nearby: 100, outside: 120 } as const;

export function CartCheckout() {
  const [lines, setLines] = useState<CheckoutLineView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requestId] = useState(() => crypto.randomUUID());
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [zone, setZone] = useState<keyof typeof delivery>("dhaka");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState<{ orderNumber: string; total: number } | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const cart = readCart();
        if (!cart.length) { if (!cancelled) setLines([]); return; }
        const products = new Map<string, Product>();
        await Promise.all([...new Set(cart.map((item) => item.slug))].map(async (slug) => {
          const response = await fetch("/api/store/products/" + encodeURIComponent(slug), { cache: "no-store" });
          if (!response.ok) throw new Error("কার্টের একটি পণ্য বর্তমানে পাওয়া যাচ্ছে না।");
          const data = await response.json() as { product?: Product };
          if (!data.product) throw new Error("পণ্যের তথ্য পাওয়া যায়নি।");
          products.set(data.product.id, data.product);
        }));
        const next: CheckoutLineView[] = cart.map((cartItem) => {
          const product = products.get(cartItem.productId);
          if (!product || product.status !== "active") throw new Error(cartItem.name + " বর্তমানে বিক্রির জন্য নেই।");
          const color = product.colors?.find((item) => item.id === cartItem.colorId);
          const size = color?.sizes.find((item) => item.id === cartItem.sizeId);
          if (product.productType === "variable" && (!color || !size || size.isActive === false)) {
            throw new Error(cartItem.name + " এর নির্বাচিত Color/Size পাওয়া যাচ্ছে না।");
          }
          const stock = product.productType === "simple"
            ? Math.max(0, (product.stockQuantity ?? 0) - (product.reservedQuantity ?? 0))
            : color && size ? getAvailableColorSizeStock(color, size) : 0;
          const unitPrice = product.productType === "simple"
            ? (product.salePrice ?? product.price ?? 0)
            : size && color ? (size.salePrice ?? color.salePrice ?? size.price ?? color.price ?? 0) : 0;
          return { cartItem, product, unitPrice, stock, variantName: [color?.name, size?.size].filter(Boolean).join(" / ") };
        });
        if (!cancelled) setLines(next);
      } catch (cause) {
        if (!cancelled) setError(cause instanceof Error ? cause.message : "কার্ট যাচাই করা যায়নি।");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, []);

  const subtotal = useMemo(() => lines.reduce((sum, line) => sum + line.unitPrice * line.cartItem.quantity, 0), [lines]);
  const total = subtotal + delivery[zone];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!lines.length || lines.some((line) => line.cartItem.quantity > line.stock || line.unitPrice <= 0)) {
      setError("কার্টের এক বা একাধিক পণ্যের স্টক বা মূল্য সঠিক নয়।"); return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId,
          items: lines.map(({ cartItem }) => ({
            productId: cartItem.productId, colorId: cartItem.colorId,
            sizeId: cartItem.sizeId, quantity: cartItem.quantity,
          })),
          customerName: name, phone, address, deliveryZone: zone, note,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "অর্ডার গ্রহণ করা যায়নি।");
      clearCart();
      setConfirmed(result.order);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "অর্ডার গ্রহণ করা যায়নি।");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <main className="mx-auto min-h-screen max-w-xl p-8 text-center">কার্টের পণ্য যাচাই হচ্ছে...</main>;
  if (confirmed) return <main className="mx-auto min-h-screen max-w-xl bg-white px-5 py-12 text-[#172c27]"><section className="rounded-2xl border border-[#dce8df] p-6"><h1 className="text-2xl font-bold">অর্ডার গ্রহণ করা হয়েছে</h1><p className="mt-3">অর্ডার নম্বর: <strong>{confirmed.orderNumber}</strong></p><p className="mt-2">সর্বমোট: <strong>৳{confirmed.total.toLocaleString("bn-BD")}</strong></p><p className="mt-4 text-sm leading-7">পণ্য হাতে পেয়ে দেখে তারপর মূল্য পরিশোধ করবেন। অর্ডার নিশ্চিত করতে আমাদের প্রতিনিধি প্রয়োজনে যোগাযোগ করবেন।</p><Link href="/order-tracking" className="mt-4 inline-block text-sm font-semibold text-[#1d5949]">অর্ডার ট্র্যাক করুন</Link></section></main>;
  if (!lines.length) return <main className="mx-auto min-h-screen max-w-xl p-8 text-center"><p>{error || "কার্ট এখনো খালি।"}</p><Link href="/shop" className="mt-4 inline-block text-sm font-semibold text-[#1d5949]">পণ্য দেখুন</Link></main>;

  return <main className="mx-auto min-h-screen max-w-xl bg-white px-5 py-10 text-[#172c27]">
    <Link href="/cart" className="text-sm font-semibold text-[#1d5949]">← কার্টে ফিরে যান</Link>
    <h1 className="mt-6 text-2xl font-bold">অর্ডার সম্পন্ন করুন</h1>
    <section className="mt-5 space-y-3 rounded-xl border border-[#e6e9e2] p-4">
      {lines.map(({ cartItem, unitPrice, stock, variantName }) => <div key={[cartItem.productId,cartItem.colorId,cartItem.sizeId].join(":")} className="flex justify-between gap-3 text-sm">
        <div><strong>{cartItem.name}</strong><p className="text-xs text-[#617169]">{variantName} · {cartItem.quantity} × ৳{unitPrice.toLocaleString("bn-BD")} · স্টক {stock}</p></div>
        <strong className="whitespace-nowrap">৳{(unitPrice*cartItem.quantity).toLocaleString("bn-BD")}</strong>
      </div>)}
    </section>
    <form onSubmit={submit} className="mt-5 space-y-4">
      <label className="block text-sm font-medium">আপনার নাম<input className="mt-1 w-full rounded-lg border p-3" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label className="block text-sm font-medium">মোবাইল নম্বর<input className="mt-1 w-full rounded-lg border p-3" required inputMode="tel" maxLength={20} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX" /></label>
      <label className="block text-sm font-medium">সম্পূর্ণ ঠিকানা<textarea className="mt-1 w-full rounded-lg border p-3" required maxLength={500} rows={3} value={address} onChange={(e) => setAddress(e.target.value)} /></label>
      <label className="block text-sm font-medium">ডেলিভারি এলাকা<select className="mt-1 w-full rounded-lg border p-3" value={zone} onChange={(e) => setZone(e.target.value as keyof typeof delivery)}><option value="dhaka">ঢাকা সিটি (৳৭০)</option><option value="nearby">ঢাকার আশপাশ (৳১০০)</option><option value="outside">ঢাকার বাইরে (৳১২০)</option></select></label>
      <label className="block text-sm font-medium">অতিরিক্ত নির্দেশনা (ঐচ্ছিক)<textarea className="mt-1 w-full rounded-lg border p-3" rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} /></label>
      <section className="rounded-xl bg-[#f7f8f5] p-4 text-sm"><div className="flex justify-between"><span>পণ্যের মূল্য</span><span>৳{subtotal.toLocaleString("bn-BD")}</span></div><div className="mt-2 flex justify-between"><span>ডেলিভারি চার্জ</span><span>৳{delivery[zone].toLocaleString("bn-BD")}</span></div><div className="mt-3 flex justify-between border-t pt-3 text-base font-bold"><span>সর্বমোট</span><span>৳{total.toLocaleString("bn-BD")}</span></div><p className="mt-3 text-xs text-[#617169]">পেমেন্ট: ক্যাশ অন ডেলিভারি। পণ্য হাতে পেয়ে দেখে তারপর টাকা দেবেন।</p></section>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={busy || lines.some((line) => line.cartItem.quantity > line.stock || line.unitPrice <= 0)} className="w-full rounded-lg bg-[#123b32] px-5 py-3 font-semibold text-white disabled:opacity-50">{busy ? "অর্ডার জমা হচ্ছে..." : "অর্ডার নিশ্চিত করুন"}</button>
    </form>
  </main>;
}
