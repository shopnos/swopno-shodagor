"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/auth-provider";
import { auth } from "@/lib/firebase/client";
import { Button } from "@/components/ui/button";

type SystemSettings = {
  invoicePrefix: string;
  orderNumberPadding: number;
  invoiceFooterNote: string;
  showVatLine: boolean;
  vatPercent: number;
  smsEnabled: boolean;
  smsSenderId: string;
  smsOrderConfirmedTemplate: string;
  smsOrderShippedTemplate: string;
  lowStockThreshold: number;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  backupReminderEnabled: boolean;
  backupFrequencyDays: number;
  currencyCode: string;
  timezone: string;
};

const DEFAULT_SYSTEM: SystemSettings = {
  invoicePrefix: "SY-",
  orderNumberPadding: 5,
  invoiceFooterNote: "আমাদের সাথে কেনাকাটার জন্য ধন্যবাদ।",
  showVatLine: false,
  vatPercent: 0,
  smsEnabled: false,
  smsSenderId: "",
  smsOrderConfirmedTemplate:
    "আপনার অর্ডার #{orderNumber} নিশ্চিত হয়েছে। মোট মূল্য: ৳{total}। ধন্যবাদ - সিয়াবাহ ইয়াসমিন।",
  smsOrderShippedTemplate:
    "আপনার অর্ডার #{orderNumber} ডেলিভারির জন্য পাঠানো হয়েছে। শীঘ্রই পৌঁছে যাবে।",
  lowStockThreshold: 5,
  maintenanceMode: false,
  maintenanceMessage: "সাময়িক রক্ষণাবেক্ষণের কাজ চলছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।",
  backupReminderEnabled: true,
  backupFrequencyDays: 7,
  currencyCode: "BDT",
  timezone: "Asia/Dhaka",
};

const inputCls =
  "mt-1 w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--green2)] focus:outline-none";

const labelCls = "block text-xs font-semibold text-[var(--ink)]";

