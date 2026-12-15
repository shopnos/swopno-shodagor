import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/auth/auth-provider";
import { getPublishedStorefrontSettings } from "@/lib/server/public-storefront-settings";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublishedStorefrontSettings();
  const brand = settings.storeNameBn || settings.storeNameEn || "Siyabah Yasmin";
  const title = settings.browserTitle || brand;
  const description = settings.metaDescription || settings.description || undefined;
  const socialTitle = title;
  const icons = settings.faviconUrl ? { icon: settings.faviconUrl, apple: settings.faviconUrl } : undefined;
  const images = settings.socialImageUrl ? [settings.socialImageUrl] : undefined;

  return {
    title: { default: title, template: `%s | ${brand}` },
    ...(description ? { description } : {}),
    applicationName: brand,
    openGraph: {
      title: socialTitle,
      ...(description ? { description } : {}),
      url: "https://siyabah.shop",
      siteName: brand,
      locale: "bn_BD",
      type: "website",
      ...(images ? { images } : {}),
    },
    twitter: {
      card: images ? "summary_large_image" : "summary",
      title: socialTitle,
      ...(description ? { description } : {}),
      ...(images ? { images } : {}),
    },
    metadataBase: new URL("https://siyabah.shop"),
    ...(icons ? { icons } : {}),
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#06452f",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="bn">
      <body><AuthProvider>{children}</AuthProvider></body>
    </html>
  );
}
