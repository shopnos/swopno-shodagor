import { NextResponse } from "next/server";
import { getAdminServices, verifyAdminRequest } from "@/lib/server/firebase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export type CustomerSummaryRow = {
  phone: string;
  name: string;
  address: string;
  totalOrders: number;
  deliveredOrders: number;
  returnedOrCancelledOrders: number;
  pendingOrders: number;
  totalSpent: number;
  successRatePercent: number;
  lastOrderAt: string | null;
  lastOrderNumber: string;
};

type CustomerAccumulator = CustomerSummaryRow & {
  lastOrderMs: number;
};

function normalizeBdPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("880") && digits.length === 13) return "0" + digits.slice(3);
  if (digits.startsWith("88") && digits.length === 13) return digits.slice(2);
  if (digits.length === 10 && digits.startsWith("1")) return "0" + digits;
  return digits;
}

function toFiniteNumber(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

function parseCreatedAt(value: unknown): { iso: string | null; ms: number } {
  if (value && typeof value === "object") {
    const maybeTs = value as { toDate?: () => Date; seconds?: number };
    if (typeof maybeTs.toDate === "function") {
      const date = maybeTs.toDate();
      if (date instanceof Date && !Number.isNaN(date.getTime())) {
        return { iso: date.toISOString(), ms: date.getTime() };
      }
    }
    if (typeof maybeTs.seconds === "number" && Number.isFinite(maybeTs.seconds)) {
      const ms = maybeTs.seconds * 1000;
      return { iso: new Date(ms).toISOString(), ms };
    }
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Date.parse(value);
    if (!Number.isNaN(parsed)) {
      return { iso: new Date(parsed).toISOString(), ms: parsed };
    }
  }
  return { iso: null, ms: 0 };
}

function extractOrderTotal(data: Record<string, unknown>): number {
  if (data.total !== undefined && data.total !== null) {
    return toFiniteNumber(data.total);
  }
  if (data.totals && typeof data.totals === "object" && !Array.isArray(data.totals)) {
    const totals = data.totals as Record<string, unknown>;
    return toFiniteNumber(totals.total ?? totals.grandTotal ?? totals.payable);
  }
  return 0;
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

    const { db } = getAdminServices();
    const snapshot = await db
      .collection("orders")
      .orderBy("createdAt", "desc")
      .limit(500)
      .get();

    const byPhone = new Map<string, CustomerAccumulator>();

    for (const doc of snapshot.docs) {
      const data = doc.data() as Record<string, unknown>;
      const customerObj =
        data.customer && typeof data.customer === "object" && !Array.isArray(data.customer)
          ? (data.customer as Record<string, unknown>)
          : {};

      const rawPhone = typeof customerObj.phone === "string" ? customerObj.phone.trim() : "";
      const phone = normalizeBdPhone(rawPhone);
      if (!phone) continue;

      const rawName = typeof customerObj.name === "string" ? customerObj.name.trim() : "";
      const rawAddress = typeof customerObj.address === "string" ? customerObj.address.trim() : "";
      const status = typeof data.status === "string" ? data.status.toLowerCase() : "pending";
      const orderNumber =
        typeof data.orderNumber === "string" && data.orderNumber.trim() !== ""
          ? data.orderNumber.trim()
          : doc.id;
      const orderTotal = Math.max(0, extractOrderTotal(data));
      const { iso: createdAtIso, ms: createdAtMs } = parseCreatedAt(data.createdAt);

      let entry = byPhone.get(phone);
      if (!entry) {
        entry = {
          phone,
          name: rawName,
          address: rawAddress,
          totalOrders: 0,
          deliveredOrders: 0,
          returnedOrCancelledOrders: 0,
          pendingOrders: 0,
          totalSpent: 0,
          successRatePercent: 0,
          lastOrderAt: createdAtIso,
          lastOrderNumber: orderNumber,
          lastOrderMs: createdAtMs,
        };
        byPhone.set(phone, entry);
      }

      entry.totalOrders += 1;
      entry.totalSpent += orderTotal;

      if (status === "delivered") {
        entry.deliveredOrders += 1;
      } else if (status === "cancelled" || status === "returned") {
        entry.returnedOrCancelledOrders += 1;
      } else {
        entry.pendingOrders += 1;
      }

      if (createdAtMs >= entry.lastOrderMs) {
        entry.lastOrderMs = createdAtMs;
        entry.lastOrderAt = createdAtIso;
        entry.lastOrderNumber = orderNumber;
        if (rawName) entry.name = rawName;
        if (rawAddress) entry.address = rawAddress;
      } else {
        if (!entry.name && rawName) entry.name = rawName;
        if (!entry.address && rawAddress) entry.address = rawAddress;
      }
    }

    const customers: CustomerSummaryRow[] = Array.from(byPhone.values())
      .map((entry) => {
        const completed = entry.deliveredOrders + entry.returnedOrCancelledOrders;
        const successRatePercent =
          completed > 0 ? Math.round((entry.deliveredOrders / completed) * 100) : 0;
        return {
          phone: entry.phone,
          name: entry.name || "নাম পাওয়া যায়নি",
          address: entry.address,
          totalOrders: entry.totalOrders,
          deliveredOrders: entry.deliveredOrders,
          returnedOrCancelledOrders: entry.returnedOrCancelledOrders,
          pendingOrders: entry.pendingOrders,
          totalSpent: Math.round(entry.totalSpent),
          successRatePercent,
          lastOrderAt: entry.lastOrderAt,
          lastOrderNumber: entry.lastOrderNumber,
        };
      })
      .sort((a, b) => {
        const aMs = a.lastOrderAt ? Date.parse(a.lastOrderAt) : 0;
        const bMs = b.lastOrderAt ? Date.parse(b.lastOrderAt) : 0;
        return bMs - aMs;
      });

    const totalCustomers = customers.length;
    const repeatCustomers = customers.filter((c) => c.totalOrders >= 2).length;
    const totalRevenue = customers.reduce((sum, c) => sum + c.totalSpent, 0);

    return NextResponse.json(
      {
        customers,
        summary: {
          totalCustomers,
          repeatCustomers,
          totalRevenue,
        },
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json(
      {
        error:
          message === "UNAUTHENTICATED"
            ? "সাইন ইন করুন।"
            : "কাস্টমার তালিকা লোড করা যায়নি।",
      },
      { status: message === "UNAUTHENTICATED" ? 401 : 500, headers: NO_STORE_HEADERS }
    );
  }
}
