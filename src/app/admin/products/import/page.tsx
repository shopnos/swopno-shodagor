"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/auth-provider";
import { auth } from "@/lib/firebase/client";

type DetectedFormat = "native" | "woocommerce" | "generic" | "unknown";

type NormalizedColor = {
  id: string;
  name: string;
  price: number;
  salePrice?: number;
  stockQuantity: number;
  imageUrls: string[];
  sizes: Array<{
    id: string;
    size: string;
    price: number;
    salePrice?: number;
    costPrice?: number;
    stockQuantity: number;
  }>;
};

type NormalizedProduct = {
  name: string;
  productType: "simple" | "variable";
  sku: string;
  price: string;
  costPrice: string;
  stockQuantity: string;
  categoryName: string;
  shortDescription: string;
  description: string;
  salePrice: string;
  imageUrls: string;
  videoUrl: string;
  tags: string;
  colors: string;
};

const NATIVE_HEADERS = [
  "name",
  "productType",
  "sku",
  "price",
  "costPrice",
  "stockQuantity",
  "categoryName",
  "shortDescription",
  "description",
  "salePrice",
  "imageUrls",
  "videoUrl",
  "tags",
  "colors",
];

function parseClientCsv(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"' && clean[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (ch === "\r" && clean[i + 1] === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      i++;
    } else if (ch === "\r") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim().length > 0));
}

function escapeCsvCell(value: string): string {
  return '"' + String(value ?? "").replace(/"/g, '""') + '"';
}

function buildNativeCsv(items: NormalizedProduct[]): string {
  const lines = [NATIVE_HEADERS.map(escapeCsvCell).join(",")];
  for (const item of items) {
    lines.push(
      NATIVE_HEADERS.map((h) => escapeCsvCell(item[h as keyof NormalizedProduct] ?? "")).join(",")
    );
  }
  return lines.join("\r\n");
}

function stripHtml(raw: string): string {
  return raw
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6])>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;/gi, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function toNumber(raw: string, fallback = 0): number {
  const cleaned = raw.replace(/[^\d.-]/g, "");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : fallback;
}

function splitList(raw: string): string[] {
  return raw
    .split(/[|,]/)
    .map((x) => x.trim())
    .filter((x) => x.length > 0);
}

function pickPrimaryCategory(raw: string): string {
  if (!raw.trim()) return "";
  const parts = raw
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  const first = parts[0] || "";
  const leaf = first.split(">").map((s) => s.trim()).filter(Boolean);
  return leaf[leaf.length - 1] || first;
}

function findHeaderIndex(headers: string[], aliases: string[]): number {
  const norm = headers.map((h) => h.trim().toLowerCase());
  for (const a of aliases) {
    const idx = norm.indexOf(a.toLowerCase());
    if (idx !== -1) return idx;
  }
  return -1;
}

