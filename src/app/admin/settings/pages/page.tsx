"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getAuth } from "firebase/auth";
import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";

type CustomPageItem = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  body: string;
  accentColor: string;
  bgColor: string;
  ctaLabel: string;
  ctaHref: string;
  published: boolean;
};

type LandingPageItem = {
  id: string;
  slug: string;
  productId: string;
  productSlug: string;
  headline: string;
  description: string;
  highlights: string[];
  accentColor: string;
  bgColor: string;
  ctaLabel: string;
  published: boolean;
};

type StoreProductOption = {
  id: string;
  slug: string;
  name: string;
};

type ActiveTab = "custom" | "landing";

const DEFAULT_ACCENT = "#0f5132";
const DEFAULT_BG = "#faf7f2";

function makeSlug(value: string): string {
  return value
    .normalize("NFC")
    .trim()
    .toLowerCase()
    .replace(/[\s_/]+/g, "-")
    .replace(/[^\p{L}\p{M}\p{N}-]+/gu, "")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeProducts(raw: unknown): StoreProductOption[] {
  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === "object"
      ? Array.isArray((raw as { products?: unknown }).products)
        ? (raw as { products: unknown[] }).products
        : Array.isArray((raw as { items?: unknown }).items)
          ? (raw as { items: unknown[] }).items
          : []
      : [];

  return list
    .map((entry): StoreProductOption | null => {
      if (!entry || typeof entry !== "object") return null;
      const item = entry as Record<string, unknown>;
      const id = typeof item.id === "string" ? item.id.trim() : "";
      if (!id) return null;
      const slug = typeof item.slug === "string" ? item.slug.trim() : "";
      const name =
        typeof item.name === "string" && item.name.trim()
          ? item.name.trim()
          : typeof item.title === "string" && item.title.trim()
            ? item.title.trim()
            : id;
      return { id, slug, name };
    })
    .filter((item): item is StoreProductOption => item !== null);
}

async function getBearerToken(): Promise<string | null> {
  const currentUser = getAuth().currentUser;
  if (!currentUser) return null;
  return currentUser.getIdToken();
}

export default function AdminPageBuilderSettingsPage() {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<ActiveTab>("custom");
  const [customPages, setCustomPages] = useState<CustomPageItem[]>([]);
  const [landingPages, setLandingPages] = useState<LandingPageItem[]>([]);
  const [products, setProducts] = useState<StoreProductOption[]>([]);
  const [fetching, setFetching] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canAccess =
    !!user && (user.role === "super_admin" || user.role === "manager");

  useEffect(() => {
    if (loading || !canAccess) return;

    let cancelled = false;

    async function loadData() {
      try {
        const token = await getBearerToken();
        const headers: HeadersInit = token
          ? { Authorization: `Bearer ${token}` }
          : {};

        const [pagesRes, productsRes] = await Promise.all([
          fetch("/api/admin/settings/pages", {
            headers,
            cache: "no-store",
          }),
          fetch("/api/store/products", { cache: "no-store" }),
        ]);

        if (!cancelled) {
          if (pagesRes.ok) {
            const data = (await pagesRes.json()) as {
              customPages?: CustomPageItem[];
              landingPages?: LandingPageItem[];
            };
            setCustomPages(
              Array.isArray(data.customPages) ? data.customPages : []
            );
            setLandingPages(
              Array.isArray(data.landingPages) ? data.landingPages : []
            );
          } else {
            const errBody = (await pagesRes.json().catch(() => ({}))) as {
              error?: string;
            };
            setError(errBody.error || "পেজ সেটিংস লোড করা যায়নি।");
          }

          if (productsRes.ok) {
            const prodData: unknown = await productsRes.json();
            setProducts(normalizeProducts(prodData));
          }
        }
      } catch {
        if (!cancelled) {
          setError("সার্ভারের সাথে সংযোগ করা যায়নি।");
        }
      } finally {
        if (!cancelled) {
          setFetching(false);
        }
      }
    }

    void loadData();

    return () => {
      cancelled = true;
    };
  }, [loading, canAccess]);

  function addCustomPage() {
    const id = `page-${Date.now()}`;
    setCustomPages((prev) => [
      ...prev,
      {
        id,
        slug: "",
        title: "",
        subtitle: "",
        body: "",
        accentColor: DEFAULT_ACCENT,
        bgColor: DEFAULT_BG,
        ctaLabel: "",
        ctaHref: "",
        published: false,
      },
    ]);
  }

  function updateCustomPage(index: number, patch: Partial<CustomPageItem>) {
    setCustomPages((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item))
    );
  }

  function removeCustomPage(index: number) {
    setCustomPages((prev) => prev.filter((_, idx) => idx !== index));
  }

  function addLandingPage() {
    const id = `lp-${Date.now()}`;
    setLandingPages((prev) => [
      ...prev,
      {
        id,
        slug: "",
        productId: "",
        productSlug: "",
        headline: "",
        description: "",
        highlights: [],
        accentColor: DEFAULT_ACCENT,
        bgColor: DEFAULT_BG,
        ctaLabel: "এখনই অর্ডার করুন",
        published: false,
      },
    ]);
  }

  function updateLandingPage(index: number, patch: Partial<LandingPageItem>) {
    setLandingPages((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item))
    );
  }

  function removeLandingPage(index: number) {
    setLandingPages((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSave() {
    setSaving(true);
    setMessage(null);
    setError(null);

    try {
      const token = await getBearerToken();
      if (!token) {
        setError("লগইন সেশন পাওয়া যায়নি। আবার লগইন করুন।");
        return;
      }

      const payload = {
        customPages: customPages.map((item) => ({
          ...item,
          slug: makeSlug(item.slug || item.title),
        })),
        landingPages: landingPages.map((item) => ({
          ...item,
          slug: makeSlug(item.slug || item.headline),
        })),
      };

      const res = await fetch("/api/admin/settings/pages", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const body = (await res.json().catch(() => ({}))) as {
        error?: string;
        customPages?: CustomPageItem[];
        landingPages?: LandingPageItem[];
      };

      if (!res.ok) {
        setError(body.error || "পেজ সংরক্ষণ করা যায়নি।");
        return;
      }

      if (Array.isArray(body.customPages)) setCustomPages(body.customPages);
      if (Array.isArray(body.landingPages)) setLandingPages(body.landingPages);
      setMessage("পেজ ও ল্যান্ডিং পেজ সফলভাবে সংরক্ষণ করা হয়েছে।");
    } catch {
      setError("সংরক্ষণের সময় সমস্যা হয়েছে।");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-12 text-center text-sm text-[var(--muted)]">
        লোড হচ্ছে...
      </main>
    );
  }

  if (!canAccess) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-xl border border-[#f2c6c2] bg-white p-6 text-center">
          <h1 className="text-lg font-bold text-[#b42318]">অনুমতি নেই</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            শুধু Super Admin ও Manager পেজ বিল্ডার ব্যবহার করতে পারবেন।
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
            পেজ ও ল্যান্ডিং পেজ বিল্ডার
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            কোনো কোডিং ছাড়াই কাস্টম সাধারণ পেজ ও প্রোডাক্ট ল্যান্ডিং পেজ তৈরি ও প্রকাশ করুন।
          </p>
        </div>
        <Link
          href="/admin/settings"
          className="rounded-lg border border-[var(--line)] bg-white px-4 py-2 text-xs font-semibold text-[var(--green)] hover:bg-[var(--cream)]"
        >
          ← সেটিংস
        </Link>
      </div>

      {message ? (
        <div className="mb-4 rounded-xl border border-[#abefc6] bg-[#ecfdf3] px-4 py-3 text-sm font-medium text-[#067647]">
          {message}
        </div>
      ) : null}

      {error ? (
        <div className="mb-4 rounded-xl border border-[#fecdca] bg-[#fef3f2] px-4 py-3 text-sm font-medium text-[#b42318]">
          {error}
        </div>
      ) : null}

      <div className="mb-6 flex flex-wrap gap-2 border-b border-[var(--line)] pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("custom")}
          className={`rounded-lg px-4 py-2 text-sm font-bold transition ${
            activeTab === "custom"
              ? "bg-[var(--green)] text-white"
              : "border border-[var(--line)] bg-white text-[var(--ink)] hover:bg-[var(--cream)]"
          }`}
        >
          সাধারণ পেজ ({customPages.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("landing")}
          className={`rounded-lg px-4 py-2 text-sm font-bold transition ${
            activeTab === "landing"
              ? "bg-[var(--green)] text-white"
              : "border border-[var(--line)] bg-white text-[var(--ink)] hover:bg-[var(--cream)]"
          }`}
        >
          প্রোডাক্ট ল্যান্ডিং পেজ ({landingPages.length})
        </button>
      </div>

      {fetching ? (
        <div className="rounded-xl border border-[var(--line)] bg-white p-8 text-center text-sm text-[var(--muted)]">
          পেজের তথ্য লোড হচ্ছে...
        </div>
      ) : activeTab === "custom" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[var(--muted)]">
              প্রকাশিত পেজগুলো <code>/p/[slug]</code> লিংকে দেখা যাবে।
            </p>
            <button
              type="button"
              onClick={addCustomPage}
              className="rounded-lg border border-[var(--green)] bg-white px-3.5 py-2 text-xs font-bold text-[var(--green)] hover:bg-[var(--cream)]"
            >
              + নতুন সাধারণ পেজ
            </button>
          </div>

          {customPages.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--line)] bg-white p-8 text-center text-sm text-[var(--muted)]">
              এখনো কোনো সাধারণ পেজ তৈরি করা হয়নি।
            </div>
          ) : (
            customPages.map((page, index) => {
              const previewSlug = makeSlug(page.slug || page.title);
              return (
                <section
                  key={page.id}
                  className="space-y-4 rounded-xl border border-[var(--line)] bg-white p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-sm font-bold text-[var(--ink)]">
                      সাধারণ পেজ #{index + 1}
                    </h2>
                    <div className="flex items-center gap-3">
                      {previewSlug && page.published ? (
                        <Link
                          href={`/p/${encodeURIComponent(previewSlug)}`}
                          target="_blank"
                          className="text-xs font-semibold text-[var(--green2)] underline"
                        >
                          /p/{previewSlug} দেখুন ↗
                        </Link>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => removeCustomPage(index)}
                        className="text-xs font-semibold text-[#b42318] hover:underline"
                      >
                        মুছুন
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-xs font-semibold text-[var(--ink)]">
                      শিরোনাম
                      <input
                        type="text"
                        value={page.title}
                        onChange={(e) =>
                          updateCustomPage(index, { title: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm font-normal"
                        placeholder="যেমন: আমাদের সম্পর্কে"
                      />
                    </label>
                    <label className="block text-xs font-semibold text-[var(--ink)]">
                      Slug
                      <input
                        type="text"
                        value={page.slug}
                        onChange={(e) =>
                          updateCustomPage(index, { slug: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm font-normal"
                        placeholder="যেমন: about-us"
                      />
                    </label>
                  </div>

                  <label className="block text-xs font-semibold text-[var(--ink)]">
                    সাবটাইটেল (ঐচ্ছিক)
                    <input
                      type="text"
                      value={page.subtitle}
                      onChange={(e) =>
                        updateCustomPage(index, { subtitle: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm font-normal"
                    />
                  </label>

                  <label className="block text-xs font-semibold text-[var(--ink)]">
                    মূল লেখা
                    <textarea
                      rows={4}
                      value={page.body}
                      onChange={(e) =>
                        updateCustomPage(index, { body: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm font-normal"
                      placeholder="এখানে পেজের বিস্তারিত লেখা লিখুন..."
                    />
                  </label>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <label className="block text-xs font-semibold text-[var(--ink)]">
                      অ্যাকসেন্ট রঙ
                      <div className="mt-1 flex items-center gap-2">
                        <input
                          type="color"
                          value={page.accentColor}
                          onChange={(e) =>
                            updateCustomPage(index, {
                              accentColor: e.target.value,
                            })
                          }
                          className="h-9 w-12 cursor-pointer rounded border border-[var(--line)]"
                        />
                        <input
                          type="text"
                          value={page.accentColor}
                          onChange={(e) =>
                            updateCustomPage(index, {
                              accentColor: e.target.value,
                            })
                          }
                          className="w-full rounded-lg border border-[var(--line)] px-2.5 py-2 text-xs font-normal"
                        />
                      </div>
                    </label>
                    <label className="block text-xs font-semibold text-[var(--ink)]">
                      ব্যাকগ্রাউন্ড রঙ
                      <div className="mt-1 flex items-center gap-2">
                        <input
                          type="color"
                          value={page.bgColor}
                          onChange={(e) =>
                            updateCustomPage(index, { bgColor: e.target.value })
                          }
                          className="h-9 w-12 cursor-pointer rounded border border-[var(--line)]"
                        />
                        <input
                          type="text"
                          value={page.bgColor}
                          onChange={(e) =>
                            updateCustomPage(index, { bgColor: e.target.value })
                          }
                          className="w-full rounded-lg border border-[var(--line)] px-2.5 py-2 text-xs font-normal"
                        />
                      </div>
                    </label>
                    <label className="block text-xs font-semibold text-[var(--ink)]">
                      বাটন টেক্সট
                      <input
                        type="text"
                        value={page.ctaLabel}
                        onChange={(e) =>
                          updateCustomPage(index, { ctaLabel: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm font-normal"
                        placeholder="যেমন: পণ্য দেখুন"
                      />
                    </label>
                    <label className="block text-xs font-semibold text-[var(--ink)]">
                      বাটন লিংক
                      <input
                        type="text"
                        value={page.ctaHref}
                        onChange={(e) =>
                          updateCustomPage(index, { ctaHref: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm font-normal"
                        placeholder="/products বা https://..."
                      />
                    </label>
                  </div>

                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[var(--ink)]">
                    <input
                      type="checkbox"
                      checked={page.published}
                      onChange={(e) =>
                        updateCustomPage(index, { published: e.target.checked })
                      }
                      className="h-4 w-4 rounded border-[var(--line)]"
                    />
                    প্রকাশ করুন (Publish)
                  </label>
                </section>
              );
            })
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[var(--muted)]">
              প্রকাশিত ল্যান্ডিং পেজগুলো <code>/lp/[slug]</code> লিংকে দেখা যাবে।
            </p>
            <button
              type="button"
              onClick={addLandingPage}
              className="rounded-lg border border-[var(--green)] bg-white px-3.5 py-2 text-xs font-bold text-[var(--green)] hover:bg-[var(--cream)]"
            >
              + নতুন ল্যান্ডিং পেজ
            </button>
          </div>

          {landingPages.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--line)] bg-white p-8 text-center text-sm text-[var(--muted)]">
              এখনো কোনো প্রোডাক্ট ল্যান্ডিং পেজ তৈরি করা হয়নি।
            </div>
          ) : (
            landingPages.map((page, index) => {
              const previewSlug = makeSlug(page.slug || page.headline);
              return (
                <section
                  key={page.id}
                  className="space-y-4 rounded-xl border border-[var(--line)] bg-white p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-sm font-bold text-[var(--ink)]">
                      ল্যান্ডিং পেজ #{index + 1}
                    </h2>
                    <div className="flex items-center gap-3">
                      {previewSlug && page.published ? (
                        <Link
                          href={`/lp/${encodeURIComponent(previewSlug)}`}
                          target="_blank"
                          className="text-xs font-semibold text-[var(--green2)] underline"
                        >
                          /lp/{previewSlug} দেখুন ↗
                        </Link>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => removeLandingPage(index)}
                        className="text-xs font-semibold text-[#b42318] hover:underline"
                      >
                        মুছুন
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-xs font-semibold text-[var(--ink)]">
                      প্রোডাক্ট নির্বাচন (ড্রপডাউন)
                      <select
                        value={page.productId}
                        onChange={(e) => {
                          const selectedId = e.target.value;
                          const matched = products.find(
                            (item) => item.id === selectedId
                          );
                          updateLandingPage(index, {
                            productId: selectedId,
                            productSlug: matched ? matched.slug : "",
                          });
                        }}
                        className="mt-1 w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm font-normal"
                      >
                        <option value="">প্রোডাক্ট নির্বাচন করুন</option>
                        {products.map((prod) => (
                          <option key={prod.id} value={prod.id}>
                            {prod.name} ({prod.id})
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block text-xs font-semibold text-[var(--ink)]">
                      ম্যানুয়াল প্রোডাক্ট ID
                      <input
                        type="text"
                        value={page.productId}
                        onChange={(e) =>
                          updateLandingPage(index, {
                            productId: e.target.value,
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm font-normal"
                        placeholder="প্রোডাক্ট ID লিখুন"
                      />
                    </label>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-xs font-semibold text-[var(--ink)]">
                      হেডলাইন
                      <input
                        type="text"
                        value={page.headline}
                        onChange={(e) =>
                          updateLandingPage(index, { headline: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm font-normal"
                        placeholder="যেমন: ১০০% খাঁটি প্রাকৃতিক মধু"
                      />
                    </label>
                    <label className="block text-xs font-semibold text-[var(--ink)]">
                      Slug
                      <input
                        type="text"
                        value={page.slug}
                        onChange={(e) =>
                          updateLandingPage(index, { slug: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm font-normal"
                        placeholder="যেমন: pure-honey-offer"
                      />
                    </label>
                  </div>

                  <label className="block text-xs font-semibold text-[var(--ink)]">
                    বিবরণ
                    <textarea
                      rows={3}
                      value={page.description}
                      onChange={(e) =>
                        updateLandingPage(index, {
                          description: e.target.value,
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm font-normal"
                    />
                  </label>

                  <label className="block text-xs font-semibold text-[var(--ink)]">
                    মূল বৈশিষ্ট্য (প্রতি লাইনে একটি করে)
                    <textarea
                      rows={4}
                      value={page.highlights.join("\n")}
                      onChange={(e) =>
                        updateLandingPage(index, {
                          highlights: e.target.value
                            .split("\n")
                            .map((line) => line.trim()),
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm font-normal"
                      placeholder={"সম্পূর্ণ প্রাকৃতিক\nক্যাশ অন ডেলিভারি\nদ্রুত ডেলিভারি"}
                    />
                  </label>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <label className="block text-xs font-semibold text-[var(--ink)]">
                      অ্যাকসেন্ট রঙ
                      <div className="mt-1 flex items-center gap-2">
                        <input
                          type="color"
                          value={page.accentColor}
                          onChange={(e) =>
                            updateLandingPage(index, {
                              accentColor: e.target.value,
                            })
                          }
                          className="h-9 w-12 cursor-pointer rounded border border-[var(--line)]"
                        />
                        <input
                          type="text"
                          value={page.accentColor}
                          onChange={(e) =>
                            updateLandingPage(index, {
                              accentColor: e.target.value,
                            })
                          }
                          className="w-full rounded-lg border border-[var(--line)] px-2.5 py-2 text-xs font-normal"
                        />
                      </div>
                    </label>
                    <label className="block text-xs font-semibold text-[var(--ink)]">
                      ব্যাকগ্রাউন্ড রঙ
                      <div className="mt-1 flex items-center gap-2">
                        <input
                          type="color"
                          value={page.bgColor}
                          onChange={(e) =>
                            updateLandingPage(index, {
                              bgColor: e.target.value,
                            })
                          }
                          className="h-9 w-12 cursor-pointer rounded border border-[var(--line)]"
                        />
                        <input
                          type="text"
                          value={page.bgColor}
                          onChange={(e) =>
                            updateLandingPage(index, {
                              bgColor: e.target.value,
                            })
                          }
                          className="w-full rounded-lg border border-[var(--line)] px-2.5 py-2 text-xs font-normal"
                        />
                      </div>
                    </label>
                    <label className="block text-xs font-semibold text-[var(--ink)]">
                      বাটন টেক্সট
                      <input
                        type="text"
                        value={page.ctaLabel}
                        onChange={(e) =>
                          updateLandingPage(index, { ctaLabel: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm font-normal"
                        placeholder="এখনই অর্ডার করুন"
                      />
                    </label>
                  </div>

                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[var(--ink)]">
                    <input
                      type="checkbox"
                      checked={page.published}
                      onChange={(e) =>
                        updateLandingPage(index, {
                          published: e.target.checked,
                        })
                      }
                      className="h-4 w-4 rounded border-[var(--line)]"
                    />
                    প্রকাশ করুন (Publish)
                  </label>
                </section>
              );
            })
          )}
        </div>
      )}

      <div className="mt-8 flex items-center justify-end gap-3 border-t border-[var(--line)] pt-5">
        <Button
          type="button"
          variant="primary"
          disabled={saving || fetching}
          onClick={() => void handleSave()}
        >
          {saving ? "সংরক্ষণ হচ্ছে..." : "পরিবর্তন সংরক্ষণ করুন"}
        </Button>
      </div>
    </main>
  );
}
