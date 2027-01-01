"use client";
/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/auth-provider";
import { auth } from "@/lib/firebase/client";
import { Button } from "@/components/ui/button";
import { uploadProductMedia } from "@/lib/media/imagekit-upload";

type HeroBannerItem = {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  imageUrl: string;
  mobileImageUrl: string;
  enabled: boolean;
  sortOrder: number;
};

type CategoryMediaItem = {
  id: string;
  slug: string;
  name: string;
  thumbnailUrl: string;
  bannerUrl: string;
  enabled: boolean;
  sortOrder: number;
};

type PromoBannerItem = {
  enabled: boolean;
  imageUrl: string;
  title: string;
  linkHref: string;
};

type MediaSettings = {
  heroBanners: HeroBannerItem[];
  categoryMedia: CategoryMediaItem[];
  promoBanner: PromoBannerItem;
};

const DEFAULT_MEDIA: MediaSettings = {
  heroBanners: [],
  categoryMedia: [],
  promoBanner: {
    enabled: false,
    imageUrl: "",
    title: "",
    linkHref: "",
  },
};

function isPreviewableUrl(url: string): boolean {
  const trimmed = url.trim();
  return (trimmed.startsWith("/") && !trimmed.startsWith("//")) || trimmed.startsWith("https://");
}

