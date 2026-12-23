import { NextResponse } from "next/server";
import { getAdminServices } from "@/lib/server/firebase-admin";
import {
  marketingDefaults,
  readMarketingSettings,
  toPublicMarketingSettings,
} from "@/lib/server/marketing-settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { db } = getAdminServices();
    const marketing = await readMarketingSettings(db);
    return NextResponse.json(
      { marketing: toPublicMarketingSettings(marketing) },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { marketing: toPublicMarketingSettings(marketingDefaults) },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
}
