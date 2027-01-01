"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/auth-provider";
import { getFreshAdminToken } from "@/lib/firebase/admin-token";

type AppearanceSettings = {
  bnFont: string;
  enFont: string;
  promoEnabled: boolean;
  promoTitle: string;
  promoMessage: string;
  promoCoupon: string;
  promoCtaText: string;
  promoCtaLink: string;
  promoDelaySec: number;
};

const BN_FONTS = [
  "Hind Siliguri",
  "Noto Sans Bengali",
  "Tiro Bangla",
  "Baloo Da 2",
  "Anek Bangla",
];

const EN_FONTS = [
  "Plus Jakarta Sans",
  "Poppins",
  "DM Sans",
  "Playfair Display",
  "Inter",
];

const DEFAULT_SETTINGS: AppearanceSettings = {
  bnFont: "Hind Siliguri",
  enFont: "Plus Jakarta Sans",
  promoEnabled: false,
  promoTitle: "বিশেষ অফার!",
  promoMessage: "আজই অর্ডার করুন এবং সারা দেশে দ্রুত ক্যাশ অন ডেলিভারি পান।",
  promoCoupon: "",
  promoCtaText: "শপ দেখুন",
  promoCtaLink: "/shop",
  promoDelaySec: 4,
};

function googleFontHref(bn: string, en: string) {
  const f1 = `family=${encodeURIComponent(bn).replace(/%20/g, "+")}:wght@400;500;600;700`;
  const f2 = `family=${encodeURIComponent(en).replace(/%20/g, "+")}:wght@400;500;600;700`;
  return `https://fonts.googleapis.com/css2?${f1}&${f2}&display=swap`;
}

