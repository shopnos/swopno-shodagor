"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/auth-provider";
import { auth } from "@/lib/firebase/client";
import { Button } from "@/components/ui/button";

type ContentSettings = {
  announcementEnabled: boolean;
  announcementText: string;
  announcementHref: string;
  heroHeading: string;
  heroSubheading: string;
  featuredHeading: string;
  categoriesHeading: string;
  addToCartLabel: string;
  buyNowLabel: string;
  loadMoreLabel: string;
  checkoutSubmitLabel: string;
  footerTagline: string;
  footerCopyright: string;
  footerAddress: string;
  footerHours: string;
  returnPolicySummary: string;
};

const DEFAULT_CONTENT: ContentSettings = {
  announcementEnabled: true,
  announcementText: "সারাদেশে দ্রুত ক্যাশ অন ডেলিভারি — আজই অর্ডার করুন!",
  announcementHref: "/shop",
  heroHeading: "খাঁটি ও নির্বাচিত পণ্যের বিশ্বস্ত ঠিকানা",
  heroSubheading: "আপনার পরিবারের প্রতিদিনের প্রয়োজনীয় সেরা পণ্য সরাসরি আপনার দোরগোড়ায়।",
  featuredHeading: "জনপ্রিয় পণ্যসমূহ",
  categoriesHeading: "ক্যাটাগরি অনুযায়ী দেখুন",
  addToCartLabel: "কার্টে যোগ করুন",
  buyNowLabel: "এখনই অর্ডার করুন",
  loadMoreLabel: "আরও দেখুন",
  checkoutSubmitLabel: "অর্ডার নিশ্চিত করুন",
  footerTagline: "বিশ্বস্ত মান, দ্রুত ডেলিভারি ও সহজ রিটার্ন সুবিধা।",
  footerCopyright: "© ২০২৬ সিয়াবাহ ইয়াসমিন। সর্বস্বত্ব সংরক্ষিত।",
  footerAddress: "ঢাকা, বাংলাদেশ",
  footerHours: "প্রতিদিন সকাল ৯টা – রাত ১০টা",
  returnPolicySummary: "পণ্য গ্রহণের ৩ দিনের মধ্যে অক্ষত অবস্থায় সহজ রিটার্ন ও এক্সচেঞ্জ সুবিধা।",
};

const inputCls =
  "mt-1 w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--green2)] focus:outline-none";

const labelCls = "block text-xs font-semibold text-[var(--ink)]";

