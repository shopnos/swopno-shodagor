import type { Metadata, Viewport } from "next";
import { Suspense, type CSSProperties } from "react";
import "./globals.css";
import { AuthProvider } from "@/components/auth/auth-provider";
import { getPublishedStorefrontSettings } from "@/lib/server/public-storefront-settings";
import { FloatingContactBubble } from "@/components/storefront/floating-contact-bubble";
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublishedStorefrontSettings();
  const brand = settings.storeNameBn || settings.storeNameEn || "Siyabah Yasmin";
  const title = settings.browserTitle || brand;
  const description = settings.metaDescription || settings.description || undefined;
  const icons = settings.faviconUrl ? { icon: settings.faviconUrl, apple: settings.faviconUrl } : undefined;
  const images = settings.socialImageUrl ? [settings.socialImageUrl] : undefined;

  return {
    title: { default: title, template: `%s | ${brand}` },
    ...(description ? { description } : {}),
    applicationName: brand,
    openGraph: {
      title,
      ...(description ? { description } : {}),
      url: "https://siyabah.shop",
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
    metadataBase: new URL("https://siyabah.shop"),
    ...(icons ? { icons } : {}),
  };
}

export async function generateViewport(): Promise<Viewport> {
  const settings = await getPublishedStorefrontSettings();
  return { width: "device-width", initialScale: 1, themeColor: settings.colors.primary };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const settings = await getPublishedStorefrontSettings();
  const themeStyle = {
    "--green": settings.colors.primary,
    "--green2": settings.colors.accent,
    "--cream": settings.colors.background,
    "--ink": settings.colors.text,
    "--gold": settings.colors.secondary,
  } as CSSProperties;

  return (
    <html lang="bn">
      <body style={themeStyle}><AuthProvider>{children}<Suspense fallback={null}><FloatingContactBubble /></Suspense></AuthProvider></body>
    </html>
  );
}
