"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { auth } from "@/lib/firebase/client";
import { Button } from "@/components/ui/button";

type DeliveryZone = "dhaka_city" | "dhaka_suburb" | "outside_dhaka";

type DeliverySettings = {
  baseWeightKg: number;
  dhakaCityBase: number;
  dhakaSuburbBase: number;
  outsideDhakaBase: number;
  extraPerKgEnabled: boolean;
  extraPerKgRate: number;
  freeDeliveryEnabled: boolean;
  freeDeliveryMinSubtotal: number;
  codEnabled: boolean;
};

const defaults: DeliverySettings = {
  baseWeightKg: 1,
  dhakaCityBase: 70,
  dhakaSuburbBase: 100,
  outsideDhakaBase: 120,
  extraPerKgEnabled: false,
  extraPerKgRate: 20,
  freeDeliveryEnabled: false,
  freeDeliveryMinSubtotal: 3000,
  codEnabled: true,
};

function calcFee(
  settings: DeliverySettings,
  zone: DeliveryZone,
  weightKg = 1,
  subtotal = 0
): number {
  if (
    settings.freeDeliveryEnabled &&
    settings.freeDeliveryMinSubtotal >= 0 &&
    subtotal >= settings.freeDeliveryMinSubtotal
  ) {
    return 0;
  }
  const base =
    zone === "dhaka_city"
      ? settings.dhakaCityBase
      : zone === "dhaka_suburb"
        ? settings.dhakaSuburbBase
        : settings.outsideDhakaBase;

  if (!settings.extraPerKgEnabled || weightKg <= settings.baseWeightKg) {
    return base;
  }
  const extraKg = Math.ceil(weightKg - settings.baseWeightKg);
  return base + extraKg * settings.extraPerKgRate;
}

const PREVIEW_WEIGHTS: { label: string; kg: number }[] = [
  { label: "১ কেজি", kg: 1 },
  { label: "২ কেজি", kg: 2 },
  { label: "৩ কেজি", kg: 3 },
];

