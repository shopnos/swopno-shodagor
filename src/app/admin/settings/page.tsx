"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth/auth-provider";

type SettingItem = {
  number: string;
  title: string;
  description: string;
  href?: string;
  status: "active" | "partial" | "planned";
  superAdminOnly?: boolean;
};

const SETTINGS_SECTIONS: SettingItem[] = [
  {
    number: "১",
    title: "ব্র্যান্ড ও পরিচিতি",
    description: "স্টোরের বাংলা/ইংরেজি নাম, ট্যাগলাইন, লোগো, ফেভিকন, মূল রঙ ও SEO তথ্য।",
    href: "/admin/settings/brand",
    status: "active",
  },
  {
    number: "২",
    title: "থিম, রঙ ও বাটন স্টাইল",
    description: "রেডিমেড থিম প্রিসেট, theme.json আপলোড/ডাউনলোড ও বাটন স্টাইল।",
    href: "/admin/settings/theme",
    status: "active",
  },
  {
    number: "৩",
    title: "ব্যানার ও ক্যাটাগরি মিডিয়া",
    description: "হোমপেজ হিরো ব্যানার, প্রোমো ব্যানার, ক্যাটাগরি থাম্বনেইল ও ব্যানার।",
    href: "/admin/settings/media",
    status: "active",
  },
  {
    number: "৪",
    title: "স্টোরফ্রন্ট লেখা ও সেকশন কন্ট্রোল",
    description: "অ্যানাউন্সমেন্ট বার, বাটন লেখা ও হোমপেজ সেকশন চালু/বন্ধ।",
    href: "/admin/settings/content",
    status: "active",
  },
  {
    number: "৫",
    title: "যোগাযোগ ও ফ্লোটিং বাবল",
    description: "WhatsApp, Messenger, ফোন কল বা IMO ফ্লোটিং বাবল ও ফুটার লিংক।",
    href: "/admin/settings/contact",
    status: "active",
  },
  {
    number: "৬",
    title: "ডেলিভারি ও ওজনভিত্তিক চার্জ",
    description: "ঢাকা ৳৭০, আশপাশ ৳১০০, বাইরে ৳১২০ (১ কেজি) এবং অতিরিক্ত কেজি রেট।",
    href: "/admin/settings/delivery",
    status: "active",
  },
  {
    number: "৭",
    title: "পেমেন্ট মেথড",
    description: "ক্যাশ অন ডেলিভারি (ডিফল্ট), বিকাশ, নগদ ও রকেট সেটআপ।",
    href: "/admin/settings/payments",
    status: "active",
    superAdminOnly: true,
  },
  {
    number: "৮",
    title: "পিক্সেল ও গুগল ট্যাগ",
    description: "Meta Pixel, Conversions API, Google Tag Manager ও GA4।",
    href: "/admin/settings/marketing",
    status: "active",
    superAdminOnly: true,
  },
  {
    number: "৯",
    title: "সিস্টেম, ইনভয়েস ও অ্যাডভান্সড",
    description: "রসিদ ব্র্যান্ডিং, SMS টেমপ্লেট, ব্যাকআপ ও অডিট লগ।",
    href: "/admin/settings/system",
    status: "active",
    superAdminOnly: true,
  },
  {
    number: "১০",
    title: "ক্যাটাগরি ও সাব-ক্যাটাগরি",
    description: "স্টোরের মূল ক্যাটাগরি ও সাব-ক্যাটাগরি যোগ, সম্পাদনা ও সাজানো।",
    href: "/admin/settings/categories",
    status: "active",
  },
  {
    number: "১১",
    title: "পেজ ও ল্যান্ডিং পেজ বিল্ডার",
    description: "কোডিং ছাড়াই সাধারণ কাস্টম পেজ (/p/...) ও প্রোডাক্ট ল্যান্ডিং পেজ (/lp/...) তৈরি ও প্রকাশ।",
    href: "/admin/settings/pages",
    status: "active",
  },
];

const statusLabel: Record<SettingItem["status"], { text: string; cls: string }> = {
  active: { text: "সক্রিয়", cls: "bg-[#e3f5ec] text-[#065f46]" },
  partial: { text: "আংশিক", cls: "bg-[#fef3c7] text-[#92400e]" },
  planned: { text: "পরবর্তী ধাপে", cls: "bg-[#f1ece2] text-[#5c6861]" },
};