function parseUniversalCsv(rawText: string): {
  format: DetectedFormat;
  products: NormalizedProduct[];
  categories: string[];
  ignoredCount: number;
  note: string;
} {
  const rows = parseClientCsv(rawText);
  if (rows.length < 2) {
    return { format: "unknown", products: [], categories: [], ignoredCount: 0, note: "CSV-এ কোনো পণ্যের সারি পাওয়া যায়নি।" };
  }

  const headers = rows[0].map((h) => h.trim());
  const lower = headers.map((h) => h.toLowerCase());
  const body = rows.slice(1);

  const isNative = lower.includes("name") && lower.includes("producttype");
  const isWoo = lower.includes("type") && lower.includes("name") && (lower.includes("regular price") || lower.includes("parent") || lower.includes("categories"));

  const get = (r: string[], idx: number): string => (idx >= 0 && idx < r.length ? (r[idx] ?? "").trim() : "");

  if (isNative) {
    const col = (name: string) => findHeaderIndex(headers, [name]);
    const products: NormalizedProduct[] = body
      .map((r) => ({
        name: get(r, col("name")),
        productType: (get(r, col("productType")).toLowerCase() === "variable" ? "variable" : "simple") as "simple" | "variable",
        sku: get(r, col("sku")),
        price: get(r, col("price")),
        costPrice: get(r, col("costPrice")),
        stockQuantity: get(r, col("stockQuantity")),
        categoryName: get(r, col("categoryName")),
        shortDescription: get(r, col("shortDescription")),
        description: get(r, col("description")),
        salePrice: get(r, col("salePrice")),
        imageUrls: get(r, col("imageUrls")),
        videoUrl: get(r, col("videoUrl")),
        tags: get(r, col("tags")),
        colors: get(r, col("colors")),
      }))
      .filter((p) => p.name.length > 0);
    const categories = Array.from(new Set(products.map((p) => p.categoryName).filter(Boolean))).sort();
    const ignoredCount = Math.max(0, headers.length - NATIVE_HEADERS.length);
    return {
      format: "native",
      products,
      categories,
      ignoredCount,
      note: "Siyabah native CSV ফরম্যাট শনাক্ত হয়েছে।",
    };
  }

  if (isWoo) {
    const iId = findHeaderIndex(headers, ["id"]);
    const iType = findHeaderIndex(headers, ["type"]);
    const iSku = findHeaderIndex(headers, ["sku"]);
    const iName = findHeaderIndex(headers, ["name"]);
    const iShort = findHeaderIndex(headers, ["short description"]);
    const iDesc = findHeaderIndex(headers, ["description"]);
    const iStock = findHeaderIndex(headers, ["stock"]);
    const iInStock = findHeaderIndex(headers, ["in stock?"]);
    const iSale = findHeaderIndex(headers, ["sale price"]);
    const iReg = findHeaderIndex(headers, ["regular price"]);
    const iCat = findHeaderIndex(headers, ["categories"]);
    const iTags = findHeaderIndex(headers, ["tags"]);
    const iImg = findHeaderIndex(headers, ["images"]);
    const iParent = findHeaderIndex(headers, ["parent"]);

    const attrPairs: Array<{ nameIdx: number; valIdx: number }> = [];
    for (let n = 1; n <= 6; n++) {
      const ni = findHeaderIndex(headers, [`attribute ${n} name`]);
      const vi = findHeaderIndex(headers, [`attribute ${n} value(s)`]);
      if (ni !== -1 && vi !== -1) attrPairs.push({ nameIdx: ni, valIdx: vi });
    }

    const variationsByParent = new Map<string, string[][]>();
    for (const r of body) {
      if (get(r, iType).toLowerCase() !== "variation") continue;
      const pKey = get(r, iParent);
      if (!pKey) continue;
      const list = variationsByParent.get(pKey) ?? [];
      list.push(r);
      variationsByParent.set(pKey, list);
    }

    const products: NormalizedProduct[] = [];
    const allCats = new Set<string>();

    for (const r of body) {
      const pType = get(r, iType).toLowerCase();
      if (pType !== "simple" && pType !== "variable") continue;
      const name = get(r, iName);
      if (!name) continue;

      const rawCat = get(r, iCat);
      const primaryCat = pickPrimaryCategory(rawCat);
      for (const part of rawCat.split(",")) {
        const cleanPart = part.trim();
        if (cleanPart) allCats.add(cleanPart);
      }
      if (primaryCat) allCats.add(primaryCat);

      const imgs = splitList(get(r, iImg)).filter((u) => /^https?:\/\//i.test(u));
      const tags = splitList(get(r, iTags)).join("|");
      const shortDescription = stripHtml(get(r, iShort)).slice(0, 300);
      const description = stripHtml(get(r, iDesc)).slice(0, 4000);
      const baseSku = get(r, iSku) || `IMP-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

      if (pType === "simple") {
        const reg = toNumber(get(r, iReg), 0);
        const sale = toNumber(get(r, iSale), 0);
        const stockRaw = get(r, iStock);
        const stock = stockRaw !== "" ? Math.max(0, Math.floor(toNumber(stockRaw, 0))) : get(r, iInStock) === "1" ? 10 : 0;
        products.push({
          name,
          productType: "simple",
          sku: baseSku,
          price: String(reg > 0 ? reg : sale > 0 ? sale : 1),
          costPrice: "",
          stockQuantity: String(stock),
          categoryName: primaryCat || rawCat.split(",")[0]?.trim() || "সাধারণ",
          shortDescription,
          description,
          salePrice: sale > 0 && sale < reg ? String(sale) : "",
          imageUrls: imgs.join("|"),
          videoUrl: "",
          tags,
          colors: "",
        });
        continue;
      }

      const pid = get(r, iId);
      const psku = get(r, iSku);
      const childRows = [
        ...(pid ? variationsByParent.get(`id:${pid}`) ?? [] : []),
        ...(psku ? variationsByParent.get(psku) ?? [] : []),
      ];

      const colorMap = new Map<string, NormalizedColor>();
      for (const vr of childRows) {
        let colorName = "Default";
        let sizeName = "Standard";

        for (const pair of attrPairs) {
          const aName = get(vr, pair.nameIdx).toLowerCase();
          const aVal = get(vr, pair.valIdx);
          if (!aVal) continue;
          if (aName.includes("color") || aName.includes("colour") || aName.includes("রং") || aName.includes("কালার")) {
            colorName = aVal;
          } else if (aName.includes("size") || aName.includes("সাইজ") || aName.includes("weight") || aName.includes("ওজন")) {
            sizeName = aVal;
          } else if (colorName === "Default") {
            colorName = aVal;
          } else if (sizeName === "Standard") {
            sizeName = aVal;
          }
        }

        const vImgs = splitList(get(vr, iImg)).filter((u) => /^https?:\/\//i.test(u));
        const reg = Math.max(0, Math.round(toNumber(get(vr, iReg), 0)));
        const sale = Math.max(0, Math.round(toNumber(get(vr, iSale), 0)));
        const vStockRaw = get(vr, iStock);
        const vStock = vStockRaw !== "" ? Math.max(0, Math.round(toNumber(vStockRaw, 0))) : get(vr, iInStock) === "1" ? 10 : 0;
        const unitPrice = Math.max(0, Math.round(reg > 0 ? reg : sale > 0 ? sale : 1));
        const cleanSizeName = (sizeName || "Standard").trim().slice(0, 40) || "Standard";

        const existing = colorMap.get(colorName) ?? {
          id: "color-" + (colorMap.size + 1),
          name: colorName.slice(0, 80),
          price: unitPrice,
          stockQuantity: 0,
          imageUrls: vImgs.length > 0 ? vImgs : imgs.slice(0, 1),
          sizes: [],
        };
        if (vImgs.length > 0) {
          for (const u of vImgs) {
            if (!existing.imageUrls.includes(u)) existing.imageUrls.push(u);
          }
        }
        const sizeObj: NormalizedColor["sizes"][number] = {
          id: "size-" + (existing.sizes.length + 1),
          size: cleanSizeName,
          price: unitPrice,
          stockQuantity: vStock,
        };
        if (sale > 0 && sale < unitPrice) sizeObj.salePrice = sale;

        const dup = existing.sizes.find((s) => s.size === cleanSizeName);
        if (!dup) existing.sizes.push(sizeObj);
        colorMap.set(colorName, existing);
      }

      if (colorMap.size === 0) {
        const regRaw = toNumber(get(r, iReg), 1);
        const reg = Math.max(0, Math.round(regRaw > 0 ? regRaw : 1));
        colorMap.set("Default", {
          id: "color-1",
          name: "Default",
          price: reg,
          stockQuantity: 10,
          imageUrls: imgs.slice(0, 3),
          sizes: [{ id: "size-1", size: "Standard", price: reg, stockQuantity: 10 }],
        });
      }

      const rawTagWithCat = rawCat ? rawCat.split(",").map((c) => c.trim()).filter(Boolean) : [];
      const mergedTags = Array.from(new Set([...splitList(get(r, iTags)), ...rawTagWithCat])).slice(0, 12).join("|");
      const normalizedColors: NormalizedColor[] = Array.from(colorMap.values()).map((color) => {
        const sizes = color.sizes.slice(0, 100);
        const firstPrice = sizes.find((s) => Number.isFinite(s.price) && s.price >= 0)?.price ?? 1;
        const price = Math.max(0, Math.round(firstPrice));
        const stockQuantity = Math.max(0, Math.round(sizes.reduce((sum, s) => sum + (s.stockQuantity ?? 0), 0)));
        const firstSale = sizes[0]?.salePrice;
        const normalized: NormalizedColor = {
          id: color.id,
          name: color.name.slice(0, 80),
          price,
          stockQuantity,
          imageUrls: color.imageUrls.slice(0, 20),
          sizes,
        };
        if (firstSale !== undefined && firstSale >= 0 && firstSale < price) {
          normalized.salePrice = Math.max(0, Math.round(firstSale));
        }
        return normalized;
      });

      products.push({
        name,
        productType: "variable",
        sku: baseSku,
        price: "",
        costPrice: "",
        stockQuantity: "",
        categoryName: primaryCat || rawCat.split(",")[0]?.trim() || "সাধারণ",
        shortDescription,
        description,
        salePrice: "",
        imageUrls: imgs.join("|"),
        videoUrl: "",
        tags: mergedTags || tags,
        colors: JSON.stringify(normalizedColors),
      });
    }

    const usedCols = [iId, iType, iSku, iName, iShort, iDesc, iStock, iInStock, iSale, iReg, iCat, iTags, iImg, iParent].filter((x) => x !== -1).length + attrPairs.length * 2;
    return {
      format: "woocommerce",
      products,
      categories: Array.from(allCats).sort(),
      ignoredCount: Math.max(0, headers.length - usedCols),
      note: "WooCommerce / WordPress CSV শনাক্ত হয়েছে — ভ্যারিয়েশন, ছবি, দাম ও ক্যাটাগরি অটো-ম্যাপ করা হয়েছে।",
    };
  }

  // Generic / Shopify / Excel CSV fallback
  const iName = findHeaderIndex(headers, ["name", "title", "product name", "product_name", "পণ্যের নাম"]);
  const iSku = findHeaderIndex(headers, ["sku", "variant sku", "code", "product_code"]);
  const iPrice = findHeaderIndex(headers, ["price", "regular price", "variant price", "দাম", "sell price"]);
  const iSale = findHeaderIndex(headers, ["sale price", "compare at price", "variant compare at price", "discount price"]);
  const iCost = findHeaderIndex(headers, ["cost price", "cost", "purchase price"]);
  const iStock = findHeaderIndex(headers, ["stock", "stockquantity", "quantity", "qty", "variant inventory qty"]);
  const iCat = findHeaderIndex(headers, ["category", "categoryname", "categories", "type", "product type", "collection"]);
  const iShort = findHeaderIndex(headers, ["short description", "shortdescription", "summary"]);
  const iDesc = findHeaderIndex(headers, ["description", "body (html)", "body", "details"]);
  const iImg = findHeaderIndex(headers, ["imageurls", "images", "image", "image src", "image_url", "photo"]);
  const iTags = findHeaderIndex(headers, ["tags", "tag"]);

  if (iName === -1) {
    return { format: "unknown", products: [], categories: [], ignoredCount: headers.length, note: "পণ্যের নাম (name / title / product name) কলাম খুঁজে পাওয়া যায়নি।" };
  }

  const products: NormalizedProduct[] = body
    .map((r, idx): NormalizedProduct | null => {
      const name = get(r, iName);
      if (!name) return null;
      const reg = toNumber(get(r, iPrice), 1);
      const sale = toNumber(get(r, iSale), 0);
      const stock = Math.max(0, Math.floor(toNumber(get(r, iStock), 0)));
      const imgs = splitList(get(r, iImg)).filter((u) => /^https?:\/\//i.test(u));
      return {
        name,
        productType: "simple" as const,
        sku: get(r, iSku) || `IMP-${idx + 1}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
        price: String(reg > 0 ? reg : 1),
        costPrice: iCost !== -1 ? get(r, iCost) : "",
        stockQuantity: String(stock),
        categoryName: pickPrimaryCategory(get(r, iCat)) || "সাধারণ",
        shortDescription: stripHtml(get(r, iShort)).slice(0, 300),
        description: stripHtml(get(r, iDesc)).slice(0, 4000),
        salePrice: sale > 0 && sale < reg ? String(sale) : "",
        imageUrls: imgs.join("|"),
        videoUrl: "",
        tags: splitList(get(r, iTags)).join("|"),
        colors: "",
      };
    })
    .filter((p): p is NormalizedProduct => p !== null);

  const usedCount = [iName, iSku, iPrice, iSale, iCost, iStock, iCat, iShort, iDesc, iImg, iTags].filter((x) => x !== -1).length;
  return {
    format: "generic",
    products,
    categories: Array.from(new Set(products.map((p) => p.categoryName).filter(Boolean))).sort(),
    ignoredCount: Math.max(0, headers.length - usedCount),
    note: "সাধারণ / Shopify / Excel CSV শনাক্ত হয়েছে — দরকারি কলামগুলো অটো-ম্যাপ করা হয়েছে, বাকিগুলো বাদ দেওয়া হয়েছে।",
  };
}

