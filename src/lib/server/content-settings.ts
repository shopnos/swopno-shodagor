import type { Firestore } from "firebase-admin/firestore";

export type ContentSettings = {
  announcementEnabled: boolean;
  announcementText: string;
  announcementHref: string;
  heroHeading: string;
  heroSubheading: string;
  featuredHeading: string;
  categoriesHeading: string;
  addToCartLabel: string;
  buyNowLabel: string;
  loadMoreLabel: string;
  checkoutSubmitLabel: string;
  footerTagline: string;
  footerCopyright: string;
  footerAddress: string;
  footerHours: string;
  returnPolicySummary: string;
};

export const contentDefaults: ContentSettings = {
  announcementEnabled: true,
  announcementText: "সারাদেশে দ্রুত ক্যাশ অন ডেলিভারি — আজই অর্ডার করুন!",
  announcementHref: "/shop",
  heroHeading: "খাঁটি ও নির্বাচিত পণ্যের বিশ্বস্ত ঠিকানা",
  heroSubheading: "আপনার পরিবারের প্রতিদিনের প্রয়োজনীয় সেরা পণ্য সরাসরি আপনার দোরগোড়ায়।",
  featuredHeading: "জনপ্রিয় পণ্যসমূহ",
  categoriesHeading: "ক্যাটাগরি অনুযায়ী দেখুন",
  addToCartLabel: "কার্টে যোগ করুন",
  buyNowLabel: "এখনই অর্ডার করুন",
  loadMoreLabel: "আরও দেখুন",
  checkoutSubmitLabel: "অর্ডার নিশ্চিত করুন",
  footerTagline: "বিশ্বস্ত মান, দ্রুত ডেলিভারি ও সহজ রিটার্ন সুবিধা।",
  footerCopyright: "© ২০২৬ সিয়াবাহ ইয়াসমিন। সর্বস্বত্ব সংরক্ষিত।",
  footerAddress: "ঢাকা, বাংলাদেশ",
  footerHours: "প্রতিদিন সকাল ৯টা – রাত ১০টা",
  returnPolicySummary: "পণ্য গ্রহণের ৩ দিনের মধ্যে অক্ষত অবস্থায় সহজ রিটার্ন ও এক্সচেঞ্জ সুবিধা।",
};

const FIELD_LIMITS: Record<
  Exclude<keyof ContentSettings, "announcementEnabled">,
  { label: string; max: number }
> = {
  announcementText: { label: "অ্যানাউন্সমেন্ট লেখা", max: 180 },
  announcementHref: { label: "অ্যানাউন্সমেন্ট লিংক", max: 240 },
  heroHeading: { label: "হিরো শিরোনাম", max: 120 },
  heroSubheading: { label: "হিরো উপ-শিরোনাম", max: 240 },
  featuredHeading: { label: "ফিচার্ড সেকশন শিরোনাম", max: 100 },
  categoriesHeading: { label: "ক্যাটাগরি সেকশন শিরোনাম", max: 100 },
  addToCartLabel: { label: "কার্টে যোগ করুন বাটন", max: 50 },
  buyNowLabel: { label: "এখনই অর্ডার করুন বাটন", max: 50 },
  loadMoreLabel: { label: "আরও দেখুন বাটন", max: 50 },
  checkoutSubmitLabel: { label: "অর্ডার নিশ্চিত করুন বাটন", max: 60 },
  footerTagline: { label: "ফুটার ট্যাগলাইন", max: 200 },
  footerCopyright: { label: "ফুটার কপিরাইট", max: 140 },
  footerAddress: { label: "ফুটার ঠিকানা", max: 200 },
  footerHours: { label: "অফিস/সার্ভিস সময়", max: 120 },
  returnPolicySummary: { label: "রিটার্ন পলিসি সারসংক্ষেপ", max: 400 },
};

function normalizeString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeBoolean(value: unknown, fallback = false): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function isValidLinkHref(href: string): boolean {
  if (!href) return true;
  if (href.startsWith("/") && !href.startsWith("//")) return true;
  if (href.startsWith("https://")) {
    try {
      const parsed = new URL(href);
      return parsed.protocol === "https:";
    } catch {
      return false;
    }
  }
  return false;
}

