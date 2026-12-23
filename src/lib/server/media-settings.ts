import type { Firestore } from "firebase-admin/firestore";

export type HeroBannerItem = {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  imageUrl: string;
  mobileImageUrl: string;
  enabled: boolean;
  sortOrder: number;
};

export type CategoryMediaItem = {
  id: string;
  slug: string;
  name: string;
  thumbnailUrl: string;
  bannerUrl: string;
  enabled: boolean;
  sortOrder: number;
};

export type PromoBannerItem = {
  enabled: boolean;
  imageUrl: string;
  title: string;
  linkHref: string;
};

export type MediaSettings = {
  heroBanners: HeroBannerItem[];
  categoryMedia: CategoryMediaItem[];
  promoBanner: PromoBannerItem;
};

export const MAX_HERO_BANNERS = 10;
export const MAX_CATEGORY_MEDIA = 40;

export const mediaDefaults: MediaSettings = {
  heroBanners: [],
  categoryMedia: [],
  promoBanner: {
    enabled: false,
    imageUrl: "",
    title: "",
    linkHref: "",
  },
};

function normalizeString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeBoolean(value: unknown, fallback = false): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function normalizeSortOrder(value: unknown, fallback: number): number {
  const num = Number(value);
  return Number.isFinite(num) ? Math.floor(num) : fallback;
}

function isValidImageUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith("/") && !url.startsWith("//")) return true;
  if (url.startsWith("https://")) {
    try {
      const parsed = new URL(url);
      return parsed.protocol === "https:";
    } catch {
      return false;
    }
  }
  return false;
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

export function validateMediaSettings(
  input: unknown
): { ok: true; data: MediaSettings } | { ok: false; error: string } {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, error: "সঠিক মিডিয়া সেটিংস তথ্য পাঠান।" };
  }

  const raw = input as Record<string, unknown>;

  const rawHero = Array.isArray(raw.heroBanners) ? raw.heroBanners : [];
  if (rawHero.length > MAX_HERO_BANNERS) {
    return {
      ok: false,
      error: `সর্বোচ্চ ${MAX_HERO_BANNERS}টি হিরো ব্যানার যোগ করা যাবে।`,
    };
  }

  const heroBanners: HeroBannerItem[] = [];
  for (let i = 0; i < rawHero.length; i += 1) {
    const item = rawHero[i];
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return {
        ok: false,
        error: `হিরো ব্যানার #${i + 1} এর তথ্য সঠিক নয়।`,
      };
    }
    const r = item as Record<string, unknown>;
    const imageUrl = normalizeString(r.imageUrl);
    const mobileImageUrl = normalizeString(r.mobileImageUrl);
    const ctaHref = normalizeString(r.ctaHref);

    if (!isValidImageUrl(imageUrl)) {
      return {
        ok: false,
        error: `হিরো ব্যানার #${i + 1}: ডেস্কটপ ছবির URL খালি অথবা https:// বা / দিয়ে শুরু হতে হবে।`,
      };
    }
    if (!isValidImageUrl(mobileImageUrl)) {
      return {
        ok: false,
        error: `হিরো ব্যানার #${i + 1}: মোবাইল ছবির URL খালি অথবা https:// বা / দিয়ে শুরু হতে হবে।`,
      };
    }
    if (!isValidLinkHref(ctaHref)) {
      return {
        ok: false,
        error: `হিরো ব্যানার #${i + 1}: বাটন লিংক খালি অথবা / বা https:// দিয়ে শুরু হতে হবে।`,
      };
    }

    heroBanners.push({
      id: normalizeString(r.id) || `hero-${i + 1}`,
      title: normalizeString(r.title),
      subtitle: normalizeString(r.subtitle),
      ctaLabel: normalizeString(r.ctaLabel),
      ctaHref,
      imageUrl,
      mobileImageUrl,
      enabled: normalizeBoolean(r.enabled, true),
      sortOrder: normalizeSortOrder(r.sortOrder, i),
    });
  }

  const rawCategories = Array.isArray(raw.categoryMedia) ? raw.categoryMedia : [];
  if (rawCategories.length > MAX_CATEGORY_MEDIA) {
    return {
      ok: false,
      error: `সর্বোচ্চ ${MAX_CATEGORY_MEDIA}টি ক্যাটাগরি মিডিয়া আইটেম যোগ করা যাবে।`,
    };
  }

  const categoryMedia: CategoryMediaItem[] = [];
  for (let i = 0; i < rawCategories.length; i += 1) {
    const item = rawCategories[i];
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return {
        ok: false,
        error: `ক্যাটাগরি মিডিয়া #${i + 1} এর তথ্য সঠিক নয়।`,
      };
    }
    const r = item as Record<string, unknown>;
    const thumbnailUrl = normalizeString(r.thumbnailUrl);
    const bannerUrl = normalizeString(r.bannerUrl);

    if (!isValidImageUrl(thumbnailUrl)) {
      return {
        ok: false,
        error: `ক্যাটাগরি #${i + 1}: থাম্বনেইল URL খালি অথবা https:// বা / দিয়ে শুরু হতে হবে।`,
      };
    }
    if (!isValidImageUrl(bannerUrl)) {
      return {
        ok: false,
        error: `ক্যাটাগরি #${i + 1}: ব্যানার URL খালি অথবা https:// বা / দিয়ে শুরু হতে হবে।`,
      };
    }

    categoryMedia.push({
      id: normalizeString(r.id) || `cat-${i + 1}`,
      slug: normalizeString(r.slug),
      name: normalizeString(r.name),
      thumbnailUrl,
      bannerUrl,
      enabled: normalizeBoolean(r.enabled, true),
      sortOrder: normalizeSortOrder(r.sortOrder, i),
    });
  }

  const rawPromo =
    raw.promoBanner && typeof raw.promoBanner === "object" && !Array.isArray(raw.promoBanner)
      ? (raw.promoBanner as Record<string, unknown>)
      : {};
  const promoImageUrl = normalizeString(rawPromo.imageUrl);
  const promoLinkHref = normalizeString(rawPromo.linkHref);

  if (!isValidImageUrl(promoImageUrl)) {
    return {
      ok: false,
      error: "প্রোমো ব্যানার: ছবির URL খালি অথবা https:// বা / দিয়ে শুরু হতে হবে।",
    };
  }
  if (!isValidLinkHref(promoLinkHref)) {
    return {
      ok: false,
      error: "প্রোমো ব্যানার: লিংক URL খালি অথবা / বা https:// দিয়ে শুরু হতে হবে।",
    };
  }

  const promoBanner: PromoBannerItem = {
    enabled: normalizeBoolean(rawPromo.enabled, false),
    imageUrl: promoImageUrl,
    title: normalizeString(rawPromo.title),
    linkHref: promoLinkHref,
  };

  return {
    ok: true,
    data: {
      heroBanners,
      categoryMedia,
      promoBanner,
    },
  };
}

