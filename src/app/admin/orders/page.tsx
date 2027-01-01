"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { OrderFraudBadge } from "@/components/admin/order-fraud-badge";
import { cancelAdminOrder, getAdminOrders, type AdminOrder } from "@/lib/catalog/admin-api";

type OrderWithLifecycle = AdminOrder & {
  courierLink?: string;
  returnReason?: string;
};

type LifecycleDraft = {
  status: string;
  courierLink: string;
  courierLater: boolean;
  returnReason: string;
};

const statusText: Record<string, string> = {
  pending: "নতুন অর্ডার",
  processing: "প্রক্রিয়াধীন",
  shipped: "কুরিয়ারে",
  delivered: "ডেলিভারি সম্পন্ন",
  returned: "রিটার্ন",
  cancelled: "বাতিল",
};

const statusBadgeClass: Record<string, string> = {
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  processing: "bg-blue-50 text-blue-800 border-blue-200",
  shipped: "bg-purple-50 text-purple-800 border-purple-200",
  delivered: "bg-emerald-50 text-emerald-800 border-emerald-200",
  returned: "bg-orange-50 text-orange-800 border-orange-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
};

const STATUS_FILTERS: { value: string; label: string }[] = [
  { value: "all", label: "সব" },
  { value: "pending", label: "নতুন অর্ডার" },
  { value: "processing", label: "প্রক্রিয়াধীন" },
  { value: "shipped", label: "কুরিয়ারে" },
  { value: "delivered", label: "ডেলিভারি সম্পন্ন" },
  { value: "returned", label: "রিটার্ন" },
  { value: "cancelled", label: "বাতিল" },
];

const LIFECYCLE_OPTIONS: { value: string; label: string }[] = [
  { value: "pending", label: "নতুন / পেন্ডিং" },
  { value: "processing", label: "প্রসেসিং (প্যাকিং)" },
  { value: "shipped", label: "কুরিয়ারে পাঠানো হয়েছে" },
  { value: "delivered", label: "ডেলিভারি সম্পন্ন" },
  { value: "returned", label: "রিটার্ন" },
];

async function getFreshAdminToken(): Promise<string> {
  const { auth } = await import("@/lib/firebase/client");
  if (!auth?.currentUser) throw new Error("আবার লগইন করুন।");
  return auth.currentUser.getIdToken(true);
}

