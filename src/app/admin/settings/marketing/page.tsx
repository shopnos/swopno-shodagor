"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/auth-provider";
import { auth } from "@/lib/firebase/client";
import { Button } from "@/components/ui/button";

type MarketingSettings = {
  metaPixelEnabled: boolean;
  metaPixelId: string;
  metaCapiEnabled: boolean;
  metaTestEventCode: string;
  gtmEnabled: boolean;
  gtmContainerId: string;
  ga4Enabled: boolean;
  ga4MeasurementId: string;
  tiktokPixelEnabled: boolean;
  tiktokPixelId: string;
  googleAdsEnabled: boolean;
  googleAdsConversionId: string;
  facebookDomainVerification: string;
  googleSiteVerification: string;
};

const DEFAULT_MARKETING: MarketingSettings = {
  metaPixelEnabled: false,
  metaPixelId: "",
  metaCapiEnabled: false,
  metaTestEventCode: "",
  gtmEnabled: false,
  gtmContainerId: "",
  ga4Enabled: false,
  ga4MeasurementId: "",
  tiktokPixelEnabled: false,
  tiktokPixelId: "",
  googleAdsEnabled: false,
  googleAdsConversionId: "",
  facebookDomainVerification: "",
  googleSiteVerification: "",
};

export default function MarketingSettingsPage() {
  const { user, loading } = useAuth();
  const [form, setForm] = useState<MarketingSettings>(DEFAULT_MARKETING);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const apiCall = useCallback(async (method = "GET", body?: unknown) => {
    if (!auth?.currentUser) throw new Error("আবার Admin account দিয়ে লগইন করুন।");
    const token = await auth.currentUser.getIdToken();
    const res = await fetch("/api/admin/settings/marketing", {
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
      marketing?: MarketingSettings;
      settings?: MarketingSettings;
    };
    if (!res.ok) throw new Error(data.error || "অনুরোধ ব্যর্থ হয়েছে।");
    return data;
  }, []);

  useEffect(() => {
    if (loading || !user || (user.role !== "super_admin" && user.role !== "manager")) return;
    let active = true;
    apiCall("GET")
      .then((d) => {
        if (active && (d.marketing || d.settings)) {
          setForm({ ...DEFAULT_MARKETING, ...(d.marketing || d.settings) });
        }
      })
      .catch((e) => active && setError(e instanceof Error ? e.message : "মার্কেটিং সেটিংস লোড করা যায়নি।"));
    return () => {
      active = false;
    };
  }, [apiCall, loading, user]);

  const handleSave = async () => {
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const data = await apiCall("PUT", form);
      if (data.marketing || data.settings) {
        setForm({ ...DEFAULT_MARKETING, ...(data.marketing || data.settings) });
      }
      setMessage("মার্কেটিং ও ট্র্যাকিং সেটিংস সফলভাবে সংরক্ষিত হয়েছে।");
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
            শুধু Super Admin ও Manager মার্কেটিং সেটিংস পরিবর্তন করতে পারবেন।
          </p>
        </div>
      </main>
    );
  }

  const activeTags = [
    { label: "Meta Pixel", enabled: form.metaPixelEnabled, value: form.metaPixelId },
    { label: "Meta CAPI ফ্ল্যাগ", enabled: form.metaCapiEnabled, value: form.metaCapiEnabled ? "চালু (সার্ভার .env)" : "" },
    { label: "GTM", enabled: form.gtmEnabled, value: form.gtmContainerId },
    { label: "GA4", enabled: form.ga4Enabled, value: form.ga4MeasurementId },
    { label: "TikTok Pixel", enabled: form.tiktokPixelEnabled, value: form.tiktokPixelId },
    { label: "Google Ads", enabled: form.googleAdsEnabled, value: form.googleAdsConversionId },
  ];

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--green)]">
            পিক্সেল, GTM ও GA4 সেটিংস
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Meta Pixel, Google Tag Manager, GA4, TikTok Pixel, Google Ads ও ডোমেইন ভেরিফিকেশন পরিচালনা করুন।
          </p>
        </div>
        <Link
          href="/admin/settings"
          className="rounded-lg border border-[var(--line)] bg-white px-4 py-2 text-xs font-semibold text-[var(--green)]"
        >
          ← স্টোর সেটিংস
        </Link>
      </div>

      {error ? (
        <div className="mb-4 rounded-lg border border-[#f2c6c2] bg-[#fef3f2] px-4 py-3 text-sm text-[#b42318]">
          {error}
        </div>
      ) : null}
      {message ? (
        <div className="mb-4 rounded-lg border border-[#a7f3d0] bg-[#ecfdf5] px-4 py-3 text-sm text-[#065f46]">
          {message}
        </div>
      ) : null}

      <div className="mb-6 rounded-xl border border-[#fde68a] bg-[#fffbeb] p-4 text-xs leading-6 text-[#92400e]">
        <strong className="font-bold">নিরাপত্তা নোট:</strong> Meta Conversions API (CAPI) অ্যাক্সেস টোকেন বা যেকোনো প্রাইভেট API সিক্রেট এখানে কখনোই সেভ করবেন না। সব CAPI/API টোকেন সবসময় সার্ভারের <code className="rounded bg-[#fef3c7] px-1 font-mono">.env</code> ফাইলে রাখতে হবে।
      </div>

      <section className="mb-6 rounded-xl border border-[var(--line)] bg-white p-5">
        <h2 className="mb-3 text-base font-bold text-[var(--ink)]">
          লাইভ ট্র্যাকিং স্ট্যাটাস প্রিভিউ
        </h2>
        <div className="flex flex-wrap gap-2">
          {activeTags.map((tag) => (
            <span
              key={tag.label}
              className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                tag.enabled
                  ? "border-[#a7f3d0] bg-[#ecfdf5] text-[#065f46]"
                  : "border-[var(--line)] bg-[#f8f6f2] text-[var(--muted)]"
              }`}
            >
              {tag.label}: {tag.enabled ? `চালু${tag.value ? ` (${tag.value})` : ""}` : "বন্ধ"}
            </span>
          ))}
        </div>
      </section>

      <div className="grid gap-5">
        <section className="rounded-xl border border-[var(--line)] bg-white p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[var(--ink)]">Meta (Facebook) Pixel</h2>
              <p className="text-xs text-[var(--muted)]">
                ব্রাউজার পিক্সেল ও সার্ভার-সাইড CAPI ফ্ল্যাগ কনফিগার করুন।
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-[var(--ink)]">
              <input
                type="checkbox"
                checked={form.metaPixelEnabled}
                onChange={(e) => setForm((prev) => ({ ...prev, metaPixelEnabled: e.target.checked }))}
                className="h-4 w-4 accent-[var(--green)]"
              />
              Pixel চালু
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-[var(--ink)]">
              <span className="mb-1.5 block">Meta Pixel ID (১২–১৬ ডিজিট)</span>
              <input
                type="text"
                value={form.metaPixelId}
                onChange={(e) => setForm((prev) => ({ ...prev, metaPixelId: e.target.value }))}
                placeholder="যেমন: 123456789012345"
                className="w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm font-mono"
              />
            </label>
            <label className="block text-xs font-semibold text-[var(--ink)]">
              <span className="mb-1.5 block">Meta Test Event Code (ঐচ্ছিক)</span>
              <input
                type="text"
                value={form.metaTestEventCode}
                onChange={(e) => setForm((prev) => ({ ...prev, metaTestEventCode: e.target.value }))}
                placeholder="যেমন: TEST12345"
                className="w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm font-mono"
              />
            </label>
          </div>
          <label className="mt-4 inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[var(--ink)]">
            <input
              type="checkbox"
              checked={form.metaCapiEnabled}
              onChange={(e) => setForm((prev) => ({ ...prev, metaCapiEnabled: e.target.checked }))}
              className="h-4 w-4 accent-[var(--green)]"
            />
            Meta Conversions API (CAPI) ফ্ল্যাগ চালু (টোকেন সার্ভার .env-এ থাকতে হবে)
          </label>
        </section>

        <section className="rounded-xl border border-[var(--line)] bg-white p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[var(--ink)]">Google Tag Manager (GTM)</h2>
              <p className="text-xs text-[var(--muted)]">
                কনটেইনার আইডি দিয়ে সব মার্কেটিং ট্যাগ এক জায়গা থেকে নিয়ন্ত্রণ করুন।
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-[var(--ink)]">
              <input
                type="checkbox"
                checked={form.gtmEnabled}
                onChange={(e) => setForm((prev) => ({ ...prev, gtmEnabled: e.target.checked }))}
                className="h-4 w-4 accent-[var(--green)]"
              />
              GTM চালু
            </label>
          </div>
          <label className="block max-w-md text-xs font-semibold text-[var(--ink)]">
            <span className="mb-1.5 block">GTM Container ID</span>
            <input
              type="text"
              value={form.gtmContainerId}
              onChange={(e) => setForm((prev) => ({ ...prev, gtmContainerId: e.target.value }))}
              placeholder="GTM-XXXXXXX"
              className="w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm font-mono uppercase"
            />
          </label>
        </section>

        <section className="rounded-xl border border-[var(--line)] bg-white p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[var(--ink)]">Google Analytics 4 (GA4)</h2>
              <p className="text-xs text-[var(--muted)]">
                ভিজিটর, ইভেন্ট ও কনভার্সন ট্র্যাক করতে Measurement ID যুক্ত করুন।
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-[var(--ink)]">
              <input
                type="checkbox"
                checked={form.ga4Enabled}
                onChange={(e) => setForm((prev) => ({ ...prev, ga4Enabled: e.target.checked }))}
                className="h-4 w-4 accent-[var(--green)]"
              />
              GA4 চালু
            </label>
          </div>
          <label className="block max-w-md text-xs font-semibold text-[var(--ink)]">
            <span className="mb-1.5 block">GA4 Measurement ID</span>
            <input
              type="text"
              value={form.ga4MeasurementId}
              onChange={(e) => setForm((prev) => ({ ...prev, ga4MeasurementId: e.target.value }))}
              placeholder="G-XXXXXXXXXX"
              className="w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm font-mono uppercase"
            />
          </label>
        </section>

        <section className="rounded-xl border border-[var(--line)] bg-white p-5">
          <h2 className="mb-4 text-base font-bold text-[var(--ink)]">TikTok Pixel ও Google Ads</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-2 inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-[var(--ink)]">
                <input
                  type="checkbox"
                  checked={form.tiktokPixelEnabled}
                  onChange={(e) => setForm((prev) => ({ ...prev, tiktokPixelEnabled: e.target.checked }))}
                  className="h-4 w-4 accent-[var(--green)]"
                />
                TikTok Pixel চালু
              </label>
              <input
                type="text"
                value={form.tiktokPixelId}
                onChange={(e) => setForm((prev) => ({ ...prev, tiktokPixelId: e.target.value }))}
                placeholder="TikTok Pixel ID"
                className="w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="mb-2 inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-[var(--ink)]">
                <input
                  type="checkbox"
                  checked={form.googleAdsEnabled}
                  onChange={(e) => setForm((prev) => ({ ...prev, googleAdsEnabled: e.target.checked }))}
                  className="h-4 w-4 accent-[var(--green)]"
                />
                Google Ads Conversion চালু
              </label>
              <input
                type="text"
                value={form.googleAdsConversionId}
                onChange={(e) => setForm((prev) => ({ ...prev, googleAdsConversionId: e.target.value }))}
                placeholder="AW-123456789"
                className="w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm font-mono uppercase"
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-[var(--line)] bg-white p-5">
          <h2 className="mb-1 text-base font-bold text-[var(--ink)]">
            ডোমেইন ভেরিফিকেশন (Meta ও Google Search Console)
          </h2>
          <p className="mb-4 text-xs text-[var(--muted)]">
            শুধু মেটা ট্যাগের <code className="font-mono">content</code> মানটি বসান।
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-[var(--ink)]">
              <span className="mb-1.5 block">Facebook Domain Verification</span>
              <input
                type="text"
                value={form.facebookDomainVerification}
                onChange={(e) => setForm((prev) => ({ ...prev, facebookDomainVerification: e.target.value }))}
                placeholder="facebook-domain-verification কোড"
                className="w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm font-mono"
              />
            </label>
            <label className="block text-xs font-semibold text-[var(--ink)]">
              <span className="mb-1.5 block">Google Site Verification</span>
              <input
                type="text"
                value={form.googleSiteVerification}
                onChange={(e) => setForm((prev) => ({ ...prev, googleSiteVerification: e.target.value }))}
                placeholder="google-site-verification কোড"
                className="w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm font-mono"
              />
            </label>
          </div>
        </section>
      </div>

      <div className="mt-6 flex items-center gap-3">
        <Button variant="primary" disabled={busy} onClick={handleSave}>
          {busy ? "সংরক্ষণ হচ্ছে..." : "মার্কেটিং সেটিংস সংরক্ষণ করুন"}
        </Button>
      </div>
    </main>
  );
}
