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
    return <main className="grid min-h-screen place-items-center bg-[#f7f5ef] p-6 text-[#172c27]">অ্যাকাউন্টের তথ্য যাচাই হচ্ছে...</main>;
  }

  if (!user) {
    return <main className="grid min-h-screen place-items-center bg-[#f7f5ef] p-6 text-[#172c27]">লগইন পেজে নেওয়া হচ্ছে...</main>;
  }

  return (
    <main className="min-h-screen bg-[#f7f5ef] px-4 py-10 text-[#172c27]">
      <section className="mx-auto w-full max-w-xl rounded-2xl border border-[#e6e9e2] bg-white p-6 shadow-sm sm:p-8">
        <Link href="/" className="text-sm font-semibold text-[#0b6844]">← Siyabah Yasmin</Link>
        <p className="mt-8 text-xs font-bold tracking-[.16em] text-[#c99a32]">MY ACCOUNT</p>
        <h1 className="mt-2 text-2xl font-bold">আমার অ্যাকাউন্ট</h1>
        <div className="mt-6 space-y-4 rounded-xl bg-[#f7f8f5] p-4 text-sm">
          <div>
            <p className="text-xs text-[#6d7a73]">ইমেইল</p>
            <p className="mt-1 font-semibold">{user.email ?? "ইমেইল পাওয়া যায়নি"}</p>
          </div>
          <div>
            <p className="text-xs text-[#6d7a73]">ইমেইল যাচাই</p>
            <p className="mt-1 font-semibold">{user.emailVerified ? "যাচাই করা হয়েছে" : "যাচাই করা হয়নি"}</p>
          </div>
          <div>
            <p className="text-xs text-[#6d7a73]">অ্যাকাউন্টের ভূমিকা</p>
            <p className="mt-1 font-semibold">{user.role ? roleLabels[user.role] : "এখনো নির্ধারণ করা হয়নি"}</p>
          </div>
        </div>
        {(user.role === "super_admin" || user.role === "manager") && (
          <div className="mt-6 grid gap-2 sm:grid-cols-2">
            <Link href="/admin/dashboard" className="rounded-lg bg-[#06452f] px-4 py-3 text-center text-sm font-semibold text-white">ব্যবসার ড্যাশবোর্ড</Link>
            <Link href="/admin/products" className="rounded-lg border border-[#cbd8cf] bg-white px-4 py-3 text-center text-sm font-semibold text-[#0b6844]">পণ্য ব্যবস্থাপনা</Link>
            <Link href="/admin/products/new" className="rounded-lg border border-[#cbd8cf] bg-white px-4 py-3 text-center text-sm font-semibold text-[#0b6844]">নতুন পণ্য যোগ করুন</Link>
            <Link href="/admin/orders" className="rounded-lg border border-[#cbd8cf] bg-white px-4 py-3 text-center text-sm font-semibold text-[#0b6844]">অর্ডার ব্যবস্থাপনা</Link>
            <Link href="/admin/packer" className="rounded-lg border border-[#cbd8cf] bg-white px-4 py-3 text-center text-sm font-semibold text-[#0b6844]">প্যাকিং ও কুরিয়ার কিউ</Link>
            <Link href="/admin/reports" className="rounded-lg border border-[#cbd8cf] bg-white px-4 py-3 text-center text-sm font-semibold text-[#0b6844]">ব্যবসার রিপোর্ট</Link>
            <Link href="/admin/pos" className="rounded-lg border border-[#cbd8cf] bg-white px-4 py-3 text-center text-sm font-semibold text-[#0b6844]">POS বিক্রয়</Link>
            <Link href="/admin/inventory" className="rounded-lg border border-[#cbd8cf] bg-white px-4 py-3 text-center text-sm font-semibold text-[#0b6844]">স্টক রিপোর্ট</Link>
            <Link href="/admin/products/import" className="rounded-lg border border-[#cbd8cf] bg-white px-4 py-3 text-center text-sm font-semibold text-[#0b6844]">CSV Import</Link>
            <Link href="/admin/products/export" className="rounded-lg border border-[#cbd8cf] bg-white px-4 py-3 text-center text-sm font-semibold text-[#0b6844]">CSV Export</Link>
            <Link href="/admin/profit-loss" className="rounded-lg border border-[#cbd8cf] bg-white px-4 py-3 text-center text-sm font-semibold text-[#0b6844]">লাভ-ক্ষতি ও খরচ</Link>
            <Link href="/admin/coupons" className="rounded-lg border border-[#cbd8cf] bg-white px-4 py-3 text-center text-sm font-semibold text-[#0b6844]">কুপন ও অফার</Link>
            {user.role === "super_admin" && <Link href="/admin/staff" className="rounded-lg border border-[#cbd8cf] bg-white px-4 py-3 text-center text-sm font-semibold text-[#0b6844]">কর্মী ও ভূমিকা</Link>}
            {user.role === "super_admin" && <Link href="/admin/integrations" className="rounded-lg border border-[#cbd8cf] bg-white px-4 py-3 text-center text-sm font-semibold text-[#0b6844]">Integration Settings</Link>}
          </div>
        )}
        {user.role === "packer" && <div className="mt-6"><Link href="/admin/packer" className="block rounded-lg bg-[#06452f] px-4 py-3 text-center text-sm font-semibold text-white">প্যাকিং ও কুরিয়ার কিউ খুলুন</Link></div>}
        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">সেশন যাচাইয়ে সমস্যা হয়েছে। আবার লগইন করুন।</p>}
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="mt-6 w-full rounded-lg bg-[#06452f] px-4 py-3 font-semibold text-white transition hover:bg-[#0b6844] disabled:opacity-50"
        >
          {loggingOut ? "লগআউট হচ্ছে..." : "লগআউট"}
        </button>
        <p className="mt-4 text-xs leading-6 text-[#6d7a73]">
          অ্যাকাউন্টের ভূমিকা Firebase-এর যাচাইকৃত token claim থেকে পড়া হয়। এখানে ভূমিকা পরিবর্তনের কোনো সুবিধা নেই।
        </p>
      </section>
    </main>
  );
}
