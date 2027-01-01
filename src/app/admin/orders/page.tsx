"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { OrderFraudBadge } from "@/components/admin/order-fraud-badge";
import { cancelAdminOrder, getAdminOrders, type AdminOrder } from "@/lib/catalog/admin-api";

const statusText: Record<string, string> = {
  pending: "নতুন অর্ডার",
  processing: "প্রক্রিয়াধীন",
  shipped: "কুরিয়ারে",
  delivered: "ডেলিভারি সম্পন্ন",
  cancelled: "বাতিল",
};

const statusBadgeClass: Record<string, string> = {
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  processing: "bg-blue-50 text-blue-800 border-blue-200",
  shipped: "bg-purple-50 text-purple-800 border-purple-200",
  delivered: "bg-emerald-50 text-emerald-800 border-emerald-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
};

const STATUS_FILTERS: { value: string; label: string }[] = [
  { value: "all", label: "সব" },
  { value: "pending", label: "নতুন অর্ডার" },
  { value: "processing", label: "প্রক্রিয়াধীন" },
  { value: "shipped", label: "কুরিয়ারে" },
  { value: "delivered", label: "ডেলিভারি সম্পন্ন" },
  { value: "cancelled", label: "বাতিল" },
];

async function getFreshAdminToken(): Promise<string> {
  const { auth } = await import("@/lib/firebase/client");
  if (!auth?.currentUser) throw new Error("আবার লগইন করুন।");
  return auth.currentUser.getIdToken(true);
}

