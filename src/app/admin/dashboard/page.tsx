"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { getFreshAdminToken } from "@/lib/firebase/admin-token";

type Data = {
  today: { orders: number; sales: number };
  month: { orders: number; sales: number; truncated: boolean };
  pendingOrders: number;
  activeProducts: number;
  lowStockProducts: number;
  productListTruncated: boolean;
};

const money = (n: number) => "৳" + Number(n || 0).toLocaleString("bn-BD");

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      const token = await getFreshAdminToken();
      const r = await fetch("/api/admin/dashboard", {
        headers: { Authorization: "Bearer " + token },
        cache: "no-store",
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "ড্যাশবোর্ড লোড হয়নি।");
      setData(d);
    } catch (e) {
      setError(e instanceof Error ? e.message : "ড্যাশবোর্ড লোড হয়নি।");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  useEffect(() => {
    if (!loading && user && (user.role === "super_admin" || user.role === "manager")) {
      void Promise.resolve().then(load);
    }
  }, [loading, user, load]);

  if (loading || !user) {
    return <main className="policy-page grid place-items-center p-8">অ্যাকাউন্ট যাচাই হচ্ছে...</main>;
  }

  if (user.role !== "super_admin" && user.role !== "manager") {
    return (
      <main className="policy-page grid place-items-center p-8 text-center">
        <div className="policy-card p-6">
          <p className="font-semibold">অনুমতি নেই।</p>
          <Link href="/account" className="policy-link mt-3 inline-block text-sm">← অ্যাকাউন্টে ফিরুন</Link>
        </div>
      </main>
    );
  }

  const cards = data
    ? ([
        ["আজকের অর্ডার", data.today.orders],
        ["আজকের বিক্রয়", money(data.today.sales)],
        ["চলতি মাসের অর্ডার", data.month.orders],
        ["চলতি মাসের বিক্রয়", money(data.month.sales)],
        ["অপেক্ষমাণ অর্ডার", data.pendingOrders],
        ["সক্রিয় পণ্য", data.activeProducts],
        ["কম স্টকের পণ্য", data.lowStockProducts],
      ] as Array<[string, string | number]>)
    : [];

  return (
    <main className="policy-page px-4 py-6 sm:py-8">
      <div className="mx-auto max-w-6xl">
        <Link href="/account" className="policy-link text-sm">← অ্যাকাউন্ট</Link>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="policy-heading text-2xl font-bold">ব্যবসার ড্যাশবোর্ড</h1>
            <p className="policy-muted mt-1 text-sm">আজ ও চলতি মাসের ব্যবসায়িক সারাংশ</p>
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

        {data && (
          <>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {cards.map(([k, v]) => (
                <article key={k} className="policy-card min-w-0 p-4">
                  <p className="policy-muted text-xs">{k}</p>
                  <p className="policy-heading mt-2 break-words text-lg font-bold sm:text-xl">
                    {typeof v === "number" ? v.toLocaleString("bn-BD") : v}
                  </p>
                </article>
              ))}
            </div>
            {(data.month.truncated || data.productListTruncated) && (
              <p className="mt-3 text-xs text-amber-600 dark:text-amber-300">
                ডেটার সীমার কারণে কিছু পুরোনো রেকর্ড এই সারাংশে অন্তর্ভুক্ত নাও হতে পারে। বিস্তারিত রিপোর্ট দেখুন।
              </p>
            )}
          </>
        )}

        <nav className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
          <Link className="policy-card p-3.5 text-center text-sm font-semibold" href="/admin/orders">অর্ডার ব্যবস্থাপনা</Link>
          <Link className="policy-card p-3.5 text-center text-sm font-semibold" href="/admin/products">পণ্য ব্যবস্থাপনা</Link>
          <Link className="policy-card p-3.5 text-center text-sm font-semibold" href="/admin/products/new">নতুন পণ্য যোগ</Link>
          <Link className="policy-card p-3.5 text-center text-sm font-semibold" href="/admin/packer">প্যাকিং ও কুরিয়ার</Link>
          <Link className="policy-card p-3.5 text-center text-sm font-semibold" href="/admin/reports">বিক্রয় রিপোর্ট</Link>
          <Link className="policy-card p-3.5 text-center text-sm font-semibold" href="/admin/inventory">ইনভেন্টরি</Link>
          <Link className="policy-card p-3.5 text-center text-sm font-semibold" href="/admin/pos">POS বিক্রয়</Link>
          <Link className="policy-card p-3.5 text-center text-sm font-semibold" href="/admin/coupons">কুপন ও অফার</Link>
          <Link className="policy-card p-3.5 text-center text-sm font-semibold" href="/admin/profit-loss">লাভ-ক্ষতি ও খরচ</Link>
          <Link className="policy-card p-3.5 text-center text-sm font-semibold" href="/admin/products/import">CSV Import</Link>
          <Link className="policy-card p-3.5 text-center text-sm font-semibold" href="/admin/products/export">CSV Export</Link>
          <Link className="policy-card p-3.5 text-center text-sm font-semibold" href="/admin/settings/brand">স্টোর সেটিংস</Link>
          {user.role === "super_admin" && (
            <Link className="policy-card p-3.5 text-center text-sm font-semibold" href="/admin/staff">কর্মী ও ভূমিকা</Link>
          )}
          {user.role === "super_admin" && (
            <Link className="policy-card p-3.5 text-center text-sm font-semibold" href="/admin/integrations">Integration Settings</Link>
          )}
        </nav>
      </div>
    </main>
  );
}
