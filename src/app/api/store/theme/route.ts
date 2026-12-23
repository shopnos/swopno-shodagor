import { NextResponse } from "next/server";
import { getAdminServices } from "@/lib/server/firebase-admin";
import { readThemeSettings, themeDefaults } from "@/lib/server/theme-settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { db } = getAdminServices();
    const theme = await readThemeSettings(db);
    return NextResponse.json(
      { theme },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { theme: themeDefaults },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
}
