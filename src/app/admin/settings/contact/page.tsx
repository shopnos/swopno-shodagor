"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { auth } from "@/lib/firebase/client";
import { Button } from "@/components/ui/button";

type FloatingChannel = "whatsapp" | "messenger" | "phone" | "imo" | "none";

type ContactSettings = {
  mobile: string;
  whatsapp: string;
  messenger: string;
  imo: string;
  email: string;
  facebookPage: string;
  address: string;
  websiteUrl: string;
  floatingEnabled: boolean;
  floatingChannel: FloatingChannel;
};

const blank: ContactSettings = {
  mobile: "",
  whatsapp: "",
  messenger: "",
  imo: "",
  email: "",
  facebookPage: "",
  address: "",
  websiteUrl: "",
  floatingEnabled: true,
  floatingChannel: "whatsapp",
};

const CHANNEL_PREVIEW: Record<
  Exclude<FloatingChannel, "none">,
  { label: string; badge: string; bg: string }
> = {
  whatsapp: {
    label: "WhatsApp-এ যোগাযোগ করুন",
    badge: "WA",
    bg: "bg-[#16a34a]",
  },
  messenger: {
    label: "Messenger-এ মেসেজ দিন",
    badge: "Msg",
    bg: "bg-[#2563eb]",
  },
  phone: {
    label: "কল করুন",
    badge: "কল",
    bg: "bg-[var(--green)]",
  },
  imo: {
    label: "IMO-তে যোগাযোগ করুন",
    badge: "IMO",
    bg: "bg-[#0891b2]",
  },
};