export default function AdminSettingsHubPage() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-12 text-center text-sm text-[var(--muted)]">
        সেটিংস লোড হচ্ছে...
      </main>
    );
  }

  if (!user || (user.role !== "super_admin" && user.role !== "manager")) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-xl border border-[#f2c6c2] bg-white p-6 text-center">
          <h1 className="text-lg font-bold text-[#b42318]">অনুমতি নেই</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">শুধু Super Admin ও Manager সেটিংস দেখতে পারবেন।</p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--green)]">স্টোর সেটিংস</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            সিয়াবাহ ইয়াসমিনের ব্র্যান্ড, থিম, ফ্লোটিং বাবল, ডেলিভারি, পেমেন্ট ও ট্র্যাকিং নিয়ন্ত্রণ কেন্দ্র।
          </p>
        </div>
        <Link
          href="/admin/dashboard"
          className="rounded-lg border border-[var(--line)] bg-white px-4 py-2 text-xs font-semibold text-[var(--green)] hover:bg-[var(--cream)]"
        >
          ← ড্যাশবোর্ড
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SETTINGS_SECTIONS.map((item) => {
          const badge = statusLabel[item.status];
          const locked = item.superAdminOnly && user.role !== "super_admin";
          const cardContent = (
            <div className="flex h-full flex-col justify-between rounded-xl border border-[var(--line)] bg-white p-5 transition hover:border-[var(--green2)]">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--cream)] text-sm font-bold text-[var(--green)]">
                    {item.number}
                  </span>
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badge.cls}`}>
                    {locked ? "Super Admin" : badge.text}
                  </span>
                </div>
                <h2 className="mt-3 text-base font-bold text-[var(--ink)]">{item.title}</h2>
                <p className="mt-1.5 text-xs leading-5 text-[var(--muted)]">{item.description}</p>
              </div>
              <div className="mt-4 text-xs font-bold text-[var(--green2)]">
                {item.href && !locked ? "সেটিংস খুলুন →" : locked ? "শুধু Super Admin" : "শীঘ্রই যুক্ত হচ্ছে"}
              </div>
            </div>
          );

          return item.href && !locked ? (
            <Link key={item.number} href={item.href} className="block h-full">
              {cardContent}
            </Link>
          ) : (
            <div key={item.number} className="h-full opacity-90">
              {cardContent}
            </div>
          );
        })}
      </div>
    </main>
  );
}
type SettingItem = {
  number: string;
  title: string;
  description: string;
  href?: string;
  status: "active" | "partial" | "planned";
  superAdminOnly?: boolean;
};

const SETTINGS_SECTIONS: SettingItem[] = [
  {
    number: "১",
    title: "ব্র্যান্ড ও পরিচিতি",
    description: "স্টোরের বাংলা/ইংরেজি নাম, ট্যাগলাইন, লোগো, ফেভিকন, মূল রঙ ও SEO তথ্য।",
    href: "/admin/settings/brand",
    status: "active",
  },
  {
    number: "২",
    title: "থিম, রঙ ও বাটন স্টাইল",
    description: "রেডিমেড থিম প্রিসেট, theme.json আপলোড/ডাউনলোড ও বাটন স্টাইল।",
    href: "/admin/settings/theme",
    status: "active",
  },
  {
    number: "৩",
    title: "ব্যানার ও ক্যাটাগরি মিডিয়া",
    description: "হোমপেজ হিরো ব্যানার, প্রোমো ব্যানার, ক্যাটাগরি থাম্বনেইল ও ব্যানার।",
    href: "/admin/settings/media",
status: "active",
  },
  {
    number: "৪",
    title: "স্টোরফ্রন্ট লেখা ও সেকশন কন্ট্রোল",
    description: "অ্যানাউন্সমেন্ট বার, বাটন লেখা ও হোমপেজ সেকশন চালু/বন্ধ।",
    href: "/admin/settings/content",
    status: "active",
  },
  {
    number: "৫",
    title: "যোগাযোগ ও ফ্লোটিং বাবল",
    description: "WhatsApp, Messenger, ফোন কল বা IMO ফ্লোটিং বাবল ও ফুটার লিংক।",
    href: "/admin/settings/contact",
status: "active",
  },
  {
    number: "৬",
    title: "ডেলিভারি ও ওজনভিত্তিক চার্জ",
    description: "ঢাকা ৳৭০, আশপাশ ৳১০০, বাইরে ৳১২০ (১ কেজি) এবং অতিরিক্ত কেজি রেট।",
    href: "/admin/settings/delivery",
    status: "active",
  },
  {
    number: "৭",
    title: "পেমেন্ট মেথড",
    description: "ক্যাশ অন ডেলিভারি (ডিফল্ট), বিকাশ, নগদ ও রকেট সেটআপ।",
    href: "/admin/settings/payments",
    status: "active",
    superAdminOnly: true,
  },
  {
    number: "৮",
    title: "পিক্সেল ও গুগল ট্যাগ",
    description: "Meta Pixel, Conversions API, Google Tag Manager ও GA4।",
    href: "/admin/settings/marketing",
    status: "active",
    superAdminOnly: true,
  },
  {
    number: "৯",
    title: "সিস্টেম, ইনভয়েস ও অ্যাডভান্সড",
    description: "রসিদ ব্র্যান্ডিং, SMS টেমপ্লেট, ব্যাকআপ ও অডিট লগ।",
    href: "/admin/settings/system",
    status: "active",
    superAdminOnly: true,
  }, { number: "১০", title: "ক্যাটাগরি ও সাব-ক্যাটাগরি", description: "স্টোরের মূল ক্যাটাগরি ও সাব-ক্যাটাগরি যোগ, সম্পাদনা ও সাজানো।", href: "/admin/settings/categories", status: "active", },
];

const statusLabel: Record<SettingItem["status"], { text: string; cls: string }> = {
  active: { text: "সক্রিয়", cls: "bg-[#e3f5ec] text-[#065f46]" },
  partial: { text: "আংশিক", cls: "bg-[#fef3c7] text-[#92400e]" },
  planned: { text: "পরবর্তী ধাপে", cls: "bg-[#f1ece2] text-[#5c6861]" },
};

export default function AdminSettingsHubPage() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-12 text-center text-sm text-[var(--muted)]">
        সেটিংস লোড হচ্ছে...
      </main>
    );
  }

  if (!user || (user.role !== "super_admin" && user.role !== "manager")) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-xl border border-[#f2c6c2] bg-white p-6 text-center">
          <h1 className="text-lg font-bold text-[#b42318]">অনুমতি নেই</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">শুধু Super Admin ও Manager সেটিংস দেখতে পারবেন।</p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--green)]">স্টোর সেটিংস</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            সিয়াবাহ ইয়াসমিনের ব্র্যান্ড, থিম, ফ্লোটিং বাবল, ডেলিভারি, পেমেন্ট ও ট্র্যাকিং নিয়ন্ত্রণ কেন্দ্র।
          </p>
        </div>
        <Link
          href="/admin/dashboard"
          className="rounded-lg border border-[var(--line)] bg-white px-4 py-2 text-xs font-semibold text-[var(--green)] hover:bg-[var(--cream)]"
        >
          ← ড্যাশবোর্ড
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SETTINGS_SECTIONS.map((item) => {
          const badge = statusLabel[item.status];
          const locked = item.superAdminOnly && user.role !== "super_admin";
          const cardContent = (
            <div className="flex h-full flex-col justify-between rounded-xl border border-[var(--line)] bg-white p-5 transition hover:border-[var(--green2)]">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--cream)] text-sm font-bold text-[var(--green)]">
                    {item.number}
                  </span>
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badge.cls}`}>
                    {locked ? "Super Admin" : badge.text}
                  </span>
                </div>
                <h2 className="mt-3 text-base font-bold text-[var(--ink)]">{item.title}</h2>
                <p className="mt-1.5 text-xs leading-5 text-[var(--muted)]">{item.description}</p>
              </div>
              <div className="mt-4 text-xs font-bold text-[var(--green2)]">
                {item.href && !locked ? "সেটিংস খুলুন →" : locked ? "শুধু Super Admin" : "শীঘ্রই যুক্ত হচ্ছে"}
              </div>
            </div>
          );

          return item.href && !locked ? (
            <Link key={item.number} href={item.href} className="block h-full">
              {cardContent}
            </Link>
          ) : (
            <div key={item.number} className="h-full opacity-90">
              {cardContent}
            </div>
          );
        })}
      </div>
    </main>
  );
}
