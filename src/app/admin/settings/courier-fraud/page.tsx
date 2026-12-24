"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/auth-provider";
import { auth } from "@/lib/firebase/client";
import { Button } from "@/components/ui/button";

type CourierKey = "steadfast" | "pathao" | "redx";
type FraudProvider = "bdcourier" | "steadfast" | "custom";

type MaskedCourierConfig = {
  enabled: boolean;
  hasApiKey: boolean;
  hasSecretKey: boolean;
  baseUrl: string;
  storeId: string;
};

type MaskedFraudConfig = {
  enabled: boolean;
  provider: FraudProvider;
  apiUrl: string;
  hasApiKey: boolean;
  autoFlagHighRisk: boolean;
  minSuccessRatePercent: number;
};

type MaskedCourierFraudState = {
  steadfast: MaskedCourierConfig;
  pathao: MaskedCourierConfig;
  redx: MaskedCourierConfig;
  fraudChecker: MaskedFraudConfig;
};

type SecretDraft = {
  steadfast: { apiKey: string; secretKey: string };
  pathao: { apiKey: string; secretKey: string };
  redx: { apiKey: string; secretKey: string };
  fraudChecker: { apiKey: string };
};

const defaultState: MaskedCourierFraudState = {
  steadfast: {
    enabled: false,
    hasApiKey: false,
    hasSecretKey: false,
    baseUrl: "",
    storeId: "",
  },
  pathao: {
    enabled: false,
    hasApiKey: false,
    hasSecretKey: false,
    baseUrl: "",
    storeId: "",
  },
  redx: {
    enabled: false,
    hasApiKey: false,
    hasSecretKey: false,
    baseUrl: "",
    storeId: "",
  },
  fraudChecker: {
    enabled: false,
    provider: "bdcourier",
    apiUrl: "",
    hasApiKey: false,
    autoFlagHighRisk: false,
    minSuccessRatePercent: 50,
  },
};

const emptySecrets: SecretDraft = {
  steadfast: { apiKey: "", secretKey: "" },
  pathao: { apiKey: "", secretKey: "" },
  redx: { apiKey: "", secretKey: "" },
  fraudChecker: { apiKey: "" },
};

const COURIER_CARDS: {
  key: CourierKey;
  title: string;
  guide: string;
  baseUrlPlaceholder: string;
  storeIdLabel: string;
}[] = [
  {
    key: "steadfast",
    title: "Steadfast Courier",
    guide: "Steadfast মার্চেন্ট প্যানেল থেকে API Key ও Secret Key সংগ্রহ করে এখানে বসান। খালি রাখলে আগের সংরক্ষিত কী অক্ষুণ্ন থাকবে।",
    baseUrlPlaceholder: "https://portal.packzy.com/api/v1",
    storeIdLabel: "Store ID (ঐচ্ছিক)",
  },
  {
    key: "pathao",
    title: "Pathao Courier",
    guide: "Pathao Hermes মার্চেন্ট প্যানেলের API Client/Key, Secret এবং Store ID এখানে দিন।",
    baseUrlPlaceholder: "https://api-hermes.pathao.com",
    storeIdLabel: "Store ID",
  },
  {
    key: "redx",
    title: "RedX Courier",
    guide: "RedX মার্চেন্ট ড্যাশবোর্ড থেকে Access Token (API Key) ও অন্যান্য তথ্য এখানে যুক্ত করুন।",
    baseUrlPlaceholder: "https://openapi.redx.com.bd/v1.0.0-beta",
    storeIdLabel: "Store / Pickup Store ID (ঐচ্ছিক)",
  },
];

function SavedBadge() {
  return (
    <span className="ml-2 inline-flex items-center rounded-full bg-[#e3f5ec] px-2 py-0.5 text-[11px] font-bold text-[#065f46]">
      সংরক্ষিত আছে
    </span>
  );
}

