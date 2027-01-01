"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";

const ROLE_GUIDES = {
  packer: {
    badge: "Packer দায়িত্ব নির্দেশিকা",
    title: "প্যাকার হিসেবে আপনার কাজের নিয়মাবলি",
    subtitle: "কাজ শুরু করার আগে আপনার দায়িত্ব ও সীমাবদ্ধতাগুলো ভালো করে পড়ে নিন।",
    tasks: [
      "প্যাকিং ও কুরিয়ার কিউ (/admin/packer) থেকে নতুন অর্ডারগুলো দেখুন এবং প্যাকিং শুরু করুন।",
      "প্যাকেট করার আগে পণ্যের নাম, সাইজ, কালার এবং পরিমাণ ভালোভাবে মিলিয়ে নিন।",
      "পণ্য নিরাপদভাবে প্যাকেট করে সঠিক ঠিকানাসহ কুরিয়ারে হস্তান্তর করুন।",
      "কোনো সমস্যা, স্টক ঘাটতি বা সন্দেহজনক অর্ডার হলে সাথে সাথে Manager বা Super Admin-কে জানান।",
      "কাস্টমারের ফোন নম্বর ও ঠিকানা সম্পূর্ণ গোপন রাখুন—বাইরে শেয়ার করবেন না।",
    ],
    restrictions: "আপনি অর্ডারের দাম পরিবর্তন, অর্ডার মুছে ফেলা, স্টাফ রোল বা স্টোর সেটিংস পরিবর্তন করতে পারবেন না।",
  },
  manager: {
    badge: "Manager দায়িত্ব নির্দেশিকা",
    title: "ম্যানেজার হিসেবে আপনার কাজের নিয়মাবলি",
    subtitle: "কাজ শুরু করার আগে আপনার দায়িত্ব ও অনুমোদিত ক্ষমতাগুলো ভালো করে পড়ে নিন।",
    tasks: [
      "অর্ডার ব্যবস্থাপনা (/admin/orders) থেকে নতুন অর্ডার যাচাই, আপডেট ও প্রয়োজন হলে বাতিল/স্টক ফেরত করুন।",
      "পণ্য ও ইনভেন্টরি (/admin/products, /admin/inventory) আপডেট রাখুন এবং নতুন পণ্য যোগ/সম্পাদনা করুন।",
      "POS বিক্রয় (/admin/pos) সঠিকভাবে এন্ট্রি করুন এবং প্রতিদিনের বিক্রয় ও স্টক হিসাব মেলান।",
      "প্যাকিং টিমের সাথে সমন্বয় করে সময়মতো কুরিয়ার হস্তান্তর নিশ্চিত করুন।",
      "কাস্টমারের তথ্য ও স্টোরের ডেটা সর্বদা গোপন ও নিরাপদ রাখুন।",
    ],
    restrictions: "স্টাফের ভূমিকা পরিবর্তন (/admin/staff), ইন্টিগ্রেশন কী ও সংবেদনশীল সেটিংস শুধু Super Admin-এর জন্য সংরক্ষিত।",
  },
} as const;

export function RoleOnboardingModal() {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const [ackKey, setAckKey] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const role = user?.role === "packer" || user?.role === "manager" ? user.role : null;
  const isLoginRoute = pathname === "/admin/login";
  const storageKey = user && role ? `sy_role_ack_${user.uid}_${role}` : null;

  useEffect(() => {
    if (!storageKey) return;
    queueMicrotask(() => {
      try {
        if (window.localStorage.getItem(storageKey) === "1") {
          setAckKey(storageKey);
        }
      } catch {
        // ignore storage errors
      }
      setReady(true);
    });
  }, [storageKey]);

  function accept() {
    if (!storageKey) return;
    try {
      window.localStorage.setItem(storageKey, "1");
    } catch {
      // ignore storage errors
    }
    setAckKey(storageKey);
  }

  if (loading || !user || !role || !storageKey || isLoginRoute || !ready || ackKey === storageKey) {
    return null;
  }

  const guide = ROLE_GUIDES[role];

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="role-guide-title"
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border p-6 shadow-2xl"
        style={{
          background: "var(--panel, #15231e)",
          borderColor: "var(--gold, #d9ad45)",
          color: "var(--ink, #f3f1ea)",
        }}
      >
        <span
          className="inline-block rounded-full border px-3 py-1 text-xs font-bold"
          style={{
            borderColor: "var(--gold, #d9ad45)",
            color: "var(--gold, #d9ad45)",
          }}
        >
          {guide.badge}
        </span>

        <h2 id="role-guide-title" className="mt-3 text-xl font-bold leading-snug">
          {guide.title}
        </h2>
        <p className="mt-1.5 text-sm" style={{ color: "var(--muted)" }}>
          {guide.subtitle}
        </p>

        <ul className="mt-4 space-y-2.5 text-sm leading-relaxed">
          {guide.tasks.map((task, idx) => (
            <li key={idx} className="flex items-start gap-2.5">
              <span
                className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                style={{ background: "#06452f" }}
              >
                {idx + 1}
              </span>
              <span>{task}</span>
            </li>
          ))}
        </ul>

        <div
          className="mt-5 rounded-xl border p-3.5 text-xs leading-relaxed"
          style={{
            borderColor: "rgba(217, 173, 69, 0.45)",
            background: "rgba(217, 173, 69, 0.08)",
          }}
        >
          <strong style={{ color: "var(--gold, #d9ad45)" }}>গুরুত্বপূর্ণ সীমাবদ্ধতা: </strong>
          {guide.restrictions}
        </div>

        <button
          type="button"
          onClick={accept}
          className="mt-6 w-full rounded-xl px-5 py-3 text-sm font-bold text-white shadow-lg transition hover:opacity-95"
          style={{ background: "#06452f", border: "1px solid #d9ad45" }}
        >
          হ্যাঁ, বুঝেছি — কাজ শুরু করুন
        </button>
      </div>
    </div>
  );
}
