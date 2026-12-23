import type { Firestore } from "firebase-admin/firestore";

export type ProductCategoryItem = {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  enabled: boolean;
  sortOrder: number;
};

export const MAX_CATEGORIES = 200;

export const categoryDefaults: ProductCategoryItem[] = [];

function normalizeString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeBoolean(value: unknown, fallback = true): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function normalizeSortOrder(value: unknown, fallback: number): number {
  const num = Number(value);
  return Number.isFinite(num) ? Math.floor(num) : fallback;
}

export function slugifyCategory(name: string): string {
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

function makeUniqueId(base: string, used: Set<string>): string {
  const candidate = base || "cat";
  if (!used.has(candidate)) {
    used.add(candidate);
    return candidate;
  }
  let suffix = 2;
  while (used.has(`${candidate}-${suffix}`)) {
    suffix += 1;
  }
  const unique = `${candidate}-${suffix}`;
  used.add(unique);
  return unique;
}

export function validateCategories(
  input: unknown
): { ok: true; data: ProductCategoryItem[] } | { ok: false; error: string } {
  const rawList = Array.isArray(input)
    ? input
    : input && typeof input === "object" && "categories" in input
      ? (input as { categories: unknown }).categories
      : null;

  if (!Array.isArray(rawList)) {
    return { ok: false, error: "সঠিক ক্যাটাগরি তালিকা পাঠান।" };
  }

  if (rawList.length > MAX_CATEGORIES) {
    return {
      ok: false,
      error: `সর্বোচ্চ ${MAX_CATEGORIES}টি ক্যাটাগরি যোগ করা যাবে।`,
    };
  }

  const usedIds = new Set<string>();
  const draft: ProductCategoryItem[] = [];

  for (let i = 0; i < rawList.length; i += 1) {
    const item = rawList[i];
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return {
        ok: false,
        error: `ক্যাটাগরি #${i + 1} এর তথ্য সঠিক নয়।`,
      };
    }

    const r = item as Record<string, unknown>;
    const name = normalizeString(r.name);
    if (!name) {
      return {
        ok: false,
        error: `ক্যাটাগরি #${i + 1}: নাম খালি রাখা যাবে না।`,
      };
    }

    const rawId = normalizeString(r.id);
    const slug = slugifyCategory(normalizeString(r.slug) || name);
    const id = makeUniqueId(rawId || slug, usedIds);
    const rawParentId = normalizeString(r.parentId);

    draft.push({
      id,
      name,
      slug,
      parentId: rawParentId || null,
      enabled: normalizeBoolean(r.enabled, true),
      sortOrder: normalizeSortOrder(r.sortOrder, i),
    });
  }

  const byId = new Map<string, ProductCategoryItem>();
  for (const cat of draft) {
    byId.set(cat.id, cat);
  }

  const cleaned: ProductCategoryItem[] = draft.map((cat) => {
    if (!cat.parentId || cat.parentId === cat.id) {
      return { ...cat, parentId: null };
    }
    const parent = byId.get(cat.parentId);
    if (!parent || parent.parentId !== null) {
      return { ...cat, parentId: null };
    }
    return cat;
  });

  cleaned.sort((a, b) => a.sortOrder - b.sortOrder);

  return { ok: true, data: cleaned };
}

export async function readCategories(db: Firestore): Promise<ProductCategoryItem[]> {
  try {
    const snap = await db.collection("settings").doc("categories").get();
    if (!snap.exists) return categoryDefaults;
    const raw = snap.data();
    const result = validateCategories(raw);
    return result.ok ? result.data : categoryDefaults;
  } catch {
    return categoryDefaults;
  }
}

export async function writeCategories(
  db: Firestore,
  categories: ProductCategoryItem[],
  actorUid: string
): Promise<void> {
  const now = new Date();
  const batch = db.batch();
  batch.set(
    db.collection("settings").doc("categories"),
    {
      categories,
      status: "published",
      updatedAt: now,
      updatedBy: actorUid,
    },
    { merge: true }
  );
  batch.set(db.collection("auditLogs").doc(), {
    action: "categories_updated",
    targetType: "settings",
    targetId: "categories",
    actorUid,
    createdAt: now,
  });
  await batch.commit();
}
