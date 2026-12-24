import { NextResponse } from "next/server";
import { getAdminServices, verifyAdminRequest } from "@/lib/server/firebase-admin";
import { readCourierFraudSettings } from "@/lib/server/courier-fraud-settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export type StoreHistory = {
  isNewCustomer: boolean;
  totalOrders: number;
  delivered: number;
  returnedOrCancelled: number;
  successRatePercent: number;
};

export type ExternalFraudReport =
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

function normalizeBdPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("880") && digits.length === 13) return "0" + digits.slice(3);
  if (digits.startsWith("88") && digits.length === 13) return digits.slice(2);
  if (digits.length === 10 && digits.startsWith("1")) return "0" + digits;
  return digits;
}

function buildPhoneCandidates(raw: string, normalized: string): string[] {
  const set = new Set<string>();
  const trimmed = raw.trim();
  if (trimmed) set.add(trimmed);
  if (normalized) {
    set.add(normalized);
    if (normalized.startsWith("01") && normalized.length === 11) {
      set.add("88" + normalized);
      set.add("+88" + normalized);
    }
  }
  return Array.from(set).slice(0, 10);
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function parseExternalReportPayload(
  payload: unknown
): { totalParcel: number; successParcel: number; cancelParcel: number; score: number | null } | null {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return null;
  const root = payload as Record<string, unknown>;
  const dataObj =
    root.data && typeof root.data === "object" && !Array.isArray(root.data)
      ? (root.data as Record<string, unknown>)
      : null;
  const summaryObj =
    dataObj &&
    dataObj.summary &&
    typeof dataObj.summary === "object" &&
    !Array.isArray(dataObj.summary)
      ? (dataObj.summary as Record<string, unknown>)
      : root.courierData &&
          typeof root.courierData === "object" &&
          !Array.isArray(root.courierData) &&
          (root.courierData as Record<string, unknown>).summary &&
          typeof (root.courierData as Record<string, unknown>).summary === "object"
        ? ((root.courierData as Record<string, unknown>).summary as Record<string, unknown>)
        : dataObj ?? root;

  const totalParcel = toFiniteNumber(summaryObj.total_parcel ?? summaryObj.totalParcel);
  const successParcel = toFiniteNumber(summaryObj.success_parcel ?? summaryObj.successParcel);
  const cancelParcel = toFiniteNumber(summaryObj.cancel_parcel ?? summaryObj.cancelParcel);
  const score = toFiniteNumber(summaryObj.score ?? root.score);

  if (totalParcel === null && successParcel === null && cancelParcel === null) return null;

  const safeTotal = Math.max(0, Math.round(totalParcel ?? (successParcel ?? 0) + (cancelParcel ?? 0)));
  const safeSuccess = Math.max(0, Math.round(successParcel ?? 0));
  const safeCancel = Math.max(0, Math.round(cancelParcel ?? Math.max(0, safeTotal - safeSuccess)));

  return {
    totalParcel: safeTotal,
    successParcel: safeSuccess,
    cancelParcel: safeCancel,
    score: score !== null ? Math.round(score) : null,
  };
}

function buildExternalUrl(baseUrl: string, provider: string, phone: string): string | null {
  const trimmed = baseUrl.trim();
  const target = trimmed || (provider === "bdcourier" ? "https://bdcourier.com/api/courier-check" : "");
  if (!target) return null;
  try {
    if (target.includes("{phone}")) {
      const replaced = target.replace("{phone}", encodeURIComponent(phone));
      const parsed = new URL(replaced);
      return parsed.protocol === "https:" ? parsed.toString() : null;
    }
    const parsed = new URL(target);
    if (parsed.protocol !== "https:") return null;
    parsed.searchParams.set("phone", phone);
    return parsed.toString();
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  try {
    const user = await verifyAdminRequest(request);
    if (user.role !== "super_admin" && user.role !== "manager") {
      return NextResponse.json(
        { error: "অনুমতি নেই।" },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const url = new URL(request.url);
    const rawPhone = (url.searchParams.get("phone") ?? "").trim();
    const excludeOrderId = (url.searchParams.get("excludeOrderId") ?? "").trim();
    const normalizedPhone = normalizeBdPhone(rawPhone);

    if (!normalizedPhone || normalizedPhone.length < 7) {
      return NextResponse.json(
        { error: "সঠিক মোবাইল নম্বর দিন।" },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const { db } = getAdminServices();

    // Tier 1: Free internal store history (always enabled, no external API needed)
    const candidates = buildPhoneCandidates(rawPhone, normalizedPhone);
    const snap = await db.collection("orders").where("customer.phone", "in", candidates).get();

    let totalOrders = 0;
    let delivered = 0;
    let returnedOrCancelled = 0;

    for (const doc of snap.docs) {
      if (excludeOrderId && doc.id === excludeOrderId) continue;
      const data = doc.data();
      const status = typeof data.status === "string" ? data.status.toLowerCase() : "pending";
      totalOrders += 1;
      if (status === "delivered") {
        delivered += 1;
      } else if (status === "cancelled" || status === "returned") {
        returnedOrCancelled += 1;
      }
    }

    const completed = delivered + returnedOrCancelled;
    const storeSuccessRate = completed > 0 ? Math.round((delivered / completed) * 100) : 0;

    const storeHistory: StoreHistory = {
      isNewCustomer: totalOrders === 0,
      totalOrders,
      delivered,
      returnedOrCancelled,
      successRatePercent: storeSuccessRate,
    };

    // Tier 2: Optional third-party courier fraud API (only if enabled and apiKey exists)
    const settings = await readCourierFraudSettings(db);
    const fraudConfig = settings.fraudChecker;

    let externalReport: ExternalFraudReport = { enabled: false };

    if (fraudConfig.enabled && fraudConfig.apiKey) {
      const requestUrl = buildExternalUrl(fraudConfig.apiUrl, fraudConfig.provider, normalizedPhone);
      if (!requestUrl) {
        externalReport = {
          enabled: true,
          checked: false,
          error: "ফ্রড চেকার API URL সঠিক নয়।",
        };
      } else {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);
        try {
          const response = await fetch(requestUrl, {
            method: "GET",
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${fraudConfig.apiKey}`,
            },
            signal: controller.signal,
            cache: "no-store",
          });

          if (!response.ok) {
            externalReport = {
              enabled: true,
              checked: false,
              error: `কুরিয়ার API ত্রুটি (HTTP ${response.status})।`,
            };
          } else {
            const payload: unknown = await response.json();
            const parsed = parseExternalReportPayload(payload);
            if (!parsed) {
              externalReport = {
                enabled: true,
                checked: false,
                error: "কুরিয়ার রিপোর্টের ফরম্যাট পার্স করা যায়নি।",
              };
            } else {
              const rate =
                parsed.totalParcel > 0
                  ? Math.round((parsed.successParcel / parsed.totalParcel) * 100)
                  : parsed.score !== null
                    ? Math.max(0, Math.min(100, parsed.score))
                    : 0;
              const minSafe = fraudConfig.minSuccessRatePercent || 50;
              const riskLevel: "safe" | "medium" | "risky" =
                rate >= 80 ? "safe" : rate >= minSafe ? "medium" : "risky";

              externalReport = {
                enabled: true,
                checked: true,
                provider: fraudConfig.provider,
                totalParcel: parsed.totalParcel,
                successParcel: parsed.successParcel,
                cancelParcel: parsed.cancelParcel,
                successRatePercent: rate,
                score: parsed.score,
                riskLevel,
              };
            }
          }
        } catch (err) {
          const isAbort = err instanceof Error && err.name === "AbortError";
          externalReport = {
            enabled: true,
            checked: false,
            error: isAbort
              ? "কুরিয়ার API টাইমআউট হয়েছে (৫ সেকেন্ড)।"
              : "কুরিয়ার রিপোর্ট যাচাই করা যায়নি।",
          };
        } finally {
          clearTimeout(timeoutId);
        }
      }
    }

    return NextResponse.json(
      { phone: normalizedPhone, storeHistory, externalReport },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json(
      { error: message === "UNAUTHENTICATED" ? "সাইন ইন করুন।" : "ফ্রড চেক করা যায়নি।" },
      { status: message === "UNAUTHENTICATED" ? 401 : 500, headers: NO_STORE_HEADERS }
    );
  }
}