export default function ImportProducts() {
  const { user, loading } = useAuth();
  const [rawCsv, setRawCsv] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [result, setResult] = useState<{ imported: number; errors: string[] } | null>(null);
  const [error, setError] = useState("");

  const parsed = useMemo(() => {
    if (!rawCsv.trim()) return null;
    return parseUniversalCsv(rawCsv);
  }, [rawCsv]);

  const filteredProducts = useMemo(() => {
    if (!parsed) return [];
    if (!categoryFilter) return parsed.products;
    const needle = categoryFilter.trim().toLowerCase();
    return parsed.products.filter(
      (p) =>
        p.categoryName.toLowerCase().includes(needle) ||
        p.tags.toLowerCase().includes(needle)
    );
  }, [parsed, categoryFilter]);

  async function submit() {
    if (filteredProducts.length === 0) return;
    setBusy(true);
    setError("");
    setResult(null);
    setProgress("");

    let totalImported = 0;
    const allErrors: string[] = [];

    try {
      const token = await auth!.currentUser!.getIdToken();
      const batchSize = 25;
      const totalBatches = Math.ceil(filteredProducts.length / batchSize);

      for (let i = 0; i < totalBatches; i++) {
        const chunk = filteredProducts.slice(i * batchSize, (i + 1) * batchSize);
        setProgress(`ব্যাচ ${i + 1}/${totalBatches} ইমপোর্ট হচ্ছে (${chunk.length}টি পণ্য)...`);
        const nativeCsv = buildNativeCsv(chunk);

        const r = await fetch("/api/admin/products/import", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + token,
          },
          body: JSON.stringify({ csv: nativeCsv }),
        });
        const d = await r.json();
        if (!r.ok) {
          allErrors.push(`ব্যাচ ${i + 1}: ${d.error || "Import ব্যর্থ।"}`);
        } else {
          totalImported += Number(d.imported ?? 0);
          if (Array.isArray(d.errors)) allErrors.push(...d.errors);
        }
      }

      setResult({ imported: totalImported, errors: allErrors });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Import ব্যর্থ।");
    } finally {
      setBusy(false);
      setProgress("");
    }
  }

  if (loading || !user) return <main className="p-8">অ্যাকাউন্ট যাচাই হচ্ছে...</main>;
  if (user.role !== "super_admin" && user.role !== "manager") {
    return <main className="p-8">অনুমতি নেই।</main>;
  }

  return (
    <main className="mx-auto max-w-4xl p-5">
      <Link href="/admin/products" className="text-sm font-semibold text-[#0b6844]">
        ← পণ্য ব্যবস্থাপনা
      </Link>
      <h1 className="mt-4 text-2xl font-bold">ইউনিভার্সাল CSV পণ্য Import</h1>
      <p className="mt-2 text-sm text-[#6d7a73]">
        WordPress / WooCommerce, Shopify, Excel বা যেকোনো ই-কমার্স থেকে Export করা CSV সরাসরি আপলোড করুন।
        দরকারি কলামগুলো অটো-শনাক্ত হবে, অপ্রয়োজনীয় কলাম বাদ যাবে, আর সব পণ্য <strong>Draft</strong> হিসেবে নিরাপদে সেভ হবে।
      </p>

      <div className="mt-4 rounded-xl border border-[#e6e9e2] bg-white p-4">
        <label className="block text-sm font-semibold">CSV ফাইল নির্বাচন করুন (সর্বোচ্চ ১৫ MB)</label>
        <input
          type="file"
          accept=".csv,text/csv"
          className="mt-2 block w-full text-sm"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            if (f.size > 15_000_000) {
              setError("CSV ফাইল সর্বোচ্চ ১৫ MB হতে পারবে।");
              return;
            }
            setError("");
            setResult(null);
            setCategoryFilter("");
            setRawCsv(await f.text());
          }}
        />
      </div>

      <textarea
        value={rawCsv}
        onChange={(e) => {
          setRawCsv(e.target.value);
          setResult(null);
        }}
        rows={6}
        placeholder="অথবা এখানে CSV টেক্সট পেস্ট করুন..."
        className="mt-4 w-full rounded-xl border border-[#e6e9e2] bg-white p-3 text-xs"
      />

      {parsed && (
        <section className="mt-4 rounded-xl border border-[#cbd8cf] bg-[#f7f8f5] p-4 text-sm">
          <p className="font-bold text-[#06452f]">{parsed.note}</p>
          <p className="mt-1 text-xs text-[#6d7a73]">
            মোট পাওয়া পণ্য: <strong>{parsed.products.length}টি</strong> · বাদ দেওয়া অপ্রয়োজনীয় কলাম: <strong>{parsed.ignoredCount}টি</strong>
          </p>

          {parsed.categories.length > 0 && (
            <div className="mt-3">
              <label className="block text-xs font-semibold">ক্যাটাগরি ফিল্টার (ঐচ্ছিক — শুধু নির্দিষ্ট কালেকশন ইমপোর্ট করতে):</label>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#cbd8cf] bg-white p-2 text-sm sm:w-80"
              >
                <option value="">সব ক্যাটাগরি ({parsed.products.length}টি)</option>
                {parsed.categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          )}

          {filteredProducts.length > 0 && (
            <div className="mt-3 max-h-48 overflow-auto rounded-lg border border-[#e6e9e2] bg-white p-2 text-xs">
              <p className="mb-1 font-semibold">প্রিভিউ (মোট নির্বাচিত: {filteredProducts.length}টি):</p>
              <ul className="space-y-1">
                {filteredProducts.slice(0, 20).map((p, i) => (
                  <li key={`${p.sku}-${i}`}>
                    {i + 1}. <strong>{p.name}</strong> ({p.productType}) — {p.categoryName}
                  </li>
                ))}
                {filteredProducts.length > 20 && (
                  <li className="text-[#6d7a73]">...আরও {filteredProducts.length - 20}টি পণ্য</li>
                )}
              </ul>
            </div>
          )}
        </section>
      )}

      {progress && <p className="mt-3 text-sm font-semibold text-[#0b6844]">{progress}</p>}
      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}
      {result && (
        <section className="mt-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm">
          <p className="font-bold text-green-800">Import হয়েছে: {result.imported}টি পণ্য (Draft)</p>
          {result.errors.length > 0 && (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-red-700">
              {result.errors.slice(0, 25).map((x, i) => (
                <li key={i}>{x}</li>
              ))}
            </ul>
          )}
        </section>
      )}

      <button
        disabled={busy || filteredProducts.length === 0}
        onClick={() => void submit()}
        className="mt-4 rounded-xl bg-[#06452f] px-6 py-3 font-bold text-white disabled:opacity-50"
      >
        {busy ? "Import হচ্ছে..." : `${filteredProducts.length}টি পণ্য Import শুরু করুন`}
      </button>
    </main>
  );
}
