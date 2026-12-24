import type { Firestore } from "firebase-admin/firestore";

export type CustomPageItem = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  body: string;
  accentColor: string;
  bgColor: string;
  ctaLabel: string;
  ctaHref: string;
  published: boolean;
};

export type LandingPageItem = {
  id: string;
  slug: string;
  productId: string;
  productSlug: string;
  headline: string;
  description: string;
  highlights: string[];
  accentColor: string;
  bgColor: string;
  ctaLabel: string;
  published: boolean;
};

export type PageBuilderSettings = {
  customPages: CustomPageItem[];
  landingPages: LandingPageItem[];
};

export const MAX_PAGES_PER_TYPE = 50;
export const DEFAULT_ACCENT_COLOR = "#0f5132";
export const DEFAULT_BG_COLOR = "#faf7f2";

export const pageBuilderDefaults: PageBuilderSettings = {
  customPages: [],
  landingPages: [],
};

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function normalizeString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeBoolean(value: unknown, fallback = false): boolean {
  return typeof value === "boolean" ? value : fallback;
}

export function slugifyPage(value: string): string {
  return value
    .normalize("NFC")
    .trim()
    .toLowerCase()
    .replace(/[\s_/]+/g, "-")
    .replace(/[^\p{L}\p{M}\p{N}-]+/gu, "")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function isValidHexColor(value: string): boolean {
  return HEX_COLOR_RE.test(value);
}

function isSafeHref(value: string): boolean {
  if (!value) return true;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const parsed = new URL(value);
    return (
      parsed.protocol === "https:" ||
      parsed.protocol === "http:" ||
      parsed.protocol === "mailto:" ||
      parsed.protocol === "tel:"
    );
  } catch {
    return false;
  }
}

function normalizeHighlights(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter((item) => item.length > 0)
    .slice(0, 30);
}

