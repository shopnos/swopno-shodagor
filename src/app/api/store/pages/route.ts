import { NextResponse } from "next/server";
import { getAdminServices } from "@/lib/server/firebase-admin";
import {
  pageBuilderDefaults,
  readPageBuilderSettings,
} from "@/lib/server/page-builder-settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { db } = getAdminServices();
    const settings = await readPageBuilderSettings(db);
    return NextResponse.json(
      {
        customPages: settings.customPages.filter((page) => page.published),
        landingPages: settings.landingPages.filter((page) => page.published),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Public store pages error:", error);
    return NextResponse.json(pageBuilderDefaults, {
      headers: { "Cache-Control": "no-store" },
    });
  }
}
