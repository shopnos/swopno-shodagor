"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { bootstrapFirstSuperAdmin } from "@/lib/catalog/admin-api";

export default function AdminBootstrapPage() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const [secret, setSecret] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await bootstrapFirstSuperAdmin(secret);
      setSecret("");
      setMessage(result.message ?? "Super Admin role assigned.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Bootstrap ব্যর্থ হয়েছে।");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <main className="grid min-h-screen place-items-center bg-[#f7f5ef] p-6">অ্যাকাউন্ট যাচাই হচ্ছে...</main>;
  if (!user) return <main className="grid min-h-screen place-items-center bg-[#f7f5ef] p-6"><Link className="font-semibold text-[#1d5949]" href="/login">প্রথমে লগইন করুন</Link></main>;

  return (
    <main className="min-h-screen bg-[#f7f5ef] px-4 py-10 text-[#172c27]">
      <section className="mx-auto max-w-lg rounded-2xl bg-white p-6 shadow-sm sm:p-8">
        <p className="text-xs font-bold tracking-widest text-[#9a8050]">ONE-TIME OWNER SETUP</p>
        <h1 className="mt-2 text-2xl font-bold">প্রথম Super Admin তৈরি</h1>
        <p className="mt-3 text-sm leading-6 text-[#617169]">শুধু Firebase-এ যাচাইকৃত এবং সার্ভারে নির্ধারিত মালিকের ইমেইল দিয়ে এই ধাপ সম্পন্ন করা যাবে। Secret কখনো কাউকে পাঠাবেন না।</p>
        <p className="mt-4 text-sm">বর্তমান অ্যাকাউন্ট: <strong>{user.email}</strong></p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-sm font-medium">One-time bootstrap secret
            <input type="password" autoComplete="off" required minLength={32} value={secret} onChange={(event) => setSecret(event.target.value)} className="mt-2 w-full rounded-lg border border-[#d8dfd9] px-3 py-3" />
          </label>
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {message && <div className="rounded-lg bg-[#eef6ef] p-3 text-sm text-[#24563c]"><p>{message}</p><button type="button" onClick={async () => { await logout(); router.replace("/login"); }} className="mt-3 font-semibold underline">Sign out করে আবার Sign in করুন</button></div>}
          <button type="submit" disabled={busy || Boolean(message)} className="w-full rounded-lg bg-[#123b32] px-4 py-3 font-semibold text-white disabled:opacity-50">{busy ? "যাচাই হচ্ছে..." : "Super Admin সেটআপ করুন"}</button>
        </form>
      </section>
    </main>
  );
}