export default function AdminOrdersPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [orders, setOrders] = useState<OrderWithLifecycle[]>([]);
  const [busy, setBusy] = useState(true);
  const [acting, setActing] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [copiedId, setCopiedId] = useState("");
  const [drafts, setDrafts] = useState<Record<string, LifecycleDraft>>({});

  const refresh = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      setOrders((await getAdminOrders()) as OrderWithLifecycle[]);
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
        if (!cancelled) setOrders(items as OrderWithLifecycle[]);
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

  function getDraft(order: OrderWithLifecycle): LifecycleDraft {
    const existing = drafts[order.id];
    if (existing) return existing;
    const rawCourier = typeof order.courierLink === "string" ? order.courierLink : "";
    const isLater = rawCourier === "লিংক পরে দেওয়া হবে";
    return {
      status: LIFECYCLE_OPTIONS.some((o) => o.value === order.status) ? order.status : "pending",
      courierLink: isLater ? "" : rawCourier,
      courierLater: isLater,
      returnReason: typeof order.returnReason === "string" ? order.returnReason : "",
    };
  }

  function updateDraft(order: OrderWithLifecycle, patch: Partial<LifecycleDraft>) {
    setDrafts((prev) => ({
      ...prev,
      [order.id]: {
        ...getDraft(order),
        ...patch,
      },
    }));
  }

  async function copyOrderNumber(orderId: string, orderNumber: string) {
    try {
      await navigator.clipboard.writeText(orderNumber);
      setCopiedId(orderId);
      setTimeout(() => setCopiedId((prev) => (prev === orderId ? "" : prev)), 1500);
    } catch {
      // ignore clipboard errors
    }
  }

  async function updateLifecycleStatus(order: OrderWithLifecycle) {
    const draft = getDraft(order);
    if (draft.status === "shipped" && !draft.courierLater && !draft.courierLink.trim()) {
      setError("কুরিয়ারে পাঠাতে ট্র্যাকিং লিংক দিন অথবা 'লিংক পরে দেওয়া হবে' টিক দিন।");
      return;
    }
    if (draft.status === "returned" && draft.returnReason.trim().length < 3) {
      setError("অর্ডার রিটার্ন করতে অবশ্যই রিটার্নের কারণ লিখতে হবে।");
      return;
    }

    setActing(order.id);
    setError("");
    setNotice("");
    try {
      const token = await getFreshAdminToken();
      const response = await fetch(`/api/admin/orders/${encodeURIComponent(order.id)}/status`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({
          status: draft.status,
          courierLink: draft.courierLink.trim(),
          courierLater: draft.courierLater,
          returnReason: draft.returnReason.trim(),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "অর্ডারের স্ট্যাটাস আপডেট করা যায়নি।");
      setNotice(result.message ?? "অর্ডারের স্ট্যাটাস সফলভাবে আপডেট হয়েছে।");
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[order.id];
        return next;
      });
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "অর্ডারের স্ট্যাটাস আপডেট করা যায়নি।");
    } finally {
      setActing("");
    }
  }

  async function cancel(order: OrderWithLifecycle) {
    if (!window.confirm("এই অর্ডার বাতিল করে স্টক ফেরত দিতে চান?")) return;
    setActing(order.id);
    setError("");
    setNotice("");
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
            <p className="mt-1 text-sm text-[#617169]">সর্বশেষ ১০০টি COD অর্ডার ({filteredOrders.length.toLocaleString("bn-BD")}টি দেখানো হচ্ছে)</p>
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
        {notice && <p className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}

        {busy ? (
          <p className="mt-6">অর্ডার লোড হচ্ছে...</p>
        ) : filteredOrders.length === 0 ? (
          <p className="mt-6 rounded-xl bg-white p-6 text-sm text-[#617169]">কোনো অর্ডার পাওয়া যায়নি।</p>
        ) : (
          <div className="mt-5 space-y-4">
            {filteredOrders.map((order) => {
              const badgeStyle = statusBadgeClass[order.status] ?? "bg-neutral-100 text-neutral-700 border-neutral-200";
              const courierLink = typeof order.courierLink === "string" ? order.courierLink.trim() : "";
              const isExternalCourierUrl = courierLink.startsWith("http://") || courierLink.startsWith("https://");
              const returnReason = typeof order.returnReason === "string" ? order.returnReason.trim() : "";
              const draft = getDraft(order);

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

                  {courierLink && (
                    <div
                      className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 text-sm"
                      style={{ background: "var(--bg)", borderColor: "var(--line)", color: "var(--ink)" }}
                    >
                      <span className="font-semibold" style={{ color: "var(--muted)" }}>কুরিয়ার লিংক:</span>
                      {isExternalCourierUrl ? (
                        <a
                          href={courierLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="break-all font-medium text-[#0b6844] underline"
                        >
                          {courierLink}
                        </a>
                      ) : (
                        <span
                          className="rounded-md border px-2 py-0.5 text-xs font-medium"
                          style={{ background: "var(--panel)", borderColor: "var(--line)", color: "var(--ink)" }}
                        >
                          {courierLink}
                        </span>
                      )}
                    </div>
                  )}

                  {returnReason && (
                    <div
                      className="mt-3 rounded-lg border border-amber-400/50 px-3 py-2 text-sm"
                      style={{ background: "color-mix(in srgb, #f59e0b 12%, var(--panel))", color: "var(--ink)" }}
                    >
                      <span className="font-semibold">রিটার্নের কারণ: </span>
                      <span>{returnReason}</span>
                    </div>
                  )}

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
                              {item.variantName ? item.variantName + " · " : ""}× {Number(item.quantity).toLocaleString("bn-BD")}
                            </p>
                          </div>
                          <div className="shrink-0 font-semibold" style={{ color: "var(--ink)" }}>
                            ৳{Number(item.lineTotal ?? 0).toLocaleString("bn-BD")}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {order.status !== "cancelled" && (
                    <div
                      className="mt-4 rounded-lg border p-3"
                      style={{ background: "var(--bg)", borderColor: "var(--line)", color: "var(--ink)" }}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <label htmlFor={`status-${order.id}`} className="text-xs font-semibold" style={{ color: "var(--muted)" }}>
                          স্ট্যাটাস পরিবর্তন
                        </label>
                        <select
                          id={`status-${order.id}`}
                          value={draft.status}
                          onChange={(e) => updateDraft(order, { status: e.target.value })}
                          disabled={acting === order.id}
                          className="rounded-lg border px-3 py-2 text-sm outline-none disabled:opacity-50"
                          style={{ background: "var(--panel)", borderColor: "var(--line)", color: "var(--ink)" }}
                        >
                          {LIFECYCLE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => void updateLifecycleStatus(order)}
                          disabled={acting === order.id}
                          className="rounded-lg bg-[#06452f] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                        >
                          {acting === order.id ? "আপডেট হচ্ছে..." : "স্ট্যাটাস আপডেট"}
                        </button>
                      </div>

                      {draft.status === "shipped" && (
                        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                          <input
                            type="text"
                            value={draft.courierLink}
                            onChange={(e) => updateDraft(order, { courierLink: e.target.value })}
                            disabled={draft.courierLater || acting === order.id}
                            placeholder="কুরিয়ার ট্র্যাকিং লিংক (https://...)"
                            className="w-full rounded-lg border px-3 py-2 text-sm outline-none disabled:opacity-50 sm:flex-1"
                            style={{ background: "var(--panel)", borderColor: "var(--line)", color: "var(--ink)" }}
                          />
                          <label
                            className="inline-flex shrink-0 cursor-pointer items-center gap-2 text-xs font-medium"
                            style={{ color: "var(--ink)" }}
                          >
                            <input
                              type="checkbox"
                              checked={draft.courierLater}
                              onChange={(e) => updateDraft(order, { courierLater: e.target.checked })}
                              disabled={acting === order.id}
                            />
                            লিংক পরে দেওয়া হবে
                          </label>
                        </div>
                      )}

                      {draft.status === "returned" && (
                        <div className="mt-3">
                          <textarea
                            rows={2}
                            value={draft.returnReason}
                            onChange={(e) => updateDraft(order, { returnReason: e.target.value })}
                            disabled={acting === order.id}
                            placeholder="রিটার্নের কারণ লিখুন (বাধ্যতামূলক)"
                            className="w-full rounded-lg border px-3 py-2 text-sm outline-none disabled:opacity-50"
                            style={{ background: "var(--panel)", borderColor: "var(--line)", color: "var(--ink)" }}
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {order.status === "pending" && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void cancel(order)}
                        disabled={acting === order.id}
                        className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 disabled:opacity-50"
                      >
                        {acting === order.id ? "বাতিল হচ্ছে..." : "অর্ডার বাতিল ও স্টক ফেরত"}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