export default function ContentSettingsPage() {
  const { user, loading } = useAuth();
  const [form, setForm] = useState<ContentSettings>(DEFAULT_CONTENT);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const apiCall = useCallback(async (method = "GET", body?: unknown) => {
    if (!auth?.currentUser) throw new Error("আবার Admin account দিয়ে লগইন করুন।");
    const token = await auth.currentUser.getIdToken();
    const res = await fetch("/api/admin/settings/content", {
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
      content?: ContentSettings;
      settings?: ContentSettings;
    };
    if (!res.ok) throw new Error(data.error || "অনুরোধ ব্যর্থ হয়েছে।");
    return data;
  }, []);

  useEffect(() => {
    if (loading || !user || (user.role !== "super_admin" && user.role !== "manager")) return;
    let active = true;
    apiCall("GET")
      .then((d) => {
        if (active && (d.content || d.settings)) {
          setForm({ ...DEFAULT_CONTENT, ...(d.content || d.settings) });
        }
      })
      .catch((e) =>
        active ? setError(e instanceof Error ? e.message : "কনটেন্ট সেটিংস লোড করা যায়নি।") : null
      );
    return () => {
      active = false;
    };
  }, [apiCall, loading, user]);

  const updateField = <K extends keyof ContentSettings>(key: K, value: ContentSettings[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const data = await apiCall("PUT", form);
      if (data.content || data.settings) {
        setForm({ ...DEFAULT_CONTENT, ...(data.content || data.settings) });
      }
      setMessage("স্টোরফ্রন্ট লেখা ও ফুটার সেটিংস সফলভাবে সংরক্ষিত হয়েছে।");
    } catch (e) {
      setError(e instanceof Error ? e.message : "সংরক্ষণ করা যায়নি।");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-12 text-center text-sm text-[var(--muted)]">
        লোড হচ্ছে...
      </main>
    );
  }

  if (!user || (user.role !== "super_admin" && user.role !== "manager")) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-xl border border-[#f2c6c2] bg-white p-6 text-center">
          <h1 className="text-lg font-bold text-[#b42318]">অনুমতি নেই</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            শুধু Super Admin ও Manager কনটেন্ট সেটিংস পরিবর্তন করতে পারবেন।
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
            স্টোরফ্রন্ট লেখা, বাটন ও ফুটার
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            অ্যানাউন্সমেন্ট বার, হোমপেজ শিরোনাম, বাটনের লেখা ও ফুটারের নীতিমালা এখান থেকে পরিবর্তন করুন।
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
          <h2 className="text-base font-bold text-[var(--ink)]">১. অ্যানাউন্সমেন্ট বার</h2>
          <p className="mt-1 text-xs text-[var(--muted)]">
            স্টোরফ্রন্টের একেবারে উপরের ঘোষণা বার চালু/বন্ধ এবং লেখা নির্ধারণ করুন।
          </p>
          <div className="mt-4 space-y-4">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-[var(--ink)]">
              <input
                type="checkbox"
                checked={form.announcementEnabled}
                onChange={(e) => updateField("announcementEnabled", e.target.checked)}
                className="h-4 w-4 rounded border-[var(--line)]"
              />
              অ্যানাউন্সমেন্ট বার দেখান
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className={labelCls}>
                অ্যানাউন্সমেন্ট লেখা
                <input
                  type="text"
                  maxLength={180}
                  value={form.announcementText}
                  onChange={(e) => updateField("announcementText", e.target.value)}
                  className={inputCls}
                />
              </label>
              <label className={labelCls}>
                অ্যানাউন্সমেন্ট লিংক (খালি, / বা https://)
                <input
                  type="text"
                  maxLength={240}
                  value={form.announcementHref}
                  onChange={(e) => updateField("announcementHref", e.target.value)}
                  placeholder="/shop"
                  className={inputCls}
                />
              </label>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-[var(--line)] bg-white p-5">
          <h2 className="text-base font-bold text-[var(--ink)]">
            ২. হোমপেজ শিরোনাম ও সেকশন হেডিং
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className={labelCls}>
              হিরো শিরোনাম
              <input
                type="text"
                maxLength={120}
                value={form.heroHeading}
                onChange={(e) => updateField("heroHeading", e.target.value)}
                className={inputCls}
              />
            </label>
            <label className={labelCls}>
              হিরো উপ-শিরোনাম
              <input
                type="text"
                maxLength={240}
                value={form.heroSubheading}
                onChange={(e) => updateField("heroSubheading", e.target.value)}
                className={inputCls}
              />
            </label>
            <label className={labelCls}>
              ফিচার্ড পণ্য সেকশন শিরোনাম
              <input
                type="text"
                maxLength={100}
                value={form.featuredHeading}
                onChange={(e) => updateField("featuredHeading", e.target.value)}
                className={inputCls}
              />
            </label>
            <label className={labelCls}>
              ক্যাটাগরি সেকশন শিরোনাম
              <input
                type="text"
                maxLength={100}
                value={form.categoriesHeading}
                onChange={(e) => updateField("categoriesHeading", e.target.value)}
                className={inputCls}
              />
            </label>
          </div>
        </section>

        <section className="rounded-xl border border-[var(--line)] bg-white p-5">
          <h2 className="text-base font-bold text-[var(--ink)]">৩. বাটনের লেখা</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className={labelCls}>
              কার্টে যোগ করুন বাটন
              <input
                type="text"
                maxLength={50}
                value={form.addToCartLabel}
                onChange={(e) => updateField("addToCartLabel", e.target.value)}
                className={inputCls}
              />
            </label>
            <label className={labelCls}>
              এখনই অর্ডার করুন বাটন
              <input
                type="text"
                maxLength={50}
                value={form.buyNowLabel}
                onChange={(e) => updateField("buyNowLabel", e.target.value)}
                className={inputCls}
              />
            </label>
            <label className={labelCls}>
              আরও দেখুন বাটন
              <input
                type="text"
                maxLength={50}
                value={form.loadMoreLabel}
                onChange={(e) => updateField("loadMoreLabel", e.target.value)}
                className={inputCls}
              />
            </label>
            <label className={labelCls}>
              চেকআউট সাবমিট বাটন
              <input
                type="text"
                maxLength={60}
                value={form.checkoutSubmitLabel}
                onChange={(e) => updateField("checkoutSubmitLabel", e.target.value)}
                className={inputCls}
              />
            </label>
          </div>
        </section>

        <section className="rounded-xl border border-[var(--line)] bg-white p-5">
          <h2 className="text-base font-bold text-[var(--ink)]">
            ৪. ফুটার ও রিটার্ন পলিসি সারসংক্ষেপ
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className={labelCls}>
              ফুটার ট্যাগলাইন
              <input
                type="text"
                maxLength={200}
                value={form.footerTagline}
                onChange={(e) => updateField("footerTagline", e.target.value)}
                className={inputCls}
              />
            </label>
            <label className={labelCls}>
              ফুটার কপিরাইট
              <input
                type="text"
                maxLength={140}
                value={form.footerCopyright}
                onChange={(e) => updateField("footerCopyright", e.target.value)}
                className={inputCls}
              />
            </label>
            <label className={labelCls}>
              ফুটার ঠিকানা
              <input
                type="text"
                maxLength={200}
                value={form.footerAddress}
                onChange={(e) => updateField("footerAddress", e.target.value)}
                className={inputCls}
              />
            </label>
            <label className={labelCls}>
              সার্ভিস সময়
              <input
                type="text"
                maxLength={120}
                value={form.footerHours}
                onChange={(e) => updateField("footerHours", e.target.value)}
                className={inputCls}
              />
            </label>
            <label className={`${labelCls} sm:col-span-2`}>
              রিটার্ন পলিসি সারসংক্ষেপ
              <textarea
                rows={3}
                maxLength={400}
                value={form.returnPolicySummary}
                onChange={(e) => updateField("returnPolicySummary", e.target.value)}
                className={inputCls}
              />
            </label>
          </div>
        </section>

        <section className="rounded-xl border border-dashed border-[var(--line)] bg-[#f8f6f2] p-5">
          <h2 className="text-sm font-bold text-[var(--green)]">লাইভ প্রিভিউ</h2>
          <div className="mt-3 space-y-4">
            {form.announcementEnabled ? (
              <div className="rounded-lg bg-[var(--green)] px-4 py-2 text-center text-xs font-semibold text-white">
                {form.announcementText || "অ্যানাউন্সমেন্ট লেখা এখানে দেখা যাবে"}
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-[var(--line)] px-4 py-2 text-center text-xs text-[var(--muted)]">
                অ্যানাউন্সমেন্ট বার বন্ধ আছে
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <span className="rounded-lg bg-[var(--green)] px-4 py-2 text-xs font-bold text-white">
                {form.addToCartLabel || "কার্টে যোগ করুন"}
              </span>
              <span className="rounded-lg border border-[var(--green)] bg-white px-4 py-2 text-xs font-bold text-[var(--green)]">
                {form.buyNowLabel || "এখনই অর্ডার করুন"}
              </span>
              <span className="rounded-lg border border-[var(--line)] bg-white px-4 py-2 text-xs font-semibold text-[var(--ink)]">
                {form.loadMoreLabel || "আরও দেখুন"}
              </span>
              <span className="rounded-lg bg-[var(--green2)] px-4 py-2 text-xs font-bold text-white">
                {form.checkoutSubmitLabel || "অর্ডার নিশ্চিত করুন"}
              </span>
            </div>

            <div className="border-t border-[var(--line)] pt-3 text-xs text-[var(--muted)]">
              {form.footerCopyright || "© ২০২৬ সিয়াবাহ ইয়াসমিন। সর্বস্বত্ব সংরক্ষিত।"}
            </div>
          </div>
        </section>

        <div className="flex justify-end">
          <Button variant="primary" disabled={busy} onClick={handleSave}>
            {busy ? "সংরক্ষণ হচ্ছে..." : "সংরক্ষণ করুন"}
          </Button>
        </div>
      </div>
    </main>
  );
    }
