import Link from "next/link";
import { getPublishedStorefrontSettings } from "@/lib/server/public-storefront-settings";
import { RoleOnboardingModal } from "@/components/admin/role-onboarding-modal";

export const dynamic = "force-dynamic";

/* eslint-disable @next/next/no-img-element */
export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const settings = await getPublishedStorefrontSettings();
  const storeName = settings.storeNameBn || settings.storeNameEn || "Siyabah Yasmin";
  return (
    <div className="min-h-screen" style={{ background: "var(--bg, #f6f4eb)", color: "var(--ink)" }}>
      <header className="border-b border-[#d9ad45]/40 bg-[#06452f] text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/admin/dashboard" className="flex min-w-0 items-center gap-3" aria-label={storeName + " Admin"}>
            {settings.compactLogoUrl && <img src={settings.compactLogoUrl} alt="" width={48} height={48} className="h-12 w-12 shrink-0 rounded-full border border-[#d9ad45] bg-white object-contain" />}
            <span className="min-w-0">
              <strong className="block truncate text-sm tracking-wide">{storeName}</strong>
              <span className="block text-xs text-[#f2d27b]">Admin Panel</span>
            </span>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <Link href="/admin/settings" className="rounded-md border border-[#d9ad45]/70 px-3 py-2 text-xs font-semibold text-[#f2d27b] hover:bg-white/10">Settings</Link>
            <Link href="/" className="rounded-md border border-[#d9ad45]/70 px-3 py-2 text-xs font-semibold text-[#f2d27b] hover:bg-white/10">স্টোর দেখুন ↗</Link>
          </div>
        </div>
      </header>
      <RoleOnboardingModal />
      {children}
    </div>
  );
}
