import { NextResponse } from "next/server";
import { getAdminServices, verifyAdminRequest } from "@/lib/server/firebase-admin";
import {
  readNotificationSettings,
  saveNotificationSettings,
  sendTelegramMessage,
  toPublicNotificationSettings,
} from "@/lib/server/notification-settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export async function GET(request: Request) {
  try {
    const user = await verifyAdminRequest(request);
    if (user.role !== "super_admin") {
      return NextResponse.json(
        { error: "শুধু Super Admin দেখতে পারবেন।" },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const { db } = getAdminServices();
    const stored = await readNotificationSettings(db);
    return NextResponse.json(
      { settings: toPublicNotificationSettings(stored) },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json(
      {
        error:
          message === "UNAUTHENTICATED"
            ? "সাইন ইন করুন।"
            : "নোটিফিকেশন সেটিংস লোড করা যায়নি।",
      },
      { status: message === "UNAUTHENTICATED" ? 401 : 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const user = await verifyAdminRequest(request);
    if (user.role !== "super_admin") {
      return NextResponse.json(
        { error: "শুধু Super Admin পরিবর্তন করতে পারবেন।" },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "সঠিক তথ্য পাঠান।" },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const { db } = getAdminServices();
    const existing = await readNotificationSettings(db);

    const clearBotToken = Boolean(body.clearBotToken);
    const incomingToken = typeof body.botToken === "string" ? body.botToken.trim() : "";
    const botToken = clearBotToken
      ? ""
      : incomingToken
        ? incomingToken.slice(0, 200)
        : existing.botToken;

    const chatId =
      typeof body.chatId === "string" ? body.chatId.trim().slice(0, 80) : existing.chatId;

    const saved = await saveNotificationSettings(db, {
      enabled: Boolean(body.enabled),
      botToken,
      chatId,
      notifyNewOrder:
        typeof body.notifyNewOrder === "boolean"
          ? body.notifyNewOrder
          : existing.notifyNewOrder,
      notifyIncompleteOrder:
        typeof body.notifyIncompleteOrder === "boolean"
          ? body.notifyIncompleteOrder
          : existing.notifyIncompleteOrder,
      notifyNewReview:
        typeof body.notifyNewReview === "boolean"
          ? body.notifyNewReview
          : existing.notifyNewReview,
      notifyServerError:
        typeof body.notifyServerError === "boolean"
          ? body.notifyServerError
          : existing.notifyServerError,
    });

    return NextResponse.json(
      {
        ok: true,
        settings: toPublicNotificationSettings(saved),
        message: "নোটিফিকেশন সেটিংস সংরক্ষণ হয়েছে।",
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
            : "নোটিফিকেশন সেটিংস সেভ করা যায়নি।",
      },
      { status: message === "UNAUTHENTICATED" ? 401 : 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await verifyAdminRequest(request);
    if (user.role !== "super_admin") {
      return NextResponse.json(
        { error: "শুধু Super Admin টেস্ট করতে পারবেন।" },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const { db } = getAdminServices();
    const stored = await readNotificationSettings(db);
    if (!stored.botToken || !stored.chatId) {
      return NextResponse.json(
        { error: "আগে Bot Token ও Chat ID দিয়ে Save করুন।" },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const result = await sendTelegramMessage(
      stored.botToken,
      stored.chatId,
      "Siyabah Yasmin স্টোর: আপনার Telegram নোটিফিকেশন সিস্টেম সফলভাবে কাজ করছে!"
    );

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error || "টেস্ট মেসেজ পাঠানো যায়নি।" },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      { ok: true, message: "টেস্ট মেসেজ পাঠানো হয়েছে! আপনার Telegram চেক করুন।" },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json(
      {
        error:
          message === "UNAUTHENTICATED"
            ? "সাইন ইন করুন।"
            : "টেস্ট মেসেজ পাঠানো যায়নি।",
      },
      { status: message === "UNAUTHENTICATED" ? 401 : 500, headers: NO_STORE_HEADERS }
    );
  }
}
