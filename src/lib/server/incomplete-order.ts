export type IncompleteOrderStatus = "incomplete" | "recovered" | "ignored";

export interface IncompleteOrderItem {
  name: string;
  quantity: number;
  price: number;
}

export interface IncompleteOrderRecord {
  id: string;
  phone: string;
  customerName: string;
  address: string;
  district: string;
  items: IncompleteOrderItem[];
  subtotal: number;
  source: string;
  status: IncompleteOrderStatus;
  createdAt: string;
  updatedAt: string;
}

export function normalizePhoneKey(value: unknown): string {
  if (typeof value !== "string") return "";
  const digits = value.replace(/\D/g, "");
  if (digits.length < 10) return "";
  return digits.slice(-11);
}

export function normalizeIncompleteStatus(value: unknown): IncompleteOrderStatus {
  if (value === "recovered" || value === "ignored" || value === "incomplete") {
    return value;
  }
  return "incomplete";
}

export function validateIncompleteOrderInput(body: unknown): {
  ok: boolean;
  error?: string;
  phoneKey?: string;
  data?: {
    phone: string;
    customerName: string;
    address: string;
    district: string;
    items: IncompleteOrderItem[];
    subtotal: number;
    source: string;
  };
} {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "সঠিক তথ্য পাঠান।" };
  }
  const input = body as Record<string, unknown>;
  const phoneKey = normalizePhoneKey(input.phone);
  if (!phoneKey) {
    return { ok: false, error: "সঠিক মোবাইল নম্বর দিন।" };
  }

  const customerName =
    typeof input.customerName === "string" ? input.customerName.trim().slice(0, 100) : "";
  const address =
    typeof input.address === "string" ? input.address.trim().slice(0, 300) : "";
  const district =
    typeof input.district === "string" ? input.district.trim().slice(0, 80) : "";
  const source =
    typeof input.source === "string" ? input.source.trim().slice(0, 40) : "checkout";

  const rawItems = Array.isArray(input.items) ? input.items : [];
  const items: IncompleteOrderItem[] = rawItems.slice(0, 30).map((entry) => {
    const row = entry && typeof entry === "object" ? (entry as Record<string, unknown>) : {};
    return {
      name: typeof row.name === "string" ? row.name.trim().slice(0, 140) : "পণ্য",
      quantity: Math.max(1, Math.min(999, Math.round(Number(row.quantity) || 1))),
      price: Math.max(0, Number(row.price) || 0),
    };
  });

  const rawSubtotal = Number(input.subtotal);
  const computedSubtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const subtotal = Number.isFinite(rawSubtotal) && rawSubtotal >= 0 ? rawSubtotal : computedSubtotal;

  return {
    ok: true,
    phoneKey,
    data: {
      phone: phoneKey,
      customerName,
      address,
      district,
      items,
      subtotal,
      source: source || "checkout",
    },
  };
}

export function computeIncompleteSummary(orders: IncompleteOrderRecord[]) {
  const total = orders.length;
  const incompleteList = orders.filter((o) => o.status === "incomplete");
  const recovered = orders.filter((o) => o.status === "recovered").length;
  const ignored = orders.filter((o) => o.status === "ignored").length;
  const potentialRevenue = incompleteList.reduce((sum, o) => sum + (o.subtotal || 0), 0);
  return {
    total,
    incomplete: incompleteList.length,
    recovered,
    ignored,
    potentialRevenue,
  };
}
