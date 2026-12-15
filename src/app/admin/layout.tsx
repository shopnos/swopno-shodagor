import Image from "next/image";
import Link from "next/link";

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-screen bg-[#f6f4eb]">
      <header className="border-b border-[#d9ad45]/40 bg-[#06452f] text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/account" className="flex min-w-0 items-center gap-3" aria-label="Siyabah Yasmin Admin">
            <Image src="/siyabah-logo.webp" alt="Siyabah Yasmin" width={48} height={48} unoptimized className="h-12 w-12 shrink-0 rounded-full border border-[#d9ad45] object-cover" />
            <span className="min-w-0">
              <strong className="block truncate text-sm tracking-wide">Siyabah Yasmin</strong>
              <span className="block text-xs text-[#f2d27b]">Admin Panel</span>
            </span>
          </Link>
          <Link href="/" className="shrink-0 rounded-md border border-[#d9ad45]/70 px-3 py-2 text-xs font-semibold text-[#f2d27b] hover:bg-white/10">স্টোর দেখুন ↗</Link>
        </div>
      </header>
      {children}
    </div>
  );
}
