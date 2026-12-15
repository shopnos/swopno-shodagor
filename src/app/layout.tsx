import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/auth/auth-provider";

export const metadata: Metadata = {
  title: {
    default: "Siyabah Yasmin | অনলাইন শপ",
    template: "%s | Siyabah Yasmin",
  },
  description: "Siyabah Yasmin-এর অনলাইন শপ। পছন্দের পণ্য ঘরে বসে অর্ডার করুন, ক্যাশ অন ডেলিভারিতে গ্রহণ করুন।",
  applicationName: "Siyabah Yasmin",
  openGraph: {
    title: "Siyabah Yasmin | Online Shop",
    description: "Siyabah Yasmin-এর অনলাইন শপ। পছন্দের পণ্য ঘরে বসে অর্ডার করুন।",
    url: "https://siyabah.shop",
    siteName: "Siyabah Yasmin",
    locale: "bn_BD",
    type: "website",
  },
  twitter: { card: "summary", title: "Siyabah Yasmin", description: "Siyabah Yasmin Online Shop" },
  metadataBase: new URL("https://siyabah.shop"),
  icons: { icon: "/siyabah-logo.webp", apple: "/siyabah-logo.webp" },
};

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
