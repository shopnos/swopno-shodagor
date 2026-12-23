"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/auth-provider";
import { auth } from "@/lib/firebase/client";
import { Button } from "@/components/ui/button";

type ProductCategoryItem = {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  enabled: boolean;
  sortOrder: number;
};

function slugifyCategory(name: string): string {
  const cleaned = name
    .normalize("NFC")
    .trim()
    .toLowerCase()
    .replace(/[\s_/]+/g, "-")
    .replace(/[^\p{L}\p{M}\p{N}-]+/gu, "")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "category";
}

function makeId(name: string, existingIds: Set<string>): string {
  const base = slugifyCategory(name);
  if (!existingIds.has(base)) {
    existingIds.add(base);
    return base;
  }
  let n = 2;
  while (existingIds.has(`${base}-${n}`)) n += 1;
  const id = `${base}-${n}`;
  existingIds.add(id);
  return id;
}

export default function CategorySettingsPage() {
  const { user, loading } = useAuth();
  const [categories, setCategories] = useState<ProductCategoryItem[]>([]);
  const [singleName, setSingleName] = useState("");
  const [singleParentId, setSingleParentId] = useState("");
  const [bulkText, setBulkText] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const apiCall = useCallback(async (method = "GET", body?: unknown) => {
    if (!auth?.currentUser) throw new Error("আবার Admin account দিয়ে লগইন করুন।");
    const token = await auth.currentUser.getIdToken();
    const res = await fetch("/api/admin/settings/categories", {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "অনুরোধ সম্পন্ন হয়নি।");
    return data as { categories?: ProductCategoryItem[] };
  }, []);

  useEffect(() => {
    if (!user || (user.role !== "super_admin" && user.role !== "manager")) return;
    let active = true;
    void (async () => {
      try {
        const data = await apiCall("GET");
        if (active && Array.isArray(data.categories)) {
          setCategories(data.categories);
        }
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "ক্যাটাগরি লোড করা যায়নি।");
      }
    })();
    return () => {
      active = false;
    };
  }, [user, apiCall]);

  const rootCategories = useMemo(
    () => categories.filter((c) => c.parentId === null).sort((a, b) => a.sortOrder - b.sortOrder),
    [categories]
  );

  const subByParent = useMemo(() => {
    const map = new Map<string, ProductCategoryItem[]>();
    for (const c of categories) {
      if (!c.parentId) continue;
      const list = map.get(c.parentId) ?? [];
      list.push(c);
      map.set(c.parentId, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.sortOrder - b.sortOrder);
    }
    return map;
  }, [categories]);

  function handleAddSingle() {
    const trimmed = singleName.trim();
    if (!trimmed) {
      setError("ক্যাটাগরির নাম লিখুন।");
      return;
    }
    setError("");
    setMessage("");
    setCategories((prev) => {
      const used = new Set(prev.map((c) => c.id));
      const next: ProductCategoryItem = {
        id: makeId(trimmed, used),
        name: trimmed,
        slug: slugifyCategory(trimmed),
        parentId: singleParentId || null,
        enabled: true,
        sortOrder: prev.length,
      };
      return [...prev, next];
    });
    setSingleName("");
  }

  function handleAddBulk() {
    const lines = bulkText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    if (!lines.length) {
      setError("বাল্ক যোগ করার জন্য অন্তত একটি লাইন লিখুন।");
      return;
    }
    setError("");
    setMessage("");
    setCategories((prev) => {
      const next = [...prev];
      const used = new Set(next.map((c) => c.id));
      const findRoot = (name: string) =>
        next.find(
          (c) => c.parentId === null && c.name.trim().toLowerCase() === name.toLowerCase()
        );
      const findSub = (parentId: string, name: string) =>
        next.find(
          (c) => c.parentId === parentId && c.name.trim().toLowerCase() === name.toLowerCase()
        );

      for (const line of lines) {
        const parts = line
          .split(">")
          .map((p) => p.trim())
          .filter(Boolean);
        if (!parts.length) continue;

        const rootName = parts[0];
        let root = findRoot(rootName);
        if (!root) {
          root = {
            id: makeId(rootName, used),
            name: rootName,
            slug: slugifyCategory(rootName),
            parentId: null,
            enabled: true,
            sortOrder: next.length,
          };
          next.push(root);
        }

        if (parts.length > 1) {
          const subName = parts.slice(1).join(" > ");
          if (!findSub(root.id, subName)) {
            next.push({
              id: makeId(subName, used),
              name: subName,
              slug: slugifyCategory(subName),
              parentId: root.id,
              enabled: true,
              sortOrder: next.length,
            });
          }
        }
      }
      return next;
    });
    setBulkText("");
    setMessage("বাল্ক ক্যাটাগরি তালিকায় যুক্ত হয়েছে। সংরক্ষণ করতে নিচের বাটনে ক্লিক করুন।");
  }

  function handleToggle(id: string) {
    setCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, enabled: !c.enabled } : c))
    );
  }

  function handleDelete(id: string) {
    setCategories((prev) => prev.filter((c) => c.id !== id && c.parentId !== id));
  }

  async function handleSave() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const normalized = categories.map((c, i) => ({ ...c, sortOrder: i }));
      const data = await apiCall("PUT", { categories: normalized });
      if (Array.isArray(data.categories)) setCategories(data.categories);
      setMessage("ক্যাটাগরি সফলভাবে সংরক্ষণ করা হয়েছে।");
    } catch (e) {
      setError(e instanceof Error ? e.message : "ক্যাটাগরি সংরক্ষণ করা যায়নি।");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12 text-center text-sm text-[var(--muted)]">
        ক্যাটাগরি সেটিংস লোড হচ্ছে...
      </main>
    );
  }

  if (!user || (user.role !== "super_admin" && user.role !== "manager")) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-xl border border-[#f2c6c2] bg-white p-6 text-center">
          <h1 className="text-lg font-bold text-[#b42318]">অনুমতি নেই</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">শুধু Super Admin ও Manager ক্যাটাগরি পরিবর্তন করতে পারবেন।</p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--green)]">প্রোডাক্ট ক্যাটাগরি ও সাব-ক্যাটাগরি</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">একক বা বাল্কভাবে ক্যাটাগরি যোগ করুন, চালু/বন্ধ করুন ও সংরক্ষণ করুন।</p>
        </div>
        <Link
          href="/admin/settings"
          className="rounded-lg border border-[var(--line)] bg-white px-4 py-2 text-xs font-semibold text-[var(--green)] hover:bg-[var(--cream)]"
        >
          ← সেটিংস হাব
        </Link>
      </div>

      {error && <p role="alert" className="rounded-lg border border-[#f2c6c2] bg-[#fef3f2] px-4 py-2.5 text-sm text-[#b42318]">{error}</p>}
      {message && <p role="status" className="rounded-lg border border-[#b7e4c7] bg-[#e3f5ec] px-4 py-2.5 text-sm text-[#065f46]">{message}</p>}

      <section className="rounded-xl border border-[var(--line)] bg-white p-5">
        <h2 className="text-base font-bold text-[var(--ink)]">একক ক্যাটাগরি / সাব-ক্যাটাগরি যোগ করুন</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <label className="text-xs font-semibold text-[var(--muted)]">
            নাম
            <input
              className="mt-1 w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm text-[var(--ink)]"
              value={singleName}
              onChange={(e) => setSingleName(e.target.value)}
              placeholder="যেমন: পাঞ্জাবি বা কটন পাঞ্জাবি"
            />
          </label>
          <label className="text-xs font-semibold text-[var(--muted)]">
            প্যারেন্ট ক্যাটাগরি
            <select
              className="mt-1 w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm text-[var(--ink)]"
              value={singleParentId}
              onChange={(e) => setSingleParentId(e.target.value)}
            >
              <option value="">মূল ক্যাটাগরি</option>
              {rootCategories.map((root) => (
                <option key={root.id} value={root.id}>{root.name}</option>
              ))}
            </select>
          </label>
          <div className="flex items-end">
            <Button type="button" variant="primary" onClick={handleAddSingle}>যোগ করুন</Button>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-[var(--line)] bg-white p-5">
        <h2 className="text-base font-bold text-[var(--ink)]">বাল্ক ক্যাটাগরি যোগ করুন</h2>
        <p className="mt-1 text-xs text-[var(--muted)]">প্রতি লাইনে একটি ক্যাটাগরি লিখুন। সাব-ক্যাটাগরির জন্য &gt; চিহ্ন ব্যবহার করুন (যেমন: পাঞ্জাবি &gt; কটন পাঞ্জাবি)।</p>
        <textarea
          className="mt-3 w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm text-[var(--ink)]"
          rows={5}
          value={bulkText}
          onChange={(e) => setBulkText(e.target.value)}
          placeholder={"পাঞ্জাবি\nপাঞ্জাবি > কটন পাঞ্জাবি\nপাঞ্জাবি > সিল্ক পাঞ্জাবি"}
        />
        <div className="mt-3">
          <Button type="button" variant="primary" onClick={handleAddBulk}>বাল্ক যোগ করুন</Button>
        </div>
      </section>

      <section className="rounded-xl border border-[var(--line)] bg-white p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[var(--ink)]">বর্তমান তালিকা ({categories.length})</h2>
        </div>

        {rootCategories.length === 0 ? (
          <p className="mt-4 text-sm text-[var(--muted)]">এখনো কোনো ক্যাটাগরি যোগ করা হয়নি।</p>
        ) : (
          <div className="mt-4 space-y-3">
            {rootCategories.map((root) => {
              const children = subByParent.get(root.id) ?? [];
              return (
                <div key={root.id} className="rounded-lg border border-[var(--line)] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[var(--ink)]">{root.name}</span>
                      <span className="text-xs text-[var(--muted)]">({root.slug})</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggle(root.id)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${root.enabled ? "bg-[#e3f5ec] text-[#065f46]" : "bg-[#f1ece2] text-[#5c6861]"}`}
                      >
                        {root.enabled ? "চালু" : "বন্ধ"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(root.id)}
                        className="rounded-lg border border-[#f2c6c2] px-2.5 py-1 text-xs font-semibold text-[#b42318]"
                      >
                        মুছে ফেলুন
                      </button>
                    </div>
                  </div>
                  {children.length > 0 && (
                    <div className="mt-2 space-y-1.5 border-l-2 border-[var(--line)] pl-4">
                      {children.map((sub) => (
                        <div key={sub.id} className="flex flex-wrap items-center justify-between gap-2 py-1">
                          <span className="text-sm text-[var(--ink)]">↳ {sub.name} <span className="text-xs text-[var(--muted)]">({sub.slug})</span></span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleToggle(sub.id)}
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${sub.enabled ? "bg-[#e3f5ec] text-[#065f46]" : "bg-[#f1ece2] text-[#5c6861]"}`}
                            >
                              {sub.enabled ? "চালু" : "বন্ধ"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(sub.id)}
                              className="rounded-lg border border-[#f2c6c2] px-2 py-0.5 text-xs font-semibold text-[#b42318]"
                            >
                              মুছে ফেলুন
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-5">
          <Button type="button" variant="primary" disabled={busy} onClick={handleSave}>
            {busy ? "সংরক্ষণ হচ্ছে..." : "পরিবর্তন সংরক্ষণ করুন"}
          </Button>
        </div>
      </section>
    </main>
  );
}
