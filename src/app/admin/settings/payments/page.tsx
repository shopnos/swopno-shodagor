"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { auth } from "@/lib/firebase/client";
import { Button } from "@/components/ui/button";

type MfsKey = "bkash" | "nagad" | "rocket";
type AccountType = "personal" | "merchant" | "agent";

type CodSettings = {
  enabled: boolean;
  label: string;
  instructions: string;
};

type MfsMethodSettings = {
  enabled: boolean;
  accountType: AccountType;
  accountNumber: string;
  accountName: string;
  instructions: string;
  requireTrxId: boolean;
  extraChargePercent: number;
};

type PaymentSettings = {
  cod: CodSettings;
  bkash: MfsMethodSettings;
  nagad: MfsMethodSettings;
  rocket: MfsMethodSettings;
};

const defaults: PaymentSettings = {
  cod: {
    enabled: true,
    label: "ক্যাশ অন ডেলিভারি (COD)",
    instructions: "পণ্য হাতে পেয়ে মূল্য পরিশোধ করুন।",
  },
  bkash: {
    enabled: false,
    accountType: "personal",
    accountNumber: "",
    accountName: "",
    instructions: "",
    requireTrxId: true,
    extraChargePercent: 0,
  },
  nagad: {
    enabled: false,
    accountType: "personal",
    accountNumber: "",
    accountName: "",
    instructions: "",
    requireTrxId: true,
    extraChargePercent: 0,
  },
  rocket: {
    enabled: false,
    accountType: "personal",
    accountNumber: "",
    accountName: "",
    instructions: "",
    requireTrxId: true,
    extraChargePercent: 0,
  },
};

const MFS_META: { key: MfsKey; title: string; badge: string; placeholder: string }[] = [
  {
    key: "bkash",
    title: "বিকাশ (bKash)",
    badge: "bg-[#fce7f3] text-[#9d174d]",
    placeholder: "017XXXXXXXX",
  },
  {
    key: "nagad",
    title: "নগদ (Nagad)",
    badge: "bg-[#ffedd5] text-[#9a3412]",
    placeholder: "018XXXXXXXX",
  },
  {
    key: "rocket",
    title: "রকেট (Rocket)",
    badge: "bg-[#f3e8ff] text-[#6b21a8]",
    placeholder: "017XXXXXXXX বা 12 ডিজিট নম্বর",
  },
];

const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  personal: "পার্সোনাল",
  merchant: "মার্চেন্ট",
  agent: "এজেন্ট",
};

