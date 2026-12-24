"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";

type CustomerRow = {
  phone: string;
  name: string;
  address: string;
  totalOrders: number;
  deliveredOrders: number;
  returnedOrCancelledOrders: number;
  pendingOrders: number;
  totalSpent: number;
  successRatePercent: number;
  lastOrderAt: string | null;
  lastOrderNumber: string;
};

type CustomersSummary = {
  totalCustomers: number;
  repeatCustomers: number;
  totalRevenue: number;
};

function formatCurrency(amount: number): string {
  return `৳${Math.round(amount).toLocaleString("bn-BD")}`;
}

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return "—";
  return new Date(parsed).toLocaleDateString("bn-BD", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function getSuccessBadgeClass(row: CustomerRow): string {
  const completed = row.deliveredOrders + row.returnedOrCancelledOrders;
  if (completed === 0) {
    return "bg-slate-100 text-slate-700 border-slate-200";
  }
  if (row.successRatePercent >= 80) {
    return "bg-emerald-50 text-emerald-700 border-emerald-200";
  }
  if (row.successRatePercent >= 50) {
    return "bg-amber-50 text-amber-700 border-amber-200";
  }
  return "bg-rose-50 text-rose-700 border-rose-200";
}

export default function AdminCustomersPage() {
  const { user, loading: authLoading } = useAuth();
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [summary, setSummary] = useState<CustomersSummary>({
    totalCustomers: 0,
    repeatCustomers: 0,
    totalRevenue: 0,
  });
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (authLoading) return;
    if (!user || (user.role !== "super_admin" && user.role !== "manager")) return;

    let cancelled = false;
    fetch("/api/admin/customers", { cache: "no-store", credentials: "include" })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "কাস্টমার তালিকা লোড করা যায়নি।");
        }
        if (!cancelled) {
          const rows = Array.isArray(data.customers) ? data.customers : [];
          setCustomers(rows);
          setSummary({
            totalCustomers:
              typeof data.summary?.totalCustomers === "number"
                ? data.summary.totalCustomers
                : rows.length,
            repeatCustomers:
              typeof data.summary?.repeatCustomers === "number"
                ? data.summary.repeatCustomers
                : 0,
            totalRevenue:
              typeof data.summary?.totalRevenue === "number"
                ? data.summary.totalRevenue
                : 0,
          });
          setError("");
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "কাস্টমার তালিকা লোড করা যায়নি।"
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

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(query) ||
        c.phone.toLowerCase().includes(query)
    );
  }, [customers, search]);

  function handleExportCsv() {
    const headers = [
      "নাম",
      "ফোন",
      "ঠিকানা",
      "মোট অর্ডার",
      "ডেলিভারি",
      "রিটার্ন/ক্যান্সেল",
      "পেন্ডিং",
      "সফলতার হার (%)",
      "মোট খরচ (৳)",
      "সর্বশেষ অর্ডার নম্বর",
      "সর্বশেষ অর্ডারের তারিখ",
    ];

    const lines = [
      headers.map(escapeCsvCell).join(","),
      ...filteredCustomers.map((c) => {
        const completed = c.deliveredOrders + c.returnedOrCancelledOrders;
        const rateLabel = completed > 0 ? `${c.successRatePercent}%` : "N/A";
        return [
          c.name,
          c.phone,
          c.address,
          c.totalOrders,
          c.deliveredOrders,
          c.returnedOrCancelledOrders,
          c.pendingOrders,
          rateLabel,
          c.totalSpent,
          c.lastOrderNumber,
          c.lastOrderAt ?? "",
        ]
          .map(escapeCsvCell)
          .join(",");
      }),
    ];

    const csvContent = "\uFEFF" + lines.join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `customers-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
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
      <main className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-xl border border-[#f2c6c2] bg-white p-6 text-center">
          <h1 className="text-lg font-bold text-[#a32c22]">অনুমতি নেই</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            এই পেজটি দেখার জন্য অ্যাডমিন বা ম্যানেজার অ্যাকাউন্ট দিয়ে সাইন ইন করুন।
          </p>
          <div className="mt-4">
            <Link href="/admin/dashboard" className="text-sm font-medium underline">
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
          <h1 className="text-2xl font-bold text-[var(--ink)]">কাস্টমার তালিকা</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            সর্বশেষ ৫০০টি অর্ডারের ভিত্তিতে কাস্টমারদের অর্ডার সামারি ও সফলতার হার।
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/dashboard"
            className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm font-medium text-[var(--ink)] hover:bg-slate-50"
          >
            ড্যাশবোর্ড
          </Link>
          <Link
            href="/admin/settings"
            className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm font-medium text-[var(--ink)] hover:bg-slate-50"
          >
            সেটিংস
          </Link>
          <Button
            type="button"
            variant="primary"
            onClick={handleExportCsv}
            disabled={loading || filteredCustomers.length === 0}
          >
            CSV এক্সপোর্ট
          </Button>
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[var(--border)] bg-white p-5">
          <p className="text-sm text-[var(--muted)]">মোট কাস্টমার</p>
          <p className="mt-2 text-2xl font-bold text-[var(--ink)]">
            {summary.totalCustomers.toLocaleString("bn-BD")}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-white p-5">
          <p className="text-sm text-[var(--muted)]">রিপিট কাস্টমার</p>
          <p className="mt-2 text-2xl font-bold text-[var(--ink)]">
            {summary.repeatCustomers.toLocaleString("bn-BD")}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-white p-5">
          <p className="text-sm text-[var(--muted)]">মোট অর্ডার মূল্য (৳)</p>
          <p className="mt-2 text-2xl font-bold text-[var(--ink)]">
            {formatCurrency(summary.totalRevenue)}
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-[var(--border)] bg-white p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="নাম বা ফোন নম্বর দিয়ে খুঁজুন..."
            className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-sm outline-none focus:border-[var(--primary)] sm:max-w-sm"
          />
          <p className="text-xs text-[var(--muted)]">
            দেখানো হচ্ছে: {filteredCustomers.length.toLocaleString("bn-BD")} জন
          </p>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-[#f2c6c2] bg-[#fdf2f2] px-4 py-3 text-sm text-[#a32c22]">
            {error}
          </div>
        )}

        {loading ? (
          <p className="py-10 text-center text-sm text-[var(--muted)]">
            কাস্টমার তালিকা লোড হচ্ছে...
          </p>
        ) : filteredCustomers.length === 0 ? (
          <p className="py-10 text-center text-sm text-[var(--muted)]">
            কোনো কাস্টমার পাওয়া যায়নি।
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full divide-y divide-[var(--border)] text-sm">
              <thead>
                <tr className="bg-slate-50 text-left text-xs font-semibold text-[var(--muted)]">
                  <th className="px-3 py-3">কাস্টমার ও ফোন</th>
                  <th className="px-3 py-3 text-center">মোট অর্ডার</th>
                  <th className="px-3 py-3 text-center">ডেলিভারি/রিটার্ন</th>
                  <th className="px-3 py-3 text-center">সফলতার হার (%)</th>
                  <th className="px-3 py-3 text-right">মোট খরচ (৳)</th>
                  <th className="px-3 py-3 text-right">সর্বশেষ অর্ডার</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filteredCustomers.map((customer) => {
                  const completed =
                    customer.deliveredOrders + customer.returnedOrCancelledOrders;
                  return (
                    <tr key={customer.phone} className="hover:bg-slate-50/70">
                      <td className="px-3 py-3 align-top">
                        <div className="font-medium text-[var(--ink)]">
                          {customer.name}
                        </div>
                        <div className="text-xs text-[var(--muted)]">
                          {customer.phone}
                        </div>
                        {customer.address ? (
                          <div className="mt-0.5 max-w-xs truncate text-xs text-[var(--muted)]">
                            {customer.address}
                          </div>
                        ) : null}
                      </td>
                      <td className="px-3 py-3 text-center align-top font-medium">
                        {customer.totalOrders.toLocaleString("bn-BD")}
                      </td>
                      <td className="px-3 py-3 text-center align-top text-xs">
                        <span className="font-medium text-emerald-700">
                          {customer.deliveredOrders.toLocaleString("bn-BD")}
                        </span>
                        <span className="mx-1 text-[var(--muted)]">/</span>
                        <span className="font-medium text-rose-700">
                          {customer.returnedOrCancelledOrders.toLocaleString("bn-BD")}
                        </span>
                        {customer.pendingOrders > 0 ? (
                          <div className="mt-0.5 text-[11px] text-[var(--muted)]">
                            পেন্ডিং: {customer.pendingOrders.toLocaleString("bn-BD")}
                          </div>
                        ) : null}
                      </td>
                      <td className="px-3 py-3 text-center align-top">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getSuccessBadgeClass(customer)}`}
                        >
                          {completed > 0
                            ? `${customer.successRatePercent}%`
                            : "নতুন"}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right align-top font-medium">
                        {formatCurrency(customer.totalSpent)}
                      </td>
                      <td className="px-3 py-3 text-right align-top text-xs">
                        <div className="font-medium text-[var(--ink)]">
                          #{customer.lastOrderNumber}
                        </div>
                        <div className="text-[var(--muted)]">
                          {formatDate(customer.lastOrderAt)}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