export default function SystemSettingsPage() {
  const { user, loading } = useAuth();
  const [form, setForm] = useState<SystemSettings>(DEFAULT_SYSTEM);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const apiCall = useCallback(async (method = "GET", body?: unknown) => {
    if (!auth?.currentUser) throw new Error("আবার Admin account দিয়ে লগইন করুন।");
    const token = await auth.currentUser.getIdToken();
    const res = await fetch("/api/admin/settings/system", {
      method,
      headers: {
        Authorization: "Bearer " + token,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      cache: "no-store",
    });
    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      system?: SystemSettings;
      settings?: SystemSettings;
    };
    if (!res.ok) throw new Error(data.error || "অনুরোধ ব্যর্থ হয়েছে।");
    return data;
  }, []);

  useEffect(() => {
    if (loading || !user || user.role !== "super_admin") return;
    let active = true;
    apiCall("GET")
      .then((d) => {
        if (active && (d.system || d.settings)) {
          setForm({ ...DEFAULT_SYSTEM, ...(d.system || d.settings) });
        }
      })
      .catch((e) =>
        active ? setError(e instanceof Error ? e.message : "সিস্টেম সেটিংস লোড করা যায়নি।") : null
      );
    return () => {
      active = false;
    };
  }, [apiCall, loading, user]);

  const updateField = <K extends keyof SystemSettings>(key: K, value: SystemSettings[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const data = await apiCall("PUT", form);
      if (data.system || data.settings) {
        setForm({ ...DEFAULT_SYSTEM, ...(data.system || data.settings) });
      }
      setMessage("সিস্টেম, ইনভয়েস ও SMS সেটিংস সফলভাবে সংরক্ষিত হয়েছে।");
    } catch (e) {
      setError(e instanceof Error ? e.message : "সংরক্ষণ করা যায়নি।");
    } finally {
      setBusy(false);
    }
  };

  const handleExportJson = () => {
    const payload = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        settings: form,
      },
      null,
      2
    );
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "system-settings-backup.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const safePadding = Math.min(8, Math.max(3, Number(form.orderNumberPadding) || 5));
  const sampleInvoice = `${form.invoicePrefix || "SY-"}${"125".padStart(safePadding, "0")}`;

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-12 text-center text-sm text-[var(--muted)]">
        লোড হচ্ছে...
      </main>
    );
  }

  if (!user || user.role !== "super_admin") {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-xl border border-[#f2c6c2] bg-white p-6 text-center">
          <h1 className="text-lg font-bold text-[#b42318]">অনুমতি নেই</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            শুধু Super Admin সিস্টেম, ইনভয়েস ও SMS সেটিংস পরিবর্তন করতে পারবেন।
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--green)]">
            সিস্টেম, ইনভয়েস, SMS ও ব্যাকআপ
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            ইনভয়েস প্রিফিক্স, অর্ডার নম্বর ফরম্যাট, SMS টেমপ্লেট, মেইনটেন্যান্স মোড ও ব্যাকআপ রিমাইন্ডার নিয়ন্ত্রণ করুন।
          </p>
        </div>
        <Link
          href="/admin/settings"
          className="rounded-lg border border-[var(--line)] bg-white px-4 py-2 text-xs font-semibold text-[var(--green)] hover:bg-[var(--cream)]"
        >
          ← সেটিংস হাব
        </Link>
      </div>

      {error ? (
        <div className="mb-4 rounded-xl border border-[#f2c6c2] bg-[#fef3f2] px-4 py-3 text-sm text-[#b42318]">
          {error}
        </div>
      ) : null}
      {message ? (
        <div className="mb-4 rounded-xl border border-[#abefc6] bg-[#ecfdf3] px-4 py-3 text-sm text-[#065f46]">
          {message}
        </div>
      ) : null}

      <div className="space-y-6">
        <section className="rounded-xl border border-[var(--line)] bg-white p-5">
          <h2 className="text-base font-bold text-[var(--ink)]">১. ইনভয়েস ও অর্ডার নম্বর</h2>
          <p className="mt-1 text-xs text-[var(--muted)]">
            রসিদ ও অর্ডার নম্বরের প্রিফিক্স, প্যাডিং, ভ্যাট ও ফুটার নোট নির্ধারণ করুন।
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className={labelCls}>
              ইনভয়েস প্রিফিক্স
              <input
                type="text"
                maxLength={16}
                value={form.invoicePrefix}
                onChange={(e) => updateField("invoicePrefix", e.target.value)}
                placeholder="SY-"
                className={inputCls}
              />
            </label>
            <label className={labelCls}>
              অর্ডার নম্বর প্যাডিং (৩–৮)
              <input
                type="number"
                min={3}
                max={8}
                value={form.orderNumberPadding}
                onChange={(e) => updateField("orderNumberPadding", Number(e.target.value))}
                className={inputCls}
              />
            </label>
            <div className="sm:col-span-2 rounded-lg border border-dashed border-[var(--line)] bg-[#f8f6f2] px-4 py-3 text-xs text-[var(--muted)]">
              লাইভ নমুনা ইনভয়েস নম্বর:{" "}
              <span className="font-mono text-sm font-bold text-[var(--green)]">
                {sampleInvoice}
              </span>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-[var(--ink)]">
              <input
                type="checkbox"
                checked={form.showVatLine}
                onChange={(e) => updateField("showVatLine", e.target.checked)}
                className="h-4 w-4 rounded border-[var(--line)]"
              />
              ইনভয়েসে ভ্যাট লাইন দেখান
            </label>
            <label className={labelCls}>
              ভ্যাট হার (%) (০–৩০)
              <input
                type="number"
                min={0}
                max={30}
                step={0.5}
                value={form.vatPercent}
                onChange={(e) => updateField("vatPercent", Number(e.target.value))}
                className={inputCls}
              />
            </label>
            <label className={`${labelCls} sm:col-span-2`}>
              ইনভয়েস ফুটার নোট
              <textarea
                rows={2}
                maxLength={300}
                value={form.invoiceFooterNote}
                onChange={(e) => updateField("invoiceFooterNote", e.target.value)}
                className={inputCls}
              />
            </label>
          </div>
        </section>

        <section className="rounded-xl border border-[var(--line)] bg-white p-5">
          <h2 className="text-base font-bold text-[var(--ink)]">২. SMS ও লো-স্টক অ্যালার্ট</h2>
          <div className="mt-2 rounded-lg border border-[#fde68a] bg-[#fffbeb] px-4 py-2.5 text-xs text-[#92400e]">
            নিরাপত্তা নোট: কোনো SMS API Key বা Secret Firestore-এ সংরক্ষণ করবেন না। সব SMS API কী অবশ্যই সার্ভারের <span className="font-mono font-semibold">.env</span> ফাইলে সংরক্ষণ করতে হবে।
          </div>
          <div className="mt-4 space-y-4">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-[var(--ink)]">
              <input
                type="checkbox"
                checked={form.smsEnabled}
                onChange={(e) => updateField("smsEnabled", e.target.checked)}
                className="h-4 w-4 rounded border-[var(--line)]"
              />
              SMS নোটিফিকেশন চালু করুন
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className={labelCls}>
                SMS Sender ID
                <input
                  type="text"
                  maxLength={20}
                  value={form.smsSenderId}
                  onChange={(e) => updateField("smsSenderId", e.target.value)}
                  placeholder="SIYABAH"
                  className={inputCls}
                />
              </label>
              <label className={labelCls}>
                লো-স্টক থ্রেশহোল্ড (০–১০০০)
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={form.lowStockThreshold}
                  onChange={(e) => updateField("lowStockThreshold", Number(e.target.value))}
                  className={inputCls}
                />
              </label>
              <label className={`${labelCls} sm:col-span-2`}>
                অর্ডার নিশ্চিত SMS টেমপ্লেট (ভ্যারিয়েবল: {"{orderNumber}"}, {"{total}"})
                <textarea
                  rows={2}
                  maxLength={320}
                  value={form.smsOrderConfirmedTemplate}
                  onChange={(e) => updateField("smsOrderConfirmedTemplate", e.target.value)}
                  className={inputCls}
                />
              </label>
              <label className={`${labelCls} sm:col-span-2`}>
                অর্ডার শিপড SMS টেমপ্লেট (ভ্যারিয়েবল: {"{orderNumber}"})
                <textarea
                  rows={2}
                  maxLength={320}
                  value={form.smsOrderShippedTemplate}
                  onChange={(e) => updateField("smsOrderShippedTemplate", e.target.value)}
                  className={inputCls}
                />
              </label>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-[var(--line)] bg-white p-5">
          <h2 className="text-base font-bold text-[var(--ink)]">
            ৩. মেইনটেন্যান্স মোড ও ব্যাকআপ রিমাইন্ডার
          </h2>
          <div className="mt-4 space-y-4">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-[var(--ink)]">
              <input
                type="checkbox"
                checked={form.maintenanceMode}
                onChange={(e) => updateField("maintenanceMode", e.target.checked)}
                className="h-4 w-4 rounded border-[var(--line)]"
              />
              মেইনটেন্যান্স মোড চালু করুন
            </label>
            <label className={labelCls}>
              মেইনটেন্যান্স বার্তা
              <textarea
                rows={2}
                maxLength={300}
                value={form.maintenanceMessage}
                onChange={(e) => updateField("maintenanceMessage", e.target.value)}
                className={inputCls}
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="inline-flex cursor-pointer items-center gap-2 self-end pb-2 text-sm font-medium text-[var(--ink)]">
                <input
                  type="checkbox"
                  checked={form.backupReminderEnabled}
                  onChange={(e) => updateField("backupReminderEnabled", e.target.checked)}
                  className="h-4 w-4 rounded border-[var(--line)]"
                />
                ব্যাকআপ রিমাইন্ডার চালু রাখুন
              </label>
              <label className={labelCls}>
                ব্যাকআপ ফ্রিকোয়েন্সি (দিন, ১–৯০)
                <input
                  type="number"
                  min={1}
                  max={90}
                  value={form.backupFrequencyDays}
                  onChange={(e) => updateField("backupFrequencyDays", Number(e.target.value))}
                  className={inputCls}
                />
              </label>
              <label className={labelCls}>
                কারেন্সি কোড
                <input
                  type="text"
                  maxLength={10}
                  value={form.currencyCode}
                  onChange={(e) => updateField("currencyCode", e.target.value.toUpperCase())}
                  className={inputCls}
                />
              </label>
              <label className={labelCls}>
                টাইমজোন
                <input
                  type="text"
                  maxLength={64}
                  value={form.timezone}
                  onChange={(e) => updateField("timezone", e.target.value)}
                  className={inputCls}
                />
              </label>
            </div>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleExportJson}
            className="rounded-lg border border-[var(--line)] bg-white px-4 py-2 text-xs font-semibold text-[var(--green)] hover:bg-[var(--cream)]"
          >
            JSON কনফিগ এক্সপোর্ট করুন
          </button>
          <Button variant="primary" disabled={busy} onClick={handleSave}>
            {busy ? "সংরক্ষণ হচ্ছে..." : "সংরক্ষণ করুন"}
          </Button>
        </div>
      </div>
    </main>
  );
    }
