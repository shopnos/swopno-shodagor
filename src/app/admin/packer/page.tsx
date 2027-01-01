"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { getFreshAdminToken } from "@/lib/firebase/admin-token";

type Order = {
  id: string;
  orderNumber: string;
  status: string;
  customer: { name?: string; phone?: string; address?: string };
  items: Array<{ productName?: string; variantName?: string; quantity?: number }>;
  total: number;
  createdAt: string | null;
  note: string;
};

const labels: Record<string, string> = {
  pending: "নতুন অর্ডার",
  processing: "প্যাকিং চলছে",
  shipped: "কুরিয়ারে পাঠানো হয়েছে",
};

export default function PackerPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [busy, setBusy] = useState(false);
  const [acting, setActing] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      const token = await getFreshAdminToken();
      const r = await fetch("/api/admin/packer/orders", {
        headers: { Authorization: "Bearer " + token },
        cache: "no-store",
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "অর্ডার লোড হয়নি।");
      setOrders(Array.isArray(d.orders) ? d.orders : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "অর্ডার লোড হয়নি।");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  useEffect(() => {
    if (!loading && user && ["super_admin", "manager", "packer"].includes(user.role ?? "")) {
      void Promise.resolve().then(load);
    }
  }, [loading, user, load]);

  async function advance(o: Order, status: "processing" | "shipped") {
    setActing(o.id);
    setError("");
    try {
      const token = await getFreshAdminToken();
      const r = await fetch("/api/admin/packer/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ orderId: o.id, status }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "অর্ডার আপডেট হয়নি।");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "অর্ডার আপডেট হয়নি।");
    } finally {
      setActing("");
    }
  }

  if (loading || !user) {
    return <main className="policy-page grid place-items-center p-8">অ্যাকাউন্ট যাচাই হচ্ছে...</main>;
  }

  if (!["super_admin", "manager", "packer"].includes(user.role ?? "")) {
    return (
      <main className="policy-page grid place-items-center p-8 text-center">
        <div className="policy-card p-6">
          <p className="font-semibold">অনুমতি নেই।</p>
          <Link href="/account" className="policy-link mt-3 inline-block text-sm">← অ্যাকাউন্টে ফিরুন</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="policy-page px-4 py-6 sm:py-8">
      <div className="mx-auto max-w-4xl">
        <Link href="/account" className="policy-link text-sm">← অ্যাকাউন্ট</Link>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="policy-heading text-2xl font-bold">প্যাকিং ও কুরিয়ার কিউ</h1>
            <p className="policy-muted mt-1 text-sm">নতুন অর্ডার থেকে প্যাকিং, তারপর কুরিয়ারে হস্তান্তর</p>
          </div>
          <button
            type="button"
            onClick={() => void load()}
            disabled={busy}
            className="policy-item-card cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50"
          >
            {busy ? "লোড হচ্ছে..." : "রিফ্রেশ"}
          </button>
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {orders.map((o) => (
          <article key={o.id} className="policy-card mt-4 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="policy-heading font-bold">{o.orderNumber}</h2>
                <p className="policy-muted text-xs">
                  {labels[o.status] ?? o.status} · {o.createdAt ? new Date(o.createdAt).toLocaleString("bn-BD") : ""}
                </p>
              </div>
              <b style={{ color: "var(--price-color)" }}>৳{o.total.toLocaleString("bn-BD")}</b>
            </div>

            <p className="mt-3 text-sm font-semibold">
              {o.customer.name} · {o.customer.phone}
            </p>
            <p className="policy-muted text-sm">{o.customer.address}</p>

            <div className="policy-item-card mt-3 rounded-lg p-3 text-sm">
              {o.items.map((x, i) => (
                <p key={i} className={i > 0 ? "mt-1.5" : ""}>
                  {x.productName} {x.variantName ? "· " + x.variantName : ""} × {x.quantity}
                </p>
              ))}
            </div>

            {o.note && <p className="policy-muted mt-2 text-sm">নোট: {o.note}</p>}

            {o.status === "pending" && (
              <button
                type="button"
                onClick={() => void advance(o, "processing")}
                disabled={acting === o.id}
                className="mt-4 cursor-pointer rounded-lg bg-[#06452f] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {acting === o.id ? "আপডেট হচ্ছে..." : "প্যাকিং শুরু করুন"}
              </button>
            )}
            {o.status === "processing" && (
              <button
                type="button"
                onClick={() => void advance(o, "shipped")}
                disabled={acting === o.id}
                className="mt-4 cursor-pointer rounded-lg bg-[#06452f] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {acting === o.id ? "আপডেট হচ্ছে..." : "কুরিয়ারে হস্তান্তর হয়েছে"}
              </button>
            )}
          </article>
        ))}

        {!orders.length && !busy && !error && (
          <p className="policy-card policy-muted mt-5 p-6 text-sm">
            এখন কোনো অর্ডার প্যাকিংয়ের অপেক্ষায় নেই।
          </p>
        )}
      </div>
    </main>
  );
}
