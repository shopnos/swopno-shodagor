import { NextResponse } from "next/server";
import { getAdminServices } from "@/lib/server/firebase-admin";
import {
  contentDefaults,
  readContentSettings,
} from "@/lib/server/content-settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { db } = getAdminServices();
    const content = await readContentSettings(db);
    return NextResponse.json(
      { content },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { content: contentDefaults },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
}