export default function CourierFraudSettingsPage() {
  const { user, loading } = useAuth();
  const [settings, setSettings] = useState<MaskedCourierFraudState>(defaultState);
  const [secrets, setSecrets] = useState<SecretDraft>(emptySecrets);
  const [fetching, setFetching] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const getToken = useCallback(async () => {
    const current = auth?.currentUser;
    if (!current) throw new Error("লগইন সেশন পাওয়া যায়নি।");
    return current.getIdToken();
  }, []);

  useEffect(() => {
    if (loading) return;
    if (!user || user.role !== "super_admin") {
      queueMicrotask(() => setFetching(false));
      return;
    }

    let cancelled = false;
    async function load() {
      try {
        const token = await getToken();
        const res = await fetch("/api/admin/settings/courier-fraud", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setMessage({ type: "err", text: data?.error || "সেটিংস লোড করা যায়নি।" });
          return;
        }
        if (data?.settings) {
          setSettings(data.settings as MaskedCourierFraudState);
        }
      } catch {
        if (!cancelled) {
          setMessage({ type: "err", text: "সার্ভারের সাথে সংযোগ স্থাপন করা যায়নি।" });
        }
      } finally {
        if (!cancelled) setFetching(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [loading, user, getToken]);

  const handleSave = async (cardKey: CourierKey | "fraudChecker") => {
    setSavingKey(cardKey);
    setMessage(null);
    try {
      const token = await getToken();
      const payload = {
        steadfast: {
          enabled: settings.steadfast.enabled,
          baseUrl: settings.steadfast.baseUrl,
          storeId: settings.steadfast.storeId,
          apiKey: secrets.steadfast.apiKey,
          secretKey: secrets.steadfast.secretKey,
        },
        pathao: {
          enabled: settings.pathao.enabled,
          baseUrl: settings.pathao.baseUrl,
          storeId: settings.pathao.storeId,
          apiKey: secrets.pathao.apiKey,
          secretKey: secrets.pathao.secretKey,
        },
        redx: {
          enabled: settings.redx.enabled,
          baseUrl: settings.redx.baseUrl,
          storeId: settings.redx.storeId,
          apiKey: secrets.redx.apiKey,
          secretKey: secrets.redx.secretKey,
        },
        fraudChecker: {
          enabled: settings.fraudChecker.enabled,
          provider: settings.fraudChecker.provider,
          apiUrl: settings.fraudChecker.apiUrl,
          apiKey: secrets.fraudChecker.apiKey,
          autoFlagHighRisk: settings.fraudChecker.autoFlagHighRisk,
          minSuccessRatePercent: settings.fraudChecker.minSuccessRatePercent,
        },
      };

      const res = await fetch("/api/admin/settings/courier-fraud", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "err", text: data?.error || "সেটিংস সংরক্ষণ করা যায়নি।" });
        return;
      }
      if (data?.settings) {
        setSettings(data.settings as MaskedCourierFraudState);
      }
      setSecrets(emptySecrets);
      setMessage({ type: "ok", text: "সেটিংস সফলভাবে সংরক্ষণ করা হয়েছে।" });
    } catch {
      setMessage({ type: "err", text: "সংরক্ষণ করার সময় সমস্যা হয়েছে।" });
    } finally {
      setSavingKey(null);
    }
  };

  if (loading || fetching) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12 text-center text-sm text-[var(--muted)]">
        কুরিয়ার ও ফ্রড চেকার সেটিংস লোড হচ্ছে...
      </main>
    );
  }

  if (!user || user.role !== "super_admin") {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-xl border border-[#f2c6c2] bg-white p-6 text-center">
          <h1 className="text-lg font-bold text-[#b42318]">অনুমতি নেই</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            কুরিয়ার ও ফ্রড চেকার API সেটিংস শুধু Super Admin দেখতে ও পরিবর্তন করতে পারবেন।
          </p>
          <Link
            href="/admin/settings"
            className="mt-4 inline-block rounded-lg border border-[var(--line)] px-4 py-2 text-xs font-semibold text-[var(--green)]"
          >
            ← স্টোর সেটিংসে ফিরুন
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--green)]">
            কুরিয়ার ও ফ্রড চেকার
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            নিরাপদ প্লাগ-অ্যান্ড-প্লে সেটিংস। সব কুরিয়ার ও ফ্রড চেকার ডিফল্টভাবে বন্ধ (OFF) থাকে।
          </p>
        </div>
        <Link
          href="/admin/settings"
          className="rounded-lg border border-[var(--line)] bg-white px-4 py-2 text-xs font-semibold text-[var(--green)] hover:bg-[var(--cream)]"
        >
          ← সব সেটিংস
        </Link>
      </div>

      {message ? (
        <div
          className={`mb-5 rounded-xl border px-4 py-3 text-sm font-medium ${
            message.type === "ok"
              ? "border-[#a7f3d0] bg-[#ecfdf5] text-[#065f46]"
              : "border-[#fecaca] bg-[#fef2f2] text-[#991b1b]"
          }`}
        >
          {message.text}
        </div>
      ) : null}

      <div className="grid gap-5">
        {COURIER_CARDS.map((card) => {
          const cfg = settings[card.key];
          const sec = secrets[card.key];
          return (
            <section
              key={card.key}
              className="rounded-2xl border border-[var(--line)] bg-white p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[var(--ink)]">{card.title}</h2>
                  <p className="mt-1 text-xs leading-5 text-[var(--muted)]">{card.guide}</p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-[var(--ink)]">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[var(--green)]"
                    checked={cfg.enabled}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        [card.key]: { ...prev[card.key], enabled: e.target.checked },
                      }))
                    }
                  />
                  {cfg.enabled ? "চালু (ON)" : "বন্ধ (OFF)"}
                </label>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-[var(--ink)]">
                    API Key {cfg.hasApiKey ? <SavedBadge /> : null}
                  </label>
                  <input
                    type="password"
                    autoComplete="off"
                    placeholder={cfg.hasApiKey ? "নতুন কী দিতে এখানে লিখুন" : "API Key দিন"}
                    value={sec.apiKey}
                    onChange={(e) =>
                      setSecrets((prev) => ({
                        ...prev,
                        [card.key]: { ...prev[card.key], apiKey: e.target.value },
                      }))
                    }
                    className="mt-1.5 w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--ink)]">
                    Secret Key {cfg.hasSecretKey ? <SavedBadge /> : null}
                  </label>
                  <input
                    type="password"
                    autoComplete="off"
                    placeholder={
                      cfg.hasSecretKey ? "নতুন সিক্রেট দিতে এখানে লিখুন" : "Secret Key দিন"
                    }
                    value={sec.secretKey}
                    onChange={(e) =>
                      setSecrets((prev) => ({
                        ...prev,
                        [card.key]: { ...prev[card.key], secretKey: e.target.value },
                      }))
                    }
                    className="mt-1.5 w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--ink)]">
                    Base URL (https://)
                  </label>
                  <input
                    type="url"
                    placeholder={card.baseUrlPlaceholder}
                    value={cfg.baseUrl}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        [card.key]: { ...prev[card.key], baseUrl: e.target.value },
                      }))
                    }
                    className="mt-1.5 w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--ink)]">
                    {card.storeIdLabel}
                  </label>
                  <input
                    type="text"
                    placeholder="Store ID"
                    value={cfg.storeId}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        [card.key]: { ...prev[card.key], storeId: e.target.value },
                      }))
                    }
                    className="mt-1.5 w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="mt-5 flex justify-end">
                <Button
                  type="button"
                  variant="primary"
                  disabled={savingKey !== null}
                  onClick={() => void handleSave(card.key)}
                >
                  {savingKey === card.key ? "সংরক্ষণ হচ্ছে..." : `${card.title} সংরক্ষণ করুন`}
                </Button>
              </div>
            </section>
          );
        })}

        <section className="rounded-2xl border border-[var(--line)] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[var(--ink)]">
                ফ্রড / ডুপ্লিকেট অর্ডার চেকার
              </h2>
              <p className="mt-1 text-xs leading-5 text-[var(--muted)]">
                কাস্টমারের আগের ডেলিভারি রেকর্ড যাচাই করে ঝুঁকিপূর্ণ অর্ডার আলাদা করতে সাহায্য করে। API Key খালি রাখলে আগের মান অক্ষুণ্ন থাকবে।
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-[var(--ink)]">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[var(--green)]"
                checked={settings.fraudChecker.enabled}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    fraudChecker: { ...prev.fraudChecker, enabled: e.target.checked },
                  }))
                }
              />
              {settings.fraudChecker.enabled ? "চালু (ON)" : "বন্ধ (OFF)"}
            </label>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-[var(--ink)]">
                প্রোভাইডার
              </label>
              <select
                value={settings.fraudChecker.provider}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    fraudChecker: {
                      ...prev.fraudChecker,
                      provider: e.target.value as FraudProvider,
                    },
                  }))
                }
                className="mt-1.5 w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm"
              >
                <option value="bdcourier">BD Courier</option>
                <option value="steadfast">Steadfast</option>
                <option value="custom">Custom API</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--ink)]">
                ন্যূনতম সফলতার হার (%) — ০ থেকে ১০০
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={settings.fraudChecker.minSuccessRatePercent}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    fraudChecker: {
                      ...prev.fraudChecker,
                      minSuccessRatePercent: Number(e.target.value),
                    },
                  }))
                }
                className="mt-1.5 w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--ink)]">
                API URL (https://)
              </label>
              <input
                type="url"
                placeholder="https://bdcourier.com/api/courier-check"
                value={settings.fraudChecker.apiUrl}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    fraudChecker: { ...prev.fraudChecker, apiUrl: e.target.value },
                  }))
                }
                className="mt-1.5 w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--ink)]">
                API Key {settings.fraudChecker.hasApiKey ? <SavedBadge /> : null}
              </label>
              <input
                type="password"
                autoComplete="off"
                placeholder={
                  settings.fraudChecker.hasApiKey
                    ? "নতুন কী দিতে এখানে লিখুন"
                    : "API Key দিন"
                }
                value={secrets.fraudChecker.apiKey}
                onChange={(e) =>
                  setSecrets((prev) => ({
                    ...prev,
                    fraudChecker: { apiKey: e.target.value },
                  }))
                }
                className="mt-1.5 w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="mt-4">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[var(--ink)]">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[var(--green)]"
                checked={settings.fraudChecker.autoFlagHighRisk}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    fraudChecker: {
                      ...prev.fraudChecker,
                      autoFlagHighRisk: e.target.checked,
                    },
                  }))
                }
              />
              ন্যূনতম সফলতার হারের নিচে থাকা অর্ডার স্বয়ংক্রিয়ভাবে হাই-রিস্ক হিসেবে চিহ্নিত করুন
            </label>
          </div>

          <div className="mt-5 flex justify-end">
            <Button
              type="button"
              variant="primary"
              disabled={savingKey !== null}
              onClick={() => void handleSave("fraudChecker")}
            >
              {savingKey === "fraudChecker"
                ? "সংরক্ষণ হচ্ছে..."
                : "ফ্রড চেকার সেটিংস সংরক্ষণ করুন"}
            </Button>
          </div>
        </section>
      </div>
    </main>
  );
}
