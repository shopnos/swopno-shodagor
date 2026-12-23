import type { Firestore } from "firebase-admin/firestore";

export type MarketingSettings = {
  metaPixelEnabled: boolean;
  metaPixelId: string;
  metaCapiEnabled: boolean;
  metaTestEventCode: string;
  gtmEnabled: boolean;
  gtmContainerId: string;
  ga4Enabled: boolean;
  ga4MeasurementId: string;
  tiktokPixelEnabled: boolean;
  tiktokPixelId: string;
  googleAdsEnabled: boolean;
  googleAdsConversionId: string;
  facebookDomainVerification: string;
  googleSiteVerification: string;
};

export type PublicMarketingSettings = {
  metaPixelEnabled: boolean;
  metaPixelId: string;
  gtmEnabled: boolean;
  gtmContainerId: string;
  ga4Enabled: boolean;
  ga4MeasurementId: string;
  tiktokPixelEnabled: boolean;
  tiktokPixelId: string;
  googleAdsEnabled: boolean;
  googleAdsConversionId: string;
  facebookDomainVerification: string;
  googleSiteVerification: string;
};

export const marketingDefaults: MarketingSettings = {
  metaPixelEnabled: false,
  metaPixelId: "",
  metaCapiEnabled: false,
  metaTestEventCode: "",
  gtmEnabled: false,
  gtmContainerId: "",
  ga4Enabled: false,
  ga4MeasurementId: "",
  tiktokPixelEnabled: false,
  tiktokPixelId: "",
  googleAdsEnabled: false,
  googleAdsConversionId: "",
  facebookDomainVerification: "",
  googleSiteVerification: "",
};

const META_PIXEL_ID_REGEX = /^\d{12,16}$/;
const GTM_CONTAINER_ID_REGEX = /^GTM-[A-Z0-9]+$/;
const GA4_MEASUREMENT_ID_REGEX = /^G-[A-Z0-9]+$/;
const GOOGLE_ADS_CONVERSION_ID_REGEX = /^AW-\d+$/;

function normalizeString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeBoolean(value: unknown, fallback = false): boolean {
  return typeof value === "boolean" ? value : fallback;
}

export function validateMarketingSettings(
  input: unknown
): { ok: true; data: MarketingSettings } | { ok: false; error: string } {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, error: "সঠিক মার্কেটিং সেটিংস তথ্য পাঠান।" };
  }

  const raw = input as Record<string, unknown>;

  const metaPixelEnabled = normalizeBoolean(raw.metaPixelEnabled, false);
  const metaPixelId = normalizeString(raw.metaPixelId);
  if (metaPixelEnabled && !metaPixelId) {
    return {
      ok: false,
      error: "Meta Pixel চালু থাকলে একটি বৈধ Pixel ID দিন (১২–১৬ ডিজিট সংখ্যা)।",
    };
  }
  if (metaPixelId && !META_PIXEL_ID_REGEX.test(metaPixelId)) {
    return {
      ok: false,
      error: "Meta Pixel ID অবশ্যই ১২–১৬ ডিজিটের সংখ্যা হতে হবে।",
    };
  }

  const metaCapiEnabled = normalizeBoolean(raw.metaCapiEnabled, false);
  const metaTestEventCode = normalizeString(raw.metaTestEventCode);

  const gtmEnabled = normalizeBoolean(raw.gtmEnabled, false);
  const gtmContainerId = normalizeString(raw.gtmContainerId).toUpperCase();
  if (gtmEnabled && !gtmContainerId) {
    return {
      ok: false,
      error: "Google Tag Manager চালু থাকলে একটি বৈধ Container ID দিন (যেমন: GTM-XXXXXXX)।",
    };
  }
  if (gtmContainerId && !GTM_CONTAINER_ID_REGEX.test(gtmContainerId)) {
    return {
      ok: false,
      error: "GTM Container ID অবশ্যই GTM-XXXX ফরম্যাটে হতে হবে।",
    };
  }

  const ga4Enabled = normalizeBoolean(raw.ga4Enabled, false);
  const ga4MeasurementId = normalizeString(raw.ga4MeasurementId).toUpperCase();
  if (ga4Enabled && !ga4MeasurementId) {
    return {
      ok: false,
      error: "GA4 চালু থাকলে একটি বৈধ Measurement ID দিন (যেমন: G-XXXXXXXXXX)।",
    };
  }
  if (ga4MeasurementId && !GA4_MEASUREMENT_ID_REGEX.test(ga4MeasurementId)) {
    return {
      ok: false,
      error: "GA4 Measurement ID অবশ্যই G-XXXX ফরম্যাটে হতে হবে।",
    };
  }

  const tiktokPixelEnabled = normalizeBoolean(raw.tiktokPixelEnabled, false);
  const tiktokPixelId = normalizeString(raw.tiktokPixelId);
  if (tiktokPixelEnabled && !tiktokPixelId) {
    return {
      ok: false,
      error: "TikTok Pixel চালু থাকলে Pixel ID দিন।",
    };
  }

  const googleAdsEnabled = normalizeBoolean(raw.googleAdsEnabled, false);
  const googleAdsConversionId = normalizeString(raw.googleAdsConversionId).toUpperCase();
  if (googleAdsEnabled && !googleAdsConversionId) {
    return {
      ok: false,
      error: "Google Ads চালু থাকলে একটি বৈধ Conversion ID দিন (যেমন: AW-123456789)।",
    };
  }
  if (googleAdsConversionId && !GOOGLE_ADS_CONVERSION_ID_REGEX.test(googleAdsConversionId)) {
    return {
      ok: false,
      error: "Google Ads Conversion ID অবশ্যই AW-123456789 ফরম্যাটে হতে হবে।",
    };
  }

  const facebookDomainVerification = normalizeString(raw.facebookDomainVerification);
  const googleSiteVerification = normalizeString(raw.googleSiteVerification);

  return {
    ok: true,
    data: {
      metaPixelEnabled,
      metaPixelId,
      metaCapiEnabled,
      metaTestEventCode,
      gtmEnabled,
      gtmContainerId,
      ga4Enabled,
      ga4MeasurementId,
      tiktokPixelEnabled,
      tiktokPixelId,
      googleAdsEnabled,
      googleAdsConversionId,
      facebookDomainVerification,
      googleSiteVerification,
    },
  };
}

