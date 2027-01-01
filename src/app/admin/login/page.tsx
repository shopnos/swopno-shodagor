"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  updateProfile,
} from "firebase/auth";
import { auth, isFirebaseConfigured } from "@/lib/firebase/client";
import { useAuth } from "@/components/auth/auth-provider";

type StaffRequestInfo = {
  uid: string;
  email: string;
  displayName: string;
  requestedRole: string;
  status: string;
  note: string;
};

const roleLabel: Record<string, string> = {
  super_admin: "Super Admin",
  manager: "Manager",
  packer: "Packer",
  customer: "Customer",
};

export default function AdminLoginPage() {
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [mode, setMode] = useState<"login" | "apply">("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [requestedRole, setRequestedRole] = useState<"packer" | "manager">("packer");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [requestInfo, setRequestInfo] = useState<StaffRequestInfo | null>(null);
  const [checkingReq, setCheckingReq] = useState(false);

  const routeForRole = useCallback(
    (role: string | null | undefined) => {
      if (role === "super_admin" || role === "manager") {
        router.replace("/admin/dashboard");
        return true;
      }
      if (role === "packer") {
        router.replace("/admin/packer");
        return true;
      }
      return false;
    },
    [router],
  );

  const loadRequestStatus = useCallback(async () => {
    if (!auth?.currentUser) return;
    setCheckingReq(true);
    try {
      const token = await auth.currentUser.getIdToken(true);
      const res = await fetch("/api/admin/staff-request", {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as { request?: StaffRequestInfo | null };
      setRequestInfo(data.request ?? null);
    } catch {
      // ignore transient error
    } finally {
      setCheckingReq(false);
    }
  }, []);

  useEffect(() => {
    if (loading || !user) return;
    if (routeForRole(user.role)) return;
    void Promise.resolve().then(loadRequestStatus);
  }, [loading, user, routeForRole, loadRequestStatus]);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    if (!auth) {
      setError("Firebase লগইন সেটআপ করা হয়নি।");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const tokenResult = await cred.user.getIdTokenResult(true);
      const claimRole = typeof tokenResult.claims.role === "string" ? tokenResult.claims.role : null;
      if (routeForRole(claimRole)) return;
      await loadRequestStatus();
      setMessage("সফলভাবে সাইন ইন হয়েছে। তবে এখনো স্টাফ অনুমোদন পাওয়া যায়নি।");
    } catch {
      setError("ইমেইল অথবা পাসওয়ার্ড সঠিক নয়। আবার চেষ্টা করুন।");
    } finally {
      setBusy(false);
    }
  }

  async function handleApply(e: FormEvent) {
    e.preventDefault();
    if (!auth) {
      setError("Firebase লগইন সেটআপ করা হয়নি।");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      let currentUser = auth.currentUser;
      if (!currentUser) {
        if (password.length < 6) {
          throw new Error("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।");
        }
        try {
          const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
          currentUser = cred.user;
          if (displayName.trim()) {
            await updateProfile(currentUser, { displayName: displayName.trim() });
          }
          await sendEmailVerification(currentUser);
        } catch (err) {
          const code = (err as { code?: string })?.code ?? "";
          if (code === "auth/email-already-in-use") {
            const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
            currentUser = cred.user;
          } else {
            throw err;
          }
        }
      }

      const token = await currentUser.getIdToken(true);
      const res = await fetch("/api/admin/staff-request", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          displayName: displayName.trim() || currentUser.displayName || "",
          requestedRole,
          note: note.trim(),
        }),
      });
      const data = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        throw new Error(data.error || "আবেদন জমা দেওয়া যায়নি।");
      }
      setMessage(
        data.message ||
          "আপনার আবেদনটি জমা হয়েছে। অনুগ্রহ করে ইমেইল যাচাই করুন এবং Super Admin অনুমোদনের জন্য অপেক্ষা করুন।",
      );
      await loadRequestStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : "আবেদন সম্পন্ন করা যায়নি।");
    } finally {
      setBusy(false);
    }
  }

  async function resendVerification() {
    if (!auth?.currentUser) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await sendEmailVerification(auth.currentUser);
      setMessage("যাচাইকরণ ইমেইল আবার পাঠানো হয়েছে। ইনবক্স/স্প্যাম ফোল্ডার চেক করুন।");
    } catch {
      setError("ইমেইল পাঠানো যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।");
    } finally {
      setBusy(false);
    }
  }

  if (!isFirebaseConfigured) {
    return (
      <main className="mx-auto max-w-md px-4 py-12 text-center">
        <p className="text-sm">লগইন সিস্টেম কনফিগার করা হয়নি।</p>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-[calc(100vh-80px)] max-w-md flex-col justify-center px-4 py-10">
      <div
        className="rounded-2xl border p-6 shadow-xl"
        style={{
          background: "var(--panel, #15231e)",
          borderColor: "var(--line)",
          color: "var(--ink)",
        }}
      >
        <p
          className="text-xs font-bold uppercase tracking-widest"
          style={{ color: "var(--gold, #d9ad45)" }}
        >
          SIYABAH YASMIN · STAFF PORTAL
        </p>
        <h1 className="mt-1.5 text-2xl font-bold">
          {mode === "login" ? "অ্যাডমিন ও স্টাফ লগইন" : "ম্যানেজার / প্যাকার আবেদন"}
        </h1>
        <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
          Manager, Packer এবং Super Admin—সবাই এখান থেকে প্রবেশ করতে পারবেন।
        </p>

        {!loading && user && !user.role?.match(/^(super_admin|manager|packer)$/) && (
          <div
            className="mt-5 rounded-xl border p-4 text-sm"
            style={{
              borderColor: "rgba(217, 173, 69, 0.45)",
              background: "rgba(217, 173, 69, 0.08)",
            }}
          >
            <p className="font-semibold">লগইনকৃত অ্যাকাউন্ট: {user.email}</p>
            <p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>
              ইমেইল অবস্থা: {user.emailVerified ? "যাচাইকৃত ✓" : "যাচাই হয়নি"}
            </p>
            {checkingReq ? (
              <p className="mt-2 text-xs">আবেদনের অবস্থা দেখা হচ্ছে...</p>
            ) : requestInfo ? (
              <div className="mt-2 space-y-1 text-xs leading-relaxed">
                <p>
                  <strong>আবেদিত ভূমিকা:</strong>{" "}
                  {roleLabel[requestInfo.requestedRole] ?? requestInfo.requestedRole}
                </p>
                <p>
                  <strong>অবস্থা:</strong>{" "}
                  {requestInfo.status === "pending"
                    ? "Super Admin-এর অনুমোদনের অপেক্ষায় আছে"
                    : requestInfo.status === "rejected"
                      ? "আবেদনটি বাতিল করা হয়েছে"
                      : requestInfo.status}
                </p>
              </div>
            ) : (
              <p className="mt-2 text-xs leading-relaxed">
                এখনো কোনো স্টাফ আবেদন জমা দেওয়া হয়নি। নিচের &quot;স্টাফ আবেদন&quot; ট্যাব থেকে আবেদন করুন।
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              {!user.emailVerified && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void resendVerification()}
                  className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                  style={{ borderColor: "var(--gold, #d9ad45)" }}
                >
                  যাচাই ইমেইল পাঠান
                </button>
              )}
              <button
                type="button"
                onClick={() => void logout()}
                className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                style={{ borderColor: "var(--line)" }}
              >
                লগআউট
              </button>
            </div>
          </div>
        )}

        <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl border p-1" style={{ borderColor: "var(--line)" }}>
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError("");
              setMessage("");
            }}
            className="rounded-lg py-2 text-sm font-semibold transition"
            style={
              mode === "login"
                ? { background: "#06452f", color: "#fff" }
                : { color: "var(--muted)" }
            }
          >
            লগইন
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("apply");
              setError("");
              setMessage("");
            }}
            className="rounded-lg py-2 text-sm font-semibold transition"
            style={
              mode === "apply"
                ? { background: "#06452f", color: "#fff" }
                : { color: "var(--muted)" }
            }
          >
            স্টাফ আবেদন
          </button>
        </div>

        {mode === "login" ? (
          <form onSubmit={(e) => void handleLogin(e)} className="mt-5 space-y-4">
            <label className="block text-sm" style={{ color: "var(--ink)" }}>
              <span className="mb-1 block font-medium" style={{ color: "var(--ink)" }}>ইমেইল</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="staff@example.com"
                className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none placeholder:opacity-60"
                style={{
                  background: "var(--bg)",
                  borderColor: "var(--line)",
                  color: "var(--ink)",
                }}
              />
            </label>
            <label className="block text-sm" style={{ color: "var(--ink)" }}>
              <span className="mb-1 block font-medium" style={{ color: "var(--ink)" }}>পাসওয়ার্ড</span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="কমপক্ষে ৬ অক্ষর"
                className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none placeholder:opacity-60"
                style={{
                  background: "var(--bg)",
                  borderColor: "var(--line)",
                  color: "var(--ink)",
                }}
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl py-3 text-sm font-bold text-white disabled:opacity-60"
              style={{ background: "#06452f", border: "1px solid #d9ad45" }}
            >
              {busy ? "প্রবেশ করা হচ্ছে..." : "অ্যাডমিন প্যানেলে প্রবেশ করুন"}
            </button>
          </form>
        ) : (
          <form onSubmit={(e) => void handleApply(e)} className="mt-5 space-y-3.5">
            {!user && (
              <>
                <label className="block text-sm" style={{ color: "var(--ink)" }}>
                  <span className="mb-1 block font-medium" style={{ color: "var(--ink)" }}>পূর্ণ নাম</span>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="আপনার নাম"
                    className="w-full rounded-lg border px-3 py-2 text-sm outline-none placeholder:opacity-60"
                    style={{
                      background: "var(--bg)",
                      borderColor: "var(--line)",
                      color: "var(--ink)",
                    }}
                  />
                </label>
                <label className="block text-sm" style={{ color: "var(--ink)" }}>
                  <span className="mb-1 block font-medium" style={{ color: "var(--ink)" }}>ইমেইল</span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="your@email.com"
                    className="w-full rounded-lg border px-3 py-2 text-sm outline-none placeholder:opacity-60"
                    style={{
                      background: "var(--bg)",
                      borderColor: "var(--line)",
                      color: "var(--ink)",
                    }}
                  />
                </label>
                <label className="block text-sm" style={{ color: "var(--ink)" }}>
                  <span className="mb-1 block font-medium" style={{ color: "var(--ink)" }}>পাসওয়ার্ড</span>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="কমপক্ষে ৬ অক্ষর"
                    className="w-full rounded-lg border px-3 py-2 text-sm outline-none placeholder:opacity-60"
                    style={{
                      background: "var(--bg)",
                      borderColor: "var(--line)",
                      color: "var(--ink)",
                    }}
                  />
                </label>
              </>
            )}
            <label className="block text-sm" style={{ color: "var(--ink)" }}>
              <span className="mb-1 block font-medium" style={{ color: "var(--ink)" }}>আবেদিত ভূমিকা</span>
              <select
                value={requestedRole}
                onChange={(e) => setRequestedRole(e.target.value as "packer" | "manager")}
                className="w-full rounded-lg border px-3 py-2 text-sm outline-none placeholder:opacity-60"
                style={{
                  background: "var(--bg)",
                  borderColor: "var(--line)",
                  color: "var(--ink)",
                }}
              >
                <option value="packer">Packer (প্যাকিং ও কুরিয়ার)</option>
                <option value="manager">Manager (অর্ডার, পণ্য ও POS)</option>
              </select>
            </label>
            <label className="block text-sm" style={{ color: "var(--ink)" }}>
              <span className="mb-1 block font-medium" style={{ color: "var(--ink)" }}>সংক্ষিপ্ত নোট (ঐচ্ছিক)</span>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="যেমন: মোবাইল নম্বর বা পরিচয়"
                className="w-full rounded-lg border px-3 py-2 text-sm outline-none placeholder:opacity-60"
                style={{
                  background: "var(--bg)",
                  borderColor: "var(--line)",
                  color: "var(--ink)",
                }}
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl py-3 text-sm font-bold text-white disabled:opacity-60"
              style={{ background: "#06452f", border: "1px solid #d9ad45" }}
            >
              {busy ? "জমা দেওয়া হচ্ছে..." : "অনুমোদনের জন্য আবেদন করুন"}
            </button>
          </form>
        )}

        {message && (
          <p className="mt-4 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs leading-relaxed text-emerald-300">
            {message}
          </p>
        )}
        {error && (
          <p role="alert" className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs leading-relaxed text-red-300">
            {error}
          </p>
        )}

        <div className="mt-5 flex items-center justify-between text-xs" style={{ color: "var(--muted)" }}>
          <Link href="/" className="hover:underline">
            ← স্টোরে ফিরে যান
          </Link>
          <Link href="/account" className="hover:underline">
            কাস্টমার লগইন
          </Link>
        </div>
      </div>
    </main>
  );
}
