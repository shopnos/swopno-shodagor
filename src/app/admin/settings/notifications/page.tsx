"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/auth-provider";
import { auth } from "@/lib/firebase/client";
import { getFreshAdminToken } from "@/lib/firebase/admin-token";
import { Button } from "@/components/ui/button";

interface NotificationPublicSettings {
  enabled: boolean;
  hasBotToken: boolean;
  maskedBotToken: string;
  chatId: string;
  notifyNewOrder: boolean;
  notifyIncompleteOrder: boolean;
  notifyNewReview: boolean;
  notifyServerError: boolean;
}

const DEFAULT_FORM: NotificationPublicSettings = {
  enabled: false,
  hasBotToken: false,
  maskedBotToken: "",
  chatId: "",
  notifyNewOrder: true,
  notifyIncompleteOrder: false,
  notifyNewReview: true,
  notifyServerError: true,
};

export default function AdminNotificationSettingsPage() {
  const { user, loading: authLoading } = useAuth();
  const [form, setForm] = useState<NotificationPublicSettings>(DEFAULT_FORM);
  const [botTokenInput, setBotTokenInput] = useState("");
  const [clearBotToken, setClearBotToken] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (authLoading) return;
    if (!user || user.role !== "super_admin") return;

    let cancelled = false;
    (async () => {
      try {
        if (!auth?.currentUser) {
          throw new Error("আবার Admin account দিয়ে লগইন করুন।");
        }
        const token = await getFreshAdminToken();
        const res = await fetch("/api/admin/settings/notifications", {
          cache: "no-store",
          credentials: "include",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        const data = (await res.json().catch(() => ({}))) as {
          settings?: NotificationPublicSettings;
          error?: string;
        };
        if (!res.ok) throw new Error(data.error || "সেটিংস লোড করা যায়নি।");
        if (!cancelled && data.settings) {
          setForm(data.settings);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "সেটিংস লোড করা যায়নি।");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authLoading, user]);

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      if (!auth?.currentUser) {
        throw new Error("আবার Admin account দিয়ে লগইন করুন।");
      }
      const token = await getFreshAdminToken();
      const res = await fetch("/api/admin/settings/notifications", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        credentials: "include",
        body: JSON.stringify({
          enabled: form.enabled,
          botToken: botTokenInput,
          clearBotToken,
          chatId: form.chatId,
          notifyNewOrder: form.notifyNewOrder,
          notifyIncompleteOrder: form.notifyIncompleteOrder,
          notifyNewReview: form.notifyNewReview,
          notifyServerError: form.notifyServerError,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        settings?: NotificationPublicSettings;
        message?: string;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || "সেটিংস সেভ করা যায়নি।");
      if (data.settings) setForm(data.settings);
      setBotTokenInput("");
      setClearBotToken(false);
      setNotice(data.message || "নোটিফিকেশন সেটিংস সংরক্ষণ হয়েছে।");
    } catch (err) {
      setError(err instanceof Error ? err.message : "সেটিংস সেভ করা যায়নি।");
    } finally {
      setSaving(false);
    }
  }

  async function handleTest() {
    setTesting(true);
    setError("");
    setNotice("");
    try {
      if (!auth?.currentUser) {
        throw new Error("আবার Admin account দিয়ে লগইন করুন।");
      }
      const token = await getFreshAdminToken();
      const res = await fetch("/api/admin/settings/notifications", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        credentials: "include",
      });
      const data = (await res.json().catch(() => ({}))) as {
        message?: string;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || "টেস্ট মেসেজ পাঠানো যায়নি।");
      setNotice(data.message || "টেস্ট মেসেজ পাঠানো হয়েছে!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "টেস্ট মেসেজ পাঠানো যায়নি।");
    } finally {
      setTesting(false);
    }
  }

  if (authLoading) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12 text-center text-sm text-[var(--muted)]">
        লোড হচ্ছে...
      </main>
    );
  }

  if (!user || user.role !== "super_admin") {
    return (
      <main className="mx-auto max-w-lg px-4 py-12">
        <div className="rounded-xl border border-[#f2c6c2] bg-white p-6 text-center">
          <h1 className="text-lg font-bold text-[#991b1b]">অনুমতি নেই</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            নিরাপত্তার কারণে এই পেজটি শুধু Super Admin দেখতে ও পরিবর্তন করতে পারবেন।
          </p>
          <div className="mt-4">
            <Link
              href="/admin/settings"
              className="text-sm font-bold text-[var(--green)] underline"
            >
              সেটিংসে ফিরে যান
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--ink)]">নোটিফিকেশন ও অ্যালার্ট</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            নতুন অর্ডার, রিভিউ বা সার্ভার এরর হলে সরাসরি আপনার Telegram ফোনে অ্যালার্ট পান।
          </p>
        </div>
        <Link
          href="/admin/settings"
          className="self-start rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs font-bold text-[var(--ink)] hover:border-[var(--green2)]"
        >
          ← সেটিংস
        </Link>
      </div>

      <section className="rounded-xl border border-[var(--border)] bg-[var(--cream)]/50 p-4 text-xs leading-6 text-[var(--ink)]">
        <p className="font-bold text-[var(--green)]">দ্রুত সেটআপ গাইড (Plug-and-Play):</p>
        <ol className="mt-1 list-decimal space-y-0.5 pl-5">
          <li>Telegram-এ <strong>@BotFather</strong>-এ গিয়ে <code>/newbot</code> দিয়ে একটি বট তৈরি করে <strong>Bot Token</strong> কপি করুন।</li>
          <li>আপনার নতুন বটে একটি মেসেজ দিন এবং <strong>@userinfobot</strong> থেকে আপনার <strong>Chat ID</strong> সংগ্রহ করুন।</li>
          <li>নিচে দুটি তথ্য বসিয়ে টগল <strong>ON</strong> করে <strong>Save</strong> দিন এবং <strong>টেস্ট মেসেজ পাঠান</strong> বাটনে ক্লিক করুন।</li>
        </ol>
      </section>

      {error && (
        <div className="rounded-lg border border-[#f2c6c2] bg-[#fef2f2] px-4 py-3 text-sm text-[#991b1b]">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-[#bbf7d0] bg-[#f0fdf4] px-4 py-3 text-sm text-[#166534]">
          {notice}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-[var(--border)] bg-white p-8 text-center text-sm text-[var(--muted)]">
          লোড হচ্ছে...
        </div>
      ) : (
        <form
          onSubmit={handleSave}
          className="space-y-5 rounded-xl border border-[var(--border)] bg-white p-5"
        >
          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-lg border border-[var(--border)] bg-[var(--cream)]/30 p-4">
            <div>
              <span className="block text-sm font-bold text-[var(--ink)]">
                Telegram নোটিফিকেশন চালু করুন
              </span>
              <span className="text-xs text-[var(--muted)]">
                ডিফল্টভাবে বন্ধ থাকে। চালু করলে নির্বাচিত ইভেন্টগুলোতে মোবাইলে মেসেজ যাবে।
              </span>
            </div>
            <input
              type="checkbox"
              checked={form.enabled}
              onChange={(e) => setForm((p) => ({ ...p, enabled: e.target.checked }))}
              className="h-5 w-5 accent-[var(--green)]"
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="telegram-bot-token"
                className="mb-1 block text-xs font-bold text-[var(--ink)]"
              >
                Telegram Bot Token (সার্ভারে মাস্কড থাকে)
              </label>
              <input
                id="telegram-bot-token"
                type="password"
                value={botTokenInput}
                onChange={(e) => setBotTokenInput(e.target.value)}
                placeholder={
                  form.hasBotToken
                    ? `সংরক্ষিত: ${form.maskedBotToken}`
                    : "123456789:ABCdef..."
                }
                className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-sm text-[var(--ink)] outline-none focus:border-[var(--green2)]"
              />
              {form.hasBotToken && (
                <label className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-[#991b1b]">
                  <input
                    type="checkbox"
                    checked={clearBotToken}
                    onChange={(e) => setClearBotToken(e.target.checked)}
                  />
                  <span>সংরক্ষিত Token মুছে ফেলুন</span>
                </label>
              )}
            </div>

            <div>
              <label
                htmlFor="telegram-chat-id"
                className="mb-1 block text-xs font-bold text-[var(--ink)]"
              >
                Telegram Chat ID
              </label>
              <input
                id="telegram-chat-id"
                type="text"
                value={form.chatId}
                onChange={(e) => setForm((p) => ({ ...p, chatId: e.target.value }))}
                placeholder="যেমন: 987654321"
                className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-sm text-[var(--ink)] outline-none focus:border-[var(--green2)]"
              />
            </div>
          </div>

          <div className="space-y-2 border-t border-[var(--border)] pt-4">
            <h2 className="text-sm font-bold text-[var(--ink)]">কোন কোন অ্যালার্ট পেতে চান?</h2>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="flex items-center gap-2 rounded-lg border border-[var(--border)] p-3 text-sm">
                <input
                  type="checkbox"
                  checked={form.notifyNewOrder}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, notifyNewOrder: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[var(--green)]"
                />
                <span>নতুন অর্ডার এলে</span>
              </label>
              <label className="flex items-center gap-2 rounded-lg border border-[var(--border)] p-3 text-sm">
                <input
                  type="checkbox"
                  checked={form.notifyIncompleteOrder}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, notifyIncompleteOrder: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[var(--green)]"
                />
                <span>অসম্পূর্ণ অর্ডার জমা হলে</span>
              </label>
              <label className="flex items-center gap-2 rounded-lg border border-[var(--border)] p-3 text-sm">
                <input
                  type="checkbox"
                  checked={form.notifyNewReview}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, notifyNewReview: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[var(--green)]"
                />
                <span>নতুন রিভিউ জমা হলে</span>
              </label>
              <label className="flex items-center gap-2 rounded-lg border border-[var(--border)] p-3 text-sm">
                <input
                  type="checkbox"
                  checked={form.notifyServerError}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, notifyServerError: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[var(--green)]"
                />
                <span>সার্ভার বা API এরর হলে</span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? "সংরক্ষণ হচ্ছে..." : "Save করুন"}
            </Button>
            <button
              type="button"
              disabled={testing || saving || !form.hasBotToken || !form.chatId}
              onClick={handleTest}
              className="rounded-lg border border-[var(--border)] bg-white px-4 py-2 text-xs font-bold text-[var(--green)] hover:border-[var(--green2)] disabled:opacity-50"
            >
              {testing ? "পাঠানো হচ্ছে..." : "টেস্ট মেসেজ পাঠান"}
            </button>
          </div>
        </form>
      )}
    </main>
  );
}
