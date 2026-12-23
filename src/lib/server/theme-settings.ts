import type { Firestore } from "firebase-admin/firestore";

export type ThemePresetId =
  | "siyabah_classic"
  | "emerald_royal"
  | "desert_gold"
  | "rose_elegance"
  | "custom";

export type ButtonRadius = "rounded" | "pill" | "square";

export type ThemeFontFamily = "bengali_sans" | "modern_sans" | "classic_serif";

export type ThemeSettings = {
  presetId: ThemePresetId;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  buttonBgColor: string;
  buttonTextColor: string;
  buttonRadius: ButtonRadius;
  fontFamily: ThemeFontFamily;
};

export type ThemePreset = {
  id: Exclude<ThemePresetId, "custom">;
  name: string;
  description: string;
  settings: ThemeSettings;
};

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "siyabah_classic",
    name: "সিয়াবাহ ক্লাসিক",
    description: "ডিফল্ট বোটানিক্যাল গ্রিন, সোনালি অ্যাকসেন্ট ও উষ্ণ ক্রিম ব্যাকগ্রাউন্ড।",
    settings: {
      presetId: "siyabah_classic",
      primaryColor: "#06452f",
      secondaryColor: "#0b6844",
      accentColor: "#d9ad45",
      backgroundColor: "#fbf7ef",
      buttonBgColor: "#06452f",
      buttonTextColor: "#ffffff",
      buttonRadius: "rounded",
      fontFamily: "bengali_sans",
    },
  },
  {
    id: "emerald_royal",
    name: "এমারেল্ড রয়্যাল",
    description: "গভীর পান্না সবুজ ও রাজকীয় সোনালি টোনের প্রিমিয়াম লুক।",
    settings: {
      presetId: "emerald_royal",
      primaryColor: "#044e3b",
      secondaryColor: "#0d7a5f",
      accentColor: "#e0b341",
      backgroundColor: "#f3faf7",
      buttonBgColor: "#044e3b",
      buttonTextColor: "#ffffff",
      buttonRadius: "pill",
      fontFamily: "classic_serif",
    },
  },
  {
    id: "desert_gold",
    name: "ডেজার্ট গোল্ড",
    description: "উষ্ণ বাদামি, বালি ও গাঢ় সোনালি রঙের অভিজাত থিম।",
    settings: {
      presetId: "desert_gold",
      primaryColor: "#6e4c1e",
      secondaryColor: "#8f6528",
      accentColor: "#c8942a",
      backgroundColor: "#fcf8f0",
      buttonBgColor: "#6e4c1e",
      buttonTextColor: "#ffffff",
      buttonRadius: "square",
      fontFamily: "classic_serif",
    },
  },
  {
    id: "rose_elegance",
    name: "রোজ এলিগ্যান্স",
    description: "নরম গোলাপি, ব্লাশ ও গভীর প্লাম রঙের মার্জিত থিম।",
    settings: {
      presetId: "rose_elegance",
      primaryColor: "#7a2e46",
      secondaryColor: "#a24361",
      accentColor: "#d89a56",
      backgroundColor: "#fcf4f6",
      buttonBgColor: "#7a2e46",
      buttonTextColor: "#ffffff",
      buttonRadius: "pill",
      fontFamily: "modern_sans",
    },
  },
];

export const themeDefaults: ThemeSettings = THEME_PRESETS[0].settings;

const VALID_PRESET_IDS = new Set<ThemePresetId>([
  "siyabah_classic",
  "emerald_royal",
  "desert_gold",
  "rose_elegance",
  "custom",
]);

const VALID_BUTTON_RADII = new Set<ButtonRadius>(["rounded", "pill", "square"]);

const VALID_FONT_FAMILIES = new Set<ThemeFontFamily>([
  "bengali_sans",
  "modern_sans",
  "classic_serif",
]);

const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

