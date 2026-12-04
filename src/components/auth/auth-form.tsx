"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  loginWithEmail,
  registerWithEmail,
  requestPasswordReset,
} from "@/lib/firebase/auth";
import { isFirebaseConfigured } from "@/lib/firebase/client";

type Mode = "login" | "register" | "reset";

const messages: Record<string, string> = {
  "auth/invalid-email": "ইমেইল ঠিকানাটি সঠিক নয়।",
  "auth/user-not-found": "এই ইমেইলে কোনো অ্যাকাউন্ট পাওয়া যায়নি।",
  "auth/wrong-password": "পাসওয়ার্ড সঠিক নয়।",
  "auth/invalid-credential": "ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।",
  "auth/email-already-in-use": "এই ইমেইল দিয়ে আগে থেকেই অ্যাকাউন্ট আছে।",
  "auth/weak-password": "পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।",
  "auth/too-many-requests": "অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।",
};

function getErrorMessage(error: unknown): string {
  if (error && typeof error === "object" && "code" in error) {
    const code = String(error.code);
    if (messages[code]) return messages[code];
  }
  if (error instanceof Error && error.message === "EMAIL_NOT_VERIFIED") {\n    return "আপনার ইমেইল এখনো যাচাই করা হয়নি। রেজিস্ট্রেশনের সময় পাঠানো verification link-এ ক্লিক করে আবার লগইন করুন।";\n  }\n  if (error instanceof Error && error.message.includes("Firebase is not configured")) {
    return "Firebase এখনো সংযুক্ত করা হয়নি। Console-এর Web App configuration যোগ করার পর এই সুবিধা চালু হবে।";
  }
  return "অনুরোধটি সম্পন্ন হয়নি। তথ্য যাচাই করে আবার চেষ্টা করুন।";
}

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const title = mode === "login" ? "অ্যাকাউন্টে প্রবেশ করুন" : mode === "register" ? "নতুন অ্যাকাউন্ট খুলুন" : "পাসওয়ার্ড রিসেট";
  const submitLabel = mode === "login" ? "লগইন করুন" : mode === "register" ? "অ্যাকাউন্ট তৈরি করুন" : "রিসেট লিংক পাঠান";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (mode === "login") {
        await loginWithEmail(email, password);
        router.push("/");
        router.refresh();
      } else if (mode === "register") {
        await registerWithEmail(email, password);
        setNotice("অ্যাকাউন্ট তৈরি হয়েছে। আপাতত আপনার অ্যাকাউন্টে কোনো প্রশাসনিক ভূমিকা দেওয়া হয়নি।");
        router.push("/");
        router.refresh();
      } else {
        await requestPasswordReset(email);
        setNotice("পাসওয়ার্ড রিসেটের নির্দেশনা থাকলে আপনার ইমেইলে পাঠানো হয়েছে।");
      }
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f5ef] px-4 py-10 text-[#172c27]">
      <section className="mx-auto w-full max-w-md rounded-2xl border border-[#e6e9e2] bg-white p-6 shadow-sm sm:p-8">
        <Link href="/" className="text-sm font-semibold text-[#1d5949]">← স্বপ্ন সওদাগর</Link>
        <p className="mt-8 text-xs font-bold tracking-[.16em] text-[#9a8050]">SWOPNO SHODAGOR</p>
        <h1 className="mt-2 text-2xl font-bold">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-[#6d7a73]">ইমেইল ও পাসওয়ার্ড ব্যবহার করে নিরাপদে প্রবেশ করুন।</p>

        {!isFirebaseConfigured && (
          <div role="status" className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-900">
            Firebase Web App configuration এখনো যোগ করা হয়নি। তাই এই ফর্মের মাধ্যমে এখনই অ্যাকাউন্ট তৈরি বা লগইন করা যাবে না।
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label className="block text-sm font-medium">
            ইমেইল
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-2 w-full rounded-lg border border-[#d8dfd8] px-3 py-3 outline-none focus:border-[#1d5949]"
              placeholder="আপনার ইমেইল"
            />
          </label>
          {mode !== "reset" && (
            <label className="block text-sm font-medium">
              পাসওয়ার্ড
              <input
                type="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                minLength={6}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-2 w-full rounded-lg border border-[#d8dfd8] px-3 py-3 outline-none focus:border-[#1d5949]"
                placeholder="কমপক্ষে ৬ অক্ষর"
              />
            </label>
          )}
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {notice && <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
          <button
            type="submit"
            disabled={busy || !isFirebaseConfigured}
            className="w-full rounded-lg bg-[#123b32] px-4 py-3 font-semibold text-white transition hover:bg-[#1d5949] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? "অপেক্ষা করুন..." : submitLabel}
          </button>
        </form>

        <div className="mt-5 flex flex-wrap justify-between gap-3 text-sm text-[#1d5949]">
          {mode === "login" && <><Link href="/register">নতুন অ্যাকাউন্ট তৈরি</Link><Link href="/reset-password">পাসওয়ার্ড ভুলে গেছেন?</Link></>}
          {mode === "register" && <Link href="/login">আগে থেকেই অ্যাকাউন্ট আছে? লগইন</Link>}
          {mode === "reset" && <Link href="/login">লগইন পেজে ফিরে যান</Link>}
        </div>
      </section>
    </main>
  );
}
