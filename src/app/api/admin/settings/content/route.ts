import { NextResponse } from "next/server";
import { getAdminServices, verifyAdminRequest } from "@/lib/server/firebase-admin";
import {
  readContentSettings,
  validateContentSettings,
  writeContentSettings,
} from "@/lib/server/content-settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function errorResponse(error: unknown, fallback: string) {
  const msg = error instanceof Error ? error.message : "";
  const status =
    msg === "UNAUTHENTICATED"
      ? 401
      : msg === "EMAIL_NOT_VERIFIED" || msg === "FORBIDDEN"
        ? 403
        : 500;
  if (status === 500) console.error("Content settings error:", error);
  return NextResponse.json(
    {
      error:
        status === 403
          ? "অনুমতি নেই।"
          : status === 401
            ? "লগইন করুন।"
            : fallback,
    },
    { status, headers: { "Cache-Control": "no-store" } }
  );
}

export async function GET(request: Request) {
  try {
    const user = await verifyAdminRequest(request);
    if (user.role !== "super_admin" && user.role !== "manager") {
      throw new Error("FORBIDDEN");
    }
    const { db } = getAdminServices();
    const content = await readContentSettings(db);
    return NextResponse.json(
      { settings: content, content },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return errorResponse(error, "কনটেন্ট সেটিংস লোড করা যায়নি।");
  }
}

export async function PUT(request: Request) {
  try {
    const user = await verifyAdminRequest(request);
    if (user.role !== "super_admin" && user.role !== "manager") {
      throw new Error("FORBIDDEN");
    }
    const body = await request.json();
    const result = validateContentSettings(body);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: 422, headers: { "Cache-Control": "no-store" } }
      );
    }

    const { db } = getAdminServices();
    await writeContentSettings(db, result.data, user.uid);
    return NextResponse.json(
      { success: true, settings: result.data, content: result.data },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return errorResponse(error, "কনটেন্ট সেটিংস সংরক্ষণ করা যায়নি।");
  }
}
