import { NextResponse } from "next/server";
import { getAdminServices, verifyAdminRequest } from "@/lib/server/firebase-admin";
import {
  readMediaSettings,
  validateMediaSettings,
  writeMediaSettings,
} from "@/lib/server/media-settings";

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
  if (status === 500) console.error("Media settings error:", error);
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
    const media = await readMediaSettings(db);
    return NextResponse.json(
      { settings: media, media },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return errorResponse(error, "মিডিয়া সেটিংস লোড করা যায়নি।");
  }
}

export async function PUT(request: Request) {
  try {
    const user = await verifyAdminRequest(request);
    if (user.role !== "super_admin" && user.role !== "manager") {
      throw new Error("FORBIDDEN");
    }
    const body = await request.json();
    const result = validateMediaSettings(body);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: 422, headers: { "Cache-Control": "no-store" } }
      );
    }

    const { db } = getAdminServices();
    await writeMediaSettings(db, result.data, user.uid);
    return NextResponse.json(
      { success: true, settings: result.data, media: result.data },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return errorResponse(error, "মিডিয়া সেটিংস সংরক্ষণ করা যায়নি।");
  }
}