export function validatePageBuilderSettings(
  input: unknown
): { ok: true; data: PageBuilderSettings } | { ok: false; error: string } {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, error: "সঠিক পেজ বিল্ডার তথ্য পাঠান।" };
  }

  const raw = input as Record<string, unknown>;
  const rawCustom = raw.customPages;
  const rawLanding = raw.landingPages;

  if (!Array.isArray(rawCustom) || !Array.isArray(rawLanding)) {
    return {
      ok: false,
      error: "সাধারণ পেজ ও ল্যান্ডিং পেজের তালিকা সঠিক নয়।",
    };
  }

  if (rawCustom.length > MAX_PAGES_PER_TYPE) {
    return {
      ok: false,
      error: `সর্বোচ্চ ${MAX_PAGES_PER_TYPE}টি সাধারণ পেজ তৈরি করা যাবে।`,
    };
  }

  if (rawLanding.length > MAX_PAGES_PER_TYPE) {
    return {
      ok: false,
      error: `সর্বোচ্চ ${MAX_PAGES_PER_TYPE}টি প্রোডাক্ট ল্যান্ডিং পেজ তৈরি করা যাবে।`,
    };
  }

  const customSlugs = new Set<string>();
  const customPages: CustomPageItem[] = [];

  for (let i = 0; i < rawCustom.length; i += 1) {
    const entry = rawCustom[i];
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      return { ok: false, error: `সাধারণ পেজ #${i + 1} এর তথ্য সঠিক নয়।` };
    }
    const r = entry as Record<string, unknown>;
    const title = normalizeString(r.title);
    if (!title) {
      return { ok: false, error: `সাধারণ পেজ #${i + 1}: শিরোনাম খালি রাখা যাবে না।` };
    }
    const slug = slugifyPage(normalizeString(r.slug) || title);
    if (!slug) {
      return { ok: false, error: `সাধারণ পেজ #${i + 1}: সঠিক Slug দিন।` };
    }
    if (customSlugs.has(slug)) {
      return { ok: false, error: `সাধারণ পেজ #${i + 1}: "${slug}" Slug-টি আগেই ব্যবহার করা হয়েছে।` };
    }
    customSlugs.add(slug);

    const accentColor = normalizeString(r.accentColor) || DEFAULT_ACCENT_COLOR;
    const bgColor = normalizeString(r.bgColor) || DEFAULT_BG_COLOR;
    if (!isValidHexColor(accentColor)) {
      return { ok: false, error: `সাধারণ পেজ #${i + 1}: সঠিক অ্যাকসেন্ট হেক্স কালার (#RRGGBB) দিন।` };
    }
    if (!isValidHexColor(bgColor)) {
      return { ok: false, error: `সাধারণ পেজ #${i + 1}: সঠিক ব্যাকগ্রাউন্ড হেক্স কালার (#RRGGBB) দিন।` };
    }

    const ctaHref = normalizeString(r.ctaHref);
    if (!isSafeHref(ctaHref)) {
      return {
        ok: false,
        error: `সাধারণ পেজ #${i + 1}: নিরাপদ বাটন লিংক দিন (যেমন /products বা https://...)।`,
      };
    }

    customPages.push({
      id: normalizeString(r.id) || `page-${slug}`,
      slug,
      title,
      subtitle: normalizeString(r.subtitle),
      body: normalizeString(r.body),
      accentColor,
      bgColor,
      ctaLabel: normalizeString(r.ctaLabel),
      ctaHref,
      published: normalizeBoolean(r.published, false),
    });
  }

  const landingSlugs = new Set<string>();
  const landingPages: LandingPageItem[] = [];

  for (let i = 0; i < rawLanding.length; i += 1) {
    const entry = rawLanding[i];
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      return { ok: false, error: `ল্যান্ডিং পেজ #${i + 1} এর তথ্য সঠিক নয়।` };
    }
    const r = entry as Record<string, unknown>;
    const headline = normalizeString(r.headline);
    if (!headline) {
      return { ok: false, error: `ল্যান্ডিং পেজ #${i + 1}: হেডলাইন খালি রাখা যাবে না।` };
    }
    const slug = slugifyPage(normalizeString(r.slug) || headline);
    if (!slug) {
      return { ok: false, error: `ল্যান্ডিং পেজ #${i + 1}: সঠিক Slug দিন।` };
    }
    if (landingSlugs.has(slug)) {
      return { ok: false, error: `ল্যান্ডিং পেজ #${i + 1}: "${slug}" Slug-টি আগেই ব্যবহার করা হয়েছে।` };
    }
    landingSlugs.add(slug);

    const accentColor = normalizeString(r.accentColor) || DEFAULT_ACCENT_COLOR;
    const bgColor = normalizeString(r.bgColor) || DEFAULT_BG_COLOR;
    if (!isValidHexColor(accentColor)) {
      return { ok: false, error: `ল্যান্ডিং পেজ #${i + 1}: সঠিক অ্যাকসেন্ট হেক্স কালার (#RRGGBB) দিন।` };
    }
    if (!isValidHexColor(bgColor)) {
      return { ok: false, error: `ল্যান্ডিং পেজ #${i + 1}: সঠিক ব্যাকগ্রাউন্ড হেক্স কালার (#RRGGBB) দিন।` };
    }

    landingPages.push({
      id: normalizeString(r.id) || `lp-${slug}`,
      slug,
      productId: normalizeString(r.productId),
      productSlug: normalizeString(r.productSlug),
      headline,
      description: normalizeString(r.description),
      highlights: normalizeHighlights(r.highlights),
      accentColor,
      bgColor,
      ctaLabel: normalizeString(r.ctaLabel) || "এখনই অর্ডার করুন",
      published: normalizeBoolean(r.published, false),
    });
  }

  return { ok: true, data: { customPages, landingPages } };
}

export async function readPageBuilderSettings(
  db: Firestore
): Promise<PageBuilderSettings> {
  try {
    const snap = await db.collection("settings").doc("pages").get();
    if (!snap.exists) return pageBuilderDefaults;
    const raw = snap.data();
    const result = validatePageBuilderSettings(raw);
    return result.ok ? result.data : pageBuilderDefaults;
  } catch {
    return pageBuilderDefaults;
  }
}

export async function writePageBuilderSettings(
  db: Firestore,
  settings: PageBuilderSettings,
  actorUid: string
): Promise<void> {
  const now = new Date();
  const batch = db.batch();
  batch.set(
    db.collection("settings").doc("pages"),
    {
      customPages: settings.customPages,
      landingPages: settings.landingPages,
      status: "published",
      updatedAt: now,
      updatedBy: actorUid,
    },
    { merge: true }
  );
  batch.set(db.collection("auditLogs").doc(), {
    action: "pages_updated",
    targetType: "settings",
    targetId: "pages",
    actorUid,
    createdAt: now,
  });
  await batch.commit();
}