export default function PaymentSettingsPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [settings, setSettings] = useState<PaymentSettings>(defaults);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const request = useCallback(
    async (url: string, method = "GET", body?: unknown) => {
      if (!auth?.currentUser) {
        throw new Error("আবার Admin account দিয়ে লগইন করুন।");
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
        payments?: Partial<PaymentSettings>;
        settings?: Partial<PaymentSettings>;
      };
      if (!response.ok) {
        throw new Error(
          [data.error, ...(data.details ?? [])].filter(Boolean).join(" ") ||
            "অনুরোধ ব্যর্থ হয়েছে।"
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
      const data = await request("/api/admin/settings/payments");
      const loaded = data.payments ?? data.settings ?? {};
      setSettings({
        cod: { ...defaults.cod, ...(loaded.cod ?? {}) },
        bkash: { ...defaults.bkash, ...(loaded.bkash ?? {}) },
        nagad: { ...defaults.nagad, ...(loaded.nagad ?? {}) },
        rocket: { ...defaults.rocket, ...(loaded.rocket ?? {}) },
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "সেটিংস লোড হয়নি।");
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

  function updateCod<K extends keyof CodSettings>(key: K, value: CodSettings[K]) {
    setSettings((current) => ({
      ...current,
      cod: { ...current.cod, [key]: value },
    }));
  }

  function updateMfs<K extends keyof MfsMethodSettings>(
    method: MfsKey,
    key: K,
    value: MfsMethodSettings[K]
  ) {
    setSettings((current) => ({
      ...current,
      [method]: { ...current[method], [key]: value },
    }));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const data = await request("/api/admin/settings/payments", "PUT", settings);
      const saved = data.payments ?? data.settings ?? settings;
      setSettings({
        cod: { ...defaults.cod, ...(saved.cod ?? {}) },
        bkash: { ...defaults.bkash, ...(saved.bkash ?? {}) },
        nagad: { ...defaults.nagad, ...(saved.nagad ?? {}) },
        rocket: { ...defaults.rocket, ...(saved.rocket ?? {}) },
      });
      setMessage("পেমেন্ট মেথড সেটিংস সংরক্ষিত হয়েছে।");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "সংরক্ষণ করা যায়নি।");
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

  const enabledMfs = MFS_META.filter((m) => settings[m.key].enabled);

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
          <h1 className="text-2xl font-bold">পেমেন্ট মেথড সেটিংস</h1>
          <p className="mt-1 text-sm text-[#68766d]">
            ক্যাশ অন ডেলিভারি (COD), বিকাশ (bKash), নগদ (Nagad) ও রকেট (Rocket) চালু/বন্ধ, অ্যাকাউন্ট নম্বর, TrxID নিয়ম ও অতিরিক্ত চার্জ নিয়ন্ত্রণ করুন।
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

        <form onSubmit={(e) => void save(e)} className="mt-5 grid gap-5">
          <section className="rounded-xl bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">ক্যাশ অন ডেলিভারি (COD)</h2>
                <p className="text-xs text-[#68766d]">ডিফল্ট পেমেন্ট মেথড</p>
              </div>
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={settings.cod.enabled}
                  onChange={(e) => updateCod("enabled", e.target.checked)}
                  className="h-5 w-5 accent-[#0b6844]"
                />
                <span>{settings.cod.enabled ? "চালু" : "বন্ধ"}</span>
              </label>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-2 text-sm font-semibold">
                প্রদর্শিত নাম (Label)
                <input
                  type="text"
                  value={settings.cod.label}
                  onChange={(e) => updateCod("label", e.target.value)}
                  className="w-full rounded-lg border border-[#d8dfd8] p-3 font-normal"
                />
              </label>
              <label className="grid gap-2 text-sm font-semibold">
                নির্দেশনা
                <input
                  type="text"
                  value={settings.cod.instructions}
                  onChange={(e) => updateCod("instructions", e.target.value)}
                  className="w-full rounded-lg border border-[#d8dfd8] p-3 font-normal"
                />
              </label>
            </div>
          </section>

          <div className="grid gap-5 md:grid-cols-3">
            {MFS_META.map((meta) => {
              const method = settings[meta.key];
              return (
                <section
                  key={meta.key}
                  className="flex flex-col gap-4 rounded-xl bg-white p-4 shadow-sm sm:p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`rounded-full px-3 py-1 text-xs font-bold ${meta.badge}`}>
                      {meta.title}
                    </span>
                    <label className="flex items-center gap-2 text-xs font-semibold">
                      <input
                        type="checkbox"
                        checked={method.enabled}
                        onChange={(e) => updateMfs(meta.key, "enabled", e.target.checked)}
                        className="h-4 w-4 accent-[#0b6844]"
                      />
                      <span>{method.enabled ? "চালু" : "বন্ধ"}</span>
                    </label>
                  </div>

                  <label className="grid gap-1.5 text-xs font-semibold">
                    অ্যাকাউন্টের ধরন
                    <select
                      value={method.accountType}
                      onChange={(e) =>
                        updateMfs(meta.key, "accountType", e.target.value as AccountType)
                      }
                      className="w-full rounded-lg border border-[#d8dfd8] bg-white p-2.5 text-sm font-normal"
                    >
                      <option value="personal">পার্সোনাল</option>
                      <option value="merchant">মার্চেন্ট</option>
                      <option value="agent">এজেন্ট</option>
                    </select>
                  </label>

                  <label className="grid gap-1.5 text-xs font-semibold">
                    অ্যাকাউন্ট নম্বর
                    <input
                      type="text"
                      placeholder={meta.placeholder}
                      value={method.accountNumber}
                      onChange={(e) =>
                        updateMfs(meta.key, "accountNumber", e.target.value)
                      }
                      className="w-full rounded-lg border border-[#d8dfd8] p-2.5 text-sm font-normal"
                    />
                  </label>

                  <label className="grid gap-1.5 text-xs font-semibold">
                    অ্যাকাউন্টের নাম
                    <input
                      type="text"
                      placeholder="দোকান বা অ্যাকাউন্টের নাম"
                      value={method.accountName}
                      onChange={(e) =>
                        updateMfs(meta.key, "accountName", e.target.value)
                      }
                      className="w-full rounded-lg border border-[#d8dfd8] p-2.5 text-sm font-normal"
                    />
                  </label>

                  <label className="grid gap-1.5 text-xs font-semibold">
                    অতিরিক্ত চার্জ (%)
                    <input
                      type="number"
                      min="0"
                      max="20"
                      step="0.1"
                      value={method.extraChargePercent}
                      onChange={(e) =>
                        updateMfs(
                          meta.key,
                          "extraChargePercent",
                          Number(e.target.value)
                        )
                      }
                      className="w-full rounded-lg border border-[#d8dfd8] p-2.5 text-sm font-normal"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-2 rounded-lg border border-[#e3e8e2] p-2.5 text-xs font-semibold">
                    <span>TrxID বাধ্যতামূলক</span>
                    <input
                      type="checkbox"
                      checked={method.requireTrxId}
                      onChange={(e) =>
                        updateMfs(meta.key, "requireTrxId", e.target.checked)
                      }
                      className="h-4 w-4 accent-[#0b6844]"
                    />
                  </label>

                  <label className="grid gap-1.5 text-xs font-semibold">
                    নির্দেশনা
                    <textarea
                      rows={2}
                      value={method.instructions}
                      onChange={(e) =>
                        updateMfs(meta.key, "instructions", e.target.value)
                      }
                      placeholder="যেমন: Send Money করে TrxID লিখুন।"
                      className="w-full rounded-lg border border-[#d8dfd8] p-2.5 text-sm font-normal"
                    />
                  </label>
                </section>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" variant="primary" disabled={busy}>
              {busy ? "সংরক্ষণ হচ্ছে..." : "Save Settings"}
            </Button>
            <button
              type="button"
              onClick={() => void load()}
              disabled={busy}
              className="rounded-lg bg-white px-4 py-3 text-sm font-semibold shadow-sm disabled:opacity-50"
            >
              Reload Saved Data
            </button>
          </div>
        </form>

        <section className="mt-6 rounded-xl border border-[#e3e8e2] bg-white p-4 shadow-sm sm:p-5">
          <h2 className="text-base font-bold">লাইভ কাস্টমার চেকআউট প্রিভিউ</h2>
          <p className="mt-1 text-xs text-[#68766d]">
            চেকআউট পেজে কাস্টমাররা যেসব পেমেন্ট অপশন দেখবেন:
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {settings.cod.enabled && (
              <div className="rounded-lg border border-[#0b6844]/30 bg-[#f0f9f4] p-3">
                <p className="text-sm font-bold text-[#0b6844]">
                  {settings.cod.label || "ক্যাশ অন ডেলিভারি (COD)"}
                </p>
                {settings.cod.instructions && (
                  <p className="mt-1 text-xs text-[#4b5c54]">
                    {settings.cod.instructions}
                  </p>
                )}
              </div>
            )}
            {enabledMfs.map((meta) => {
              const method = settings[meta.key];
              return (
                <div
                  key={meta.key}
                  className="rounded-lg border border-[#d8dfd8] bg-[#fafaf8] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold">{meta.title}</p>
                    <span className="text-[11px] font-semibold text-[#68766d]">
                      {ACCOUNT_TYPE_LABELS[method.accountType]}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#172c27]">
                    নম্বর: {method.accountNumber || "(দেওয়া হয়নি)"}
                    {method.accountName ? ` · ${method.accountName}` : ""}
                  </p>
                  {method.extraChargePercent > 0 && (
                    <p className="mt-0.5 text-[11px] font-semibold text-[#92400e]">
                      অতিরিক্ত চার্জ: {method.extraChargePercent}%
                    </p>
                  )}
                  {method.requireTrxId && (
                    <p className="mt-0.5 text-[11px] text-[#68766d]">
                      ট্রানজেকশন আইডি (TrxID) দেওয়া বাধ্যতামূলক
                    </p>
                  )}
                  {method.instructions && (
                    <p className="mt-1 text-xs text-[#4b5c54]">
                      {method.instructions}
                    </p>
                  )}
                </div>
              );
            })}
            {!settings.cod.enabled && enabledMfs.length === 0 && (
              <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                এই মুহূর্তে কোনো পেমেন্ট মেথড চালু নেই। অন্তত একটি মেথড চালু করুন।
              </p>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