export default function ContactSettingsPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [settings, setSettings] = useState<ContactSettings>(blank);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const request = useCallback(
    async (url: string, method = "GET", body?: unknown) => {
      if (!auth?.currentUser) {
        throw new Error("আবার Admin account দিয়ে লগইন করুন।");
      }
      const token = await auth.currentUser.getIdToken();
      const response = await fetch(url, {
        method,
        headers: {
          Authorization: "Bearer " + token,
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
        cache: "no-store",
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        details?: string[];
        contact?: Partial<ContactSettings>;
        settings?: Partial<ContactSettings>;
      };
      if (!response.ok) {
        throw new Error(
          [data.error, ...(data.details ?? [])].filter(Boolean).join(" ") ||
            "অনুরোধ ব্যর্থ হয়েছে।"
        );
      }
      return data;
    },
    []
  );

  const load = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      const data = await request("/api/admin/settings/contact");
      const loaded = data.contact ?? data.settings ?? {};
      setSettings({ ...blank, ...loaded });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "সেটিংস লোড হয়নি।");
    } finally {
      setBusy(false);
    }
  }, [request]);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  useEffect(() => {
    if (
      !loading &&
      user &&
      (user.role === "super_admin" || user.role === "manager")
    ) {
      void Promise.resolve().then(load);
    }
  }, [loading, user, load]);

  function update<K extends keyof ContactSettings>(
    key: K,
    value: ContactSettings[K]
  ) {
    setSettings((current) => ({ ...current, [key]: value }));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const data = await request("/api/admin/settings/contact", "PUT", settings);
      const saved = data.contact ?? data.settings ?? settings;
      setSettings({ ...blank, ...saved });
      setMessage("যোগাযোগ ও ফ্লোটিং বাবল সেটিংস সংরক্ষিত হয়েছে।");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "সংরক্ষণ করা যায়নি।");
    } finally {
      setBusy(false);
    }
  }

  if (loading || !user) {
    return <main className="p-6">অ্যাকাউন্ট যাচাই হচ্ছে...</main>;
  }
  if (user.role !== "super_admin" && user.role !== "manager") {
    return <main className="p-6">এই সেটিংস পরিবর্তনের অনুমতি নেই।</main>;
  }

  const preview =
    settings.floatingEnabled && settings.floatingChannel !== "none"
      ? CHANNEL_PREVIEW[settings.floatingChannel]
      : null;

  return (
    <main className="min-h-screen bg-[#f7f5ef] p-4 text-[#172c27] sm:p-7">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/admin/settings"
          className="text-sm font-semibold text-[#0b6844]"
        >
          ← স্টোর সেটিংস
        </Link>

        <div className="mt-4">
          <h1 className="text-2xl font-bold">যোগাযোগ ও ফ্লোটিং বাবল</h1>
          <p className="mt-1 text-sm text-[#68766d]">
            WhatsApp, Messenger, ফোন কল বা IMO ফ্লোটিং বাবল এবং স্টোরের যোগাযোগের তথ্য নিয়ন্ত্রণ করুন।
          </p>
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">
            {message}
          </p>
        )}

        <form onSubmit={(e) => void save(e)} className="mt-5 grid gap-5 lg:grid-cols-[1fr_320px]">
          <div className="grid gap-5">
            <section className="rounded-xl bg-white p-4 shadow-sm sm:p-5">
              <h2 className="mb-4 text-lg font-bold">যোগাযোগের তথ্য</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid gap-2 text-sm font-semibold">
                  মোবাইল নম্বর
                  <input
                    value={settings.mobile}
                    onChange={(e) => update("mobile", e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full rounded-lg border border-[#d8dfd8] p-3 font-normal"
                  />
                </label>
                <label className="grid gap-2 text-sm font-semibold">
                  WhatsApp নম্বর
                  <input
                    value={settings.whatsapp}
                    onChange={(e) => update("whatsapp", e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full rounded-lg border border-[#d8dfd8] p-3 font-normal"
                  />
                </label>
                <label className="grid gap-2 text-sm font-semibold">
                  Messenger লিংক
                  <input
                    value={settings.messenger}
                    onChange={(e) => update("messenger", e.target.value)}
                    placeholder="https://m.me/..."
                    className="w-full rounded-lg border border-[#d8dfd8] p-3 font-normal"
                  />
                </label>
                <label className="grid gap-2 text-sm font-semibold">
                  IMO নম্বর
                  <input
                    value={settings.imo}
                    onChange={(e) => update("imo", e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full rounded-lg border border-[#d8dfd8] p-3 font-normal"
                  />
                </label>
                <label className="grid gap-2 text-sm font-semibold">
                  ইমেইল
                  <input
                    type="email"
                    value={settings.email}
                    onChange={(e) => update("email", e.target.value)}
                    placeholder="contact@example.com"
                    className="w-full rounded-lg border border-[#d8dfd8] p-3 font-normal"
                  />
                </label>
                <label className="grid gap-2 text-sm font-semibold">
                  Facebook পেজ লিংক
                  <input
                    value={settings.facebookPage}
                    onChange={(e) => update("facebookPage", e.target.value)}
                    placeholder="https://facebook.com/..."
                    className="w-full rounded-lg border border-[#d8dfd8] p-3 font-normal"
                  />
                </label>
                <label className="grid gap-2 text-sm font-semibold">
                  ওয়েবসাইট URL
                  <input
                    value={settings.websiteUrl}
                    onChange={(e) => update("websiteUrl", e.target.value)}
                    placeholder="https://example.com"
                    className="w-full rounded-lg border border-[#d8dfd8] p-3 font-normal"
                  />
                </label>
                <label className="grid gap-2 text-sm font-semibold sm:col-span-2">
                  ঠিকানা
                  <textarea
                    rows={3}
                    value={settings.address}
                    onChange={(e) => update("address", e.target.value)}
                    placeholder="স্টোরের ঠিকানা লিখুন"
                    className="w-full rounded-lg border border-[#d8dfd8] p-3 font-normal"
                  />
                </label>
              </div>
            </section>

            <section className="rounded-xl bg-white p-4 shadow-sm sm:p-5">
              <h2 className="mb-4 text-lg font-bold">ফ্লোটিং বাবল সেটিংস</h2>
              <div className="grid gap-4">
                <label className="flex items-center justify-between gap-3 rounded-lg border border-[#e3e8e2] p-3 text-sm font-semibold">
                  <span>স্টোরফ্রন্টে ফ্লোটিং বাবল চালু রাখুন</span>
                  <input
                    type="checkbox"
                    checked={settings.floatingEnabled}
                    onChange={(e) => update("floatingEnabled", e.target.checked)}
                    className="h-5 w-5 accent-[#0b6844]"
                  />
                </label>
                <label className="grid gap-2 text-sm font-semibold">
                  প্রধান ফ্লোটিং চ্যানেল
                  <select
                    value={settings.floatingChannel}
                    onChange={(e) =>
                      update("floatingChannel", e.target.value as FloatingChannel)
                    }
                    className="w-full rounded-lg border border-[#d8dfd8] p-3 font-normal"
                  >
                    <option value="whatsapp">WhatsApp</option>
                    <option value="messenger">Messenger</option>
                    <option value="phone">Phone Call</option>
                    <option value="imo">IMO</option>
                    <option value="none">None (বন্ধ)</option>
                  </select>
                </label>
              </div>
            </section>
          </div>

          <aside className="grid content-start gap-4">
            <section className="rounded-xl bg-white p-4 shadow-sm">
              <h2 className="mb-3 font-bold">Live Preview</h2>
              <div className="flex min-h-[140px] flex-col items-center justify-center gap-3 rounded-xl border border-[#e3e8e2] bg-[#f7f5ef] p-4 text-center">
                {preview ? (
                  <>
                    <div
                      className={`flex h-14 w-14 items-center justify-center rounded-full text-xs font-extrabold text-white shadow-lg ${preview.bg}`}
                    >
                      {preview.badge}
                    </div>
                    <p className="text-xs font-semibold text-[#172c27]">
                      {preview.label}
                    </p>
                  </>
                ) : (
                  <p className="text-xs text-[#68766d]">
                    ফ্লোটিং বাবল বর্তমানে বন্ধ আছে।
                  </p>
                )}
              </div>
            </section>

            <section className="rounded-xl bg-white p-4 shadow-sm">
              <Button
                type="submit"
                variant="primary"
                disabled={busy}
                className="w-full"
              >
                {busy ? "সংরক্ষণ হচ্ছে..." : "Save Settings"}
              </Button>
              <button
                type="button"
                onClick={() => void load()}
                disabled={busy}
                className="mt-2 w-full rounded-lg bg-[#f2f4ef] px-4 py-3 text-sm font-semibold disabled:opacity-50"
              >
                Reload Saved Data
              </button>
            </section>
          </aside>
        </form>
      </div>
    </main>
  );
}
