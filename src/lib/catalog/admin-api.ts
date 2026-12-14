"use client";

import { auth } from "@/lib/firebase/client";

async function getBearerToken() {
  const user = auth?.currentUser;
  if (!user) throw new Error("প্রথমে Admin account দিয়ে সাইন ইন করুন।");
  if (!user.emailVerified) throw new Error("Admin account-এর ইমেইল যাচাই করা হয়নি।");
  return user.getIdToken();
}

export async function createAdminProduct(draft: unknown) {
  const token = await getBearerToken();
  const response = await fetch("/api/admin/products", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(draft),
  });
  const result = await response.json().catch(() => ({})) as {
    error?: string; details?: string[]; message?: string;
    product?: { id: string; slug: string; status: string; productType: string };
  };
  if (!response.ok) {
    throw new Error([result.error, ...(result.details ?? [])].filter(Boolean).join(" "));
  }
  if (!result.product) throw new Error("সার্ভার থেকে পণ্যের তথ্য পাওয়া যায়নি।");
  return result.product;
}

/** Call only during the owner's one-time bootstrap, never store the secret in browser storage. */
export async function bootstrapFirstSuperAdmin(secret: string) {
  const token = await getBearerToken();
  const response = await fetch("/api/admin/bootstrap", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "x-admin-bootstrap-secret": secret,
    },
  });
  const result = await response.json().catch(() => ({})) as { error?: string; message?: string };
  if (!response.ok) throw new Error(result.error ?? "Super Admin bootstrap ব্যর্থ হয়েছে।");
  return result;
}

export type AdminProductListItem = {
  id: string;
  name: string;
  slug: string;
  status: string;
  productType: "simple" | "variable";
  sku: string;
  price: number | null;
  salePrice: number | null;
  stockQuantity: number;
  variantCount: number;
  imageUrl: string;
  updatedAt: string | null;
};

export async function getAdminProducts(): Promise<AdminProductListItem[]> {
  const token = await getBearerToken();
  const response = await fetch("/api/admin/products/list", {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  const result = await response.json().catch(() => ({})) as { error?: string; products?: AdminProductListItem[] };
  if (!response.ok) throw new Error(result.error ?? "পণ্যের তালিকা পাওয়া যায়নি।");
  return result.products ?? [];
}

export async function getAdminProduct(productId: string) {
  const token = await getBearerToken();
  const response = await fetch("/api/admin/products/" + encodeURIComponent(productId), {
    headers: { Authorization: `Bearer ${token}` }, cache: "no-store",
  });
  const result = await response.json().catch(() => ({})) as { error?: string; product?: import("@/types/catalog").Product };
  if (!response.ok || !result.product) throw new Error(result.error ?? "পণ্যের তথ্য পাওয়া যায়নি।");
  return result.product;
}

export async function updateAdminProduct(productId: string, draft: unknown) {
  const token = await getBearerToken();
  const response = await fetch("/api/admin/products/" + encodeURIComponent(productId), {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(draft),
  });
  const result = await response.json().catch(() => ({})) as { error?: string; details?: string[]; product?: { id: string } };
  if (!response.ok) throw new Error([result.error, ...(result.details ?? [])].filter(Boolean).join(" "));
  return result.product;
}

export type AdminOrder = {
  id: string; orderNumber: string; status: string; paymentMethod: string;
  customer: { name?: string; phone?: string; address?: string };
  items: { productName?: string; variantName?: string; quantity?: number; unitPrice?: number; lineTotal?: number }[];
  subtotal: number; deliveryFee: number; total: number; createdAt: string | null;
};

export async function getAdminOrders(): Promise<AdminOrder[]> {
  const token = await getBearerToken();
  const response = await fetch("/api/admin/orders", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  const result = await response.json().catch(() => ({})) as { error?: string; orders?: AdminOrder[] };
  if (!response.ok) throw new Error(result.error ?? "অর্ডার লোড করা যায়নি।");
  return result.orders ?? [];
}

export async function cancelAdminOrder(orderId: string) {
  const token = await getBearerToken();
  const response = await fetch("/api/admin/orders/" + encodeURIComponent(orderId) + "/cancel", {
    method: "POST", headers: { Authorization: `Bearer ${token}` },
  });
  const result = await response.json().catch(() => ({})) as { error?: string };
  if (!response.ok) throw new Error(result.error ?? "অর্ডার বাতিল করা যায়নি।");
  return result;
}
