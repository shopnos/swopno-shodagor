import { NextResponse } from "next/server";
import { getAdminServices, verifyAdminRequest } from "@/lib/server/firebase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export type AppearanceSettings = {
  bnFont: string;
  enFont: string;
  promoEnabled: boolean;
  promoTitle: string;
  promoMessage: string;
  promoCoupon: string;
  promoCtaText: string;
  promoCtaLink: string;
  promoDelaySec: number;
};

const ALLOWED_BN_FONTS = new Set([
  "Hind Siliguri",
  "Noto Sans Bengali",
  "Tiro Bangla",
  "Baloo Da 2",
  "Anek Bangla",
]);

const ALLOWED_EN_FONTS = new Set([
  "Plus Jakarta Sans",
  "Poppins",
  "DM Sans",
  "Playfair Display",
  "Inter",
]);

const DEFAULT_SETTINGS: AppearanceSettings = {
  bnFont: "Hind Siliguri",
  enFont: "Plus Jakarta Sans",
  promoEnabled: false,
  promoTitle: "বিশেষ অফার!",
  promoMessage: "আজই অর্ডার করুন এবং সারা দেশে দ্রুত ক্যাশ অন ডেলিভারি পান।",
  promoCoupon: "",
  promoCtaText: "শপ দেখুন",
  promoCtaLink: "/shop",
  promoDelaySec: 4,
};

export async function GET() {
  try {
    const { db } = getAdminServices();
    const snap = await db.collection("siteConfig").doc("appearance").get();
    if (!snap.exists) {
      return NextResponse.json({ settings: DEFAULT_SETTINGS });
    }
    const d = snap.data() ?? {};
    const bnFont = typeof d.bnFont === "string" && ALLOWED_BN_FONTS.has(d.bnFont) ? d.bnFont : DEFAULT_SETTINGS.bnFont;
    const enFont = typeof d.enFont === "string" && ALLOWED_EN_FONTS.has(d.enFont) ? d.enFont : DEFAULT_SETTINGS.enFont;
    return NextResponse.json({
      settings: {
        bnFont,
        enFont,
        promoEnabled: Boolean(d.promoEnabled),
        promoTitle: typeof d.promoTitle === "string" ? d.promoTitle : DEFAULT_SETTINGS.promoTitle,
        promoMessage: typeof d.promoMessage === "string" ? d.promoMessage : DEFAULT_SETTINGS.promoMessage,
        promoCoupon: typeof d.promoCoupon === "string" ? d.promoCoupon : "",
        promoCtaText: typeof d.promoCtaText === "string" ? d.promoCtaText : DEFAULT_SETTINGS.promoCtaText,
        promoCtaLink: typeof d.promoCtaLink === "string" ? d.promoCtaLink : DEFAULT_SETTINGS.promoCtaLink,
        promoDelaySec: typeof d.promoDelaySec === "number" && Number.isFinite(d.promoDelaySec) ? Math.min(30, Math.max(1, d.promoDelaySec)) : 4,
      },
    });
  } catch {
    return NextResponse.json({ settings: DEFAULT_SETTINGS });
  }
}

export async function PUT(request: Request) {
  try {
    const actor = await verifyAdminRequest(request);
    if (actor.role !== "super_admin" && actor.role !== "manager") {
      return NextResponse.json({ error: "শুধু Manager বা Super Admin এটি পরিবর্তন করতে পারবেন।" }, { status: 403 });
    }
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) {
      return NextResponse.json({ error: "সঠিক তথ্য দিন।" }, { status: 400 });
    }
    const bnFont = typeof body.bnFont === "string" && ALLOWED_BN_FONTS.has(body.bnFont) ? body.bnFont : DEFAULT_SETTINGS.bnFont;
    const enFont = typeof body.enFont === "string" && ALLOWED_EN_FONTS.has(body.enFont) ? body.enFont : DEFAULT_SETTINGS.enFont;
    const promoEnabled = Boolean(body.promoEnabled);
    const promoTitle = typeof body.promoTitle === "string" ? body.promoTitle.trim().slice(0, 120) : DEFAULT_SETTINGS.promoTitle;
    const promoMessage = typeof body.promoMessage === "string" ? body.promoMessage.trim().slice(0, 320) : "";
    const promoCoupon = typeof body.promoCoupon === "string" ? body.promoCoupon.trim().slice(0, 40) : "";
    const promoCtaText = typeof body.promoCtaText === "string" ? body.promoCtaText.trim().slice(0, 40) : DEFAULT_SETTINGS.promoCtaText;
    const rawLink = typeof body.promoCtaLink === "string" ? body.promoCtaLink.trim() : "/shop";
    const promoCtaLink = rawLink.startsWith("/") || rawLink.startsWith("https://") ? rawLink.slice(0, 240) : "/shop";
    const delayNum = Number(body.promoDelaySec);
    const promoDelaySec = Number.isFinite(delayNum) ? Math.min(30, Math.max(1, Math.round(delayNum))) : 4;

    const settings: AppearanceSettings = {
      bnFont,
      enFont,
      promoEnabled,
      promoTitle,
      promoMessage,
      promoCoupon,
      promoCtaText,
      promoCtaLink,
      promoDelaySec,
    };

    const { db } = getAdminServices();
    await db.collection("siteConfig").doc("appearance").set(
      { ...settings, updatedAt: new Date(), updatedBy: actor.uid },
      { merge: true },
    );

    return NextResponse.json({
      success: true,
      settings,
      message: "ফন্ট ও অফার পপআপ সেটিংস সংরক্ষণ হয়েছে।",
    });
  } catch (e) {
    const m = e instanceof Error ? e.message : "";
    return NextResponse.json(
      { error: m === "UNAUTHENTICATED" ? "সাইন ইন করুন।" : "সেটিংস সংরক্ষণ করা যায়নি।" },
      { status: m === "UNAUTHENTICATED" ? 401 : 500 },
    );
  }
}