export default function AdminOrdersPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [busy, setBusy] = useState(true);
  const [acting, setActing] = useState("");
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [copiedId, setCopiedId] = useState("");

  const refresh = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      setOrders(await getAdminOrders());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "অর্ডার লোড করা যায়নি।");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  useEffect(() => {
    if (loading || !user || (user.role !== "super_admin" && user.role !== "manager")) return;
    let cancelled = false;
    getAdminOrders()
      .then((items) => {
        if (!cancelled) setOrders(items);
      })
      .catch((cause) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : "অর্ডার লোড করা যায়নি।");
      })
      .finally(() => {
        if (!cancelled) setBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [loading, user]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== "all" && order.status !== statusFilter) return false;
      if (!q) return true;
      const num = String(order.orderNumber ?? "").toLowerCase();
      const name = String(order.customer?.name ?? "").toLowerCase();
      const phone = String(order.customer?.phone ?? "").toLowerCase();
      return num.includes(q) || name.includes(q) || phone.includes(q);
    });
  }, [orders, search, statusFilter]);

  async function copyOrderNumber(orderId: string, orderNumber: string) {
    try {
      await navigator.clipboard.writeText(orderNumber);
      setCopiedId(orderId);
      setTimeout(() => setCopiedId((prev) => (prev === orderId ? "" : prev)), 1500);
    } catch {
      // ignore clipboard errors
    }
  }

  async function updatePackerStatus(order: AdminOrder, nextStatus: "processing" | "shipped") {
    setActing(order.id);
    setError("");
    try {
      const token = await getFreshAdminToken();
      const response = await fetch("/api/admin/packer/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ orderId: order.id, status: nextStatus }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "অর্ডারের অবস্থা পরিবর্তন করা যায়নি।");
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "অর্ডারের অবস্থা পরিবর্তন করা যায়নি।");
    } finally {
      setActing("");
    }
  }

  async function markDelivered(order: AdminOrder) {
    if (!window.confirm("কুরিয়ার থেকে পণ্য ডেলিভারি এবং COD টাকা গ্রহণ নিশ্চিত হয়েছে?")) return;
    setActing(order.id);
    setError("");
    try {
      const token = await getFreshAdminToken();
      const response = await fetch("/api/admin/orders/" + encodeURIComponent(order.id) + "/deliver", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "ডেলিভারি নিশ্চিত করা যায়নি।");
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "ডেলিভারি নিশ্চিত করা যায়নি।");
    } finally {
      setActing("");
    }
  }

  async function cancel(order: AdminOrder) {
    if (!window.confirm("এই অর্ডার বাতিল করে স্টক ফেরত দিতে চান?")) return;
    setActing(order.id);
    setError("");
    try {
      await cancelAdminOrder(order.id);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "অর্ডার বাতিল করা যায়নি।");
    } finally {
      setActing("");
    }
  }

  if (loading || !user) return <main className="grid min-h-screen place-items-center p-6">অ্যাকাউন্ট যাচাই হচ্ছে...</main>;
  if (user.role !== "super_admin" && user.role !== "manager") return <main className="p-8">প্রবেশাধিকার নেই।</main>;

  return (
    <main className="min-h-screen bg-[#f7f5ef] px-4 py-8 text-[#172c27]">
      <div className="mx-auto max-w-5xl">
        <Link href="/account" className="text-sm font-semibold text-[#0b6844]">← অ্যাকাউন্ট</Link>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">অর্ডার ব্যবস্থাপনা</h1>
            <p className="mt-1 text-sm text-[#617169]">সর্বশেষ ১০০টি COD অর্ডার ({filteredOrders.length}টি দেখানো হচ্ছে)</p>
          </div>
          <button type="button" onClick={() => void refresh()} disabled={busy} className="rounded-lg border bg-white px-4 py-2 text-sm font-medium hover:bg-neutral-50 disabled:opacity-50">
            রিফ্রেশ
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="অর্ডার নম্বর, নাম বা ফোন খুঁজুন..."
            className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#0b6844] sm:max-w-xs"
          />
          <div className="flex flex-wrap gap-1.5">
            {STATUS_FILTERS.map((f) => {
              const active = statusFilter === f.value;
              return (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => setStatusFilter(f.value)}
                  className={
                    active
                      ? "rounded-full bg-[#06452f] px-3 py-1 text-xs font-semibold text-white"
                      : "rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-medium text-[#172c27] hover:bg-neutral-50"
                  }
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        {busy ? (
          <p className="mt-6">অর্ডার লোড হচ্ছে...</p>
        ) : filteredOrders.length === 0 ? (
          <p className="mt-6 rounded-xl bg-white p-6 text-sm text-[#617169]">কোনো অর্ডার পাওয়া যায়নি।</p>
        ) : (
          <div className="mt-5 space-y-4">
            {filteredOrders.map((order) => {
              const badgeStyle = statusBadgeClass[order.status] ?? "bg-neutral-100 text-neutral-700 border-neutral-200";
              return (
                <article key={order.id} className="rounded-xl border border-neutral-200/80 bg-white p-4 shadow-sm sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-neutral-100 pb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void copyOrderNumber(order.id, order.orderNumber)}
                          title="অর্ডার নম্বর কপি করুন"
                          className="rounded-md border px-2.5 py-0.5 font-mono text-sm font-bold" style={{ background: "var(--bg)", borderColor: "var(--line)", color: "var(--ink)" }}
                        >
                          {order.orderNumber}
                        </button>
                        {copiedId === order.id && <span className="text-xs font-medium text-emerald-700">কপি হয়েছে</span>}
                        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeStyle}`}>
                          {statusText[order.status] ?? order.status}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs" style={{ color: "var(--muted)" }}>
                        {order.createdAt ? new Date(order.createdAt).toLocaleString("bn-BD") : ""}
                      </p>
                    </div>
                    <strong className="text-lg font-bold" style={{ color: "var(--price-color)" }}>
                      ৳{Number(order.total).toLocaleString("bn-BD")}
                    </strong>
                  </div>

                  <div className="mt-3 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong>{order.customer.name ?? "নাম নেই"}</strong>
                      {order.customer.phone && (
                        <>
                          <span className="text-[#617169]">·</span>
                          <a href={`tel:${order.customer.phone}`} className="font-medium text-[#0b6844] hover:underline">
                            {order.customer.phone}
                          </a>
                        </>
                      )}
                    </div>
                    <OrderFraudBadge phone={order.customer.phone} excludeOrderId={order.id} />
                    {order.customer.address && <p className="mt-1" style={{ color: "var(--muted)" }}>{order.customer.address}</p>}
                  </div>

                  <div className="mt-3 divide-y rounded-lg border" style={{ background: "var(--bg)", borderColor: "var(--line)" }}>
                    {order.items.map((item, i) => {
                      const imageUrl = typeof (item as { imageUrl?: unknown }).imageUrl === "string"
                        ? ((item as { imageUrl?: string }).imageUrl ?? "").trim()
                        : "";
                      return (
                        <div key={i} className="flex items-center gap-3 p-2.5 text-sm">
                          {imageUrl ? (
                            <img
                              src={imageUrl}
                              alt={item.productName ?? "পণ্য"}
                              className="h-14 w-14 shrink-0 rounded-lg border border-neutral-200 bg-white object-cover"
                            />
                          ) : (
                            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-lg border border-dashed border-neutral-200 bg-white text-[10px] text-neutral-400">
                              ছবি নেই
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold" style={{ color: "var(--ink)" }}>{item.productName}</p>
                            <p className="mt-0.5 text-xs" style={{ color: "var(--muted)" }}>
                              {item.variantName ? item.variantName + " · " : ""}× {item.quantity}
                            </p>
                          </div>
                          <div className="shrink-0 font-semibold" style={{ color: "var(--ink)" }}>
                            ৳{Number(item.lineTotal ?? 0).toLocaleString("bn-BD")}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {order.status === "pending" && (
                      <>
                        <button
                          type="button"
                          onClick={() => void updatePackerStatus(order, "processing")}
                          disabled={acting === order.id}
                          className="rounded-lg bg-[#06452f] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                        >
                          {acting === order.id ? "আপডেট হচ্ছে..." : "প্যাকিং শুরু"}
                        </button>
                        <button
                          type="button"
                          onClick={() => void cancel(order)}
                          disabled={acting === order.id}
                          className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 disabled:opacity-50"
                        >
                          {acting === order.id ? "বাতিল হচ্ছে..." : "অর্ডার বাতিল ও স্টক ফেরত"}
                        </button>
                      </>
                    )}
                    {order.status === "processing" && (
                      <button
                        type="button"
                        onClick={() => void updatePackerStatus(order, "shipped")}
                        disabled={acting === order.id}
                        className="rounded-lg bg-purple-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                      >
                        {acting === order.id ? "আপডেট হচ্ছে..." : "কুরিয়ারে হস্তান্তর"}
                      </button>
                    )}
                    {order.status === "shipped" && (
                      <button
                        type="button"
                        onClick={() => void markDelivered(order)}
                        disabled={acting === order.id}
                        className="rounded-lg bg-[#06452f] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                      >
                        {acting === order.id ? "আপডেট হচ্ছে..." : "ডেলিভারি সম্পন্ন"}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
