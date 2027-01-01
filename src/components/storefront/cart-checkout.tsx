"use client";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import type { Product } from "@/types/catalog";
import { getAvailableColorSizeStock } from "@/lib/catalog/validation";
import { clearCart, readCart, type CartItem } from "@/lib/storefront/cart";
import {
  ACCOUNT_TYPE_LABELS,
  MFS_METHOD_LABELS,
  computeCheckoutDeliveryFee,
  computePaymentExtraCharge,
  getEnabledPaymentMethods,
  useCheckoutSettings,
  type DeliveryZoneKey,
  type PaymentMethodKey,
} from "@/components/storefront/use-checkout-settings";
import { OrderMemo, type MemoItem } from "@/components/storefront/order-memo";

function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'");
}

function createSafeRequestId(): string {
  if (
    typeof globalThis !== "undefined" &&
    globalThis.crypto &&
    typeof globalThis.crypto.randomUUID === "function"
  ) {
    return globalThis.crypto.randomUUID();
  }
  return `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

type CheckoutLineView = {
  cartItem: CartItem;
  product: Product;
  unitPrice: number;
  stock: number;
  variantName: string;
};

export function CartCheckout() {
  const { deliverySettings, paymentSettings } = useCheckoutSettings();
  const [lines, setLines] = useState<CheckoutLineView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requestId] = useState(() => createSafeRequestId());
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [zone, setZone] = useState<DeliveryZoneKey>("dhaka");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodKey>("cod");
  const [trxId, setTrxId] = useState("");
  const [note, setNote] = useState("");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountAmount: number } | null>(null);
  const [couponMessage, setCouponMessage] = useState("");
  const [couponError, setCouponError] = useState("");
  const [couponBusy, setCouponBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState<{ orderNumber: string; total: number } | null>(null);
  const [memoSnapshot, setMemoSnapshot] = useState<{ customerName: string; customerPhone: string; customerAddress: string; items: MemoItem[]; paymentMethod: string } | null>(null);
  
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

  const enabledPaymentMethods = getEnabledPaymentMethods(paymentSettings);
  const activePaymentMethod = enabledPaymentMethods.includes(paymentMethod)
    ? paymentMethod
    : enabledPaymentMethods[0];
  const activeMfsSettings = activePaymentMethod === "cod" ? null : paymentSettings[activePaymentMethod];

  const subtotal = useMemo(() => lines.reduce((sum, line) => sum + line.unitPrice * line.cartItem.quantity, 0), [lines]);
  const deliveryFee = computeCheckoutDeliveryFee(deliverySettings, zone, 1, subtotal);
  const dhakaFee = computeCheckoutDeliveryFee(deliverySettings, "dhaka", 1, subtotal);
  const nearbyFee = computeCheckoutDeliveryFee(deliverySettings, "nearby", 1, subtotal);
  const outsideFee = computeCheckoutDeliveryFee(deliverySettings, "outside", 1, subtotal);
  const extraCharge = computePaymentExtraCharge(paymentSettings, activePaymentMethod, subtotal + deliveryFee);
  const discountAmount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const total = Math.max(0, subtotal + deliveryFee + extraCharge - discountAmount);

  async function applyCoupon() {
    const code = couponInput.trim();
    setCouponMessage("");
    setCouponError("");
    if (!code) {
      setCouponError("অনুগ্রহ করে কুপন কোড লিখুন।");
      return;
    }
    setCouponBusy(true);
    try {
      const response = await fetch("/api/store/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, subtotal }),
      });
      const data = (await response.json()) as {
        valid?: boolean;
        couponCode?: string;
        discountAmount?: number;
        message?: string;
      };
      if (!response.ok || !data.valid) {
        setAppliedCoupon(null);
        setCouponError(data.message || "কুপন কোডটি প্রযোজ্য নয়।");
        return;
      }
      const appliedCode = (data.couponCode || code).trim();
      const discount = Number(data.discountAmount) || 0;
      setAppliedCoupon({ code: appliedCode, discountAmount: discount });
      setCouponInput(appliedCode);
      setCouponMessage(data.message || `কুপন ${appliedCode} প্রয়োগ করা হয়েছে।`);
    } catch {
      setAppliedCoupon(null);
      setCouponError("কুপন যাচাই করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setCouponBusy(false);
    }
  }

  function removeCoupon() {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponMessage("");
    setCouponError("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!lines.length || lines.some((line) => line.cartItem.quantity > line.stock || line.unitPrice <= 0)) {
      setError("কার্টের এক বা একাধিক পণ্যের স্টক বা মূল্য সঠিক নয়।"); return;
    }
    if (activeMfsSettings?.requireTrxId && !trxId.trim()) {
      setError("অনুগ্রহ করে ট্রানজেকশন আইডি (TrxID) লিখুন।"); return;
    }
    const paymentNote = activePaymentMethod === "cod"
      ? ""
      : `[পেমেন্ট: ${MFS_METHOD_LABELS[activePaymentMethod]}${trxId.trim() ? ` | TrxID: ${trxId.trim()}` : ""}]`;
    const couponNote = appliedCoupon
      ? `[কুপন: ${appliedCoupon.code} | ছাড়: -৳${appliedCoupon.discountAmount}]`
      : "";
    const combinedNote = [paymentNote, couponNote, note.trim()].filter(Boolean).join(" ").slice(0, 500);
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
          customerName: name, phone, address, deliveryZone: zone, note: combinedNote, couponCode: appliedCoupon?.code ?? "",
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "অর্ডার গ্রহণ করা যায়নি।");
      setMemoSnapshot({ customerName: name.trim(), customerPhone: phone.trim(), customerAddress: address.trim(), paymentMethod: activePaymentMethod, items: lines.map((line) => ({ productName: decodeHtmlEntities(line.product.name), variantName: line.variantName || undefined, quantity: line.cartItem.quantity, lineTotal: line.unitPrice * line.cartItem.quantity })) });
      clearCart();
      setConfirmed(result.order);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "অর্ডার গ্রহণ করা যায়নি।");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <main className="policy-page mx-auto min-h-screen max-w-xl p-8 text-center">কার্টের পণ্য যাচাই হচ্ছে...</main>;
  if (confirmed) { return (<OrderMemo orderNumber={confirmed.orderNumber} total={confirmed.total} paymentMethod={memoSnapshot?.paymentMethod ?? activePaymentMethod} customerName={memoSnapshot?.customerName} customerPhone={memoSnapshot?.customerPhone} customerAddress={memoSnapshot?.customerAddress} items={memoSnapshot?.items} />); }
  if (!lines.length) return <main className="policy-page mx-auto min-h-screen max-w-xl p-8 text-center"><p>{error || "কার্ট এখনো খালি।"}</p><Link href="/shop" className="mt-4 inline-block text-sm font-semibold text-[#0b6844] dark:text-[#34d399]">পণ্য দেখুন</Link></main>;

  return <main className="policy-page mx-auto min-h-screen max-w-xl px-5 py-10">
    <Link href="/cart" className="text-sm font-semibold text-[#0b6844] dark:text-[#34d399]">← কার্টে ফিরে যান</Link>
    <h1 className="mt-6 text-2xl font-bold">অর্ডার সম্পন্ন করুন</h1>
    <section className="policy-card mt-5 space-y-3 rounded-xl p-4">
      {lines.map(({ cartItem, unitPrice, stock, variantName }) => <div key={[cartItem.productId,cartItem.colorId,cartItem.sizeId].join(":")} className="flex justify-between gap-3 text-sm">
        <div><strong>{decodeHtmlEntities(cartItem.name)}</strong><p className="text-xs text-[#617169] dark:text-[#a7bab0]">{[variantName, `${cartItem.quantity} × ৳${unitPrice.toLocaleString("bn-BD")}`, `স্টক ${stock}`].filter(Boolean).join(" · ")}</p></div>
        <strong className="whitespace-nowrap">৳{(unitPrice*cartItem.quantity).toLocaleString("bn-BD")}</strong>
      </div>)}
    </section>
    <form onSubmit={submit} className="mt-5 space-y-4">
      <label className="block text-sm font-medium">আপনার নাম<input className="mt-1 w-full rounded-lg border p-3 dark:bg-[#132920] dark:border-[var(--border)] dark:text-[#f3f7f4]" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label className="block text-sm font-medium">মোবাইল নম্বর<input className="mt-1 w-full rounded-lg border p-3 dark:bg-[#132920] dark:border-[var(--border)] dark:text-[#f3f7f4]" required inputMode="tel" maxLength={20} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX" /></label>
      <label className="block text-sm font-medium">সম্পূর্ণ ঠিকানা<textarea className="mt-1 w-full rounded-lg border p-3 dark:bg-[#132920] dark:border-[var(--border)] dark:text-[#f3f7f4]" required maxLength={500} rows={3} value={address} onChange={(e) => setAddress(e.target.value)} /></label>
      <label className="block text-sm font-medium">ডেলিভারি এলাকা<select className="mt-1 w-full rounded-lg border p-3 dark:bg-[#132920] dark:border-[var(--border)] dark:text-[#f3f7f4]" value={zone} onChange={(e) => setZone(e.target.value as DeliveryZoneKey)}><option value="dhaka">ঢাকা সিটি ({dhakaFee === 0 ? "ফ্রি" : `৳${dhakaFee.toLocaleString("bn-BD")}`})</option><option value="nearby">ঢাকার আশপাশ ({nearbyFee === 0 ? "ফ্রি" : `৳${nearbyFee.toLocaleString("bn-BD")}`})</option><option value="outside">ঢাকার বাইরে ({outsideFee === 0 ? "ফ্রি" : `৳${outsideFee.toLocaleString("bn-BD")}`})</option></select></label>
      {deliverySettings.freeDeliveryEnabled && (
        <p className="text-xs text-[#0b6844] dark:text-[#34d399]">
          {subtotal >= deliverySettings.freeDeliveryMinSubtotal
            ? "অভিনন্দন! আপনার অর্ডারে ফ্রি ডেলিভারি প্রযোজ্য হয়েছে।"
            : `৳${deliverySettings.freeDeliveryMinSubtotal.toLocaleString("bn-BD")} বা তার বেশি অর্ডারে ফ্রি ডেলিভারি।`}
        </p>
      )}
      {deliverySettings.extraPerKgEnabled && (
        <p className="text-xs text-[#617169] dark:text-[#a7bab0]">
          ওজন {deliverySettings.baseWeightKg.toLocaleString("bn-BD")} কেজির বেশি হলে অতিরিক্ত প্রতি কেজি ৳{deliverySettings.extraPerKgRate.toLocaleString("bn-BD")}।
        </p>
      )}
      <fieldset className="policy-card space-y-2 rounded-xl p-4">
        <legend className="px-1 text-sm font-medium">পেমেন্ট পদ্ধতি</legend>
        {enabledPaymentMethods.map((method) => {
          const isSelected = activePaymentMethod === method;
          const label = method === "cod" ? paymentSettings.cod.label : MFS_METHOD_LABELS[method];
          const extraPct = method === "cod" ? 0 : paymentSettings[method].extraChargePercent;
          return (
            <label key={method} className={isSelected ? "checkout-payment-selected flex cursor-pointer items-center justify-between gap-2 rounded-lg border p-3 text-sm" : "policy-item-card flex cursor-pointer items-center justify-between gap-2 rounded-lg p-3 text-sm"}>
              <span className="flex items-center gap-2">
                <input
                  type="radio"
                  name="paymentMethod"
                  value={method}
                  checked={isSelected}
                  onChange={() => setPaymentMethod(method)}
                />
                <span className="font-medium">{label}</span>
              </span>
              {extraPct > 0 && <span className="text-xs text-[#617169] dark:text-[#a7bab0]">+{extraPct.toLocaleString("bn-BD")}% চার্জ</span>}
            </label>
          );
        })}
        {activePaymentMethod === "cod" && paymentSettings.cod.instructions && (
          <p className="pt-1 text-xs text-[#617169] dark:text-[#a7bab0]">{paymentSettings.cod.instructions}</p>
        )}
        {activeMfsSettings && (
          <div className="policy-item-card mt-2 space-y-2 rounded-lg p-3 text-xs">
            <p>
              <strong>{MFS_METHOD_LABELS[activePaymentMethod as "bkash" | "nagad" | "rocket"]} ({ACCOUNT_TYPE_LABELS[activeMfsSettings.accountType]}):</strong>{" "}
              <span className="font-semibold">{activeMfsSettings.accountNumber}</span>
              {activeMfsSettings.accountName ? ` (${activeMfsSettings.accountName})` : ""}
            </p>
            {activeMfsSettings.instructions && <p className="text-[#617169] dark:text-[#a7bab0]">{activeMfsSettings.instructions}</p>}
            {activeMfsSettings.extraChargePercent > 0 && (
              <p className="text-[#617169] dark:text-[#a7bab0]">অতিরিক্ত চার্জ: {activeMfsSettings.extraChargePercent.toLocaleString("bn-BD")}% (৳{extraCharge.toLocaleString("bn-BD")})</p>
            )}
            {activeMfsSettings.requireTrxId && (
              <label className="block pt-1 text-xs font-medium">
                ট্রানজেকশন আইডি (TrxID)
                <input
                  className="mt-1 w-full rounded-lg border bg-white dark:bg-[#132920] dark:border-[var(--border)] dark:text-[#f3f7f4] p-2.5 text-sm"
                  required
                  maxLength={60}
                  value={trxId}
                  onChange={(e) => setTrxId(e.target.value)}
                  placeholder="যেমন: 9A8B7C6D5E"
                />
              </label>
            )}
          </div>
        )}
      </fieldset>
      <label className="block text-sm font-medium">অতিরিক্ত নির্দেশনা (ঐচ্ছিক)<textarea className="mt-1 w-full rounded-lg border p-3 dark:bg-[#132920] dark:border-[var(--border)] dark:text-[#f3f7f4]" rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} /></label>
      <section className="policy-card rounded-xl p-4">
        <label htmlFor="cart-coupon-code" className="block text-sm font-medium">কুপন কোড (ঐচ্ছিক)</label>
        <div className="mt-2 flex gap-2">
          <input
            id="cart-coupon-code"
            type="text"
            className="w-full rounded-lg border p-2.5 text-sm dark:bg-[#0e1714] dark:border-[var(--border)] dark:text-[#f3f7f4]"
            placeholder="যেমন EID10"
            value={couponInput}
            disabled={couponBusy || Boolean(appliedCoupon)}
            onChange={(e) => setCouponInput(e.target.value)}
            maxLength={50}
          />
          {appliedCoupon ? (
            <button
              type="button"
              onClick={removeCoupon}
              className="whitespace-nowrap rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700"
            >
              বাদ দিন
            </button>
          ) : (
            <button
              type="button"
              onClick={applyCoupon}
              disabled={couponBusy}
              className="whitespace-nowrap rounded-lg bg-[#06452f] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {couponBusy ? "যাচাই..." : "প্রয়োগ করুন"}
            </button>
          )}
        </div>
        {couponMessage && <p className="mt-2 text-xs text-[#0b6844] dark:text-[#34d399]">{couponMessage}</p>}
        {couponError && <p role="alert" className="mt-2 text-xs text-red-700 dark:text-red-400">{couponError}</p>}
      </section>
      <section className="policy-item-card rounded-xl p-4 text-sm"><div className="flex justify-between"><span>পণ্যের মূল্য</span><span>৳{subtotal.toLocaleString("bn-BD")}</span></div><div className="mt-2 flex justify-between"><span>ডেলিভারি চার্জ</span><span>{deliveryFee === 0 ? "ফ্রি" : `৳${deliveryFee.toLocaleString("bn-BD")}`}</span></div>{extraCharge > 0 && <div className="mt-2 flex justify-between"><span>পেমেন্ট চার্জ</span><span>৳{extraCharge.toLocaleString("bn-BD")}</span></div>}{discountAmount > 0 && <div className="mt-2 flex justify-between text-[#0b6844] dark:text-[#34d399]"><span>কুপন ছাড়{appliedCoupon ? ` (${appliedCoupon.code})` : ""}</span><span>-৳{discountAmount.toLocaleString("bn-BD")}</span></div>}<div className="mt-3 flex justify-between border-t dark:border-[var(--border)] pt-3 text-base font-bold"><span>সর্বমোট</span><span style={{ color: "var(--price-color)" }}>৳{total.toLocaleString("bn-BD")}</span></div><p className="mt-3 text-xs text-[#617169] dark:text-[#a7bab0]">পেমেন্ট: {activePaymentMethod === "cod" ? paymentSettings.cod.label : MFS_METHOD_LABELS[activePaymentMethod]}{activePaymentMethod === "cod" && paymentSettings.cod.instructions ? `। ${paymentSettings.cod.instructions}` : ""}</p></section>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={busy || lines.some((line) => line.cartItem.quantity > line.stock || line.unitPrice <= 0)} className="w-full rounded-lg bg-[#06452f] px-5 py-3 font-semibold text-white disabled:opacity-50">{busy ? "অর্ডার জমা হচ্ছে..." : "অর্ডার নিশ্চিত করুন"}</button>
    </form>
  </main>;
}