export default function AppearanceSettingsPage() {
  const { user, loading: authLoading } = useAuth();
  const [form, setForm] = useState<AppearanceSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const id = "appearance-preview-fonts";
    let link = document.getElementById(id) as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement("link");
      link.id = id;
      link.rel = "stylesheet";
      document.head.appendChild(link);
    }
    link.href = googleFontHref(form.bnFont, form.enFont);
  }, [form.bnFont, form.enFont]);

  useEffect(() => {
    if (authLoading) return;
    if (!user || (user.role !== "super_admin" && user.role !== "manager")) return;
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/store/appearance", { cache: "no-store" });
        const data = (await res.json().catch(() => ({}))) as { settings?: Partial<AppearanceSettings> };
        if (active && data.settings) {
          setForm({ ...DEFAULT_SETTINGS, ...data.settings });
        }
      } catch {
        if (active) setError("বর্তমান সেটিংস লোড করা যায়নি।");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [authLoading, user]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);
    try {
      const token = await getFreshAdminToken();
      const res = await fetch("/api/store/appearance", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...form,
          promoDelaySec: Math.min(30, Math.max(1, Number(form.promoDelaySec) || 4)),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        message?: string;
        error?: string;
        settings?: AppearanceSettings;
      };
      if (!res.ok) throw new Error(data.error || "সেটিংস সংরক্ষণ করা যায়নি।");
      if (data.settings) setForm({ ...DEFAULT_SETTINGS, ...data.settings });
      setMessage(data.message || "ফন্ট ও অফার পপআপ সেটিংস সংরক্ষণ হয়েছে।");
    } catch (err) {
      setError(err instanceof Error ? err.message : "সেটিংস সংরক্ষণ করা যায়নি।");
    } finally {
      setSaving(false);
    }
  }

  if (authLoading) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12 text-center text-sm text-[var(--muted)]">
        লোড হচ্ছে...
      </main>
    );
  }

  if (!user || (user.role !== "super_admin" && user.role !== "manager")) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-xl border border-[var(--line)] bg-[var(--panel)] p-6 text-center">
          <h1 className="text-lg font-bold text-[#b42318]">অনুমতি নেই</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            শুধু Super Admin ও Manager এটি পরিবর্তন করতে পারবেন।
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 text-[var(--ink)]">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link
            href="/admin/settings"
            className="text-xs font-semibold text-[var(--muted)] hover:text-[var(--ink)]"
          >
            ← সেটিংসে ফিরুন
          </Link>
          <h1 className="mt-2 text-2xl font-extrabold text-[var(--ink)]">
            ফন্ট ও অফার পপআপ
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            স্টোরফ্রন্টের বাংলা/ইংরেজি ফন্ট এবং প্রমোশনাল অফার পপআপ নিয়ন্ত্রণ করুন।
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-[#f2c6c2] bg-[#fef3f2] px-4 py-3 text-sm font-medium text-[#b42318]">
          {error}
        </div>
      )}
      {message && (
        <div className="mb-4 rounded-lg border border-[#abefc6] bg-[#ecfdf3] px-4 py-3 text-sm font-medium text-[#067647]">
          {message}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-[var(--line)] bg-[var(--panel)] p-8 text-center text-sm text-[var(--muted)]">
          সেটিংস লোড হচ্ছে...
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
          <section className="rounded-xl border border-[var(--line)] bg-[var(--panel)] p-5">
            <h2 className="text-base font-bold text-[var(--ink)]">ফন্ট সেটিংস</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="mb-1.5 block font-semibold text-[var(--ink)]">বাংলা ফন্ট</span>
                <select
                  value={form.bnFont}
                  onChange={(e) => setForm((prev) => ({ ...prev, bnFont: e.target.value }))}
                  className="w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
                >
                  {BN_FONTS.map((font) => (
                    <option key={font} value={font}>
                      {font}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-sm">
                <span className="mb-1.5 block font-semibold text-[var(--ink)]">ইংরেজি ফন্ট</span>
                <select
                  value={form.enFont}
                  onChange={(e) => setForm((prev) => ({ ...prev, enFont: e.target.value }))}
                  className="w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
                >
                  {EN_FONTS.map((font) => (
                    <option key={font} value={font}>
                      {font}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div
              className="mt-5 rounded-xl border border-[var(--line)] bg-[var(--bg)] p-4"
              style={{ fontFamily: `"${form.bnFont}", "${form.enFont}", sans-serif` }}
            >
              <div className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                লাইভ প্রিভিউ ({form.bnFont} + {form.enFont})
              </div>
              <p className="mt-2 text-xl font-bold text-[var(--ink)]">
                সিয়াবাহ ইয়াসমিন · Siyabah Yasmin · ৳১,২৫০ / 1,250
              </p>
              <p className="mt-1.5 text-sm leading-6 text-[var(--muted)]">
                খাঁটি মানের পণ্য, দ্রুত ডেলিভারি এবং বিশ্বস্ত সেবা। Enjoy a smooth, elegant shopping experience with clean typography.
              </p>
            </div>
          </section>

          <section className="rounded-xl border border-[var(--line)] bg-[var(--panel)] p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[var(--ink)]">প্রমোশনাল অফার পপআপ</h2>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  ভিজিটরদের জন্য বিশেষ ছাড় বা কুপন পপআপ দেখান।
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-[var(--ink)]">
                <input
                  type="checkbox"
                  checked={form.promoEnabled}
                  onChange={(e) => setForm((prev) => ({ ...prev, promoEnabled: e.target.checked }))}
                  className="h-4 w-4 rounded border-[var(--line)]"
                />
                চালু রাখুন
              </label>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm sm:col-span-2">
                <span className="mb-1.5 block font-semibold text-[var(--ink)]">পপআপ শিরোনাম</span>
                <input
                  type="text"
                  maxLength={120}
                  value={form.promoTitle}
                  onChange={(e) => setForm((prev) => ({ ...prev, promoTitle: e.target.value }))}
                  className="w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
                />
              </label>

              <label className="block text-sm sm:col-span-2">
                <span className="mb-1.5 block font-semibold text-[var(--ink)]">অফার বার্তা</span>
                <textarea
                  rows={3}
                  maxLength={320}
                  value={form.promoMessage}
                  onChange={(e) => setForm((prev) => ({ ...prev, promoMessage: e.target.value }))}
                  className="w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
                />
              </label>

              <label className="block text-sm">
                <span className="mb-1.5 block font-semibold text-[var(--ink)]">কুপন কোড (ঐচ্ছিক)</span>
                <input
                  type="text"
                  maxLength={40}
                  value={form.promoCoupon}
                  onChange={(e) => setForm((prev) => ({ ...prev, promoCoupon: e.target.value }))}
                  placeholder="যেমন: EID10"
                  className="w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
                />
              </label>

              <label className="block text-sm">
                <span className="mb-1.5 block font-semibold text-[var(--ink)]">বিলম্ব সময় (সেকেন্ড, ১-৩০)</span>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={form.promoDelaySec}
                  onChange={(e) => setForm((prev) => ({ ...prev, promoDelaySec: Number(e.target.value) }))}
                  className="w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
                />
              </label>

              <label className="block text-sm">
                <span className="mb-1.5 block font-semibold text-[var(--ink)]">বাটন লেখা</span>
                <input
                  type="text"
                  maxLength={40}
                  value={form.promoCtaText}
                  onChange={(e) => setForm((prev) => ({ ...prev, promoCtaText: e.target.value }))}
                  className="w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
                />
              </label>

              <label className="block text-sm">
                <span className="mb-1.5 block font-semibold text-[var(--ink)]">বাটন লিংক</span>
                <input
                  type="text"
                  maxLength={240}
                  value={form.promoCtaLink}
                  onChange={(e) => setForm((prev) => ({ ...prev, promoCtaLink: e.target.value }))}
                  placeholder="/shop বা https://..."
                  className="w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
                />
              </label>
            </div>
          </section>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[var(--green)] px-5 py-2.5 text-sm font-bold text-white transition hover:opacity-90 disabled:opacity-60"
            >
              {saving ? "সংরক্ষণ হচ্ছে..." : "সেটিংস সংরক্ষণ করুন"}
            </button>
          </div>
        </form>
      )}
    </main>
  );
}