function mergeMediaSettings(raw: unknown): MediaSettings {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return mediaDefaults;
  }
  const r = raw as Partial<MediaSettings>;
  return {
    heroBanners: Array.isArray(r.heroBanners) ? r.heroBanners : mediaDefaults.heroBanners,
    categoryMedia: Array.isArray(r.categoryMedia) ? r.categoryMedia : mediaDefaults.categoryMedia,
    promoBanner:
      r.promoBanner && typeof r.promoBanner === "object" && !Array.isArray(r.promoBanner)
        ? { ...mediaDefaults.promoBanner, ...r.promoBanner }
        : mediaDefaults.promoBanner,
  };
}

export function toPublicMediaSettings(settings: MediaSettings): MediaSettings {
  return {
    heroBanners: settings.heroBanners
      .filter((item) => item.enabled)
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder),
    categoryMedia: settings.categoryMedia
      .filter((item) => item.enabled)
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder),
    promoBanner: settings.promoBanner.enabled
      ? settings.promoBanner
      : { ...mediaDefaults.promoBanner },
  };
}

export async function readMediaSettings(db: Firestore): Promise<MediaSettings> {
  try {
    const snap = await db.collection("settings").doc("media").get();
    if (!snap.exists) return mediaDefaults;
    const merged = mergeMediaSettings(snap.data());
    const result = validateMediaSettings(merged);
    return result.ok ? result.data : mediaDefaults;
  } catch {
    return mediaDefaults;
  }
}

export async function writeMediaSettings(
  db: Firestore,
  settings: MediaSettings,
  actorUid: string
): Promise<void> {
  const now = new Date();
  const batch = db.batch();
  batch.set(
    db.collection("settings").doc("media"),
    {
      ...settings,
      status: "published",
      updatedAt: now,
      updatedBy: actorUid,
    },
    { merge: true }
  );
  batch.set(db.collection("auditLogs").doc(), {
    action: "media_settings_updated",
    targetType: "settings",
    targetId: "media",
    actorUid,
    createdAt: now,
  });
  await batch.commit();
}
