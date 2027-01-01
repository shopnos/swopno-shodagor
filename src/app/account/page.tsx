"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";

const roleLabels: Record<string, string> = {
  super_admin: "সুপার অ্যাডমিন",
  manager: "ম্যানেজার",
  packer: "প্যাকার",
  customer: "কাস্টমার",
};

export default function AccountPage() {
  const router = useRouter();
  const { user, loading, error, logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
      router.replace("/login");
    } finally {
      setLoggingOut(false);
    }
  }

  if (loading) {
    return <main className="policy-page grid place-items-center p-6">অ্যাকাউন্টের তথ্য যাচাই হচ্ছে...</main>;
  }

  if (!user) {
    return <main className="policy-page grid place-items-center p-6">লগইন পেজে নেওয়া হচ্ছে...</main>;
  }

  const roleText = user.role ? roleLabels[user.role] ?? user.role : "এখনো নির্ধারণ করা হয়নি";

  return (
    <main className="policy-page px-4 py-8 sm:py-10">
      <section className="policy-card mx-auto w-full max-w-xl p-6 sm:p-8">
        <Link href="/" className="policy-link text-sm">← Siyabah Yasmin</Link>
        <p className="mt-6 text-xs font-bold tracking-[.16em] text-[#c99a32]">MY ACCOUNT</p>
        <h1 className="policy-heading mt-1.5 text-2xl font-bold">আমার অ্যাকাউন্ট</h1>

        <div className="policy-item-card mt-5 space-y-3.5 rounded-xl p-4 text-sm">
          <div className="min-w-0">
            <p className="policy-muted text-xs">ইমেইল</p>
            <p className="mt-0.5 break-all font-semibold">{user.email ?? "ইমেইল পাওয়া যায়নি"}</p>
          </div>
          <div>
            <p className="policy-muted text-xs">ইমেইল যাচাই</p>
            <p className="mt-0.5 font-semibold">{user.emailVerified ? "যাচাই করা হয়েছে" : "যাচাই করা হয়নি"}</p>
          </div>
          <div>
            <p className="policy-muted text-xs">অ্যাকাউন্টের ভূমিকা</p>
            <p className="mt-0.5 font-semibold">{roleText}</p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Link href="/order-tracking" className="policy-item-card rounded-lg px-3 py-2.5 text-center text-xs font-semibold sm:text-sm">
            অর্ডার ট্র্যাক
          </Link>
          <Link href="/cart" className="policy-item-card rounded-lg px-3 py-2.5 text-center text-xs font-semibold sm:text-sm">
            আমার কার্ট
          </Link>
          <Link href="/shop" className="policy-item-card col-span-2 rounded-lg px-3 py-2.5 text-center text-xs font-semibold sm:col-span-1 sm:text-sm">
            শপ দেখুন
          </Link>
        </div>

        {(user.role === "super_admin" || user.role === "manager") && (
          <div className="mt-6">
            <h2 className="policy-heading mb-2.5 text-sm font-bold">অ্যাডমিন প্যানেল</h2>
            <div className="grid grid-cols-2 gap-2">
              <Link href="/admin/dashboard" className="rounded-lg bg-[#06452f] px-3 py-2.5 text-center text-xs font-semibold text-white sm:text-sm">ব্যবসার ড্যাশবোর্ড</Link>
              <Link href="/admin/products" className="policy-item-card rounded-lg px-3 py-2.5 text-center text-xs font-semibold sm:text-sm">পণ্য ব্যবস্থাপনা</Link>
              <Link href="/admin/products/new" className="policy-item-card rounded-lg px-3 py-2.5 text-center text-xs font-semibold sm:text-sm">নতুন পণ্য যোগ</Link>
              <Link href="/admin/orders" className="policy-item-card rounded-lg px-3 py-2.5 text-center text-xs font-semibold sm:text-sm">অর্ডার ব্যবস্থাপনা</Link>
              <Link href="/admin/packer" className="policy-item-card rounded-lg px-3 py-2.5 text-center text-xs font-semibold sm:text-sm">প্যাকিং ও কুরিয়ার</Link>
              <Link href="/admin/reports" className="policy-item-card rounded-lg px-3 py-2.5 text-center text-xs font-semibold sm:text-sm">ব্যবসার রিপোর্ট</Link>
              <Link href="/admin/pos" className="policy-item-card rounded-lg px-3 py-2.5 text-center text-xs font-semibold sm:text-sm">POS বিক্রয়</Link>
              <Link href="/admin/inventory" className="policy-item-card rounded-lg px-3 py-2.5 text-center text-xs font-semibold sm:text-sm">স্টক রিপোর্ট</Link>
              <Link href="/admin/products/import" className="policy-item-card rounded-lg px-3 py-2.5 text-center text-xs font-semibold sm:text-sm">CSV Import</Link>
              <Link href="/admin/products/export" className="policy-item-card rounded-lg px-3 py-2.5 text-center text-xs font-semibold sm:text-sm">CSV Export</Link>
              <Link href="/admin/profit-loss" className="policy-item-card rounded-lg px-3 py-2.5 text-center text-xs font-semibold sm:text-sm">লাভ-ক্ষতি ও খরচ</Link>
              <Link href="/admin/coupons" className="policy-item-card rounded-lg px-3 py-2.5 text-center text-xs font-semibold sm:text-sm">কুপন ও অফার</Link>
              <Link href="/admin/settings/brand" className="policy-item-card rounded-lg px-3 py-2.5 text-center text-xs font-semibold sm:text-sm">স্টোর সেটিংস</Link>
              {user.role === "super_admin" && (
                <Link href="/admin/staff" className="policy-item-card rounded-lg px-3 py-2.5 text-center text-xs font-semibold sm:text-sm">কর্মী ও ভূমিকা</Link>
              )}
              {user.role === "super_admin" && (
                <Link href="/admin/integrations" className="policy-item-card col-span-2 rounded-lg px-3 py-2.5 text-center text-xs font-semibold sm:text-sm">Integration Settings</Link>
              )}
            </div>
          </div>
        )}

        {user.role === "packer" && (
          <div className="mt-6">
            <Link href="/admin/packer" className="block rounded-lg bg-[#06452f] px-4 py-3 text-center text-sm font-semibold text-white">
              প্যাকিং ও কুরিয়ার কিউ খুলুন
            </Link>
          </div>
        )}

        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            সেশন যাচাইয়ে সমস্যা হয়েছে। আবার লগইন করুন।
          </p>
        )}

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="mt-6 w-full rounded-lg bg-[#06452f] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#0b6844] disabled:opacity-50"
        >
          {loggingOut ? "লগআউট হচ্ছে..." : "লগআউট"}
        </button>

        <p className="policy-muted mt-4 text-xs leading-6">
          অ্যাকাউন্টের ভূমিকা Firebase-এর যাচাইকৃত token claim থেকে পড়া হয়। এখানে ভূমিকা পরিবর্তনের কোনো সুবিধা নেই।
        </p>
      </section>
    </main>
  );
}
