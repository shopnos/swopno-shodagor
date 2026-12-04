import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/auth/auth-provider";

export const metadata: Metadata = {
  title: {
    default: "স্বপ্ন সওদাগর | অনলাইন শপ",
    template: "%s | স্বপ্ন সওদাগর",
  },
  description: "স্বপ্ন সওদাগর অনলাইন শপ। ঘরের বাজার থেকে পছন্দের পণ্য অর্ডার করুন।",
  applicationName: "স্বপ্ন সওদাগর",
  metadataBase: new URL("https://swopnoshodagor.shop"),
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#123b32",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="bn">
      <body><AuthProvider>{children}</AuthProvider></body>
    </html>
  );
}
