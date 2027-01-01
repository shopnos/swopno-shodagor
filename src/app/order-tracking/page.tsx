"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { StoreHeader, StoreFooter } from "@/components/storefront/site-chrome";

type TrackedOrder = {
  orderNumber: string;
  status: string;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  items: Array<{ productName: string; variantName: string; quantity: number }>;
  createdAt: string | null;
  processingAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
};

const labels: Record<string, string> = {
  pending: "অর্ডার গ্রহণ করা হয়েছে",
  processing: "পণ্য প্যাকিং হচ্ছে",
  shipped: "কুরিয়ারে হস্তান্তর করা হয়েছে",
  delivered: "ডেলিভারি সম্পন্ন",
  cancelled: "অর্ডার বাতিল",
};

const dateText = (value: string | null) =>
  value ? new Date(value).toLocaleString("bn-BD") : "অপেক্ষমাণ";

export default function OrderTrackingPage() {
  const [phone, setPhone] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [orders, setOrders] = useState<TrackedOrder[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setOrders([]);
    try {
      const query = new URLSearchParams({ phone: phone.trim() });
      if (orderNumber.trim()) {
        query.set("orderNumber", orderNumber.trim());
      }
      const response = await fetch("/api/orders/track?" + query.toString(), {
        cache: "no-store",
      });
      const result = await response.json();
      const list: TrackedOrder[] = Array.isArray(result.orders)
        ? result.orders
        : result.order
          ? [result.order]
          : [];
      if (!response.ok || list.length === 0) {
        throw new Error(result.error ?? "অর্ডার পাওয়া যায়নি।");
      }
      setOrders(list);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "অর্ডার ট্র্যাক করা যায়নি।");
    } finally {
      setBusy(false);
    }
  }

  return (
  <><StoreHeader />  <main className="min-h-screen bg-[var(--background,#f7f5ef)] px-4 py-9 text-[var(--foreground,#172c27)]">
      <div className="mx-auto max-w-xl">
        <Link href="/" className="text-sm font-semibold text-[#0b6844] dark:text-[#6ee7b7]">
          ← Siyabah Yasmin
        </Link>
        <h1 className="mt-5 text-2xl font-bold">আপনার অর্ডার ট্র্যাক করুন</h1>
        <p className="mt-2 text-sm text-[var(--muted,#617169)]">
          শুধু অর্ডারের সময় দেওয়া মোবাইল নম্বর লিখলেই আপনার অর্ডার দেখা যাবে। নির্দিষ্ট অর্ডার খুঁজতে অর্ডার নম্বরও দিতে পারেন।
        </p>

        <form onSubmit={submit} className="mt-5 grid gap-3 rounded-xl border border-[var(--border)] bg-[var(--card,#ffffff)] p-5 shadow-sm">
          <label className="grid gap-1 text-sm font-medium">
            মোবাইল নম্বর
            <input
              required
              inputMode="tel"
              maxLength={20}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="rounded-lg border border-[var(--border)] bg-transparent p-3"
              placeholder="01XXXXXXXXX"
            />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            <span>
              অর্ডার নম্বর <span className="text-xs font-normal text-[var(--muted,#617169)]">(ঐচ্ছিক)</span>
            </span>
            <input
              maxLength={80}
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              className="rounded-lg border border-[var(--border)] bg-transparent p-3"
              placeholder="যেমন SY-..."
            />
          </label>
          {error && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}
          <button
            disabled={busy}
            className="rounded-lg bg-[#06452f] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
          >
            {busy ? "খোঁজা হচ্ছে..." : "অর্ডার খুঁজুন"}
          </button>
        </form>

        {orders.length > 0 && (
          <div className="mt-5 space-y-4">
            {orders.length > 1 && (
              <p className="text-xs font-medium text-[var(--muted,#617169)]">
                এই নম্বরে মোট {orders.length.toLocaleString("bn-BD")}টি অর্ডার পাওয়া গেছে।
              </p>
            )}
            {orders.map((order) => (
              <section
                key={order.orderNumber}
                className="rounded-xl border border-[var(--border)] bg-[var(--card,#ffffff)] p-5 shadow-sm"
              >
                <div className="flex flex-wrap justify-between gap-2">
                  <div>
                    <p className="text-xs text-[var(--muted,#617169)]">অর্ডার নম্বর</p>
                    <h2 className="font-bold">{order.orderNumber}</h2>
                  </div>
                  <strong style={{ color: "var(--price-color)" }}>
                    ৳{order.total.toLocaleString("bn-BD")}
                  </strong>
                </div>
                <p className="mt-3 rounded-lg bg-[#f5f7f3] p-3 text-sm font-semibold text-[#172c27] dark:bg-[#132920] dark:text-[#f3f7f4]">
                  {labels[order.status] ?? order.status}
                </p>
                <ol className="mt-4 space-y-4 border-l-2 border-[#dce5dc] pl-4 text-sm dark:border-[#2a4a3d]">
                  <li>
                    <strong>অর্ডার গ্রহণ</strong>
                    <p className="text-xs text-[var(--muted,#617169)]">{dateText(order.createdAt)}</p>
                  </li>
                  <li>
                    <strong>প্যাকিং</strong>
                    <p className="text-xs text-[var(--muted,#617169)]">{dateText(order.processingAt)}</p>
                  </li>
                  <li>
                    <strong>কুরিয়ারে হস্তান্তর</strong>
                    <p className="text-xs text-[var(--muted,#617169)]">{dateText(order.shippedAt)}</p>
                  </li>
                  {order.status === "cancelled" ? (
                    <li>
                      <strong>অর্ডার বাতিল</strong>
                      <p className="text-xs text-[var(--muted,#617169)]">{dateText(order.cancelledAt)}</p>
                    </li>
                  ) : (
                    <li>
                      <strong>ডেলিভারি সম্পন্ন</strong>
                      <p className="text-xs text-[var(--muted,#617169)]">{dateText(order.deliveredAt)}</p>
                    </li>
                  )}
                </ol>
                <div className="mt-5 border-t border-[var(--border)] pt-4">
                  <h3 className="font-semibold">অর্ডারের পণ্য</h3>
                  {order.items.map((item, index) => (
                    <p key={index} className="mt-2 text-sm">
                      {item.productName} {item.variantName ? "· " + item.variantName : ""} × {item.quantity}
                    </p>
                  ))}
                </div>
                <p className="mt-4 text-xs text-[var(--muted,#617169)]">
                  পেমেন্ট: {order.paymentMethod === "cod" ? "ক্যাশ অন ডেলিভারি" : order.paymentMethod.toUpperCase()} ·{" "}
                  {order.paymentStatus === "paid" ? "পেমেন্ট গ্রহণ করা হয়েছে" : "পণ্য হাতে পেয়ে মূল্য পরিশোধ করুন"}
                </p>
              </section>
            ))}
          </div>
        )}
      </div>
    </main><StoreFooter /></>
  );
}
