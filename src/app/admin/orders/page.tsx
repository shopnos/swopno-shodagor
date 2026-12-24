"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { OrderFraudBadge } from "@/components/admin/order-fraud-badge";
import { cancelAdminOrder, getAdminOrders, type AdminOrder } from "@/lib/catalog/admin-api";

const statusText: Record<string, string> = { pending: "নতুন অর্ডার", cancelled: "বাতিল", processing: "প্রক্রিয়াধীন", shipped: "কুরিয়ারে দেওয়া হয়েছে", delivered: "ডেলিভারি সম্পন্ন" };

export default function AdminOrdersPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [busy, setBusy] = useState(true);
  const [acting, setActing] = useState("");
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setBusy(true); setError("");
    try { setOrders(await getAdminOrders()); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "অর্ডার লোড করা যায়নি।"); }
    finally { setBusy(false); }
  }, []);

  useEffect(() => { if (!loading && !user) router.replace("/login"); }, [loading, user, router]);
  useEffect(() => {
    if (loading || !user || (user.role !== "super_admin" && user.role !== "manager")) return;
    let cancelled = false;
    getAdminOrders().then((items) => { if (!cancelled) setOrders(items); })
      .catch((cause) => { if (!cancelled) setError(cause instanceof Error ? cause.message : "অর্ডার লোড করা যায়নি।"); })
      .finally(() => { if (!cancelled) setBusy(false); });
    return () => { cancelled = true; };
  }, [loading, user]);

  async function markDelivered(order: AdminOrder) {
    if (!window.confirm("কুরিয়ার থেকে পণ্য ডেলিভারি এবং COD টাকা গ্রহণ নিশ্চিত হয়েছে?")) return;
    setActing(order.id); setError("");
    try {
      const { auth } = await import("@/lib/firebase/client");
      if (!auth?.currentUser) throw new Error("আবার লগইন করুন।");
      const token = await auth.currentUser.getIdToken();
      const response = await fetch("/api/admin/orders/" + encodeURIComponent(order.id) + "/deliver", { method: "POST", headers: { Authorization: "Bearer " + token } });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "ডেলিভারি নিশ্চিত করা যায়নি।");
      await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "ডেলিভারি নিশ্চিত করা যায়নি।"); }
    finally { setActing(""); }
  }

  async function cancel(order: AdminOrder) {
    if (!window.confirm("এই অর্ডার বাতিল করে স্টক ফেরত দিতে চান?")) return;
    setActing(order.id); setError("");
    try { await cancelAdminOrder(order.id); await refresh(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "অর্ডার বাতিল করা যায়নি।"); }
    finally { setActing(""); }
  }

  if (loading || !user) return <main className="grid min-h-screen place-items-center p-6">অ্যাকাউন্ট যাচাই হচ্ছে...</main>;
  if (user.role !== "super_admin" && user.role !== "manager") return <main className="p-8">প্রবেশাধিকার নেই।</main>;

  return <main className="min-h-screen bg-[#f7f5ef] px-4 py-8 text-[#172c27]"><div className="mx-auto max-w-5xl">
    <Link href="/account" className="text-sm font-semibold text-[#0b6844]">← অ্যাকাউন্ট</Link>
    <div className="mt-4 flex items-center justify-between gap-3"><div><h1 className="text-2xl font-bold">অর্ডার ব্যবস্থাপনা</h1><p className="mt-1 text-sm text-[#617169]">সর্বশেষ ১০০টি COD অর্ডার</p></div><button type="button" onClick={() => void refresh()} disabled={busy} className="rounded-lg border bg-white px-4 py-2 text-sm">রিফ্রেশ</button></div>
    {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {busy ? <p className="mt-6">অর্ডার লোড হচ্ছে...</p> : orders.length === 0 ? <p className="mt-6 rounded-xl bg-white p-6">এখনো কোনো অর্ডার নেই।</p> :
      <div className="mt-5 space-y-3">{orders.map((order) => <article key={order.id} className="rounded-xl bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-bold">{order.orderNumber}</h2><p className="mt-1 text-xs text-[#617169]">{order.createdAt ? new Date(order.createdAt).toLocaleString("bn-BD") : ""} · {statusText[order.status] ?? order.status}</p></div><strong>৳{Number(order.total).toLocaleString("bn-BD")}</strong></div>
        <div className="mt-3 text-sm"><p><strong>{order.customer.name ?? "নাম নেই"}</strong> · {order.customer.phone ?? ""}</p><OrderFraudBadge phone={order.customer.phone} excludeOrderId={order.id} /><p className="mt-1 text-[#617169]">{order.customer.address ?? ""}</p>
          {order.items.map((item, i) => <p key={i} className="mt-2">{item.productName} {item.variantName ? "· " + item.variantName : ""} × {item.quantity} · ৳{Number(item.lineTotal ?? 0).toLocaleString("bn-BD")}</p>)}
        </div>
        {order.status === "shipped" && <button type="button" onClick={() => void markDelivered(order)} disabled={acting === order.id} className="mt-4 mr-2 rounded-lg bg-[#06452f] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{acting === order.id ? "আপডেট হচ্ছে..." : "ডেলিভারি ও COD পেমেন্ট নিশ্চিত"}</button>}
        {order.status === "pending" && <button type="button" onClick={() => void cancel(order)} disabled={acting === order.id} className="mt-4 rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 disabled:opacity-50">{acting === order.id ? "বাতিল হচ্ছে..." : "অর্ডার বাতিল ও স্টক ফেরত"}</button>}
      </article>)}</div>}
  </div></main>;
}
