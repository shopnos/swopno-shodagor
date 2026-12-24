import type { Metadata, Viewport } from "next";
import { Suspense, type CSSProperties } from "react";
import "./globals.css";
import { AuthProvider } from "@/components/auth/auth-provider";
import { getPublishedStorefrontSettings } from "@/lib/server/public-storefront-settings";
import { getAdminServices } from "@/lib/server/firebase-admin";
import {
  readThemeSettings,
  themeDefaults,
  type ButtonRadius,
  type ThemeSettings,
} from "@/lib/server/theme-settings";
import {
  marketingDefaults,
  readMarketingSettings,
  toPublicMarketingSettings,
  type PublicMarketingSettings,
} from "@/lib/server/marketing-settings";
import { FloatingContactBubble } from "@/components/storefront/floating-contact-bubble";
import { MarketingScripts } from "@/components/storefront/marketing-scripts";
import { NetworkStatusBanner } from "@/components/storefront/network-status-banner";

import { ThemeToggle } from "@/components/ui/theme-toggle";
export const dynamic = "force-dynamic";

const SITE_URL = ["https:", "", "siyabah.shop"].join("/");

function buttonRadiusToCss(radius: ButtonRadius): string {
  if (radius === "pill") return "9999px";
  if (radius === "square") return "0px";
  return "10px";
}

async function getSafeThemeSettings(): Promise<ThemeSettings> {
  try {
    const { db } = getAdminServices();
    return await readThemeSettings(db);
  } catch {
    return themeDefaults;
  }
}

async function getSafePublicMarketingSettings(): Promise<PublicMarketingSettings> {
  try {
    const { db } = getAdminServices();
    const marketing = await readMarketingSettings(db);
    return toPublicMarketingSettings(marketing);
  } catch {
    return toPublicMarketingSettings(marketingDefaults);
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const [settings, publicMarketing] = await Promise.all([
    getPublishedStorefrontSettings(),
    getSafePublicMarketingSettings(),
  ]);
  const brand = settings.storeNameBn || settings.storeNameEn || "Siyabah Yasmin";
  const title = settings.browserTitle || brand;
  const description = settings.metaDescription || settings.description || undefined;
  const icons = settings.faviconUrl ? { icon: settings.faviconUrl, apple: settings.faviconUrl } : undefined;
  const images = settings.socialImageUrl ? [settings.socialImageUrl] : undefined;
  const googleVerification = publicMarketing.googleSiteVerification.trim();
  const facebookVerification = publicMarketing.facebookDomainVerification.trim();

  return {
    title: { default: title, template: `%s | ${brand}` },
    ...(description ? { description } : {}),
    applicationName: brand,
    openGraph: {
      title,
      ...(description ? { description } : {}),
      url: SITE_URL,
      siteName: brand,
      locale: "bn_BD",
      type: "website",
      ...(images ? { images } : {}),
    },
    twitter: {
      card: images ? "summary_large_image" : "summary",
      title,
      ...(description ? { description } : {}),
      ...(images ? { images } : {}),
    },
    metadataBase: new URL(SITE_URL),
    ...(icons ? { icons } : {}),
    ...(googleVerification ? { verification: { google: googleVerification } } : {}),
    ...(facebookVerification ? { other: { "facebook-domain-verification": facebookVerification } } : {}),
  };
}

export async function generateViewport(): Promise<Viewport> {
  const [settings, theme] = await Promise.all([
    getPublishedStorefrontSettings(),
    getSafeThemeSettings(),
  ]);
  return {
    width: "device-width",
    initialScale: 1,
    themeColor: theme.primaryColor || settings.colors.primary,
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [settings, theme, publicMarketing] = await Promise.all([
    getPublishedStorefrontSettings(),
    getSafeThemeSettings(),
    getSafePublicMarketingSettings(),
  ]);

  const htmlThemeStyle = {
    "--green": theme.primaryColor,
    "--green2": theme.secondaryColor,
    "--gold": theme.accentColor,
    "--cream": theme.backgroundColor,
    "--btn-bg": theme.buttonBgColor,
    "--btn-text": theme.buttonTextColor,
    "--btn-radius": buttonRadiusToCss(theme.buttonRadius),
  } as CSSProperties;

  const bodyThemeStyle = {
    "--ink": settings.colors.text,
  } as CSSProperties;

  return (
    <html lang="bn" style={htmlThemeStyle} suppressHydrationWarning>
      <body style={bodyThemeStyle}>
        <AuthProvider>
          {children}
          <Suspense fallback={null}>
            <FloatingContactBubble />
          </Suspense>
          <Suspense fallback={null}>
            <MarketingScripts config={publicMarketing} />
          </Suspense>
          <Suspense fallback={null}>
            <NetworkStatusBanner />
          </Suspense>
          <Suspense fallback={null}>
            <ThemeToggle />
          </Suspense>
        </AuthProvider>
      </body>
    </html>
  );
}
