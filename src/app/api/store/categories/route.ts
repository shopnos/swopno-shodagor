import { NextResponse } from "next/server";
import { getAdminServices } from "@/lib/server/firebase-admin";
import { readCategories } from "@/lib/server/category-settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { db } = getAdminServices();
    const all = await readCategories(db);
    const categories = all
      .filter((item) => item.enabled)
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder);
    return NextResponse.json(
      { categories },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { categories: [] },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
}
