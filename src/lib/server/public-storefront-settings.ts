import "server-only";

import { getAdminServices } from "@/lib/server/firebase-admin";
import { storefrontDefaults, type StorefrontSettings } from "@/lib/server/storefront-settings";

export async function getPublishedStorefrontSettings(): Promise<StorefrontSettings> {
  try {
    const snapshot = await getAdminServices().db.collection("settings").doc("storefront").get();
    if (!snapshot.exists || snapshot.data()?.status !== "published") return { ...storefrontDefaults, colors: { ...storefrontDefaults.colors } };
    const data = snapshot.data() ?? {};
    const colors = data.colors && typeof data.colors === "object" ? data.colors as Record<string, unknown> : {};
    return {
      ...storefrontDefaults,
      ...Object.fromEntries(Object.keys(storefrontDefaults).filter((key) => key !== "colors").map((key) => [
        key,
        typeof data[key] === "string" ? data[key] : storefrontDefaults[key as keyof typeof storefrontDefaults],
      ])),
      colors: {
        primary: typeof colors.primary === "string" ? colors.primary : storefrontDefaults.colors.primary,
        secondary: typeof colors.secondary === "string" ? colors.secondary : storefrontDefaults.colors.secondary,
        background: typeof colors.background === "string" ? colors.background : storefrontDefaults.colors.background,
        text: typeof colors.text === "string" ? colors.text : storefrontDefaults.colors.text,
        accent: typeof colors.accent === "string" ? colors.accent : storefrontDefaults.colors.accent,
      },
    } as StorefrontSettings;
  } catch {
    return { ...storefrontDefaults, colors: { ...storefrontDefaults.colors } };
  }
}
