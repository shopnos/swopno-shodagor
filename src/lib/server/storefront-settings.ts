import "server-only";

export const storefrontDefaults = {
  storeNameBn: "স্বপ্ন সওদাগর",
  storeNameEn: "Swopno Shodagor",
  shortName: "",
  tagline: "",
  description: "",
  mainLogoUrl: "",
  compactLogoUrl: "",
  faviconUrl: "",
  socialImageUrl: "",
  colors: {
    primary: "#06452f",
    secondary: "#d9ad45",
    background: "#f6f4eb",
    text: "#172c27",
    accent: "#0b6844",
  },
  browserTitle: "",
  metaDescription: "",
  footerDescription: "",
  copyrightText: "",
} as const;

export type StorefrontSettings = {
  storeNameBn: string;
  storeNameEn: string;
  shortName: string;
  tagline: string;
  description: string;
  mainLogoUrl: string;
  compactLogoUrl: string;
  faviconUrl: string;
  socialImageUrl: string;
  colors: {
    primary: string;
    secondary: string;
    background: string;
    text: string;
    accent: string;
  };
  browserTitle: string;
  metaDescription: string;
  footerDescription: string;
  copyrightText: string;
};

const textLimits: Record<Exclude<keyof StorefrontSettings, "colors">, number> = {
  storeNameBn: 100,
  storeNameEn: 100,
  shortName: 40,
  tagline: 180,
  description: 1200,
  mainLogoUrl: 1000,
  compactLogoUrl: 1000,
  faviconUrl: 1000,
  socialImageUrl: 1000,
  browserTitle: 180,
  metaDescription: 320,
  footerDescription: 600,
  copyrightText: 180,
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validMediaUrl(value: string): boolean {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === "ik.imagekit.io";
  } catch {
    return false;
  }
}

export function validateStorefrontSettings(input: unknown):
  | { valid: true; value: StorefrontSettings }
  | { valid: false; errors: string[] } {
  if (!isPlainObject(input)) return { valid: false, errors: ["সেটিংসের তথ্য সঠিক নয়।"] };
  const errors: string[] = [];
  const value = { ...storefrontDefaults } as unknown as StorefrontSettings;

  for (const key of Object.keys(textLimits) as Array<keyof typeof textLimits>) {
    const raw = input[key];
    if (typeof raw !== "string") {
      errors.push(key + " অবশ্যই টেক্সট হতে হবে।");
      continue;
    }
    const normalized = raw.trim();
    if (normalized.length > textLimits[key]) {
      errors.push(key + " নির্ধারিত সীমার চেয়ে বড়।");
      continue;
    }
    if (["mainLogoUrl", "compactLogoUrl", "faviconUrl", "socialImageUrl"].includes(key) && !validMediaUrl(normalized)) {
      errors.push(key + " অবশ্যই ImageKit-এর HTTPS URL হতে হবে।");
      continue;
    }
    (value as unknown as Record<string, unknown>)[key] = normalized;
  }

  const colors = input.colors;
  if (!isPlainObject(colors)) {
    errors.push("Brand colors-এর তথ্য সঠিক নয়।");
  } else {
    for (const key of ["primary", "secondary", "background", "text", "accent"] as const) {
      const color = colors[key];
      if (typeof color !== "string" || !/^#[0-9a-fA-F]{6}$/.test(color)) {
        errors.push("রঙের " + key + " মানটি ৬ ডিজিটের HEX হতে হবে।");
      } else {
        value.colors[key] = color.toLowerCase();
      }
    }
  }

  return errors.length ? { valid: false, errors } : { valid: true, value };
}