export default function DeliverySettingsPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [settings, setSettings] = useState<DeliverySettings>(defaults);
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
        delivery?: Partial<DeliverySettings>;
        settings?: Partial<DeliverySettings>;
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
      const data = await request("/api/admin/settings/delivery");
      const loaded = data.delivery ?? data.settings ?? {};
      setSettings({ ...defaults, ...loaded });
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

  function update<K extends keyof DeliverySettings>(
    key: K,
    value: DeliverySettings[K]
  ) {
    setSettings((current) => ({ ...current, [key]: value }));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const data = await request("/api/admin/settings/delivery", "PUT", settings);
      const saved = data.delivery ?? data.settings ?? settings;
      setSettings({ ...defaults, ...saved });
      setMessage("ডেলিভারি ও ওজনভিত্তিক চার্জ সেটিংস সংরক্ষিত হয়েছে।");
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
          <h1 className="text-2xl font-bold">ডেলিভারি ও ওজনভিত্তিক চার্জ</h1>
          <p className="mt-1 text-sm text-[#68766d]">
            ঢাকা সিটি, ঢাকার আশপাশ ও ঢাকার বাইরের বেস ডেলিভারি চার্জ, অতিরিক্ত কেজি রেট, ফ্রি ডেলিভারি ও COD নিয়ন্ত্রণ করুন।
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

        <form onSubmit={(e) => void save(e)} className="mt-5 grid gap-5 lg:grid-cols-[1fr_360px]">
          <div className="grid gap-5">
            <section className="rounded-xl bg-white p-4 shadow-sm sm:p-5">
              <h2 className="mb-4 text-lg font-bold">বেস ডেলিভারি চার্জ (টাকা)</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid gap-2 text-sm font-semibold">
                  বেস ওজন (কেজি)
                  <input
                    type="number"
                    min="0.1"
                    step="0.1"
                    value={settings.baseWeightKg}
                    onChange={(e) => update("baseWeightKg", Number(e.target.value))}
                    className="w-full rounded-lg border border-[#d8dfd8] p-3 font-normal"
                  />
                </label>
                <label className="grid gap-2 text-sm font-semibold">
                  ঢাকা সিটি (বেস চার্জ)
                  <input
                    type="number"
                    min="0"
                    value={settings.dhakaCityBase}
                    onChange={(e) => update("dhakaCityBase", Number(e.target.value))}
                    className="w-full rounded-lg border border-[#d8dfd8] p-3 font-normal"
                  />
                </label>
                <label className="grid gap-2 text-sm font-semibold">
                  ঢাকার আশপাশ (সাব-আর্ব)
                  <input
                    type="number"
                    min="0"
                    value={settings.dhakaSuburbBase}
                    onChange={(e) => update("dhakaSuburbBase", Number(e.target.value))}
                    className="w-full rounded-lg border border-[#d8dfd8] p-3 font-normal"
                  />
                </label>
                <label className="grid gap-2 text-sm font-semibold">
                  ঢাকার বাইরে (সারাদেশ)
                  <input
                    type="number"
                    min="0"
                    value={settings.outsideDhakaBase}
                    onChange={(e) => update("outsideDhakaBase", Number(e.target.value))}
                    className="w-full rounded-lg border border-[#d8dfd8] p-3 font-normal"
                  />
                </label>
              </div>
            </section>

            <section className="rounded-xl bg-white p-4 shadow-sm sm:p-5">
              <h2 className="mb-4 text-lg font-bold">অতিরিক্ত ওজন, ফ্রি ডেলিভারি ও COD</h2>
              <div className="grid gap-4">
                <label className="flex items-center justify-between gap-3 rounded-lg border border-[#e3e8e2] p-3 text-sm font-semibold">
                  <span>অতিরিক্ত প্রতি কেজিতে চার্জ চালু করুন</span>
                  <input
                    type="checkbox"
                    checked={settings.extraPerKgEnabled}
                    onChange={(e) => update("extraPerKgEnabled", e.target.checked)}
                    className="h-5 w-5 accent-[#0b6844]"
                  />
                </label>
                <label className="grid gap-2 text-sm font-semibold">
                  অতিরিক্ত প্রতি কেজি রেট (টাকা)
                  <input
                    type="number"
                    min="0"
                    value={settings.extraPerKgRate}
                    onChange={(e) => update("extraPerKgRate", Number(e.target.value))}
                    className="w-full rounded-lg border border-[#d8dfd8] p-3 font-normal"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 rounded-lg border border-[#e3e8e2] p-3 text-sm font-semibold">
                  <span>নির্দিষ্ট অর্ডারে ফ্রি ডেলিভারি চালু করুন</span>
                  <input
                    type="checkbox"
                    checked={settings.freeDeliveryEnabled}
                    onChange={(e) => update("freeDeliveryEnabled", e.target.checked)}
                    className="h-5 w-5 accent-[#0b6844]"
                  />
                </label>
                <label className="grid gap-2 text-sm font-semibold">
                  ফ্রি ডেলিভারির ন্যূনতম অর্ডার (টাকা)
                  <input
                    type="number"
                    min="0"
                    value={settings.freeDeliveryMinSubtotal}
                    onChange={(e) =>
                      update("freeDeliveryMinSubtotal", Number(e.target.value))
                    }
                    className="w-full rounded-lg border border-[#d8dfd8] p-3 font-normal"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 rounded-lg border border-[#e3e8e2] p-3 text-sm font-semibold">
                  <span>ক্যাশ অন ডেলিভারি (COD) চালু রাখুন</span>
                  <input
                    type="checkbox"
                    checked={settings.codEnabled}
                    onChange={(e) => update("codEnabled", e.target.checked)}
                    className="h-5 w-5 accent-[#0b6844]"
                  />
                </label>
              </div>
            </section>
          </div>

          <aside className="grid content-start gap-4">
            <section className="rounded-xl bg-white p-4 shadow-sm">
              <h2 className="mb-3 font-bold">লাইভ প্রিভিউ (ওজন অনুযায়ী)</h2>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#e3e8e2] text-[#68766d]">
                      <th className="py-2 pr-2 font-semibold">ওজন</th>
                      <th className="py-2 px-1 font-semibold">ঢাকা</th>
                      <th className="py-2 px-1 font-semibold">আশপাশ</th>
                      <th className="py-2 pl-1 font-semibold">বাইরে</th>
                    </tr>
                  </thead>
                  <tbody>
                    {PREVIEW_WEIGHTS.map((row) => (
                      <tr key={row.kg} className="border-b border-[#f1ece2] last:border-0">
                        <td className="py-2.5 pr-2 font-bold text-[#172c27]">
                          {row.label}
                        </td>
                        <td className="py-2.5 px-1">
                          ৳{calcFee(settings, "dhaka_city", row.kg)}
                        </td>
                        <td className="py-2.5 px-1">
                          ৳{calcFee(settings, "dhaka_suburb", row.kg)}
                        </td>
                        <td className="py-2.5 pl-1">
                          ৳{calcFee(settings, "outside_dhaka", row.kg)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {settings.freeDeliveryEnabled && (
                <p className="mt-3 rounded-lg bg-[#e3f5ec] px-3 py-2 text-[11px] font-semibold text-[#065f46]">
                  ৳{settings.freeDeliveryMinSubtotal}+ অর্ডারে ডেলিভারি ফ্রি।
                </p>
              )}
              <p className="mt-2 text-[11px] text-[#68766d]">
                COD স্ট্যাটাস:{" "}
                <span className="font-bold">
                  {settings.codEnabled ? "চালু" : "বন্ধ"}
                </span>
              </p>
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