function normalizeHex(value: unknown): string {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

function normalizeString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function validateThemeSettings(
  input: unknown
): { ok: true; data: ThemeSettings } | { ok: false; error: string } {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, error: "সঠিক থিম সেটিংস তথ্য পাঠান।" };
  }

  const raw = input as Record<string, unknown>;
  const presetIdRaw = normalizeString(raw.presetId || themeDefaults.presetId);
  if (!VALID_PRESET_IDS.has(presetIdRaw as ThemePresetId)) {
    return { ok: false, error: "অবৈধ থিম প্রিসেট নির্বাচন করা হয়েছে।" };
  }

  const colorFields: Array<{ key: keyof ThemeSettings; label: string }> = [
    { key: "primaryColor", label: "প্রাইমারি কালার" },
    { key: "secondaryColor", label: "সেকেন্ডারি কালার" },
    { key: "accentColor", label: "অ্যাকসেন্ট কালার" },
    { key: "backgroundColor", label: "ব্যাকগ্রাউন্ড কালার" },
    { key: "buttonBgColor", label: "বাটন ব্যাকগ্রাউন্ড কালার" },
    { key: "buttonTextColor", label: "বাটন টেক্সট কালার" },
  ];

  const resolvedColors: Record<string, string> = {};
  for (const field of colorFields) {
    const rawColor =
      raw[field.key] === undefined ? themeDefaults[field.key] : raw[field.key];
    const hex = normalizeHex(rawColor);
    if (!HEX_COLOR_REGEX.test(hex)) {
      return {
        ok: false,
        error: `${field.label} অবশ্যই বৈধ হেক্স কোড (#RRGGBB) হতে হবে।`,
      };
    }
    resolvedColors[field.key] = hex;
  }

  const buttonRadiusRaw = normalizeString(
    raw.buttonRadius || themeDefaults.buttonRadius
  );
  if (!VALID_BUTTON_RADII.has(buttonRadiusRaw as ButtonRadius)) {
    return {
      ok: false,
      error: "বাটনের ধরন অবশ্যই গোলাকার (rounded), পিল (pill) বা চৌকো (square) হতে হবে।",
    };
  }

  const fontFamilyRaw = normalizeString(
    raw.fontFamily || themeDefaults.fontFamily
  );
  if (!VALID_FONT_FAMILIES.has(fontFamilyRaw as ThemeFontFamily)) {
    return {
      ok: false,
      error: "অবৈধ ফন্ট স্টাইল নির্বাচন করা হয়েছে।",
    };
  }

  return {
    ok: true,
    data: {
      presetId: presetIdRaw as ThemePresetId,
      primaryColor: resolvedColors.primaryColor,
      secondaryColor: resolvedColors.secondaryColor,
      accentColor: resolvedColors.accentColor,
      backgroundColor: resolvedColors.backgroundColor,
      buttonBgColor: resolvedColors.buttonBgColor,
      buttonTextColor: resolvedColors.buttonTextColor,
      buttonRadius: buttonRadiusRaw as ButtonRadius,
      fontFamily: fontFamilyRaw as ThemeFontFamily,
    },
  };
}

function mergeThemeSettings(raw: unknown): ThemeSettings {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return themeDefaults;
  }
  return {
    ...themeDefaults,
    ...(raw as Partial<ThemeSettings>),
  };
}

export async function readThemeSettings(db: Firestore): Promise<ThemeSettings> {
  try {
    const snap = await db.collection("settings").doc("theme").get();
    if (!snap.exists) return themeDefaults;
    const merged = mergeThemeSettings(snap.data());
    const result = validateThemeSettings(merged);
    return result.ok ? result.data : themeDefaults;
  } catch {
    return themeDefaults;
  }
}

export async function writeThemeSettings(
  db: Firestore,
  settings: ThemeSettings,
  actorUid: string
): Promise<void> {
  const now = new Date();
  const batch = db.batch();
  batch.set(
    db.collection("settings").doc("theme"),
    {
      ...settings,
      status: "published",
      updatedAt: now,
      updatedBy: actorUid,
    },
    { merge: true }
  );
  batch.set(db.collection("auditLogs").doc(), {
    action: "theme_settings_updated",
    targetType: "settings",
    targetId: "theme",
    actorUid,
    createdAt: now,
  });
  await batch.commit();
}
