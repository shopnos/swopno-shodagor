"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { auth } from "@/lib/firebase/client";

type Staff = {
  uid: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
  disabled: boolean;
  role: string;
};

type PendingRequest = {
  uid: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
  requestedRole: string;
  note: string;
  status: string;
};

const roleNames: Record<string, string> = {
  super_admin: "Super Admin",
  manager: "Manager",
  packer: "Packer",
  customer: "Customer",
};

export default function StaffPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [staff, setStaff] = useState<Staff[]>([]);
  const [pendingRequests, setPendingRequests] = useState<PendingRequest[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("manager"); const [roleEdits, setRoleEdits] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [truncated, setTruncated] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      if (!auth?.currentUser) throw new Error("আবার লগইন করুন।");
      const t = await auth.currentUser.getIdToken(true);
      const r = await fetch("/api/admin/staff", {
        headers: { Authorization: "Bearer " + t },
        cache: "no-store",
      });
      const d = (await r.json()) as {
        error?: string;
        users?: Staff[];
        pendingRequests?: PendingRequest[];
        truncated?: boolean;
      };
      if (!r.ok) throw new Error(d.error);
      setStaff(d.users ?? []);
      setPendingRequests(d.pendingRequests ?? []);
      setTruncated(Boolean(d.truncated));
    } catch (e) {
      setError(e instanceof Error ? e.message : "কর্মীদের তথ্য পাওয়া যায়নি।");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (!loading && !user) router.replace("/admin/login");
  }, [loading, user, router]);

  useEffect(() => {
    if (!loading && user?.role === "super_admin") void Promise.resolve().then(load);
  }, [loading, user, load]);

  async function assignRole(targetEmail: string, targetRole: string) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (!auth?.currentUser) throw new Error("আবার লগইন করুন।");
      const t = await auth.currentUser.getIdToken(true);
      const r = await fetch("/api/admin/staff", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + t },
        body: JSON.stringify({ email: targetEmail, role: targetRole }),
      });
      const d = (await r.json()) as { error?: string; message?: string };
      if (!r.ok) throw new Error(d.error);
      setMessage(d.message || "ভূমিকা আপডেট হয়েছে।");
      setEmail("");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "ভূমিকা পরিবর্তন করা যায়নি।");
    } finally {
      setBusy(false);
    }
  }

  async function rejectRequest(uid: string) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (!auth?.currentUser) throw new Error("আবার লগইন করুন।");
      const t = await auth.currentUser.getIdToken(true);
      const r = await fetch("/api/admin/staff", {
        method: "DELETE",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + t },
        body: JSON.stringify({ uid }),
      });
      const d = (await r.json()) as { error?: string; message?: string };
      if (!r.ok) throw new Error(d.error);
      setMessage(d.message || "আবেদনটি বাতিল করা হয়েছে।");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "আবেদন বাতিল করা যায়নি।");
    } finally {
      setBusy(false);
    }
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    await assignRole(email, role);
  }

  if (loading || !user) return <main className="p-8">অ্যাকাউন্ট যাচাই হচ্ছে...</main>;
  if (user.role !== "super_admin") {
    return <main className="p-8">শুধু Super Admin এই পেজ ব্যবহার করতে পারবেন।</main>;
  }

  return (
    <main className="min-h-screen p-4" style={{ background: "var(--bg)", color: "var(--ink)" }}>
      <div className="mx-auto max-w-4xl">
        <Link href="/admin/dashboard" className="text-sm hover:underline">
          ← ড্যাশবোর্ড
        </Link>
        <h1 className="mt-4 text-2xl font-bold">কর্মী ও ভূমিকা ব্যবস্থাপনা</h1>
        <p className="mt-1.5 text-sm" style={{ color: "var(--muted)" }}>
          কর্মীরা <code className="rounded border px-1.5 py-0.5 text-xs">/admin/login</code> থেকে আবেদন করতে পারবেন এবং আপনি এখান থেকে অনুমোদন বা বাতিল করবেন।
        </p>

        {message && (
          <p className="mt-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-400">
            {message}
          </p>
        )}
        {error && (
          <p role="alert" className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-400">
            {error}
          </p>
        )}

        <section
          className="mt-5 rounded-2xl border p-4"
          style={{ background: "var(--panel)", borderColor: "var(--gold, #d9ad45)" }}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-bold">অনুমোদনের অপেক্ষায় থাকা আবেদন ({pendingRequests.length})</h2>
            <button
              onClick={() => void load()}
              disabled={busy}
              className="rounded-lg border px-3 py-1 text-xs font-semibold"
              style={{ borderColor: "var(--line)" }}
            >
              রিফ্রেশ
            </button>
          </div>
          {pendingRequests.length === 0 ? (
            <p className="mt-3 text-sm" style={{ color: "var(--muted)" }}>
              বর্তমানে কোনো নতুন আবেদন নেই।
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              {pendingRequests.map((req) => (
                <div
                  key={req.uid}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5"
                  style={{ borderColor: "var(--line)", background: "var(--bg)" }}
                >
                  <div className="min-w-0">
                    <p className="font-semibold">{req.displayName || req.email}</p>
                    <p className="text-xs" style={{ color: "var(--muted)" }}>
                      {req.email} · {req.emailVerified ? "ইমেইল যাচাইকৃত ✓" : "ইমেইল যাচাই হয়নি"}
                    </p>
                    <p className="mt-1 text-xs">
                      আবেদিত ভূমিকা:{" "}
                      <strong style={{ color: "var(--gold, #d9ad45)" }}>
                        {roleNames[req.requestedRole] ?? req.requestedRole}
                      </strong>
                      {req.note ? ` · নোট: ${req.note}` : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void assignRole(req.email, "manager")}
                      className="rounded-lg px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                      style={{ background: "#06452f" }}
                    >
                      Manager অনুমোদন
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void assignRole(req.email, "packer")}
                      className="rounded-lg px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                      style={{ background: "#0b6844" }}
                    >
                      Packer অনুমোদন
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void rejectRequest(req.uid)}
                      className="rounded-lg border border-red-500/50 px-3 py-1.5 text-xs font-semibold text-red-400 disabled:opacity-50"
                    >
                      বাতিল
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <form
          onSubmit={save}
          className="mt-5 grid gap-3 rounded-2xl border p-4 sm:grid-cols-[1fr_180px_auto]"
          style={{ background: "var(--panel)", borderColor: "var(--line)" }}
        >
          <label className="grid gap-1 text-sm">
            সরাসরি ইমেইল দিয়ে ভূমিকা দিন
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="staff@example.com"
              className="rounded-lg border p-2 text-sm outline-none"
              style={{ background: "var(--bg)", borderColor: "var(--line)", color: "var(--ink)" }}
            />
          </label>
          <label className="grid gap-1 text-sm">
            ভূমিকা
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="rounded-lg border p-2 text-sm outline-none"
              style={{ background: "var(--bg)", borderColor: "var(--line)", color: "var(--ink)" }}
            >
              <option value="manager">Manager</option>
              <option value="packer">Packer</option>
              <option value="customer">Customer</option>
            </select>
          </label>
          <button
            disabled={busy}
            className="self-end rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            style={{ background: "#06452f" }}
          >
            ভূমিকা সংরক্ষণ
          </button>
        </form>

        <section
          className="mt-5 rounded-2xl border p-4"
          style={{ background: "var(--panel)", borderColor: "var(--line)" }}
        >
          <div className="flex items-center justify-between">
            <h2 className="font-bold">রেজিস্টার্ড অ্যাকাউন্ট</h2>
            <button
              onClick={() => void load()}
              disabled={busy}
              className="rounded-lg border px-3 py-1 text-xs font-semibold"
              style={{ borderColor: "var(--line)" }}
            >
              রিফ্রেশ
            </button>
          </div>
          {truncated && (
            <p className="mt-2 text-xs text-amber-400">প্রথম ১,০০০টি অ্যাকাউন্ট দেখানো হচ্ছে।</p>
          )}
          <div className="mt-2 divide-y" style={{ borderColor: "var(--line)" }}>
            {staff.map((s) => (
              <div
                key={s.uid}
                className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                style={{ borderColor: "var(--line)" }}
              >
                <div>
                  <p className="font-semibold">{s.displayName || s.email}</p>
                  <p className="text-xs" style={{ color: "var(--muted)" }}>
                    {s.email} · {s.emailVerified ? "ইমেইল যাচাইকৃত" : "ইমেইল যাচাই হয়নি"}
                  </p>
                </div>
                <span className="rounded-full border px-2.5 py-0.5 text-xs font-semibold" style={{ borderColor: "var(--line)" }}>
                  {roleNames[s.role] ?? s.role}
                  {s.disabled ? " · Disabled" : ""}
                </span>{s.role !== "super_admin" && (<div className="flex flex-wrap items-center gap-2"><select value={roleEdits[s.uid] ?? s.role} onChange={(e) => setRoleEdits((prev) => ({ ...prev, [s.uid]: e.target.value }))} className="rounded-lg border px-2.5 py-1 text-xs outline-none" style={{ background: "var(--bg)", borderColor: "var(--line)", color: "var(--ink)" }}><option value="manager">Manager</option><option value="packer">Packer</option><option value="customer">Customer</option></select><button type="button" onClick={() => void assignRole(s.email, roleEdits[s.uid] ?? s.role)} disabled={busy || (roleEdits[s.uid] ?? s.role) === s.role} className="rounded-lg px-3 py-1 text-xs font-semibold text-white disabled:opacity-50" style={{ background: "#06452f" }}>রোল পরিবর্তন</button><button type="button" onClick={() => void assignRole(s.email, "customer")} disabled={busy} className="rounded-lg border border-red-400/60 px-3 py-1 text-xs font-semibold text-red-400 disabled:opacity-50">বাতিল করুন</button></div>)}
              </div>
            ))}
          </div>
          {!staff.length && !busy && (
            <p className="py-4 text-sm" style={{ color: "var(--muted)" }}>
              কোনো অ্যাকাউন্ট পাওয়া যায়নি।
            </p>
          )}
        </section>

        <p className="mt-3 text-xs" style={{ color: "var(--muted)" }}>
          ভূমিকা পরিবর্তনের পর সংশ্লিষ্ট কর্মীকে আবার লগইন করতে হবে। Super Admin-এর ভূমিকা এই স্ক্রিন থেকে পরিবর্তন করা যায় না।
        </p>
      </div>
    </main>
  );
}
