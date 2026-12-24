"use client";

import { useEffect, useState } from "react";

type StoreHistory = {
  isNewCustomer: boolean;
  totalOrders: number;
  delivered: number;
  returnedOrCancelled: number;
  successRatePercent: number;
};

type ExternalFraudReport =
  | { enabled: false }
  | { enabled: true; checked: false; error: string }
  | {
      enabled: true;
      checked: true;
      provider: string;
      totalParcel: number;
      successParcel: number;
      cancelParcel: number;
      successRatePercent: number;
      score: number | null;
      riskLevel: "safe" | "medium" | "risky";
    };

type FraudCheckResponse = {
  phone: string;
  storeHistory: StoreHistory;
  externalReport: ExternalFraudReport;
};

const fraudCache = new Map<string, FraudCheckResponse>();
const inFlightRequests = new Map<string, Promise<FraudCheckResponse>>();

async function fetchFraudCheck(
  phone: string,
  excludeOrderId?: string
): Promise<FraudCheckResponse> {
  const { auth } = await import("@/lib/firebase/client");
  if (!auth?.currentUser) throw new Error("সাইন ইন করুন।");
  const token = await auth.currentUser.getIdToken();
  const params = new URLSearchParams({ phone });
  if (excludeOrderId) params.set("excludeOrderId", excludeOrderId);

  const response = await fetch(`/api/admin/orders/fraud-check?${params.toString()}`, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  const payload = (await response.json()) as FraudCheckResponse & { error?: string };
  if (!response.ok) {
    throw new Error(payload.error ?? "ফ্রড চেক করা যায়নি।");
  }
  return payload;
}

function loadFraudCheckCached(
  cacheKey: string,
  phone: string,
  excludeOrderId?: string
): Promise<FraudCheckResponse> {
  const cached = fraudCache.get(cacheKey);
  if (cached) return Promise.resolve(cached);

  const existing = inFlightRequests.get(cacheKey);
  if (existing) return existing;

  const promise = fetchFraudCheck(phone, excludeOrderId)
    .then((data) => {
      fraudCache.set(cacheKey, data);
      return data;
    })
    .finally(() => {
      inFlightRequests.delete(cacheKey);
    });

  inFlightRequests.set(cacheKey, promise);
  return promise;
}

const riskBadgeConfig: Record<
  "safe" | "medium" | "risky",
  { label: string; className: string }
> = {
  safe: {
    label: "নিরাপদ",
    className: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  medium: {
    label: "মাঝারি",
    className: "border-amber-200 bg-amber-50 text-amber-800",
  },
  risky: {
    label: "ঝুঁকিপূর্ণ",
    className: "border-red-200 bg-red-50 text-red-700",
  },
};

export function OrderFraudBadge({
  phone,
  excludeOrderId,
}: {
  phone?: string | null;
  excludeOrderId?: string;
}) {
  const normalizedInput = (phone ?? "").trim();
  const cacheKey = `${normalizedInput}::${excludeOrderId ?? ""}`;
  const [state, setState] = useState<{
    key: string;
    data: FraudCheckResponse | null;
    error: string;
  }>({ key: "", data: null, error: "" });

  useEffect(() => {
    if (!normalizedInput || normalizedInput.replace(/\D/g, "").length < 7) return;
    let cancelled = false;

    loadFraudCheckCached(cacheKey, normalizedInput, excludeOrderId)
      .then((data) => {
        if (!cancelled) {
          setState({ key: cacheKey, data, error: "" });
        }
      })
      .catch((cause) => {
        if (!cancelled) {
          setState({
            key: cacheKey,
            data: null,
            error: cause instanceof Error ? cause.message : "হিস্ট্রি লোড করা যায়নি।",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [cacheKey, normalizedInput, excludeOrderId]);

  if (!normalizedInput || normalizedInput.replace(/\D/g, "").length < 7) {
    return null;
  }

  const cachedData = fraudCache.get(cacheKey);
  const currentData = cachedData ?? (state.key === cacheKey ? state.data : null);
  const currentError = state.key === cacheKey ? state.error : "";

  if (!currentData && !currentError) {
    return (
      <p className="mt-1 text-xs text-[#617169]">কাস্টমার হিস্ট্রি যাচাই হচ্ছে...</p>
    );
  }

  if (currentError && !currentData) {
    return (
      <p className="mt-1 text-xs text-amber-700">{currentError}</p>
    );
  }

  if (!currentData) return null;

  const { storeHistory, externalReport } = currentData;

  return (
    <div className="mt-1.5 space-y-1">
      {storeHistory.isNewCustomer ? (
        <span className="inline-flex items-center rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-800">
          নতুন কাস্টমার
        </span>
      ) : (
        <p className="inline-flex flex-wrap items-center rounded-md border border-[#d8e0db] bg-[#f7f9f8] px-2 py-0.5 text-xs text-[#172c27]">
          আমাদের স্টোর: মোট {storeHistory.totalOrders.toLocaleString("bn-BD")} | ডেলিভারি{" "}
          {storeHistory.delivered.toLocaleString("bn-BD")} | রিটার্ন{" "}
          {storeHistory.returnedOrCancelled.toLocaleString("bn-BD")} (
          {storeHistory.successRatePercent.toLocaleString("bn-BD")}%)
        </p>
      )}

      {externalReport.enabled && externalReport.checked ? (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="inline-flex items-center rounded-md border border-[#d8e0db] bg-white px-2 py-0.5 text-[#172c27]">
            কুরিয়ার রিপোর্ট: মোট {externalReport.totalParcel.toLocaleString("bn-BD")} | ডেলিভারি{" "}
            {externalReport.successParcel.toLocaleString("bn-BD")} | রিটার্ন{" "}
            {externalReport.cancelParcel.toLocaleString("bn-BD")} (
            {externalReport.successRatePercent.toLocaleString("bn-BD")}%)
          </span>
          <span
            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${riskBadgeConfig[externalReport.riskLevel].className}`}
          >
            {riskBadgeConfig[externalReport.riskLevel].label}
          </span>
        </div>
      ) : externalReport.enabled && !externalReport.checked ? (
        <p className="text-xs text-amber-700">{externalReport.error}</p>
      ) : null}
    </div>
  );
}