export function validateContentSettings(
  input: unknown
): { ok: true; data: ContentSettings } | { ok: false; error: string } {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, error: "সঠিক কনটেন্ট সেটিংস তথ্য পাঠান।" };
  }

  const raw = input as Record<string, unknown>;
  const announcementEnabled = normalizeBoolean(
    raw.announcementEnabled,
    contentDefaults.announcementEnabled
  );

  const data: ContentSettings = {
    announcementEnabled,
    announcementText: normalizeString(raw.announcementText),
    announcementHref: normalizeString(raw.announcementHref),
    heroHeading: normalizeString(raw.heroHeading),
    heroSubheading: normalizeString(raw.heroSubheading),
    featuredHeading: normalizeString(raw.featuredHeading),
    categoriesHeading: normalizeString(raw.categoriesHeading),
    addToCartLabel: normalizeString(raw.addToCartLabel),
    buyNowLabel: normalizeString(raw.buyNowLabel),
    loadMoreLabel: normalizeString(raw.loadMoreLabel),
    checkoutSubmitLabel: normalizeString(raw.checkoutSubmitLabel),
    footerTagline: normalizeString(raw.footerTagline),
    footerCopyright: normalizeString(raw.footerCopyright),
    footerAddress: normalizeString(raw.footerAddress),
    footerHours: normalizeString(raw.footerHours),
    returnPolicySummary: normalizeString(raw.returnPolicySummary),
  };

  if (!isValidLinkHref(data.announcementHref)) {
    return {
      ok: false,
      error: "অ্যানাউন্সমেন্ট লিংক খালি অথবা / বা https:// দিয়ে শুরু হতে হবে।",
    };
  }

  for (const key of Object.keys(FIELD_LIMITS) as Array<keyof typeof FIELD_LIMITS>) {
    const { label, max } = FIELD_LIMITS[key];
    if (data[key].length > max) {
      return {
        ok: false,
        error: `${label} সর্বোচ্চ ${max} অক্ষরের মধ্যে হতে হবে।`,
      };
    }
  }

  return { ok: true, data };
}

function mergeContentSettings(raw: unknown): ContentSettings {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return contentDefaults;
  }
  const r = raw as Partial<ContentSettings>;
  return {
    ...contentDefaults,
    ...(typeof r.announcementEnabled === "boolean"
      ? { announcementEnabled: r.announcementEnabled }
      : {}),
    ...(typeof r.announcementText === "string" ? { announcementText: r.announcementText } : {}),
    ...(typeof r.announcementHref === "string" ? { announcementHref: r.announcementHref } : {}),
    ...(typeof r.heroHeading === "string" ? { heroHeading: r.heroHeading } : {}),
    ...(typeof r.heroSubheading === "string" ? { heroSubheading: r.heroSubheading } : {}),
    ...(typeof r.featuredHeading === "string" ? { featuredHeading: r.featuredHeading } : {}),
    ...(typeof r.categoriesHeading === "string" ? { categoriesHeading: r.categoriesHeading } : {}),
    ...(typeof r.addToCartLabel === "string" ? { addToCartLabel: r.addToCartLabel } : {}),
    ...(typeof r.buyNowLabel === "string" ? { buyNowLabel: r.buyNowLabel } : {}),
    ...(typeof r.loadMoreLabel === "string" ? { loadMoreLabel: r.loadMoreLabel } : {}),
    ...(typeof r.checkoutSubmitLabel === "string"
      ? { checkoutSubmitLabel: r.checkoutSubmitLabel }
      : {}),
    ...(typeof r.footerTagline === "string" ? { footerTagline: r.footerTagline } : {}),
    ...(typeof r.footerCopyright === "string" ? { footerCopyright: r.footerCopyright } : {}),
    ...(typeof r.footerAddress === "string" ? { footerAddress: r.footerAddress } : {}),
    ...(typeof r.footerHours === "string" ? { footerHours: r.footerHours } : {}),
    ...(typeof r.returnPolicySummary === "string"
      ? { returnPolicySummary: r.returnPolicySummary }
      : {}),
  };
}

export async function readContentSettings(db: Firestore): Promise<ContentSettings> {
  try {
    const snap = await db.collection("settings").doc("content").get();
    if (!snap.exists) return contentDefaults;
    const merged = mergeContentSettings(snap.data());
    const result = validateContentSettings(merged);
    return result.ok ? result.data : contentDefaults;
  } catch {
    return contentDefaults;
  }
}

export async function writeContentSettings(
  db: Firestore,
  settings: ContentSettings,
  actorUid: string
): Promise<void> {
  const now = new Date();
  const batch = db.batch();
  batch.set(
    db.collection("settings").doc("content"),
    {
      ...settings,
      status: "published",
      updatedAt: now,
      updatedBy: actorUid,
    },
    { merge: true }
  );
  batch.set(db.collection("auditLogs").doc(), {
    action: "content_settings_updated",
    targetType: "settings",
    targetId: "content",
    actorUid,
    createdAt: now,
  });
  await batch.commit();
}