function mergeMarketingSettings(raw: unknown): MarketingSettings {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return marketingDefaults;
  }
  return {
    ...marketingDefaults,
    ...(raw as Partial<MarketingSettings>),
  };
}

export function toPublicMarketingSettings(
  settings: MarketingSettings
): PublicMarketingSettings {
  return {
    metaPixelEnabled: settings.metaPixelEnabled,
    metaPixelId: settings.metaPixelEnabled ? settings.metaPixelId : "",
    gtmEnabled: settings.gtmEnabled,
    gtmContainerId: settings.gtmEnabled ? settings.gtmContainerId : "",
    ga4Enabled: settings.ga4Enabled,
    ga4MeasurementId: settings.ga4Enabled ? settings.ga4MeasurementId : "",
    tiktokPixelEnabled: settings.tiktokPixelEnabled,
    tiktokPixelId: settings.tiktokPixelEnabled ? settings.tiktokPixelId : "",
    googleAdsEnabled: settings.googleAdsEnabled,
    googleAdsConversionId: settings.googleAdsEnabled
      ? settings.googleAdsConversionId
      : "",
    facebookDomainVerification: settings.facebookDomainVerification,
    googleSiteVerification: settings.googleSiteVerification,
  };
}

export async function readMarketingSettings(
  db: Firestore
): Promise<MarketingSettings> {
  try {
    const snap = await db.collection("settings").doc("marketing").get();
    if (!snap.exists) return marketingDefaults;
    const merged = mergeMarketingSettings(snap.data());
    const result = validateMarketingSettings(merged);
    return result.ok ? result.data : marketingDefaults;
  } catch {
    return marketingDefaults;
  }
}

export async function writeMarketingSettings(
  db: Firestore,
  settings: MarketingSettings,
  actorUid: string
): Promise<void> {
  const now = new Date();
  const batch = db.batch();
  batch.set(
    db.collection("settings").doc("marketing"),
    {
      ...settings,
      status: "published",
      updatedAt: now,
      updatedBy: actorUid,
    },
    { merge: true }
  );
  batch.set(db.collection("auditLogs").doc(), {
    action: "marketing_settings_updated",
    targetType: "settings",
    targetId: "marketing",
    actorUid,
    createdAt: now,
  });
  await batch.commit();
}