function SafePreviewImage({ src, alt }: { src: string; alt: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = failedSrc === src.trim();

  if (!src.trim() || !isPreviewableUrl(src) || failed) {
    return (
      <div className="flex h-20 w-28 shrink-0 items-center justify-center rounded-lg border border-dashed border-[var(--line)] bg-[#f8f6f2] px-2 text-center text-[10px] text-[var(--muted)]">
        {failed ? "লোড হয়নি" : "ছবি নেই"}
      </div>
    );
  }

  return (
    <img
      src={src.trim()}
      alt={alt}
      onError={() => setFailedSrc(src.trim())}
      className="h-20 w-28 shrink-0 rounded-lg border border-[var(--line)] bg-white object-cover"
    />
  );
}

export default function MediaSettingsPage() {
  const { user, loading } = useAuth();
  const [form, setForm] = useState<MediaSettings>(DEFAULT_MEDIA);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [uploadingKey, setUploadingKey] = useState("");
  const [uploadStatus, setUploadStatus] = useState<Record<string, { type: "success" | "error"; text: string }>>({});

  const handleBannerUpload = async (
    key: string,
    file: File | undefined,
    onUploaded: (url: string) => void
  ) => {
    if (!file) return;
    setUploadingKey(key);
    setUploadStatus((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setError("");
    setMessage("");
    try {
      const url = await uploadProductMedia(file, "banners");
      onUploaded(url);
      setUploadStatus((prev) => ({
        ...prev,
        [key]: { type: "success", text: "ছবি সফলভাবে আপলোড হয়েছে।" },
      }));
    } catch (cause) {
      setUploadStatus((prev) => ({
        ...prev,
        [key]: {
          type: "error",
          text: cause instanceof Error ? cause.message : "ছবি আপলোড করা যায়নি।",
        },
      }));
    } finally {
      setUploadingKey("");
    }
  };

  const apiCall = useCallback(async (method = "GET", body?: unknown) => {
    if (!auth?.currentUser) throw new Error("আবার Admin account দিয়ে লগইন করুন।");
    const token = await auth.currentUser.getIdToken();
    const res = await fetch("/api/admin/settings/media", {
      method,
      headers: {
        Authorization: "Bearer " + token,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      cache: "no-store",
    });
    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      media?: MediaSettings;
      settings?: MediaSettings;
    };
    if (!res.ok) throw new Error(data.error || "অনুরোধ ব্যর্থ হয়েছে।");
    return data;
  }, []);

  useEffect(() => {
    if (loading || !user || (user.role !== "super_admin" && user.role !== "manager")) return;
    let active = true;
    apiCall("GET")
      .then((d) => {
        if (active && (d.media || d.settings)) {
          setForm({ ...DEFAULT_MEDIA, ...(d.media || d.settings) });
        }
      })
      .catch((e) => active && setError(e instanceof Error ? e.message : "মিডিয়া সেটিংস লোড করা যায়নি।"));
    return () => {
      active = false;
    };
  }, [apiCall, loading, user]);

  const addHeroBanner = () => {
    if (form.heroBanners.length >= 10) return;
    setForm((prev) => ({
      ...prev,
      heroBanners: [
        ...prev.heroBanners,
        {
          id: `hero-${Date.now()}`,
          title: "",
          subtitle: "",
          ctaLabel: "",
          ctaHref: "",
          imageUrl: "",
          mobileImageUrl: "",
          enabled: true,
          sortOrder: prev.heroBanners.length,
        },
      ],
    }));
  };

  const updateHeroBanner = (idx: number, patch: Partial<HeroBannerItem>) => {
    setForm((prev) => ({
      ...prev,
      heroBanners: prev.heroBanners.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    }));
  };

  const removeHeroBanner = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      heroBanners: prev.heroBanners.filter((_, i) => i !== idx),
    }));
  };

  const addCategoryMedia = () => {
    if (form.categoryMedia.length >= 40) return;
    setForm((prev) => ({
      ...prev,
      categoryMedia: [
        ...prev.categoryMedia,
        {
          id: `cat-${Date.now()}`,
          slug: "",
          name: "",
          thumbnailUrl: "",
          bannerUrl: "",
          enabled: true,
          sortOrder: prev.categoryMedia.length,
        },
      ],
    }));
  };

  const updateCategoryMedia = (idx: number, patch: Partial<CategoryMediaItem>) => {
    setForm((prev) => ({
      ...prev,
      categoryMedia: prev.categoryMedia.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    }));
  };

  const removeCategoryMedia = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      categoryMedia: prev.categoryMedia.filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async () => {
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const data = await apiCall("PUT", form);
      if (data.media || data.settings) {
        setForm({ ...DEFAULT_MEDIA, ...(data.media || data.settings) });
      }
      setMessage("ব্যানার ও ক্যাটাগরি মিডিয়া সেটিংস সফলভাবে সংরক্ষিত হয়েছে।");
    } catch (e) {
      setError(e instanceof Error ? e.message : "সংরক্ষণ করা যায়নি।");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-12 text-center text-sm text-[var(--muted)]">
        লোড হচ্ছে...
      </main>
    );
  }

  if (!user || (user.role !== "super_admin" && user.role !== "manager")) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-xl border border-[#f2c6c2] bg-white p-6 text-center">
          <h1 className="text-lg font-bold text-[#b42318]">অনুমতি নেই</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            শুধু Super Admin ও Manager মিডিয়া সেটিংস পরিবর্তন করতে পারবেন।
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--green)]">
            ব্যানার ও ক্যাটাগরি মিডিয়া সেটিংস
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            হোমপেজ হিরো ব্যানার, ক্যাটাগরি থাম্বনেইল/ব্যানার এবং প্রোমো ব্যানারের ImageKit/HTTPS বা লোকাল পাথ পরিচালনা করুন।
          </p>
        </div>
        <Link
          href="/admin/settings"
          className="rounded-lg border border-[var(--line)] bg-white px-4 py-2 text-xs font-semibold text-[var(--green)]"
        >
          ← স্টোর সেটিংস
        </Link>
      </div>

      {error ? (
        <div className="mb-4 rounded-lg border border-[#f2c6c2] bg-[#fef3f2] px-4 py-3 text-sm text-[#b42318]">
          {error}
        </div>
      ) : null}
      {message ? (
        <div className="mb-4 rounded-lg border border-[#a7f3d0] bg-[#ecfdf5] px-4 py-3 text-sm text-[#065f46]">
          {message}
        </div>
      ) : null}

      <div className="grid gap-6">
        <section className="rounded-xl border border-[var(--line)] bg-white p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[var(--ink)]">
                ১. হোমপেজ হিরো ব্যানার ({form.heroBanners.length}/১০)
              </h2>
              <p className="text-xs text-[var(--muted)]">
                ডেস্কটপ ও মোবাইল Image URL অবশ্যই https:// অথবা / দিয়ে শুরু হতে হবে।
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              disabled={form.heroBanners.length >= 10}
              onClick={addHeroBanner}
            >
              + নতুন ব্যানার
            </Button>
          </div>

          {form.heroBanners.length === 0 ? (
            <p className="rounded-lg border border-dashed border-[var(--line)] bg-[#f8f6f2] p-4 text-center text-xs text-[var(--muted)]">
              এখনো কোনো হিরো ব্যানার যোগ করা হয়নি।
            </p>
          ) : (
            <div className="grid gap-4">
              {form.heroBanners.map((item, idx) => (
                <div key={item.id || idx} className="rounded-lg border border-[var(--line)] bg-[#fcfbf9] p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--green)]">ব্যানার #{idx + 1}</span>
                    <div className="flex items-center gap-3">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
                        <input
                          type="checkbox"
                          checked={item.enabled}
                          onChange={(e) => updateHeroBanner(idx, { enabled: e.target.checked })}
                          className="h-4 w-4 accent-[var(--green)]"
                        />
                        চালু
                      </label>
                      <button
                        type="button"
                        onClick={() => removeHeroBanner(idx)}
                        className="text-xs font-semibold text-[#b42318] hover:underline"
                      >
                        মুছে ফেলুন
                      </button>
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block text-xs font-semibold text-[var(--ink)]">
                      <span className="mb-1 block">শিরোনাম</span>
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) => updateHeroBanner(idx, { title: e.target.value })}
                        placeholder="ব্যানার শিরোনাম"
                        className="w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm"
                      />
                    </label>
                    <label className="block text-xs font-semibold text-[var(--ink)]">
                      <span className="mb-1 block">সাবটাইটেল</span>
                      <input
                        type="text"
                        value={item.subtitle}
                        onChange={(e) => updateHeroBanner(idx, { subtitle: e.target.value })}
                        placeholder="সংক্ষিপ্ত বিবরণ"
                        className="w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm"
                      />
                    </label>
                    <div className="block min-w-0 text-xs font-semibold text-[var(--ink)]">
                      <label className="block">
                        <span className="mb-1 block">ডেস্কটপ Image URL</span>
                        <input
                          type="text"
                          value={item.imageUrl}
                          onChange={(e) => updateHeroBanner(idx, { imageUrl: e.target.value })}
                          placeholder="https://... বা /banners/..."
                          className="w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 font-mono text-xs"
                        />
                      </label>
                      <div className="mt-1.5 min-w-0">
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploadingKey === `hero-desktop-${idx}`}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.currentTarget.value = "";
                            void handleBannerUpload(`hero-desktop-${idx}`, file, (url) =>
                              updateHeroBanner(idx, { imageUrl: url })
                            );
                          }}
                          className="w-full max-w-full min-w-0 text-xs file:mr-2 file:rounded-md file:border file:border-[var(--line)] file:bg-white file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-[var(--green)]"
                        />
                        {uploadingKey === `hero-desktop-${idx}` ? (
                          <p className="mt-1 text-[11px] font-medium text-[var(--muted)]">আপলোড হচ্ছে...</p>
                        ) : uploadStatus[`hero-desktop-${idx}`] ? (
                          <p
                            className={`mt-1 text-[11px] font-medium ${
                              uploadStatus[`hero-desktop-${idx}`].type === "success"
                                ? "text-[#065f46]"
                                : "text-[#b42318]"
                            }`}
                          >
                            {uploadStatus[`hero-desktop-${idx}`].text}
                          </p>
                        ) : null}
                      </div>
                    </div>
                    <div className="block min-w-0 text-xs font-semibold text-[var(--ink)]">
                      <label className="block">
                        <span className="mb-1 block">মোবাইল Image URL</span>
                        <input
                          type="text"
                          value={item.mobileImageUrl}
                          onChange={(e) => updateHeroBanner(idx, { mobileImageUrl: e.target.value })}
                          placeholder="https://... বা /banners/..."
                          className="w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 font-mono text-xs"
                        />
                      </label>
                      <div className="mt-1.5 min-w-0">
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploadingKey === `hero-mobile-${idx}`}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.currentTarget.value = "";
                            void handleBannerUpload(`hero-mobile-${idx}`, file, (url) =>
                              updateHeroBanner(idx, { mobileImageUrl: url })
                            );
                          }}
                          className="w-full max-w-full min-w-0 text-xs file:mr-2 file:rounded-md file:border file:border-[var(--line)] file:bg-white file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-[var(--green)]"
                        />
                        {uploadingKey === `hero-mobile-${idx}` ? (
                          <p className="mt-1 text-[11px] font-medium text-[var(--muted)]">আপলোড হচ্ছে...</p>
                        ) : uploadStatus[`hero-mobile-${idx}`] ? (
                          <p
                            className={`mt-1 text-[11px] font-medium ${
                              uploadStatus[`hero-mobile-${idx}`].type === "success"
                                ? "text-[#065f46]"
                                : "text-[#b42318]"
                            }`}
                          >
                            {uploadStatus[`hero-mobile-${idx}`].text}
                          </p>
                        ) : null}
                      </div>
                    </div>
                    <label className="block text-xs font-semibold text-[var(--ink)]">
                      <span className="mb-1 block">বাটন টেক্সট</span>
                      <input
                        type="text"
                        value={item.ctaLabel}
                        onChange={(e) => updateHeroBanner(idx, { ctaLabel: e.target.value })}
                        placeholder="যেমন: এখনই দেখুন"
                        className="w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm"
                      />
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <label className="col-span-2 block text-xs font-semibold text-[var(--ink)]">
                        <span className="mb-1 block">বাটন লিংক</span>
                        <input
                          type="text"
                          value={item.ctaHref}
                          onChange={(e) => updateHeroBanner(idx, { ctaHref: e.target.value })}
                          placeholder="/products বা https://..."
                          className="w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 font-mono text-xs"
                        />
                      </label>
                      <label className="block text-xs font-semibold text-[var(--ink)]">
                        <span className="mb-1 block">অর্ডার</span>
                        <input
                          type="number"
                          value={item.sortOrder}
                          onChange={(e) => updateHeroBanner(idx, { sortOrder: Number(e.target.value) || 0 })}
                          className="w-full rounded-lg border border-[var(--line)] bg-white px-2.5 py-2 text-sm"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-[var(--line)] bg-white p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[var(--ink)]">
                ২. ক্যাটাগরি থাম্বনেইল ও ব্যানার ({form.categoryMedia.length}/৪০)
              </h2>
              <p className="text-xs text-[var(--muted)]">
                প্রতিটি ক্যাটাগরির নাম, slug, থাম্বনেইল ও ব্যানার ছবির URL দিন।
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              disabled={form.categoryMedia.length >= 40}
              onClick={addCategoryMedia}
            >
              + নতুন ক্যাটাগরি মিডিয়া
            </Button>
          </div>

          {form.categoryMedia.length === 0 ? (
            <p className="rounded-lg border border-dashed border-[var(--line)] bg-[#f8f6f2] p-4 text-center text-xs text-[var(--muted)]">
              এখনো কোনো ক্যাটাগরি মিডিয়া যোগ করা হয়নি।
            </p>
          ) : (
            <div className="grid gap-4">
              {form.categoryMedia.map((item, idx) => (
                <div key={item.id || idx} className="rounded-lg border border-[var(--line)] bg-[#fcfbf9] p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--green)]">ক্যাটাগরি #{idx + 1}</span>
                    <div className="flex items-center gap-3">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
                        <input
                          type="checkbox"
                          checked={item.enabled}
                          onChange={(e) => updateCategoryMedia(idx, { enabled: e.target.checked })}
                          className="h-4 w-4 accent-[var(--green)]"
                        />
                        চালু
                      </label>
                      <button
                        type="button"
                        onClick={() => removeCategoryMedia(idx)}
                        className="text-xs font-semibold text-[#b42318] hover:underline"
                      >
                        মুছে ফেলুন
                      </button>
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block text-xs font-semibold text-[var(--ink)]">
                      <span className="mb-1 block">ক্যাটাগরি নাম</span>
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) => updateCategoryMedia(idx, { name: e.target.value })}
                        placeholder="যেমন: মধু ও প্রাকৃতিক পণ্য"
                        className="w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm"
                      />
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <label className="col-span-2 block text-xs font-semibold text-[var(--ink)]">
                        <span className="mb-1 block">Slug</span>
                        <input
                          type="text"
                          value={item.slug}
                          onChange={(e) => updateCategoryMedia(idx, { slug: e.target.value })}
                          placeholder="honey-natural"
                          className="w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 font-mono text-xs"
                        />
                      </label>
                      <label className="block text-xs font-semibold text-[var(--ink)]">
                        <span className="mb-1 block">অর্ডার</span>
                        <input
                          type="number"
                          value={item.sortOrder}
                          onChange={(e) => updateCategoryMedia(idx, { sortOrder: Number(e.target.value) || 0 })}
                          className="w-full rounded-lg border border-[var(--line)] bg-white px-2.5 py-2 text-sm"
                        />
                      </label>
                    </div>
                    <label className="block text-xs font-semibold text-[var(--ink)]">
                      <span className="mb-1 block">থাম্বনেইল URL</span>
                      <input
                        type="text"
                        value={item.thumbnailUrl}
                        onChange={(e) => updateCategoryMedia(idx, { thumbnailUrl: e.target.value })}
                        placeholder="https://... বা /categories/..."
                        className="w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 font-mono text-xs"
                      />
                    </label>
                    <label className="block text-xs font-semibold text-[var(--ink)]">
                      <span className="mb-1 block">ব্যানার URL</span>
                      <input
                        type="text"
                        value={item.bannerUrl}
                        onChange={(e) => updateCategoryMedia(idx, { bannerUrl: e.target.value })}
                        placeholder="https://... বা /categories/..."
                        className="w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 font-mono text-xs"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-[var(--line)] bg-white p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[var(--ink)]">৩. প্রোমো ব্যানার</h2>
              <p className="text-xs text-[var(--muted)]">
                হোমপেজ বা স্টোরফ্রন্টের জন্য একক প্রচারমূলক ব্যানার।
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-[var(--ink)]">
              <input
                type="checkbox"
                checked={form.promoBanner.enabled}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    promoBanner: { ...prev.promoBanner, enabled: e.target.checked },
                  }))
                }
                className="h-4 w-4 accent-[var(--green)]"
              />
              প্রোমো ব্যানার চালু
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block text-xs font-semibold text-[var(--ink)]">
              <span className="mb-1 block">শিরোনাম</span>
              <input
                type="text"
                value={form.promoBanner.title}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    promoBanner: { ...prev.promoBanner, title: e.target.value },
                  }))
                }
                placeholder="প্রোমো ব্যানার শিরোনাম"
                className="w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm"
              />
            </label>
            <div className="block min-w-0 text-xs font-semibold text-[var(--ink)]">
              <label className="block">
                <span className="mb-1 block">ইমেজ URL</span>
                <input
                  type="text"
                  value={form.promoBanner.imageUrl}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      promoBanner: { ...prev.promoBanner, imageUrl: e.target.value },
                    }))
                  }
                  placeholder="https://... বা /promo/..."
                  className="w-full rounded-lg border border-[var(--line)] px-3 py-2 font-mono text-xs"
                />
              </label>
              <div className="mt-1.5 min-w-0">
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingKey === "promo-image"}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.currentTarget.value = "";
                    void handleBannerUpload("promo-image", file, (url) =>
                      setForm((prev) => ({
                        ...prev,
                        promoBanner: { ...prev.promoBanner, imageUrl: url },
                      }))
                    );
                  }}
                  className="w-full max-w-full min-w-0 text-xs file:mr-2 file:rounded-md file:border file:border-[var(--line)] file:bg-white file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-[var(--green)]"
                />
                {uploadingKey === "promo-image" ? (
                  <p className="mt-1 text-[11px] font-medium text-[var(--muted)]">আপলোড হচ্ছে...</p>
                ) : uploadStatus["promo-image"] ? (
                  <p
                    className={`mt-1 text-[11px] font-medium ${
                      uploadStatus["promo-image"].type === "success"
                        ? "text-[#065f46]"
                        : "text-[#b42318]"
                    }`}
                  >
                    {uploadStatus["promo-image"].text}
                  </p>
                ) : null}
              </div>
            </div>
            <label className="block text-xs font-semibold text-[var(--ink)]">
              <span className="mb-1 block">লিংক</span>
              <input
                type="text"
                value={form.promoBanner.linkHref}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    promoBanner: { ...prev.promoBanner, linkHref: e.target.value },
                  }))
                }
                placeholder="/offers বা https://..."
                className="w-full rounded-lg border border-[var(--line)] px-3 py-2 font-mono text-xs"
              />
            </label>
          </div>
        </section>

        <section className="rounded-xl border border-[var(--line)] bg-white p-5">
          <h2 className="mb-3 text-base font-bold text-[var(--ink)]">লাইভ থাম্বনেইল প্রিভিউ</h2>
          <div className="flex flex-wrap gap-3">
            {form.heroBanners.map((item, idx) => (
              <div key={`prev-hero-${item.id || idx}`} className="flex flex-col items-center gap-1">
                <SafePreviewImage src={item.imageUrl} alt={item.title || `ব্যানার ${idx + 1}`} />
                <span className="max-w-28 truncate text-[11px] font-semibold text-[var(--muted)]">
                  হিরো #{idx + 1} {item.enabled ? "" : "(বন্ধ)"}
                </span>
              </div>
            ))}
            {form.categoryMedia.map((item, idx) => (
              <div key={`prev-cat-${item.id || idx}`} className="flex flex-col items-center gap-1">
                <SafePreviewImage src={item.thumbnailUrl} alt={item.name || `ক্যাটাগরি ${idx + 1}`} />
                <span className="max-w-28 truncate text-[11px] font-semibold text-[var(--muted)]">
                  {item.name || `ক্যাটাগরি #${idx + 1}`} {item.enabled ? "" : "(বন্ধ)"}
                </span>
              </div>
            ))}
            {form.promoBanner.imageUrl ? (
              <div className="flex flex-col items-center gap-1">
                <SafePreviewImage
                  src={form.promoBanner.imageUrl}
                  alt={form.promoBanner.title || "প্রোমো ব্যানার"}
                />
                <span className="max-w-28 truncate text-[11px] font-semibold text-[var(--muted)]">
                  প্রোমো {form.promoBanner.enabled ? "" : "(বন্ধ)"}
                </span>
              </div>
            ) : null}
            {form.heroBanners.length === 0 &&
            form.categoryMedia.length === 0 &&
            !form.promoBanner.imageUrl ? (
              <p className="text-xs text-[var(--muted)]">
                ইমেজ URL যুক্ত করলে এখানে লাইভ থাম্বনেইল প্রিভিউ দেখাবে।
              </p>
            ) : null}
          </div>
        </section>
      </div>

      <div className="mt-6 flex items-center gap-3">
        <Button variant="primary" disabled={busy} onClick={handleSave}>
          {busy ? "সংরক্ষণ হচ্ছে..." : "মিডিয়া সেটিংস সংরক্ষণ করুন"}
        </Button>
      </div>
    </main>
  );
}
