"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";

type IncompleteOrderStatus = "incomplete" | "recovered" | "ignored";

interface IncompleteOrderItem {
  name: string;
  quantity: number;
  price: number;
}

interface IncompleteOrderRecord {
  id: string;
  phone: string;
  customerName: string;
  address: string;
  district: string;
  items: IncompleteOrderItem[];
  subtotal: number;
  source: string;
  status: IncompleteOrderStatus;
  createdAt: string;
  updatedAt: string;
}

const STATUS_BADGE: Record<IncompleteOrderStatus, { label: string; cls: string }> = {
  incomplete: { label: "অসম্পূর্ণ", cls: "bg-[#fef3c7] text-[#92400e]" },
  recovered: { label: "রিকভারড", cls: "bg-[#dcfce7] text-[#166534]" },
  ignored: { label: "উপেক্ষিত", cls: "bg-[#f3f4f6] text-[#4b5563]" },
};

function toWhatsappNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("880")) return digits;
  if (digits.startsWith("0")) return `88${digits}`;
  return digits;
}

export default function AdminIncompleteOrdersPage() {
  const { user, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<IncompleteOrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | IncompleteOrderStatus>("all");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user || (user.role !== "super_admin" && user.role !== "manager")) return;

    let cancelled = false;
    fetch("/api/admin/incomplete-orders", {
      cache: "no-store",
      credentials: "include",
    })
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as {
          orders?: IncompleteOrderRecord[];
          error?: string;
        };
        if (!res.ok) {
          throw new Error(data.error || "অসম্পূর্ণ অর্ডার তালিকা লোড করা যায়নি।");
        }
        if (!cancelled) {
          setOrders(Array.isArray(data.orders) ? data.orders : []);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "অসম্পূর্ণ অর্ডার তালিকা লোড করা যায়নি।"
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authLoading, user]);

  const summary = useMemo(() => {
    const total = orders.length;
    const incompleteList = orders.filter((o) => o.status === "incomplete");
    const recovered = orders.filter((o) => o.status === "recovered").length;
    const ignored = orders.filter((o) => o.status === "ignored").length;
    const potentialRevenue = incompleteList.reduce(
      (sum, o) => sum + (o.subtotal || 0),
      0
    );
    return {
      total,
      incomplete: incompleteList.length,
      recovered,
      ignored,
      potentialRevenue,
    };
  }, [orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (filterStatus !== "all" && order.status !== filterStatus) return false;
      if (!q) return true;
      return (
        order.phone.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.address.toLowerCase().includes(q) ||
        order.district.toLowerCase().includes(q) ||
        order.items.some((item) => item.name.toLowerCase().includes(q))
      );
    });
  }, [orders, filterStatus, search]);

  async function updateStatus(id: string, status: IncompleteOrderStatus) {
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/incomplete-orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ id, status }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "স্ট্যাটাস আপডেট করা যায়নি।");

      setOrders((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status } : item))
      );
      setNotice("অর্ডারের স্ট্যাটাস আপডেট হয়েছে।");
    } catch (err) {
      setError(err instanceof Error ? err.message : "স্ট্যাটাস আপডেট করা যায়নি।");
    } finally {
      setBusyId(null);
    }
  }

  async function removeOrder(id: string) {
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      const res = await fetch(
        `/api/admin/incomplete-orders?id=${encodeURIComponent(id)}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "মুছে ফেলা যায়নি।");

      setOrders((prev) => prev.filter((item) => item.id !== id));
      setNotice("অসম্পূর্ণ অর্ডার মুছে ফেলা হয়েছে।");
    } catch (err) {
      setError(err instanceof Error ? err.message : "মুছে ফেলা যায়নি।");
    } finally {
      setBusyId(null);
    }
  }

  if (authLoading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-12 text-center text-sm text-[var(--muted)]">
        লোড হচ্ছে...
      </main>
    );
  }

  if (!user || (user.role !== "super_admin" && user.role !== "manager")) {
    return (
      <main className="mx-auto max-w-lg px-4 py-12">
        <div className="rounded-xl border border-[#f2c6c2] bg-white p-6 text-center">
          <h1 className="text-lg font-bold text-[#991b1b]">অনুমতি নেই</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            এই পেজটি শুধু Super Admin ও Manager দেখতে পারবেন।
          </p>
          <div className="mt-4">
            <Link
              href="/admin/dashboard"
              className="text-sm font-bold text-[var(--green)] underline"
            >
              ড্যাশবোর্ডে ফিরে যান
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--ink)]">অসম্পূর্ণ অর্ডার</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            চেকআউট থেকে অর্ডার সম্পন্ন না করা গ্রাহকদের তালিকা ও ফলো-আপ।
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/settings"
            className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs font-bold text-[var(--ink)] hover:border-[var(--green2)]"
          >
            ← সেটিংস
          </Link>
          <Link
            href="/admin/orders"
            className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs font-bold text-[var(--ink)] hover:border-[var(--green2)]"
          >
            অর্ডারসমূহ
          </Link>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[var(--border)] bg-white p-4">
          <p className="text-xs text-[var(--muted)]">মোট এন্ট্রি</p>
          <p className="mt-1 text-2xl font-bold text-[var(--ink)]">{summary.total}</p>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-white p-4">
          <p className="text-xs text-[var(--muted)]">ফলো-আপ বাকি</p>
          <p className="mt-1 text-2xl font-bold text-[#92400e]">
            {summary.incomplete}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-white p-4">
          <p className="text-xs text-[var(--muted)]">রিকভারড</p>
          <p className="mt-1 text-2xl font-bold text-[#166534]">
            {summary.recovered}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-white p-4">
          <p className="text-xs text-[var(--muted)]">সম্ভাব্য বিক্রি</p>
          <p className="mt-1 text-2xl font-bold text-[var(--green)]">
            ৳{summary.potentialRevenue.toLocaleString("bn-BD")}
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-[#f2c6c2] bg-[#fef2f2] px-4 py-3 text-sm text-[#991b1b]">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-[#bbf7d0] bg-[#f0fdf4] px-4 py-3 text-sm text-[#166534]">
          {notice}
        </div>
      )}

      <div className="flex flex-col gap-3 rounded-xl border border-[var(--border)] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {(["all", "incomplete", "recovered", "ignored"] as const).map((st) => {
            const active = filterStatus === st;
            const label =
              st === "all"
                ? "সবগুলো"
                : st === "incomplete"
                  ? "অসম্পূর্ণ"
                  : st === "recovered"
                    ? "রিকভারড"
                    : "উপেক্ষিত";
            return (
              <button
                key={st}
                type="button"
                onClick={() => setFilterStatus(st)}
                className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? "bg-[var(--green)] text-white"
                    : "border border-[var(--border)] bg-white text-[var(--muted)] hover:border-[var(--green2)]"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ফোন, নাম, ঠিকানা বা পণ্য খুঁজুন..."
          className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-sm text-[var(--ink)] outline-none focus:border-[var(--green2)] sm:max-w-xs"
        />
      </div>

      <div className="rounded-xl border border-[var(--border)] bg-white p-4">
        {loading ? (
          <p className="py-8 text-center text-sm text-[var(--muted)]">
            তালিকা লোড হচ্ছে...
          </p>
        ) : filtered.length === 0 ? (
          <p className="py-8 text-center text-sm text-[var(--muted)]">
            কোনো অসম্পূর্ণ অর্ডার পাওয়া যায়নি।
          </p>
        ) : (
          <div className="space-y-3">
            {filtered.map((order) => {
              const badge = STATUS_BADGE[order.status];
              const isBusy = busyId === order.id;
              const wa = toWhatsappNumber(order.phone);
              return (
                <article
                  key={order.id}
                  className="rounded-lg border border-[var(--border)] p-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-[var(--ink)]">
                          {order.customerName || "নাম নেই"}
                        </span>
                        <a
                          href={`tel:${order.phone}`}
                          className="text-sm font-bold text-[var(--green)] underline"
                        >
                          {order.phone}
                        </a>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      {(order.address || order.district) && (
                        <p className="text-xs text-[var(--muted)]">
                          ঠিকানা: {[order.address, order.district].filter(Boolean).join(", ")}
                        </p>
                      )}
                      {order.items.length > 0 && (
                        <p className="text-xs text-[var(--ink)]">
                          পণ্য:{" "}
                          {order.items
                            .map((i) => `${i.name} × ${i.quantity}`)
                            .join(", ")}
                        </p>
                      )}
                      <p className="text-xs font-bold text-[var(--ink)]">
                        সম্ভাব্য মূল্য: ৳{order.subtotal.toLocaleString("bn-BD")} · উৎস:{" "}
                        {order.source}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`https://wa.me/${wa}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-[#bbf7d0] bg-[#f0fdf4] px-3 py-1.5 text-xs font-bold text-[#166534]"
                      >
                        WhatsApp
                      </a>
                      {order.status !== "recovered" && (
                        <Button
                          variant="primary"
                          disabled={isBusy}
                          onClick={() => updateStatus(order.id, "recovered")}
                        >
                          রিকভারড
                        </Button>
                      )}
                      {order.status !== "ignored" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => updateStatus(order.id, "ignored")}
                          className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-bold text-[var(--muted)] hover:bg-[var(--cream)] disabled:opacity-50"
                        >
                          উপেক্ষা
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => removeOrder(order.id)}
                        className="rounded-lg border border-[#f2c6c2] px-3 py-1.5 text-xs font-bold text-[#991b1b] hover:bg-[#fef2f2] disabled:opacity-50"
                      >
                        মুছুন
                      </button>
                    </div>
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
