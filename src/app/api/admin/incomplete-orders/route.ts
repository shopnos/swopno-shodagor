import { NextResponse } from "next/server";
import { getAdminServices, verifyAdminRequest } from "@/lib/server/firebase-admin";
import {
  computeIncompleteSummary,
  IncompleteOrderItem,
  IncompleteOrderRecord,
  normalizeIncompleteStatus,
} from "@/lib/server/incomplete-order";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

function toIsoString(value: unknown): string {
  if (typeof value === "string") return value;
  if (
    value &&
    typeof value === "object" &&
    "toDate" in value &&
    typeof (value as { toDate: () => Date }).toDate === "function"
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date(0).toISOString();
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
      .collection("incomplete_orders")
      .orderBy("updatedAt", "desc")
      .limit(300)
      .get();

    const orders: IncompleteOrderRecord[] = snapshot.docs.map((doc) => {
      const data = doc.data() as Record<string, unknown>;
      const rawItems = Array.isArray(data.items) ? data.items : [];
      const items: IncompleteOrderItem[] = rawItems.map((entry) => {
        const row = entry && typeof entry === "object" ? (entry as Record<string, unknown>) : {};
        return {
          name: String(row.name || "পণ্য"),
          quantity: Math.max(1, Number(row.quantity) || 1),
          price: Math.max(0, Number(row.price) || 0),
        };
      });

      return {
        id: doc.id,
        phone: String(data.phone || doc.id),
        customerName: String(data.customerName || ""),
        address: String(data.address || ""),
        district: String(data.district || ""),
        items,
        subtotal: Math.max(0, Number(data.subtotal) || 0),
        source: String(data.source || "checkout"),
        status: normalizeIncompleteStatus(data.status),
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });

    const summary = computeIncompleteSummary(orders);
    return NextResponse.json({ orders, summary }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json(
      {
        error:
          message === "UNAUTHENTICATED"
            ? "সাইন ইন করুন।"
            : "অসম্পূর্ণ অর্ডার তালিকা লোড করা যায়নি।",
      },
      { status: message === "UNAUTHENTICATED" ? 401 : 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await verifyAdminRequest(request);
    if (user.role !== "super_admin" && user.role !== "manager") {
      return NextResponse.json(
        { error: "অনুমতি নেই।" },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const body = (await request.json().catch(() => null)) as
      | { id?: unknown; status?: unknown }
      | null;
    const id = typeof body?.id === "string" ? body.id.trim() : "";
    const status = body?.status;

    if (!id || (status !== "incomplete" && status !== "recovered" && status !== "ignored")) {
      return NextResponse.json(
        { error: "সঠিক অর্ডার ID ও স্ট্যাটাস দিন।" },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const { db } = getAdminServices();
    await db.collection("incomplete_orders").doc(id).update({
      status,
      updatedAt: new Date().toISOString(),
    });

    return NextResponse.json({ ok: true, id, status }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json(
      {
        error:
          message === "UNAUTHENTICATED"
            ? "সাইন ইন করুন।"
            : "স্ট্যাটাস আপডেট করা যায়নি।",
      },
      { status: message === "UNAUTHENTICATED" ? 401 : 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await verifyAdminRequest(request);
    if (user.role !== "super_admin" && user.role !== "manager") {
      return NextResponse.json(
        { error: "অনুমতি নেই।" },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const url = new URL(request.url);
    const id = (url.searchParams.get("id") || "").trim();
    if (!id) {
      return NextResponse.json(
        { error: "অর্ডার ID প্রয়োজন।" },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const { db } = getAdminServices();
    await db.collection("incomplete_orders").doc(id).delete();

    return NextResponse.json({ ok: true, id }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json(
      {
        error:
          message === "UNAUTHENTICATED"
            ? "সাইন ইন করুন।"
            : "অসম্পূর্ণ অর্ডার মুছে ফেলা যায়নি।",
      },
      { status: message === "UNAUTHENTICATED" ? 401 : 500, headers: NO_STORE_HEADERS }
    );
  }
}
