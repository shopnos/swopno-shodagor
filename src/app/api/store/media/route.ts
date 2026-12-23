import { NextResponse } from "next/server";
import { getAdminServices } from "@/lib/server/firebase-admin";
import {
  mediaDefaults,
  readMediaSettings,
  toPublicMediaSettings,
} from "@/lib/server/media-settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { db } = getAdminServices();
    const media = await readMediaSettings(db);
    return NextResponse.json(
      { media: toPublicMediaSettings(media) },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { media: toPublicMediaSettings(mediaDefaults) },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
}
